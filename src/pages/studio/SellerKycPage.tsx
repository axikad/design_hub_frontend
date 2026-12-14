import React, { useEffect, useState, type ReactNode } from 'react';
import {
  AlertCircle, Check, CheckCircle2, ChevronDown, FileCheck2, Landmark, Loader2, MapPin, ReceiptText,
  ShieldCheck, Trash2, Upload, UserRoundCheck, type LucideIcon,
} from 'lucide-react';
import { StudioNavigation } from '../../components/studio/StudioNavigation';
import { useApp } from '../../context/AppContext';
import { indiaGstStates } from '../../data/indiaGstStates';
import { getErrorMessage, studioApi } from '../../lib/api-client';
import type { SellerKycDocument, SellerKycProfile, SellerKycSectionKey } from '../../types/studio';

type FormState = {
  sellerType: string; legalName: string; businessName: string; pan: string; birthOrIncorporationDate: string;
  taxStateCode: string; gstRegistered: boolean; gstin: string; addressLine1: string; addressLine2: string;
  city: string; postalCode: string; accountHolderName: string; accountNumber: string; confirmAccountNumber: string;
  ifsc: string; bankName: string; upiId: string; agreementAccepted: boolean;
};
type SectionDefinition = { key: SellerKycSectionKey; title: string; description: string; icon: LucideIcon };

const sectionDefinitions: SectionDefinition[] = [
  { key: 'identity', title: 'Identity verification', description: 'Confirm your identity and upload your PAN card.', icon: UserRoundCheck },
  { key: 'address', title: 'Address verification', description: 'Add your registered address and Aadhaar documents.', icon: MapPin },
  { key: 'bank', title: 'Payout bank verification', description: 'Add the account used to receive seller payouts.', icon: Landmark },
  { key: 'gst', title: 'GST registration', description: 'Tell us whether you are GST registered.', icon: ReceiptText },
];
const nextSection: Record<SellerKycSectionKey, SellerKycSectionKey | null> = { identity: 'address', address: 'bank', bank: 'gst', gst: null };
const emptyForm: FormState = {
  sellerType: 'individual', legalName: '', businessName: '', pan: '', birthOrIncorporationDate: '', taxStateCode: '',
  gstRegistered: false, gstin: '', addressLine1: '', addressLine2: '', city: '', postalCode: '', accountHolderName: '',
  accountNumber: '', confirmAccountNumber: '', ifsc: '', bankName: '', upiId: '', agreementAccepted: false,
};
const inputClass = 'mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm outline-none focus:border-amber-700 disabled:bg-stone-100 disabled:text-stone-500';
const labelClass = 'block text-sm font-semibold text-stone-700';
const pretty = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const statusStyle = (status: string) => status === 'approved' ? 'bg-emerald-100 text-emerald-800' : status === 'needs_action' ? 'bg-rose-100 text-rose-800' : status === 'completed' ? 'bg-blue-100 text-blue-800' : status === 'under_review' ? 'bg-amber-100 text-amber-900' : 'bg-stone-100 text-stone-600';
const statusLabel = (status: string) => status === 'needs_action' ? 'Needs correction' : status === 'under_review' ? 'Under review' : pretty(status);

