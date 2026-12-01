import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  CreditCard,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ProtectedDownloadButton } from "../components/common/ProtectedDownloadButton";
import { useApp } from "../context/AppContext";
import { indiaGstStates } from "../data/indiaGstStates";
import {
  commerceApi,
  getErrorMessage,
  marketplaceApi,
} from "../lib/api-client";
import { normalizeAssetUrl } from "../lib/marketplace-mappers";
import {
  createRazorpay,
  loadRazorpay,
  type RazorpayFailureResponse,
  type RazorpaySuccessResponse,
} from "../lib/razorpay";
import type {
  BuyerBillingDetails,
  CheckoutItemType,
  CheckoutPreview,
  PurchaseStatus,
} from "../types/commerce";
import type { ApiDesign } from "../types/marketplace";

type ScreenState =
  | "loading"
  | "ready"
  | "creating"
  | "gateway"
  | "verifying"
  | "pending"
  | "paid"
  | "error";

const money = (paise: number, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(paise / 100);
const wait = (milliseconds: number) =>
  new Promise((resolve) => window.setTimeout(resolve, milliseconds));

const emptyBilling = (stateCode = ""): BuyerBillingDetails => ({
  stateCode,
  hasGstin: false,
  gstin: "",
  legalName: "",
  tradeName: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  postalCode: "",
  saveToProfile: false,
});

const validateBilling = (billing: BuyerBillingDetails) => {
  const errors: Partial<Record<keyof BuyerBillingDetails, string>> = {};
  if (!billing.stateCode) errors.stateCode = "Select your billing state.";
  if (billing.hasGstin) {
    const gstin = billing.gstin.replace(/\s+/g, "").toUpperCase();
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(gstin))
      errors.gstin = "Enter a valid 15-character GSTIN.";
    else if (!gstin.startsWith(billing.stateCode))
      errors.gstin = "GSTIN must match the selected billing state.";
    if (!billing.legalName.trim())
      errors.legalName = "Enter the legal or business name.";
    if (!billing.addressLine1.trim())
      errors.addressLine1 = "Enter the billing address.";
    if (!billing.city.trim()) errors.city = "Enter the billing city.";
    if (!/^[1-9][0-9]{5}$/.test(billing.postalCode.trim()))
      errors.postalCode = "Enter a valid six-digit PIN code.";
  }
  return errors;
};

