import type {
  ApiDesign,
  ApiEnvelope,
  ApiFolder,
  ApiHomeData,
  ApiImageSearchData,
  BrowseFilters,
  ContactUsData,
  SiteConfiguration,
  MachineScreenExtractionResponse,
  PaginatedEnvelope,
} from '../types/marketplace';
import type {
  AccountMachine,
  ApiUser,
  AuthPayload,
  AuthResult,
  MachinePreferencePayload,
  InvoiceDownloadGrant,
  PurchaseEnvelope,
  SavedDesignEnvelope,
} from '../types/account';
import type {
  CheckoutItemType,
  BuyerBillingDetails,
  CheckoutOrder,
  CheckoutPreview,
  DesignDownloadGrant,
  CatalogDownloadGrant,
  FolderDownloadGrant,
  PaymentVerification,
  PurchaseStatus,
} from '../types/commerce';
import type {
  DesignEnvelope,
  CatalogEnvelope,
  DesignOptionItem,
  DesignOptions,
  FolderEnvelope,
  MyDesignsEnvelope,
  MyCatalogsEnvelope,
  MyFoldersEnvelope,
  PricingPreview,
  SellerKycEnvelope,
  SellerKycDocument,
  CreatorInvoiceAuthorization,
  SellerPayoutAccountEnvelope,
  UploadResult,
} from '../types/studio';
import type {
  BalanceBucket,
  EarningsEnvelope,
  EarningStatus,
  SellerWithdrawal,
  TransactionsEnvelope,
  WalletSummary,
  WithdrawalsEnvelope,
  WithdrawalStatus,
} from '../types/wallet';

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
export const API_BASE_URL = (configuredBaseUrl || 'https://app.designshub.org/api/v1').replace(/\/$/, '');

type QueryValue = string | number | boolean | null | undefined | Array<string | number>;
type Query = Record<string, QueryValue>;
type RequestBody = Record<string, unknown> | FormData | undefined;

const TOKEN_KEY = 'designhub_access_token';

export const sessionToken = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

interface ApiErrorBody {
  success?: false;
  message?: string;
  code?: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code = 'request_failed',
    public readonly errors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const buildUrl = (path: string, query?: Query) => {
  const url = new URL(path.replace(/^\//, ''), `${API_BASE_URL}/`);
  Object.entries(query ?? {}).forEach(([key, rawValue]) => {
    if (rawValue === undefined || rawValue === null || rawValue === '') return;
    if (Array.isArray(rawValue)) {
      rawValue.forEach((value) => url.searchParams.append(`${key}[]`, String(value)));
      return;
    }
    url.searchParams.set(key, String(rawValue));
  });
  return url.toString();
};

export const apiRequest = async <T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    query?: Query;
    body?: RequestBody;
    signal?: AbortSignal;
    authenticated?: boolean;
  } = {},
): Promise<T> => {
  let response: Response;
  let timedOut = false;
  const requestController = new AbortController();
  const abortFromCaller = () => requestController.abort();
  options.signal?.addEventListener('abort', abortFromCaller, { once: true });
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    requestController.abort();
  }, 30_000);
  const token = sessionToken.get();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  try {
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body: options.body instanceof FormData ? options.body : options.body ? JSON.stringify(options.body) : undefined,
      signal: requestController.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      if (timedOut) throw new ApiError('The marketplace service took too long to respond. Please try again.', 0, 'request_timeout');
      throw error;
    }
    throw new ApiError('Unable to reach the marketplace service. Check your connection and try again.', 0, 'network_error');
  } finally {
    window.clearTimeout(timeoutId);
    options.signal?.removeEventListener('abort', abortFromCaller);
  }

  const body = (await response.json().catch(() => null)) as ApiErrorBody | T | null;
  if (!response.ok) {
    const failure = (body ?? {}) as ApiErrorBody;
    const apiError = new ApiError(
      failure.message || `Request failed (${response.status}).`,
      response.status,
      failure.code,
      failure.errors,
    );
    if (response.status === 401 && (options.authenticated || token)) {
      sessionToken.clear();
      window.dispatchEvent(new CustomEvent('designhub:unauthorized'));
    }
    throw apiError;
  }
  return body as T;
};

