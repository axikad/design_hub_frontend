import type { ApiDesign, PaginatedEnvelope } from './marketplace';

export interface AccountRole {
  id: number | string;
  name: string;
  slug: string;
}

export interface AccountMachine {
  id: string;
  name: string;
  imageUri: string | null;
  selected?: boolean;
  designFormConfig?: Record<string, unknown>;
}

export interface ApiUser {
  id: string;
  name: string;
  email: string | null;
  avatarUri: string | null;
  countryCode: string | null;
  mobileNumber: string | null;
  referral: {
    code: string | null;
    referredBy: { id: string; name: string | null } | null;
  };
  role: AccountRole | null;
  permissions: string[];
  machineFilteringActive: boolean;
  selectedMachineIds: string[];
  selectedMachines: AccountMachine[];
  loginMethods: {
    otp: boolean;
    password: boolean;
  };
  sellerSettlementMode: 'manual' | 'automatic';
  taxProfile: {
    country: 'IN';
    stateCode: string | null;
    gstRegistered: boolean;
    gstin: string | null;
  };
  buyerBillingProfile: BuyerBillingProfile | null;
}

export interface BuyerBillingProfile {
  countryCode: 'IN';
  stateCode: string | null;
  hasGstin: boolean;
  gstin: string | null;
  gstinVerificationStatus: 'not_provided' | 'unverified' | 'verified' | 'failed' | 'expired';
  legalName: string | null;
  tradeName: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postalCode: string | null;
  verifiedAt: string | null;
}

export interface AuthPayload {
  flow: 'login' | 'register';
  clientType?: 'mobile' | 'web';
  name?: string | null;
  countryCode: string;
  mobileNumber: string;
  machineIds?: string[];
  referralCode?: string;
}

export interface AuthResult {
  user: ApiUser;
  accessToken: string;
}

export interface MachinePreferencePayload {
  machineFilteringActive: boolean;
  selectedMachineIds: string[];
  machines: AccountMachine[];
}

export interface ApiPurchase {
  id: string;
  design: ApiDesign;
  amountPaise: number;
  currency: string;
  status: 'paid' | string;
  purchasedAt: string | null;
  invoice: InvoiceSummary | null;
}

export interface InvoiceSummary {
  id: string;
  number: string;
  status: 'generating' | 'issued' | 'failed' | string;
  issuedAt: string | null;
  downloadAvailable: boolean;
}

export interface InvoiceDownloadGrant {
  url: string;
  expiresAt: string;
}

export type SavedDesignEnvelope = PaginatedEnvelope<ApiDesign[]>;
export type PurchaseEnvelope = PaginatedEnvelope<ApiPurchase[]>;