const AccordionSection = ({ definition, status, reviewNote, open, onToggle, children }: {
  definition: SectionDefinition; status: string; reviewNote?: string | null; open: boolean; onToggle: () => void; children: ReactNode;
}) => {
  const Icon = definition.icon;
  return <section className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${open ? 'border-amber-300 ring-1 ring-amber-100' : 'border-stone-200'}`}>
    <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-6 sm:py-5">
      <span className="rounded-xl bg-amber-50 p-2.5 text-amber-800"><Icon className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1"><span className="block font-serif text-lg font-semibold text-stone-950 sm:text-xl">{definition.title}</span><span className="mt-1 hidden text-sm leading-5 text-stone-500 sm:block">{definition.description}</span></span>
      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:px-3 sm:text-xs ${statusStyle(status)}`}>{statusLabel(status)}</span>
      <ChevronDown className={`h-5 w-5 shrink-0 text-stone-400 transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && <>{reviewNote && <div className="border-y border-rose-100 bg-rose-50 px-5 py-3 text-sm text-rose-800 sm:px-6"><strong>Admin note:</strong> {reviewNote}</div>}<div className="border-t border-stone-100 p-5 sm:p-6">{children}</div></>}
  </section>;
};

export const SellerKycPage: React.FC = () => {
  const { showToast } = useApp();
  const [profile, setProfile] = useState<SellerKycProfile | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [activeSection, setActiveSection] = useState<SellerKycSectionKey>('identity');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const approved = profile ? ['verified', 'approved'].includes(profile.status) : false;
  const globallyLocked = profile ? ['submitted', 'under_review', 'verified', 'approved', 'suspended'].includes(profile.status) : false;
  const allSectionsComplete = profile?.sections?.every((section) => section.isComplete || section.status === 'approved') ?? true;
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((current) => ({ ...current, [key]: value }));

  const hydrate = (data: SellerKycProfile) => {
    setProfile(data);
    setForm({
      sellerType: data.sellerType || 'individual', legalName: data.legalName || '', businessName: data.businessName || '', pan: '',
      birthOrIncorporationDate: data.birthOrIncorporationDate || '', taxStateCode: data.taxStateCode || '', gstRegistered: data.gstRegistered,
      gstin: data.gstin || '', addressLine1: data.addressLine1 || '', addressLine2: data.addressLine2 || '', city: data.city || '',
      postalCode: data.postalCode || '', accountHolderName: data.bank.accountHolderName || '', accountNumber: '', confirmAccountNumber: '',
      ifsc: data.bank.ifscMasked || '', bankName: data.bank.bankName || '', upiId: data.bank.upiId || '', agreementAccepted: data.agreementAccepted,
    });
  };
  const load = async () => {
    setLoading(true);
    try { const data = (await studioApi.sellerKyc()).data; hydrate(data); setActiveSection(data.activeSection || 'identity'); }
    catch (error) { showToast('Could not load seller KYC', getErrorMessage(error), 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const sectionState = (key: SellerKycSectionKey) => profile?.sections?.find((section) => section.key === key);
  const sectionStatus = (key: SellerKycSectionKey) => sectionState(key)?.status || (profile?.sectionReviews[key].status === 'approved' ? 'approved' : profile?.sectionReviews[key].status === 'needs_action' ? 'needs_action' : 'incomplete');
  const sectionEditable = (key: SellerKycSectionKey) => sectionState(key)?.isEditable ?? (!globallyLocked && profile?.sectionReviews[key].status !== 'approved');
  const sectionPayload = (key: SellerKycSectionKey): Record<string, unknown> => {
    if (key === 'identity') return { sellerType: form.sellerType, legalName: form.legalName, businessName: form.businessName || null, pan: form.pan || undefined, birthOrIncorporationDate: form.birthOrIncorporationDate };
    if (key === 'address') return { taxStateCode: form.taxStateCode, addressLine1: form.addressLine1, addressLine2: form.addressLine2 || null, city: form.city, postalCode: form.postalCode };
    if (key === 'bank') return { accountHolderName: form.accountHolderName, accountNumber: form.accountNumber || undefined, confirmAccountNumber: form.accountNumber ? form.confirmAccountNumber : undefined, ifsc: form.ifsc || undefined, bankName: form.bankName || null, upiId: form.upiId || null };
    return { gstRegistered: form.gstRegistered, gstin: form.gstRegistered ? form.gstin : null, agreementAccepted: form.agreementAccepted };
  };
  const saveSection = async (key: SellerKycSectionKey) => {
    setSaving(true);
    try {
      const data = (await studioApi.updateSellerKycSection(key, sectionPayload(key))).data;
      hydrate(data);
      const next = data.nextSection ?? nextSection[key];
      if (next) setActiveSection(next);
      showToast(`${sectionDefinitions.find((item) => item.key === key)?.title} saved`, next ? 'Continue with the next section.' : 'All KYC sections are ready to submit.', 'success');
    } catch (error) { showToast('Could not save this section', getErrorMessage(error), 'error'); }
    finally { setSaving(false); }
  };
  const upload = async (type: string, file?: File) => {
    if (!file) return;
    setSaving(true);
    try {
      const document = (await studioApi.uploadSellerKycDocument(type, file)).data;
      setProfile((current) => current ? { ...current, status: 'draft', documents: [...current.documents.filter((item) => item.type !== type), document], sections: current.sections?.map((section) => ({ ...section, documents: section.documents.map((requirement) => requirement.type === type ? { ...requirement, document } : requirement) })) } : current);
      showToast('Document uploaded', 'The document is ready for review.', 'success');
    } catch (error) { showToast('Upload failed', getErrorMessage(error), 'error'); }
    finally { setSaving(false); }
  };
  const remove = async (document: SellerKycDocument) => {
    setSaving(true);
    try {
      await studioApi.deleteSellerKycDocument(document.id);
      setProfile((current) => current ? { ...current, status: 'draft', documents: current.documents.filter((item) => item.id !== document.id), sections: current.sections?.map((section) => ({ ...section, documents: section.documents.map((requirement) => requirement.document?.id === document.id ? { ...requirement, document: null } : requirement) })) } : current);
    } catch (error) { showToast('Could not remove document', getErrorMessage(error), 'error'); }
    finally { setSaving(false); }
  };
  const submit = async () => {
    setSaving(true);
    try { hydrate((await studioApi.submitSellerKyc()).data); showToast('KYC submitted', 'Your information is now waiting for admin review.', 'success'); }
    catch (error) { showToast('KYC is incomplete', getErrorMessage(error), 'error'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="min-h-screen bg-[#FAF8F5]"><StudioNavigation /><main className="flex min-h-72 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-amber-800" /></main></div>;
  if (!profile) return null;

  return <div className="min-h-screen bg-[#FAF8F5]"><StudioNavigation /><main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-800">Seller verification</p><h1 className="mt-2 font-serif text-3xl font-semibold text-stone-950">{approved ? 'Your approved KYC' : 'Complete your KYC'}</h1><p className="mt-2 max-w-2xl text-sm text-stone-600">{approved ? 'Your approved information is locked. Contact support if any detail needs to be changed.' : 'Complete each section and upload its supporting document. GST registration is optional.'}</p></div><span className={`inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${approved ? 'bg-emerald-100 text-emerald-800' : profile.status === 'under_review' ? 'bg-amber-100 text-amber-900' : 'bg-stone-200 text-stone-700'}`}>{approved ? <CheckCircle2 className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}{pretty(profile.status)}</span></div>
    {profile.reviewNote && <div className="mb-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /><div><strong>Review note</strong><p className="mt-1">{profile.reviewNote}</p></div></div>}

    <div className="space-y-4">
      {sectionDefinitions.map((definition) => {
        const editable = sectionEditable(definition.key);
        const actions = editable ? <div className="mt-6 flex justify-end"><button type="button" onClick={() => void saveSection(definition.key)} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-stone-950 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-900 disabled:opacity-50">{saving && activeSection === definition.key ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{nextSection[definition.key] ? 'Save & continue' : 'Save section'}</button></div> : null;
        return <AccordionSection key={definition.key} definition={definition} status={sectionStatus(definition.key)} reviewNote={sectionState(definition.key)?.reviewNote || profile.sectionReviews[definition.key].note} open={activeSection === definition.key} onToggle={() => setActiveSection(definition.key)}>
          {definition.key === 'identity' && <><div className="grid gap-5 md:grid-cols-2"><label className={labelClass}>Seller type<select disabled={!editable} value={form.sellerType} onChange={(event) => set('sellerType', event.target.value)} className={inputClass}>{['individual', 'sole_proprietor', 'partnership', 'llp', 'company', 'other'].map((value) => <option key={value} value={value}>{pretty(value)}</option>)}</select></label><label className={labelClass}>Legal name *<input disabled={!editable} value={form.legalName} onChange={(event) => set('legalName', event.target.value)} className={inputClass} /></label><label className={labelClass}>Business name<input disabled={!editable} value={form.businessName} onChange={(event) => set('businessName', event.target.value)} className={inputClass} /></label><label className={labelClass}>PAN *<input disabled={!editable} value={form.pan} onChange={(event) => set('pan', event.target.value.toUpperCase())} placeholder={profile.panMasked || 'Enter PAN'} className={`${inputClass} font-mono uppercase`} />{profile.panMasked && <span className="mt-1 block text-xs font-normal text-stone-500">Saved as {profile.panMasked}. Leave blank to keep it.</span>}</label><label className={labelClass}>Date of birth / incorporation *<input disabled={!editable} type="date" value={form.birthOrIncorporationDate} onChange={(event) => set('birthOrIncorporationDate', event.target.value)} className={inputClass} /></label></div><DocumentUpload label="PAN card *" description="Upload a clear PAN card image or PDF." type="pan_card" documents={profile.documents} disabled={!editable || saving} onUpload={upload} onRemove={remove} />{actions}</>}
          {definition.key === 'address' && <><div className="grid gap-5 md:grid-cols-2"><label className={labelClass}>Address line 1 *<input disabled={!editable} value={form.addressLine1} onChange={(event) => set('addressLine1', event.target.value)} className={inputClass} /></label><label className={labelClass}>Address line 2<input disabled={!editable} value={form.addressLine2} onChange={(event) => set('addressLine2', event.target.value)} className={inputClass} /></label><label className={labelClass}>City *<input disabled={!editable} value={form.city} onChange={(event) => set('city', event.target.value)} className={inputClass} /></label><label className={labelClass}>State or union territory *<select disabled={!editable} value={form.taxStateCode} onChange={(event) => set('taxStateCode', event.target.value)} className={inputClass}><option value="">Select state</option>{indiaGstStates.map(([code, name]) => <option key={code} value={code}>{name} ({code})</option>)}</select></label><label className={labelClass}>PIN code *<input disabled={!editable} value={form.postalCode} onChange={(event) => set('postalCode', event.target.value.replace(/\D/g, '').slice(0, 6))} className={inputClass} /></label></div><div className="grid gap-x-4 md:grid-cols-2"><DocumentUpload label="Aadhaar front *" description="Upload a clear front image. A masked copy is recommended." type="aadhaar_front" documents={profile.documents} disabled={!editable || saving} onUpload={upload} onRemove={remove} /><DocumentUpload label="Aadhaar back *" description="Upload the back image showing the address." type="aadhaar_back" documents={profile.documents} disabled={!editable || saving} onUpload={upload} onRemove={remove} /></div>{actions}</>}
          {definition.key === 'bank' && <><div className="grid gap-5 md:grid-cols-2"><label className={labelClass}>Account holder name *<input disabled={!editable} value={form.accountHolderName} onChange={(event) => set('accountHolderName', event.target.value)} className={inputClass} /></label><label className={labelClass}>Bank name<input disabled={!editable} value={form.bankName} onChange={(event) => set('bankName', event.target.value)} className={inputClass} /></label><label className={labelClass}>Account number *<input disabled={!editable} value={form.accountNumber} onChange={(event) => { const value = event.target.value.replace(/\D/g, '').slice(0, 20); set('accountNumber', value); if (!value) set('confirmAccountNumber', ''); }} placeholder={profile.bank.accountNumberMasked || ''} className={`${inputClass} font-mono`} />{profile.bank.accountNumberMasked && <span className="mt-1 block text-xs font-normal text-stone-500">Saved as {profile.bank.accountNumberMasked}. Leave blank to keep it.</span>}</label><label className={labelClass}>Confirm account number {form.accountNumber ? '*' : ''}<input disabled={!editable || !form.accountNumber} value={form.confirmAccountNumber} onChange={(event) => set('confirmAccountNumber', event.target.value.replace(/\D/g, '').slice(0, 20))} className={`${inputClass} font-mono`} /></label><label className={labelClass}>IFSC *<input disabled={!editable} value={form.ifsc} onChange={(event) => set('ifsc', event.target.value.toUpperCase())} maxLength={11} className={`${inputClass} font-mono uppercase`} /></label><label className={labelClass}>UPI ID <span className="font-normal text-stone-500">(optional)</span><input disabled={!editable} value={form.upiId} onChange={(event) => set('upiId', event.target.value.trim())} placeholder="name@bank" className={inputClass} /></label></div><DocumentUpload label="Bank proof *" description="Upload the passbook front page or a cancelled cheque showing the account details." type="bank_proof" documents={profile.documents} disabled={!editable || saving} onUpload={upload} onRemove={remove} />{actions}</>}
          {definition.key === 'gst' && <><div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="GST registration"><button type="button" role="radio" aria-checked={!form.gstRegistered} disabled={!editable} onClick={() => set('gstRegistered', false)} className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${!form.gstRegistered ? 'border-amber-700 bg-amber-50 ring-2 ring-amber-700/10' : 'border-stone-200 hover:border-stone-300'} disabled:cursor-not-allowed disabled:opacity-60`}><span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${!form.gstRegistered ? 'border-amber-800 bg-amber-800 text-white' : 'border-stone-300'}`}>{!form.gstRegistered && <Check className="h-3 w-3" />}</span><span><strong className="block text-sm text-stone-950">I do not have a GSTIN</strong><span className="mt-1 block text-xs leading-5 text-stone-500">Continue without GST details.</span></span></button><button type="button" role="radio" aria-checked={form.gstRegistered} disabled={!editable} onClick={() => set('gstRegistered', true)} className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${form.gstRegistered ? 'border-amber-700 bg-amber-50 ring-2 ring-amber-700/10' : 'border-stone-200 hover:border-stone-300'} disabled:cursor-not-allowed disabled:opacity-60`}><span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${form.gstRegistered ? 'border-amber-800 bg-amber-800 text-white' : 'border-stone-300'}`}>{form.gstRegistered && <Check className="h-3 w-3" />}</span><span><strong className="block text-sm text-stone-950">I am GST registered</strong><span className="mt-1 block text-xs leading-5 text-stone-500">Add your GSTIN and certificate.</span></span></button></div>{form.gstRegistered ? <><label className={`${labelClass} mt-5 max-w-md`}>GSTIN *<input disabled={!editable} value={form.gstin} onChange={(event) => set('gstin', event.target.value.toUpperCase())} placeholder="Enter GSTIN" className={`${inputClass} font-mono uppercase`} /></label><DocumentUpload label="GST certificate *" description="Upload the GST registration certificate." type="gst_certificate" documents={profile.documents} disabled={!editable || saving} onUpload={upload} onRemove={remove} /></> : <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">You can complete KYC without GST details.</div>}{editable && <label className="mt-6 flex items-start gap-3 rounded-xl border border-stone-200 p-4 text-sm text-stone-700"><input type="checkbox" checked={form.agreementAccepted} onChange={(event) => set('agreementAccepted', event.target.checked)} className="mt-1 h-4 w-4" /><span><strong className="block text-stone-950">Seller declaration *</strong>I confirm these details and documents belong to me or my business and may be reviewed for marketplace onboarding.</span></label>}{actions}</>}
        </AccordionSection>;
      })}
    </div>

    {!globallyLocked && <div className="mt-6 flex flex-col items-end gap-2 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:justify-between"><p className="text-sm text-stone-500">{allSectionsComplete ? 'All sections are complete. Your KYC is ready to submit.' : 'Complete and save all four sections before submitting.'}</p><button type="button" onClick={() => void submit()} disabled={saving || !allSectionsComplete} className="w-full rounded-xl bg-amber-800 px-6 py-3 text-sm font-semibold text-white hover:bg-amber-900 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">{saving ? 'Please wait…' : 'Submit KYC for review'}</button></div>}
    {globallyLocked && <div className={`mt-6 rounded-2xl border p-4 text-sm ${approved ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-950'}`}><strong>{approved ? 'KYC approved' : 'Review in progress'}</strong><p className="mt-1">{approved ? 'Verified sections are locked. Contact support if you need to request a change.' : 'Your submitted details are locked while the admin team reviews them.'}</p></div>}
  </main></div>;
};