export const apiGet = <T>(path: string, query?: Query, signal?: AbortSignal) =>
  apiRequest<T>(path, { query, signal });

const authenticatedBlob = async (path: string): Promise<Blob> => {
  const token = sessionToken.get();
  const response = await fetch(buildUrl(path), { headers: { Accept: 'image/*', ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  if (!response.ok) throw new ApiError('Could not load the private image.', response.status);
  return response.blob();
};

export const marketplaceApi = {
  siteConfiguration: (signal?: AbortSignal) =>
    apiGet<ApiEnvelope<SiteConfiguration>>('site-configuration', undefined, signal),
  contactUs: (signal?: AbortSignal) =>
    apiGet<ApiEnvelope<ContactUsData>>('contact-us', undefined, signal),
  home: (signal?: AbortSignal) => apiGet<ApiEnvelope<ApiHomeData>>('home', {
    sliderLimit: 8,
    sectionLimit: 8,
    categoryLimit: 4,
  }, signal),
  browseFilters: (signal?: AbortSignal) =>
    apiGet<ApiEnvelope<BrowseFilters>>('catalog/browse-filters', undefined, signal),
  designs: (query: Query, signal?: AbortSignal) =>
    apiGet<PaginatedEnvelope<ApiDesign[]>>('designs', query, signal),
  design: (id: string, signal?: AbortSignal) =>
    apiGet<ApiEnvelope<ApiDesign>>(`designs/${encodeURIComponent(id)}`, undefined, signal),
  folders: (query: Query, signal?: AbortSignal) =>
    apiGet<PaginatedEnvelope<ApiFolder[]>>('folders', query, signal),
  folder: (id: string, query: Query, signal?: AbortSignal) =>
    apiGet<PaginatedEnvelope<ApiFolder>>(`folders/${encodeURIComponent(id)}`, query, signal),
  catalogs: (query: Query, signal?: AbortSignal) =>
    apiGet<PaginatedEnvelope<ApiFolder[]>>('catalogs', query, signal),
  catalog: (id: string, query: Query, signal?: AbortSignal) =>
    apiGet<PaginatedEnvelope<ApiFolder>>(`catalogs/${encodeURIComponent(id)}`, query, signal),
  searchByImage: (image: File, signal?: AbortSignal) => {
    const body = new FormData();
    body.append('image', image);
    body.append('limit', '20');
    return apiRequest<ApiEnvelope<ApiImageSearchData>>('designs/search-by-image', {
      method: 'POST',
      body,
      signal,
      authenticated: true,
    });
  },
};

export const authApi = {
  registrationMachines: (signal?: AbortSignal) =>
    apiGet<ApiEnvelope<AccountMachine[]>>('auth/register/machines', undefined, signal),
  requestOtp: (payload: AuthPayload, signal?: AbortSignal) =>
    apiRequest<ApiEnvelope<{ message: string }>>('auth/request-otp', { method: 'POST', body: payload as unknown as Record<string, unknown>, signal }),
  verifyOtp: (payload: AuthPayload & { code: string }, signal?: AbortSignal) =>
    apiRequest<ApiEnvelope<AuthResult>>('auth/verify-otp', { method: 'POST', body: payload as unknown as Record<string, unknown>, signal }),
  logout: () => apiRequest<ApiEnvelope<{ message: string }>>('auth/logout', { method: 'POST', authenticated: true }),
  me: (signal?: AbortSignal) => apiRequest<ApiEnvelope<ApiUser>>('users/me', { signal, authenticated: true }),
};

export const accountApi = {
  updateProfile: (payload: { name: string; taxStateCode?: string | null; gstRegistered?: boolean; gstin?: string | null }) =>
    apiRequest<ApiEnvelope<ApiUser>>('users/me', { method: 'PATCH', body: payload, authenticated: true }),
  machines: (signal?: AbortSignal) => apiRequest<ApiEnvelope<MachinePreferencePayload>>('users/me/machines', { signal, authenticated: true }),
  updateMachines: (machineIds: string[]) => apiRequest<ApiEnvelope<MachinePreferencePayload>>('users/me/machines', { method: 'PUT', body: { machineIds }, authenticated: true }),
  savedDesigns: (query: Query = {}, signal?: AbortSignal) => apiRequest<SavedDesignEnvelope>('users/me/saved-designs', { query, signal, authenticated: true }),
  saveDesign: (id: string) => apiRequest<ApiEnvelope<{ message: string }>>(`users/me/saved-designs/${encodeURIComponent(id)}`, { method: 'PUT', authenticated: true }),
  unsaveDesign: (id: string) => apiRequest<ApiEnvelope<{ message: string }>>(`users/me/saved-designs/${encodeURIComponent(id)}`, { method: 'DELETE', authenticated: true }),
  purchases: (query: Query = {}, signal?: AbortSignal) => apiRequest<PurchaseEnvelope>('users/me/purchases', { query, signal, authenticated: true }),
  downloadInvoice: (id: string) => apiRequest<ApiEnvelope<InvoiceDownloadGrant>>(`users/me/invoices/${encodeURIComponent(id)}/download`, { method: 'POST', authenticated: true }),
  deleteAccount: () => apiRequest<ApiEnvelope<{ message: string }>>('users/me', { method: 'DELETE', body: { confirmation: 'DELETE' }, authenticated: true }),
};

const itemPayload = (type: CheckoutItemType, id: string) => {
  if (type === 'design') return { designId: id };
  if (type === 'folder') return { folderId: id };
  return { catalogId: id };
};

const purchasePath = (type: CheckoutItemType) =>
  type === 'design' ? 'designs' : type === 'folder' ? 'folders' : 'catalogs';

const billingQuery = (billing: BuyerBillingDetails): Query => ({
  'billingDetails[stateCode]': billing.stateCode,
  'billingDetails[hasGstin]': billing.hasGstin ? 1 : 0,
  'billingDetails[gstin]': billing.hasGstin ? billing.gstin : undefined,
  'billingDetails[legalName]': billing.legalName || undefined,
  'billingDetails[tradeName]': billing.hasGstin ? billing.tradeName || undefined : undefined,
  'billingDetails[addressLine1]': billing.addressLine1 || undefined,
  'billingDetails[addressLine2]': billing.addressLine2 || undefined,
  'billingDetails[city]': billing.city || undefined,
  'billingDetails[postalCode]': billing.postalCode || undefined,
});

export const commerceApi = {
  checkoutPreview: (type: CheckoutItemType, id: string, billing: BuyerBillingDetails, signal?: AbortSignal) =>
    apiRequest<ApiEnvelope<CheckoutPreview>>('payments/checkout-preview', { query: { ...itemPayload(type, id), ...billingQuery(billing) }, signal, authenticated: true }),
  createOrder: (type: CheckoutItemType, id: string, billing: BuyerBillingDetails) =>
    apiRequest<ApiEnvelope<CheckoutOrder>>('payments/orders', { method: 'POST', body: { ...itemPayload(type, id), billingDetails: billing }, authenticated: true }),
  verify: (type: CheckoutItemType, id: string, verification: PaymentVerification) =>
    apiRequest<ApiEnvelope<PurchaseStatus>>('payments/verify', { method: 'POST', body: { ...itemPayload(type, id), ...verification }, authenticated: true }),
  purchaseStatus: (type: CheckoutItemType, id: string, signal?: AbortSignal) =>
    apiRequest<ApiEnvelope<PurchaseStatus>>(`purchases/${purchasePath(type)}/${encodeURIComponent(id)}`, { signal, authenticated: true }),
  downloadDesign: (id: string, file?: number) =>
    apiRequest<ApiEnvelope<DesignDownloadGrant>>(`designs/${encodeURIComponent(id)}/download`, {
      method: 'POST',
      ...(file === undefined ? {} : { body: { file } }),
      authenticated: true,
    }),
  downloadDesignImage: (id: string, imageIndex: number) =>
    apiRequest<ApiEnvelope<DesignDownloadGrant>>(`designs/${encodeURIComponent(id)}/images/${imageIndex}/download`, { method: 'POST', authenticated: true }),
  downloadFolder: (id: string) =>
    apiRequest<ApiEnvelope<FolderDownloadGrant>>(`folders/${encodeURIComponent(id)}/download`, { method: 'POST', authenticated: true }),
  downloadCatalog: (id: string) =>
    apiRequest<ApiEnvelope<CatalogDownloadGrant>>(`catalogs/${encodeURIComponent(id)}/download`, { method: 'POST', authenticated: true }),
};

export const studioApi = {
  sellerKyc: (signal?: AbortSignal) => apiRequest<SellerKycEnvelope>('seller/kyc', { signal, authenticated: true }),
  updateSellerKyc: (body: Record<string, unknown>) => apiRequest<SellerKycEnvelope>('seller/kyc', { method: 'PUT', body, authenticated: true }),
  updateSellerKycSection: (section: 'identity' | 'address' | 'bank' | 'gst', body: Record<string, unknown>) =>
    apiRequest<SellerKycEnvelope>(`seller/kyc/sections/${section}`, { method: 'PUT', body, authenticated: true }),
  submitSellerKyc: () => apiRequest<SellerKycEnvelope>('seller/kyc/submit', { method: 'POST', authenticated: true }),
  uploadSellerKycDocument: (documentType: string, file: File) => {
    const body = new FormData();
    body.append('documentType', documentType);
    body.append('file', file);
    return apiRequest<ApiEnvelope<SellerKycDocument>>('seller/kyc/documents', { method: 'POST', body, authenticated: true });
  },
  deleteSellerKycDocument: (id: string) => apiRequest<ApiEnvelope<{ message: string }>>(`seller/kyc/documents/${encodeURIComponent(id)}`, { method: 'DELETE', authenticated: true }),
  uploadSellerInvoiceAuthorizationSignature: (source: 'drawn' | 'uploaded', file: File) => {
    const body = new FormData();
    body.append('source', source);
    body.append('file', file);
    return apiRequest<ApiEnvelope<CreatorInvoiceAuthorization>>('seller/kyc/invoice-authorization/signature', { method: 'POST', body, authenticated: true });
  },
  sellerInvoiceAuthorizationSignature: () => authenticatedBlob('seller/kyc/invoice-authorization/signature/preview'),
  deleteSellerInvoiceAuthorizationSignature: () => apiRequest<ApiEnvelope<{ message: string }>>('seller/kyc/invoice-authorization/signature', { method: 'DELETE', authenticated: true }),
  sellerPayoutAccount: (signal?: AbortSignal) => apiRequest<SellerPayoutAccountEnvelope>('seller/payout-account', { signal, authenticated: true }),
  requestSellerPayoutChange: (values: { accountHolderName: string; accountNumber: string; confirmAccountNumber: string; ifsc: string; bankName: string; upiId: string; bankProof: File }) => {
    const body = new FormData();
    body.append('accountHolderName', values.accountHolderName.trim());
    body.append('accountNumber', values.accountNumber.trim());
    body.append('confirmAccountNumber', values.confirmAccountNumber.trim());
    body.append('ifsc', values.ifsc.trim().toUpperCase());
    body.append('bankName', values.bankName.trim());
    body.append('upiId', values.upiId.trim());
    body.append('bankProof', values.bankProof);
    return apiRequest<ApiEnvelope<unknown>>('seller/payout-account/change-request', { method: 'POST', body, authenticated: true });
  },
  cancelSellerPayoutChange: () => apiRequest<ApiEnvelope<unknown>>('seller/payout-account/change-request', { method: 'DELETE', authenticated: true }),
  designOptions: (signal?: AbortSignal) =>
    apiRequest<ApiEnvelope<DesignOptions>>('catalog/design-options', { signal, authenticated: true }),
  categoryTypes: (categoryId: string, signal?: AbortSignal) =>
    apiRequest<ApiEnvelope<DesignOptionItem[]>>(`catalog/categories/${encodeURIComponent(categoryId)}/types`, { signal, authenticated: true }),
  machineFileTypes: (machineId: string, signal?: AbortSignal) =>
    apiRequest<ApiEnvelope<DesignOptionItem[]>>(`catalog/machines/${encodeURIComponent(machineId)}/design-file-types`, { signal, authenticated: true }),
  myDesigns: (query: Query = {}, signal?: AbortSignal) =>
    apiRequest<MyDesignsEnvelope>('users/me/designs', { query, signal, authenticated: true }),
  design: (id: string, signal?: AbortSignal) =>
    apiRequest<DesignEnvelope>(`designs/${encodeURIComponent(id)}`, { signal, authenticated: true }),
  createDesign: (body: Record<string, unknown>) =>
    apiRequest<DesignEnvelope>('designs', { method: 'POST', body, authenticated: true }),
  updateDesign: (id: string, body: Record<string, unknown>) =>
    apiRequest<DesignEnvelope>(`designs/${encodeURIComponent(id)}`, { method: 'PATCH', body, authenticated: true }),
  deleteDesign: (id: string) =>
    apiRequest<ApiEnvelope<{ message: string }>>(`designs/${encodeURIComponent(id)}`, { method: 'DELETE', authenticated: true }),
  upload: (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return apiRequest<ApiEnvelope<UploadResult>>('uploads', { method: 'POST', body, authenticated: true });
  },
  extractMachineScreen: (file: File) => {
    const body = new FormData();
    body.append('machineScreen', file);
    return apiRequest<ApiEnvelope<MachineScreenExtractionResponse>>('designs/extract-machine-screen', {
      method: 'POST',
      body,
      authenticated: true,
    }).then((response) => response.data);
  },
  pricingPreview: (pricePaise: number, signal?: AbortSignal) =>
    apiRequest<ApiEnvelope<PricingPreview>>('seller/pricing-preview', { query: { pricePaise }, signal, authenticated: true }),
  myFolders: (query: Query = {}, signal?: AbortSignal) =>
    apiRequest<MyFoldersEnvelope>('users/me/folders', { query, signal, authenticated: true }),
  createFolder: (name: string, pricePaise: number, file: File) => {
    const body = new FormData();
    body.append('name', name);
    body.append('pricePaise', String(pricePaise));
    body.append('file', file);
    return apiRequest<FolderEnvelope>('folders', { method: 'POST', body, authenticated: true });
  },
  myCatalogs: (query: Query = {}, signal?: AbortSignal) =>
    apiRequest<MyCatalogsEnvelope>('users/me/catalogs', { query, signal, authenticated: true }),
  createCatalog: (name: string, pricePaise: number, file: File) => {
    const body = new FormData();
    body.append('name', name);
    body.append('pricePaise', String(pricePaise));
    body.append('file', file);
    return apiRequest<CatalogEnvelope>('catalogs', { method: 'POST', body, authenticated: true });
  },
};

export const walletApi = {
  summary: (signal?: AbortSignal) =>
    apiRequest<ApiEnvelope<WalletSummary>>('seller/wallet', { signal, authenticated: true }),
  earnings: (query: { page?: number; per_page?: number; status?: EarningStatus } = {}, signal?: AbortSignal) =>
    apiRequest<EarningsEnvelope>('seller/earnings', { query, signal, authenticated: true }),
  transactions: (query: { page?: number; per_page?: number; balanceBucket?: BalanceBucket } = {}, signal?: AbortSignal) =>
    apiRequest<TransactionsEnvelope>('seller/transactions', { query, signal, authenticated: true }),
  withdrawals: (query: { page?: number; per_page?: number; status?: WithdrawalStatus } = {}, signal?: AbortSignal) =>
    apiRequest<WithdrawalsEnvelope>('seller/withdrawals', { query, signal, authenticated: true }),
  requestWithdrawal: (amountPaise: number, idempotencyKey: string) =>
    apiRequest<ApiEnvelope<SellerWithdrawal>>('seller/withdrawals', {
      method: 'POST',
      body: { amountPaise, idempotencyKey },
      authenticated: true,
    }),
  cancelWithdrawal: (id: string) =>
    apiRequest<ApiEnvelope<SellerWithdrawal>>(`seller/withdrawals/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      authenticated: true,
    }),
};

export const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';