export const CheckoutPage: React.FC = () => {
  const { type: rawType = "design", id = "" } = useParams<{
    type: string;
    id: string;
  }>();
  const type: CheckoutItemType =
    rawType === "catalog"
      ? "catalog"
      : rawType === "folder" || rawType === "collection"
        ? "folder"
        : "design";
  const { user, showToast, refreshAccountData, refreshUser } = useApp();
  const [preview, setPreview] = useState<CheckoutPreview | null>(null);
  const [purchase, setPurchase] = useState<PurchaseStatus | null>(null);
  const [design, setDesign] = useState<ApiDesign | null>(null);
  const [screen, setScreen] = useState<ScreenState>("loading");
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [billing, setBilling] = useState<BuyerBillingDetails>(() => {
    const saved = user.buyerBillingProfile;
    if (!saved)
      return {
        ...emptyBilling(user.taxStateCode),
        hasGstin: user.gstRegistered,
        gstin: user.gstNumber,
        legalName: user.gstRegistered ? user.name : "",
      };
    return {
      stateCode: saved.stateCode ?? "",
      hasGstin: saved.hasGstin,
      gstin: saved.gstin ?? "",
      legalName: saved.legalName ?? "",
      tradeName: saved.tradeName ?? "",
      addressLine1: saved.addressLine1 ?? "",
      addressLine2: saved.addressLine2 ?? "",
      city: saved.city ?? "",
      postalCode: saved.postalCode ?? "",
      saveToProfile: false,
    };
  });
  const [billingErrors, setBillingErrors] = useState<
    Partial<Record<keyof BuyerBillingDetails, string>>
  >({});
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (type !== "design") {
      setDesign(null);
      return;
    }
    const controller = new AbortController();
    marketplaceApi
      .design(id, controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) setDesign(response.data);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [id, type]);

  const applyStatus = useCallback(
    async (status: PurchaseStatus) => {
      if (!activeRef.current) return status;
      setPurchase(status);
      if (status.status === "paid") {
        setScreen("paid");
        if (type === "design")
          await refreshAccountData().catch(() => undefined);
      } else if (status.status === "pending") setScreen("pending");
      else setScreen("ready");
      return status;
    },
    [refreshAccountData, type],
  );

  const reconcile = useCallback(
    async (silent = false) => {
      if (!silent) {
        setError("");
        setScreen("loading");
      }
      try {
        const response = await commerceApi.purchaseStatus(type, id);
        return await applyStatus(response.data);
      } catch (requestError) {
        if (!silent && activeRef.current) {
          setError(getErrorMessage(requestError));
          setScreen("error");
        }
        return null;
      }
    },
    [applyStatus, id, type],
  );

  useEffect(() => {
    const controller = new AbortController();
    setScreen("loading");
    setError("");
    setPreview(null);
    setPurchase(null);
    if (!billing.stateCode) {
      setScreen("ready");
      return () => controller.abort();
    }
    (async () => {
      try {
        const previewResponse = await commerceApi.checkoutPreview(
          type,
          id,
          {
            ...emptyBilling(billing.stateCode),
            legalName: billing.legalName,
            addressLine1: billing.addressLine1,
            addressLine2: billing.addressLine2,
            city: billing.city,
            postalCode: billing.postalCode,
          },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setPreview(previewResponse.data);
        const statusResponse = await commerceApi.purchaseStatus(
          type,
          id,
          controller.signal,
        );
        if (!controller.signal.aborted) await applyStatus(statusResponse.data);
      } catch (requestError) {
        if (
          requestError instanceof DOMException &&
          requestError.name === "AbortError"
        )
          return;
        if (activeRef.current) {
          setError(getErrorMessage(requestError));
          setScreen("error");
        }
      }
    })();
    return () => controller.abort();
  }, [applyStatus, billing.stateCode, id, reloadKey, type]);

  const pollUntilSettled = useCallback(async () => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const status = await reconcile(true);
      if (!status || status.status === "paid" || status.status === "unpaid")
        return status;
      await wait(1500);
    }
    if (activeRef.current) setScreen("pending");
    return null;
  }, [reconcile]);

  const verifyPayment = useCallback(
    async (response: RazorpaySuccessResponse) => {
      setScreen("verifying");
      setError("");
      try {
        const verified = await commerceApi.verify(type, id, response);
        await applyStatus(verified.data);
        if (verified.data.status === "paid")
          showToast(
            "Payment successful",
            "Your purchase is confirmed and the protected download is ready.",
            "success",
          );
        else await pollUntilSettled();
      } catch (requestError) {
        const latest = await reconcile(true);
        if (latest?.status !== "paid" && activeRef.current) {
          setError(getErrorMessage(requestError));
          setScreen(latest?.status === "pending" ? "pending" : "error");
        }
      }
    },
    [applyStatus, id, pollUntilSettled, reconcile, showToast, type],
  );

  const beginPayment = async () => {
    if (!preview || ["creating", "gateway", "verifying"].includes(screen))
      return;
    const nextErrors = validateBilling(billing);
    setBillingErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setError("Please complete the highlighted billing details.");
      return;
    }
    setScreen("creating");
    setError("");
    try {
      await loadRazorpay();
      const normalizedBilling = {
        ...billing,
        gstin: billing.gstin.replace(/\s+/g, "").toUpperCase(),
      };
      const response = await commerceApi.createOrder(
        type,
        id,
        normalizedBilling,
      );
      const order = response.data;
      setPreview(order.checkoutBreakdown);
      if (billing.saveToProfile) void refreshUser().catch(() => undefined);
      let callbackStarted = false;
      const razorpay = createRazorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "Textile Design Hub",
        description: design?.displayName || order.checkoutBreakdown.item.name,
        prefill: {
          name: user.name,
          email: user.email || undefined,
          contact: user.phone || undefined,
        },
        theme: { color: "#1c1917" },
        modal: {
          confirm_close: true,
          ondismiss: () => {
            if (callbackStarted) return;
            void (async () => {
              const latest = await reconcile(true);
              if (!latest || latest.status === "unpaid") {
                setScreen("ready");
                showToast(
                  "Checkout closed",
                  "No confirmed payment was found. You can safely try again.",
                  "info",
                );
              }
            })();
          },
        },
        handler: (payment) => {
          callbackStarted = true;
          void verifyPayment(payment);
        },
      });
      razorpay.on("payment.failed", (failure: RazorpayFailureResponse) => {
        callbackStarted = true;
        const message =
          failure.error?.description ||
          failure.error?.reason ||
          "The payment was not completed.";
        void (async () => {
          const latest = await reconcile(true);
          if (latest?.status !== "paid") {
            setError(message);
            setScreen(latest?.status === "pending" ? "pending" : "error");
          }
        })();
      });
      setScreen("gateway");
      razorpay.open();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setScreen("error");
    }
  };

  const backPath =
    type === "design"
      ? `/design/${id}`
      : type === "catalog"
        ? `/catalogs/${id}`
        : `/collections/${id}`;
  const taxLines = useMemo(() => preview?.taxes.lines ?? [], [preview]);
  const updateBilling = (updates: Partial<BuyerBillingDetails>) => {
    if (
      updates.stateCode !== undefined &&
      updates.stateCode !== billing.stateCode
    )
      setScreen("loading");
    setBilling((current) => ({ ...current, ...updates }));
    setBillingErrors((current) => {
      const next = { ...current };
      Object.keys(updates).forEach(
        (key) => delete next[key as keyof BuyerBillingDetails],
      );
      return next;
    });
  };

  if (!billing.stateCode)
    return (
      <CheckoutBillingSetup
        backPath={backPath}
        billing={billing}
        errors={billingErrors}
        onChange={updateBilling}
      />
    );
  if (screen === "loading" && !preview) return <CheckoutLoading />;
  if (!preview)
    return (
      <main className="mx-auto min-h-[60vh] max-w-xl px-4 py-16">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-rose-900">
          <AlertCircle className="mx-auto h-9 w-9" />
          <h1 className="mt-4 font-serif text-2xl font-semibold">
            Checkout unavailable
          </h1>
          <p className="mt-2 text-sm leading-6">
            {error || "The server could not prepare this checkout."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to={backPath}
              className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-semibold"
            >
              Go back
            </Link>
            <button
              type="button"
              onClick={() => setReloadKey((value) => value + 1)}
              className="rounded-lg bg-rose-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        </div>
      </main>
    );
  const busy = ["creating", "gateway", "verifying", "loading"].includes(screen);

  return (
    <main className="min-h-screen bg-[#FAF8F5] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link
          to={backPath}
          className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 hover:text-stone-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {type === "design" ? "design" : "folder"}
        </Link>
        {preview.isTestMode && (
          <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <strong>Test mode:</strong> No real money will be transferred.
            </span>
            <span className="w-fit rounded-full bg-amber-200 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
              {preview.paymentEnvironment}
            </span>
          </div>
        )}
        {screen === "paid" ? (
          <PaidCheckout
            type={type}
            id={id}
            preview={preview}
            purchase={purchase}
            displayName={design?.displayName}
          />
        ) : (
          <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(22rem,0.85fr)]">
            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-800">
                    Secure checkout
                  </p>
                  <h1 className="mt-2 font-serif text-3xl font-semibold text-stone-950">
                    Complete your purchase
                  </h1>
                  <p className="mt-2 text-sm text-stone-500">
                    Review the design and confirm your billing details.
                  </p>
                </div>
                <LockKeyhole className="h-6 w-6 text-emerald-700" />
              </div>
              <CheckoutItemDetails preview={preview} design={design} />
              <BillingDetailsForm
                billing={billing}
                errors={billingErrors}
                disabled={busy}
                onChange={updateBilling}
              />
              {screen === "pending" && (
                <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950">
                  <p className="flex items-center gap-2 font-semibold">
                    <Clock3 className="h-4 w-4" />
                    Payment confirmation is pending
                  </p>
                  <p className="mt-1 text-xs leading-5 text-sky-800">
                    Do not pay again yet. Ask the server to check Razorpay for
                    the latest status.
                  </p>
                </div>
              )}
              {error && (
                <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
                  <p className="flex items-center gap-2 font-semibold">
                    <AlertCircle className="h-4 w-4" />
                    Payment was not completed
                  </p>
                  <p className="mt-1 text-xs leading-5">{error}</p>
                </div>
              )}
            </section>
            <aside className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
              <h2 className="font-serif text-2xl font-semibold text-stone-950">
                Order summary
              </h2>
              <div className="mt-5 border-b border-stone-200 pb-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-800">
                  {preview.item.type}
                </p>
                <p className="mt-1 font-serif text-lg font-semibold text-stone-950">
                  {design?.displayName || preview.item.name}
                </p>
                {design?.designFileTypeName && (
                  <p className="mt-1 text-xs text-stone-500">
                    {design.designFileTypeName}
                    {design.designFileExtension
                      ? ` (.${design.designFileExtension.replace(/^\./, "")})`
                      : ""}
                  </p>
                )}
              </div>
              {preview.taxes.enabled && (
                <p className="mt-4 text-[11px] text-stone-500">
                  {preview.taxes.supplyType === "intra_state"
                    ? "Same-state supply: CGST + SGST"
                    : "Interstate supply: IGST"}
                </p>
              )}
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between gap-4 text-stone-600">
                  <dt>
                    {type === "design"
                      ? "Design"
                      : type === "folder"
                        ? "Folder"
                        : "Catalog"}{" "}
                    price
                  </dt>
                  <dd className="font-mono text-stone-900">
                    {money(preview.itemPricePaise, preview.currency)}
                  </dd>
                </div>
                {taxLines.map((line, index) => (
                  <div
                    key={line.type ?? index}
                    className="flex justify-between gap-4 text-stone-600"
                  >
                    <dt>
                      {line.label || line.name || `Tax ${index + 1}`}
                      {typeof line.percent === "number"
                        ? ` (${line.percent}%)`
                        : ""}
                    </dt>
                    <dd className="font-mono text-stone-900">
                      {money(line.amountPaise, preview.currency)}
                    </dd>
                  </div>
                ))}
                {preview.taxes.enabled && taxLines.length === 0 && (
                  <div className="flex justify-between gap-4 text-stone-600">
                    <dt>India GST</dt>
                    <dd className="font-mono text-stone-900">
                      {money(preview.taxes.totalPaise, preview.currency)}
                    </dd>
                  </div>
                )}
                {preview.buyerFee.enabled && (
                  <div className="flex justify-between gap-4 text-stone-600">
                    <dt>Buyer fee</dt>
                    <dd className="font-mono text-stone-900">
                      {money(preview.buyerFee.amountPaise, preview.currency)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 border-t border-stone-200 pt-4 text-lg font-bold text-stone-950">
                  <dt>Total payable</dt>
                  <dd className="font-mono">
                    {money(preview.totalPayablePaise, preview.currency)}
                  </dd>
                </div>
              </dl>
              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={() => void beginPayment()}
                  disabled={busy || screen === "pending"}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-950 px-5 py-4 text-sm font-semibold text-white transition hover:bg-amber-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  {screen === "creating"
                    ? "Creating secure order…"
                    : screen === "gateway"
                      ? "Razorpay is open…"
                      : screen === "verifying"
                        ? "Verifying payment…"
                        : `Pay ${money(preview.totalPayablePaise, preview.currency)}`}
                </button>
                {screen === "pending" && (
                  <button
                    type="button"
                    onClick={() => void reconcile()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-800"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Check payment status
                  </button>
                )}
                {screen === "error" && (
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setScreen("ready");
                    }}
                    className="w-full rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-800"
                  >
                    Try checkout again
                  </button>
                )}
              </div>
              <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-stone-500">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                Secure payment through Razorpay. Card and UPI credentials are
                never stored by DesignHub.
              </p>
              <div className="mt-5 rounded-xl bg-stone-50 p-4 text-xs leading-5 text-stone-600">
                {preview.notice}
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
};

const CheckoutItemDetails: React.FC<{
  preview: CheckoutPreview;
  design: ApiDesign | null;
}> = ({ preview, design }) => {
  const image =
    normalizeAssetUrl(
      design?.images[0]?.thumbnailUri ||
        design?.images[0]?.uri ||
        design?.imageUri,
    ) ?? "";
  const displayName = design?.displayName || preview.item.name;
  const designTypeNames =
    design?.designTypes
      .map((item) => item.typeName || item.customTypeName)
      .filter(Boolean)
      .join(", ") || "";
  const totalStitches =
    design?.designTypes.reduce(
      (total, item) => total + (Number(item.details.stitchCount) || 0),
      0,
    ) ?? 0;
  const firstDetails = design?.designTypes[0]?.details;
  const dimensions =
    firstDetails && (firstDetails.width || firstDetails.height)
      ? [
          firstDetails.width ? `${firstDetails.width} mm W` : "",
          firstDetails.height ? `${firstDetails.height} mm H` : "",
        ]
          .filter(Boolean)
          .join(" × ")
      : design?.size;

  return (
    <section className="mt-7 overflow-hidden rounded-2xl border border-stone-200 bg-stone-50">
      <div className="grid sm:grid-cols-[11rem_1fr]">
        <div className="aspect-[4/3] bg-stone-100 sm:aspect-auto sm:min-h-44">
          {image ? (
            <img
              src={image}
              alt={displayName}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-36 items-center justify-center text-xs text-stone-400">
              No preview image
            </div>
          )}
        </div>
        <div className="p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-800">
            {design?.categoryName || preview.item.type}
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-stone-950">
            {displayName}
          </h2>
          {designTypeNames && (
            <p className="mt-2 text-sm text-stone-600">{designTypeNames}</p>
          )}
          <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-white p-3">
              <span className="block text-stone-400">File format</span>
              <strong className="mt-1 block text-stone-900">
                {design?.designFileTypeName ||
                  design?.designFileExtension?.toUpperCase() ||
                  "Protected file"}
              </strong>
            </div>
            <div className="rounded-lg bg-white p-3">
              <span className="block text-stone-400">Stitches</span>
              <strong className="mt-1 block text-stone-900">
                {totalStitches > 0
                  ? totalStitches.toLocaleString("en-IN")
                  : "See design details"}
              </strong>
            </div>
            {dimensions && (
              <div className="col-span-2 rounded-lg bg-white p-3">
                <span className="block text-stone-400">Dimensions</span>
                <strong className="mt-1 block text-stone-900">
                  {dimensions}
                </strong>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

type BillingFormProps = {
  billing: BuyerBillingDetails;
  errors: Partial<Record<keyof BuyerBillingDetails, string>>;
  disabled: boolean;
  onChange: (updates: Partial<BuyerBillingDetails>) => void;
};

const BillingDetailsForm: React.FC<BillingFormProps> = ({
  billing,
  errors,
  disabled,
  onChange,
}) => {
  const inputClass = (error?: string) =>
    `mt-1.5 w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-stone-900 outline-none transition focus:border-amber-700 ${error ? "border-rose-400" : "border-stone-300"}`;
  const field = (
    label: string,
    key: keyof BuyerBillingDetails,
    required = false,
    options?: { placeholder?: string; maxLength?: number },
  ) => (
    <label className="block text-xs font-semibold text-stone-700">
      {label}
      {required && <span className="text-rose-600"> *</span>}
      <input
        disabled={disabled}
        value={String(billing[key] ?? "")}
        maxLength={options?.maxLength}
        placeholder={options?.placeholder}
        onChange={(event) =>
          onChange({
            [key]:
              key === "gstin"
                ? event.target.value.toUpperCase()
                : event.target.value,
          })
        }
        className={inputClass(errors[key])}
      />
      {errors[key] && (
        <span className="mt-1 block text-[11px] font-normal text-rose-700">
          {errors[key]}
        </span>
      )}
    </label>
  );

  return (
    <section className="mt-6 rounded-2xl border border-stone-200 p-5">
      <div>
        <h2 className="font-serif text-xl font-semibold text-stone-950">
          Billing details
        </h2>
        <p className="mt-1 text-xs leading-5 text-stone-500">
          Used for this purchase and its billing record.
        </p>
      </div>
      <label className="mt-5 block text-xs font-semibold text-stone-700">
        Billing state <span className="text-rose-600">*</span>
        <select
          disabled={disabled}
          value={billing.stateCode}
          onChange={(event) => onChange({ stateCode: event.target.value })}
          className={inputClass(errors.stateCode)}
        >
          <option value="" disabled>
            Select state or union territory
          </option>
          {indiaGstStates.map(([code, name]) => (
            <option key={code} value={code}>
              {name} ({code})
            </option>
          ))}
        </select>
        {errors.stateCode && (
          <span className="mt-1 block text-[11px] font-normal text-rose-700">
            {errors.stateCode}
          </span>
        )}
      </label>
      <label className="mt-5 flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-stone-200 bg-stone-50 p-4">
        <span>
          <span className="block text-sm font-semibold text-stone-900">
            I have a GSTIN
          </span>
          <span className="mt-1 block text-xs leading-5 text-stone-500">
            Add business billing details for this purchase.
          </span>
        </span>
        <input
          type="checkbox"
          disabled={disabled}
          checked={billing.hasGstin}
          onChange={(event) =>
            onChange({
              hasGstin: event.target.checked,
              ...(event.target.checked ? {} : { gstin: "", tradeName: "" }),
            })
          }
          className="mt-1 h-5 w-5 accent-stone-950"
        />
      </label>
      {billing.hasGstin && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {field("GSTIN", "gstin", true, {
            placeholder: "24AAAAA0000A1Z5",
            maxLength: 20,
          })}
          {field("Legal or business name", "legalName", true)}
          {field("Trade name", "tradeName")}
          {field("Billing address", "addressLine1", true)}
          {field("Address line 2", "addressLine2")}
          {field("City", "city", true)}
          {field("PIN code", "postalCode", true, {
            placeholder: "395002",
            maxLength: 6,
          })}
        </div>
      )}
      <label className="mt-5 flex items-center gap-3 text-sm text-stone-700">
        <input
          type="checkbox"
          disabled={disabled}
          checked={billing.saveToProfile}
          onChange={(event) =>
            onChange({ saveToProfile: event.target.checked })
          }
          className="h-4 w-4 accent-stone-950"
        />
        <span>Save these billing details to my profile</span>
      </label>
    </section>
  );
};

const PaidCheckout: React.FC<{
  type: CheckoutItemType;
  id: string;
  preview: CheckoutPreview;
  purchase: PurchaseStatus | null;
  displayName?: string | null;
}> = ({ type, id, preview, purchase, displayName }) => (
  <section className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
    <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
    <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
      Payment confirmed
    </p>
    <h1 className="mt-2 font-serif text-3xl font-semibold text-stone-950">
      Your files are ready
    </h1>
    <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-stone-600">
      {displayName || preview.item.name} is linked to your account. Download
      links are generated securely and expire after a short time.
    </p>
    <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
      <ProtectedDownloadButton
        type={type}
        id={id}
        label={
          type === "design"
            ? "Download stitch file"
            : `Download ${type} archive`
        }
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-950 px-5 py-3 text-sm font-semibold text-white"
      />
      {type === "design" && (
        <Link
          to="/account/purchases"
          className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-800"
        >
          View purchases
        </Link>
      )}
    </div>
    {purchase?.purchaseId && (
      <p className="mt-5 font-mono text-xs text-stone-400">
        Purchase {purchase.purchaseId}
      </p>
    )}
  </section>
);
const CheckoutLoading = () => (
  <main className="mx-auto min-h-[60vh] max-w-4xl px-4 py-12">
    <div className="grid animate-pulse gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="h-96 rounded-2xl border border-stone-200 bg-white" />
      <div className="h-72 rounded-2xl border border-stone-200 bg-white" />
    </div>
  </main>
);
const CheckoutBillingSetup: React.FC<{
  backPath: string;
  billing: BuyerBillingDetails;
  errors: Partial<Record<keyof BuyerBillingDetails, string>>;
  onChange: (updates: Partial<BuyerBillingDetails>) => void;
}> = ({ backPath, billing, errors, onChange }) => (
  <main className="min-h-screen bg-[#FAF8F5] px-4 py-10 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to={backPath}
        className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 hover:text-stone-950"
      >
        <ArrowLeft className="h-4 w-4" />
        Go back
      </Link>
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-800">
            Secure checkout
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-stone-950">
            Complete your purchase
          </h1>
          <BillingDetailsForm
            billing={billing}
            errors={errors}
            disabled={false}
            onChange={onChange}
          />
        </section>
        <aside className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-semibold text-stone-950">
            Order summary
          </h2>
          <div className="mt-6 rounded-xl bg-stone-50 p-4 text-sm leading-6 text-stone-600">
            Select your billing state to calculate the correct CGST + SGST or
            IGST total.
          </div>
        </aside>
      </div>
    </div>
  </main>
);
