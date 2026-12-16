export type CheckoutItemType = 'design' | 'folder' | 'catalog';

export interface BuyerBillingDetails {
  stateCode: string;
  hasGstin: boolean;
  gstin: string;
  legalName: string;
  tradeName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postalCode: string;
  saveToProfile: boolean;
}

export interface CheckoutTaxLine {
  type?: 'cgst' | 'sgst' | 'igst';
  name?: string;
  label?: string;
  basisPoints?: number;
  percent?: number;
  amountPaise: number;
  [key: string]: unknown;
}

export interface CheckoutPreview {
  currency: string;
  paymentEnvironment: string;
  isTestMode: boolean;
  item: {
    type: CheckoutItemType;
    id: string;
    name: string;
  };
  itemPricePaise: number;
  taxes: {
    enabled: boolean;
    supplierType: 'platform';
    supplierName: string;
    supplierStateCode: string | null;
    supplierStateName: string | null;
    supplyType: 'none' | 'intra_state' | 'inter_state';
    sellerStateCode: string | null;
    sellerStateName: string | null;
    buyerStateCode: string | null;
    buyerStateName: string | null;
    totalPaise: number;
    lines: CheckoutTaxLine[];
  };
  buyerFee: {
    enabled: boolean;
    amountPaise: number;
  };
  totalPayablePaise: number;
  notice: string;
  billingDetails?: Omit<BuyerBillingDetails, 'saveToProfile'> & {
    countryCode: 'IN';
    stateName: string | null;
    gstinVerificationStatus: string;
    capturedAt: string;
  };
}

export interface CheckoutOrder {
  designId?: string;
  folderId?: string;
  catalogId?: string;
  orderId: string;
  keyId: string;
  amount: number;
  currency: string;
  environment: string;
  isRealMoney: boolean;
  buyerStateCode?: string | null;
  billingDetails?: CheckoutPreview['billingDetails'];
  checkoutBreakdown: CheckoutPreview;
}

export interface PurchaseStatus {
  designId?: string;
  folderId?: string;
  catalogId?: string;
  status: 'unpaid' | 'pending' | 'paid';
  purchaseId?: string;
}

export interface PaymentVerification {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface DesignDownloadGrant {
  url: string;
  fileName: string;
  fileCount?: number;
  expiresAt: string;
}

export interface FolderDownloadGrant {
  folderId: string;
  downloadUri: string;
  expiresAt: string;
}

export interface CatalogDownloadGrant {
  catalogId: string;
  downloadUri: string;
  expiresAt: string;
}
