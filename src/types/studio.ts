import type {
  ApiDesign,
  ApiEnvelope,
  ApiFolder,
  PaginatedEnvelope,
} from "./marketplace";

export interface DesignSpecificationFieldConfig {
  image: boolean;
  nameOrNumber: boolean;
  stitchCount: boolean;
  needle: boolean;
  area: boolean;
  height: boolean;
  width: boolean;
  required: Record<
    | "image"
    | "nameOrNumber"
    | "stitchCount"
    | "needle"
    | "area"
    | "height"
    | "width",
    boolean
  >;
}

export interface DesignFormConfig {
  title: boolean;
  machineType: boolean;
  category: boolean;
  designTypes: boolean;
  designSpecifications: boolean;
  sequenceType: boolean;
  designFileType: boolean;
  previewImages: boolean;
  stitchFiles: boolean;
  pricing: boolean;
  specificationModes: {
    designProperty: boolean;
    technicalSpecifications: boolean;
  };
  required: Record<
    | "title"
    | "machineType"
    | "category"
    | "designTypes"
    | "designSpecifications"
    | "sequenceType"
    | "designFileType"
    | "previewImages"
    | "stitchFiles"
    | "pricing",
    boolean
  >;
  specificationFields: DesignSpecificationFieldConfig;
}

export interface DesignOptionMachine {
  id: string;
  name: string;
  imageUri: string | null;
  designFormConfig: DesignFormConfig;
  watermarkEnabled: boolean;
  machineTypeIds: string[];
  categoryIds: string[];
  designFileTypeIds: string[];
}

export interface DesignOptionItem {
  id: string;
  name: string;
  machineId?: string | null;
  machineTypeIds?: string[];
  description?: string | null;
  categoryId?: string;
  extension?: string;
}

export interface DesignOptions {
  machineScreenExtractionEnabled: boolean;
  machines: DesignOptionMachine[];
  machineTypes: DesignOptionItem[];
  categories: DesignOptionItem[];
}

export interface UploadResult {
  url: string;
}

export interface PricingPreview {
  currency: string;
  pricingModel: string;
  pricingModelVersion: string;
  paymentEnvironment: string;
  isTestMode: boolean;
  itemPricePaise: number;
  buyerPayablePaise: number;
  estimatedCreatorPayoutPaise: number;
  creatorShare: {
    basisPoints: number;
    percent: number;
    amountPaise: number;
  };
  tdhMargin: {
    basisPoints: number;
    percent: number;
    amountPaise: number;
  };
  platformCommission: {
    enabled: boolean;
    basisPoints: number;
    percent: number;
    amountPaise: number;
  };
  sellerGrossPaise: number;
  sellerDeductionsPaise: number;
  estimatedSellerEarningPaise: number;
  taxes: {
    creatorGst: {
      registered: boolean;
      applies: boolean;
      basisPoints: number;
      percent: number;
      amountPaise: number;
      invoiceTotalPaise: number;
      supplyType: string;
      sac: string;
    };
    buyerGst: {
      enabled: boolean;
      basisPoints: number;
      percent: number;
      amountPaise: number;
      note: string | null;
    };
    commissionGst: {
      enabled: boolean;
      basisPoints: number;
      percent: number;
      amountPaise: number;
    };
    tds: { enabled: boolean; amountPaise: number };
    gstTcs: { enabled: boolean; amountPaise: number };
  };
  notice: string;
}

export type MyDesignsEnvelope = PaginatedEnvelope<ApiDesign[]>;
export type MyFoldersEnvelope = PaginatedEnvelope<ApiFolder[]>;
export type DesignEnvelope = ApiEnvelope<ApiDesign>;
export type FolderEnvelope = ApiEnvelope<ApiFolder>;
export type MyCatalogsEnvelope = PaginatedEnvelope<ApiFolder[]>;
export type CatalogEnvelope = ApiEnvelope<ApiFolder>;

export type SellerKycStatus = 'not_started' | 'draft' | 'submitted' | 'under_review' | 'verified' | 'needs_action' | 'rejected' | 'suspended';
export interface SellerKycDocument {
  id: string;
  type: string;
  section?: 'identity' | 'address' | 'bank' | 'gst';
  name: string;
  mimeType: string;
  sizeBytes: number;
  status: string;
  uploadedAt: string | null;
  previewUrl?: string | null;
}
export type SellerKycSectionKey = 'identity' | 'address' | 'bank' | 'gst';
export interface SellerKycSection {
  key: SellerKycSectionKey;
  title: string;
  status: 'incomplete' | 'completed' | 'under_review' | 'approved' | 'needs_action';
  reviewNote: string | null;
  isComplete: boolean;
  isEditable: boolean;
  fields: Record<string, unknown>;
  documents: Array<{ type: string; label: string; required: boolean; document: SellerKycDocument | null }>;
}
export interface CreatorInvoiceAuthorization {
  required: boolean;
  id: string | null;
  status: string;
  agreementVersion: string;
  agreementText: string;
  accepted: boolean;
  acceptedAt: string | null;
  approvedAt: string | null;
  signature: { name: string | null; mimeType: string | null; source: 'drawn' | 'uploaded'; previewUrl: string } | null;
}
export interface SellerKycProfile {
  status: SellerKycStatus;
  reviewNote: string | null;
  activeSection?: SellerKycSectionKey | null;
  sections?: SellerKycSection[];
  savedSection?: SellerKycSectionKey;
  nextSection?: SellerKycSectionKey | null;
  sectionReviews: Record<'identity' | 'address' | 'bank' | 'gst', { status: 'pending' | 'approved' | 'needs_action'; note: string | null; reviewedAt: string | null }>;
  capabilities: { canCreateDraft: boolean; canPublish: boolean; canWithdraw: boolean; kycStatus: SellerKycStatus; nextAction: string | null };
  sellerType: string | null;
  legalName: string | null;
  businessName: string | null;
  panMasked: string | null;
  birthOrIncorporationDate: string | null;
  taxStateCode: string | null;
  gstRegistered: boolean;
  gstin: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postalCode: string | null;
  bank: { accountHolderName: string | null; accountNumberMasked: string | null; ifscMasked: string | null; bankName: string | null; upiId: string | null; verificationStatus: string };
  documents: SellerKycDocument[];
  invoiceAuthorization: CreatorInvoiceAuthorization;
  agreementAccepted: boolean;
  submittedAt: string | null;
  verifiedAt: string | null;
}
export type SellerKycEnvelope = ApiEnvelope<SellerKycProfile>;

export interface SellerPayoutAccountDetails {
  accountHolderName: string | null;
  accountNumberMasked: string | null;
  ifsc: string | null;
  bankName: string | null;
  upiId: string | null;
  status?: string;
}

export interface SellerPayoutChangeRequest extends SellerPayoutAccountDetails {
  id: string;
  bankProof: { name: string; mimeType: string; sizeBytes: number };
  status: string;
  reviewNote: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
}

export interface SellerPayoutAccount {
  currentAccount: SellerPayoutAccountDetails | null;
  changeRequest: SellerPayoutChangeRequest | null;
  canRequestChange: boolean;
}

export type SellerPayoutAccountEnvelope = ApiEnvelope<SellerPayoutAccount>;