const DocumentUpload = ({ label, description, type, documents, disabled, onUpload, onRemove }: {
  label: string; description: string; type: string; documents: SellerKycDocument[]; disabled: boolean;
  onUpload: (type: string, file?: File) => void; onRemove: (document: SellerKycDocument) => void;
}) => {
  const document = documents.find((item) => item.type === type);
  return <div className="mt-6 border-t border-stone-100 pt-5"><div className="grid gap-4 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(240px,0.8fr)] sm:items-center"><div><p className="text-sm font-semibold text-stone-900">{label}</p><p className="mt-1 text-xs leading-5 text-stone-500">{description}</p><p className="mt-1 text-[11px] text-stone-400">PDF, JPG or PNG up to 5 MB. Stored privately.</p></div>{document ? <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-white p-3"><FileCheck2 className="h-5 w-5 shrink-0 text-emerald-700" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-stone-900">{document.name}</p><p className="text-[11px] text-stone-500">{(document.sizeBytes / 1024).toFixed(0)} KB · {pretty(document.status)}</p></div>{!disabled && <button type="button" onClick={() => onRemove(document)} className="rounded-lg p-2 text-rose-700 hover:bg-rose-50" aria-label={`Remove ${label}`}><Trash2 className="h-4 w-4" /></button>}</div> : <label className={`flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-stone-300 bg-white px-3 py-3 text-xs font-semibold ${disabled ? 'cursor-not-allowed opacity-50' : 'hover:border-amber-700 hover:text-amber-900'}`}><Upload className="h-4 w-4" /> Select document<input disabled={disabled} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(event) => { void onUpload(type, event.target.files?.[0]); event.currentTarget.value = ''; }} /></label>}</div></div>;
};
