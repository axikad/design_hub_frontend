import React, { useState } from 'react';
import { ChevronDown, FileText, HelpCircle, Mail, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

const PageShell: React.FC<{ eyebrow: string; title: string; intro: string; children: React.ReactNode }> = ({ eyebrow, title, intro, children }) => (
  <main className="min-h-[70vh] bg-[#FAF8F5] py-14 sm:py-18">
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-800">{eyebrow}</p>
      <h1 className="mt-3 font-serif text-4xl font-semibold text-stone-950 sm:text-5xl">{title}</h1>
      <p className="mt-5 max-w-3xl text-base leading-7 text-stone-600">{intro}</p>
      <div className="mt-10">{children}</div>
    </div>
  </main>
);

const LAST_UPDATED = '12 December 2026';

const PolicyMeta = () => (
  <div className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-white p-4 text-sm leading-6 text-stone-600 sm:flex-row sm:items-center sm:justify-between">
    <span><strong className="text-stone-900">Last updated:</strong> {LAST_UPDATED}</span>
    <span>These policies apply to Textile Design Hub’s website and marketplace services.</span>
  </div>
);

export const AboutPage: React.FC = () => (
  <PageShell eyebrow="About us" title="A marketplace built for textile design files." intro="Textile Design Hub helps textile creators organise, present and sell machine-ready design files while giving buyers a clear way to discover and purchase the right design.">
    <div className="grid gap-4 sm:grid-cols-3">
      {[['For buyers', 'Browse by machine, category and design type, review available specifications, and receive protected downloads after confirmed payment.'], ['For creators', 'Manage designs, folders, catalogs, seller verification, earnings and payout activity from one creator workspace.'], ['For trust', 'Listings, payments, download permission, KYC reviews and seller balances are checked by the server rather than trusted to the browser.']].map(([title, copy]) => <article key={title} className="rounded-2xl border border-stone-200 bg-white p-5"><h2 className="font-serif text-xl font-semibold text-stone-950">{title}</h2><p className="mt-2 text-sm leading-6 text-stone-500">{copy}</p></article>)}
    </div>
    <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-6"><h2 className="font-serif text-2xl font-semibold text-stone-950">What we provide</h2><p className="mt-3 text-sm leading-7 text-stone-600">Textile Design Hub provides marketplace technology that connects independent sellers and buyers of digital textile design files. Sellers remain responsible for their listings, ownership rights and file accuracy. We support marketplace discovery, checkout, protected delivery, records and seller settlement workflows.</p><Link to="/contact" className="mt-5 inline-flex rounded-xl bg-stone-950 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-900">Contact support</Link></section>
  </PageShell>
);

type PolicySection = { heading: string; paragraphs: string[] };

const PolicyPage: React.FC<{ title: string; intro: string; sections: PolicySection[] }> = ({ title, intro, sections }) => (
  <PageShell eyebrow="Policy" title={title} intro={intro}>
    <PolicyMeta />
    <div className="mt-6 space-y-4">{sections.map(({ heading, paragraphs }) => <section key={heading} className="rounded-2xl border border-stone-200 bg-white p-6"><h2 className="font-serif text-xl font-semibold text-stone-950">{heading}</h2><div className="mt-3 space-y-3">{paragraphs.map((copy) => <p key={copy} className="text-sm leading-7 text-stone-600">{copy}</p>)}</div></section>)}</div>
    <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">Nothing in these policies limits rights that cannot legally be excluded. For questions or a policy request, use the <Link to="/contact" className="font-semibold underline">contact page</Link>.</div>
  </PageShell>
);

export const TermsPage: React.FC = () => <PolicyPage title="Terms and conditions" intro="These terms govern access to Textile Design Hub, buyer purchases, creator listings and use of digital design files." sections={[
  { heading: 'Accounts and eligibility', paragraphs: ['You must provide accurate information, protect your login credentials and use only accounts you are authorised to control. You are responsible for activity performed through your account until you report unauthorised access.', 'Seller tools may require identity, address, bank and tax verification. We may restrict publishing, payouts or account access while required information is incomplete, under review or reasonably suspected to be inaccurate.'] },
  { heading: 'Marketplace role', paragraphs: ['Textile Design Hub operates a digital marketplace and supporting technology. Unless a listing clearly states otherwise, the creator is responsible for the design, its description, compatibility, ownership and the licence offered to the buyer.', 'We may review, suspend or remove listings or accounts to protect users, comply with law, investigate complaints or enforce these terms.'] },
  { heading: 'Creator responsibilities', paragraphs: ['Creators may upload only content they own or are authorised to sell. Listings must accurately describe file formats, machine compatibility, dimensions, stitch information, included files and permitted use.', 'Creators must not upload unlawful, infringing, deceptive, malicious or unsafe content. A creator remains responsible for applicable registrations, taxes and information supplied for invoices and payouts.'] },
  { heading: 'Purchases and digital licence', paragraphs: ['A purchase is confirmed only after the server records successful payment. The buyer receives a limited, non-transferable right to download and use the purchased files according to the listing and any licence shown with it. Ownership of the underlying intellectual property does not transfer unless expressly stated.', 'Buyers must review listing details before payment. Purchased files may not be resold, redistributed, shared publicly, used to create a competing digital-file listing or accessed through another person’s account unless the applicable licence expressly permits it.'] },
  { heading: 'Prices, taxes and payouts', paragraphs: ['The checkout page displays the payable amount and applicable tax breakdown before payment. Payment processing may be handled by an authorised payment provider. Seller earnings, platform fees, referral rewards, taxes and payout status are determined by server records and the settings applicable when the transaction occurs.', 'Payouts may be held, reversed or delayed for verification, refunds, disputes, legal requirements, suspected fraud or incorrect payout details.'] },
  { heading: 'Prohibited conduct', paragraphs: ['You must not bypass protected downloads, scrape private data, probe security controls, upload malware, manipulate transactions or reviews, impersonate another person, misuse referral features, or interfere with the platform or another user’s access.'] },
  { heading: 'Availability and liability', paragraphs: ['We work to keep the service available but do not guarantee uninterrupted access or that every third-party file will work with every machine or workflow. To the extent permitted by law, liability is limited to direct loss arising from the affected transaction and excludes indirect or consequential loss.', 'These terms are governed by applicable laws of India. Disputes are subject to the jurisdiction of the competent courts in India, without limiting any consumer forum or statutory remedy available to you.'] },
  { heading: 'Changes and termination', paragraphs: ['We may update these terms for operational, legal or security reasons. The updated date will appear on this page. You may stop using the service at any time, but transaction, tax, dispute and compliance records may be retained as required.'] },
]} />;

export const PrivacyPage: React.FC = () => <PolicyPage title="Privacy policy" intro="This policy explains what personal data Textile Design Hub processes, why it is used and the choices available to you." sections={[
  { heading: 'Data we collect', paragraphs: ['We may collect account and contact information, profile details, authentication and device records, Firebase notification tokens, seller KYC documents, PAN, Aadhaar proofs, bank and UPI details, GST and billing information, uploaded marketplace content, purchase and payout records, support messages and security logs.', 'Payment providers process payment credentials under their own terms. We do not need to store full card or UPI payment credentials in the public website.'] },
  { heading: 'How we use data', paragraphs: ['We use data to create and secure accounts, verify sellers, operate listings and search, process purchases, issue invoices, provide protected downloads, calculate seller balances and referral rewards, administer payouts, send service notifications, prevent abuse and meet legal, tax and accounting obligations.'] },
  { heading: 'Sharing and service providers', paragraphs: ['We share data only as reasonably necessary with payment, cloud hosting, storage, notification, analytics, verification and support providers; with transaction participants where required to complete a purchase or invoice; and with regulators, law enforcement or professional advisers where legally required.', 'We do not sell personal data. Service providers are expected to use information only for the services they provide to us.'] },
  { heading: 'KYC and sensitive records', paragraphs: ['KYC documents and payout values are private records. Access is limited to authorised review and operational purposes. Sensitive stored values are protected using access controls and encryption where supported by the service design.', 'Never send passwords, OTPs, complete payment credentials or unnecessary identity documents through ordinary support messages.'] },
  { heading: 'Retention', paragraphs: ['We retain information only for as long as needed for the purposes described here, including account operation, downloads, fraud prevention, disputes, tax, accounting and other legal requirements. When retention is no longer required, records are deleted, anonymised or securely isolated according to operational capability.'] },
  { heading: 'Your choices and requests', paragraphs: ['You may review and update available profile details through your account. Verified KYC or financial details may be locked and require an authenticated change request. You may contact us to request access, correction or deletion, subject to identity verification and records we must retain by law.', 'You can control browser storage, notification permission and device sessions through your device or account settings where available.'] },
  { heading: 'Security, children and changes', paragraphs: ['No online system is completely risk-free. We use reasonable technical and organisational safeguards and may invalidate sessions or restrict access when security requires it.', 'The marketplace is not directed to children and users must be legally capable of entering a transaction. We may update this policy and will show the revised date on this page.'] },
]} />;

export const RefundPage: React.FC = () => <PolicyPage title="Refund policy" intro="Digital design files are delivered electronically, so refund eligibility depends on the payment and file-delivery issue rather than a physical return." sections={[
  { heading: 'When a refund may be considered', paragraphs: ['You may request review when payment was charged more than once, payment succeeded but download access was not provided, the delivered files are materially different from the listing, or the files are corrupt and the seller or platform cannot provide a working replacement.', 'A refund may also be provided where required by applicable law or expressly approved after investigation.'] },
  { heading: 'When a refund is normally unavailable', paragraphs: ['A refund is normally unavailable for a change of mind after access or download, failure to review clearly displayed compatibility or file-format information, inability caused by unsupported buyer software or equipment, accidental purchase using the buyer’s account, or misuse of the purchased file.', 'This does not remove rights available when a digital product is not as advertised, is defective, or is not delivered as agreed.'] },
  { heading: 'How to request review', paragraphs: ['Contact support as soon as reasonably possible and provide the purchase ID, payment reference, affected design, a clear description of the issue and relevant screenshots or error details. Do not attach or publicly share the protected design file unless support securely requests it.', 'We may ask the seller to provide a replacement or technical clarification before deciding the request.'] },
  { heading: 'Refund processing', paragraphs: ['Approved refunds are returned through the original payment method where supported. Bank or payment-provider processing times are outside our direct control. Any related seller earning, platform fee, tax entry or referral reward may be reversed or adjusted in the marketplace ledger.'] },
]} />;

export const CancellationPage: React.FC = () => <PolicyPage title="Cancellation policy" intro="This policy explains when a digital design order or seller withdrawal request can be cancelled." sections={[
  { heading: 'Before payment', paragraphs: ['You may leave checkout or decline payment before the payment is completed. An unpaid or expired payment attempt does not create download rights and may be closed automatically.'] },
  { heading: 'After successful payment', paragraphs: ['Digital orders are prepared for immediate access after confirmed payment and therefore cannot normally be cancelled once the order is paid or download access is granted. If there is a delivery, duplicate-charge or file problem, use the Refund Policy instead.'] },
  { heading: 'Seller withdrawal requests', paragraphs: ['A seller may cancel a manual withdrawal only while the account interface marks it as cancellable. After processing or payout begins, cancellation may no longer be possible. Reserved funds return to the appropriate available balance only after the server confirms cancellation.'] },
  { heading: 'Failed or reversed payments', paragraphs: ['A failed, abandoned or reversed payment does not provide a right to download. If money is debited but the order is not confirmed, contact support with the payment reference so the transaction can be reconciled.'] },
]} />;

const faqItems: Array<[string, string]> = [
  ['Can I browse without signing in?', 'Yes. Public catalog, design and folder browsing is planned for guests. Protected actions require an account.'],
  ['How are filters selected?', 'Browse filters use the active machine, category and design-type catalog maintained by the platform.'],
  ['When can I download a purchased file?', 'Download access is based on server-confirmed ownership or payment status.'],
  ['How are seller balances calculated?', 'Balances, commission, settlement dates and withdrawal eligibility are returned by the backend and are not calculated in the browser.'],
];

export const HelpCenterPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(0);
  const visible = faqItems.filter(([question, answer]) => `${question} ${answer}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <PageShell eyebrow="Support" title="Help centre" intro="Find quick answers about browsing, purchases, downloads and seller activity.">
      <label className="relative block"><span className="sr-only">Search help topics</span><Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search help topics" className="w-full rounded-xl border border-stone-300 bg-white py-3 pl-12 pr-4 text-sm outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-700/20" /></label>
      <div className="mt-6 space-y-3">{visible.map(([question, answer], index) => <section key={question} className="overflow-hidden rounded-xl border border-stone-200 bg-white"><button type="button" onClick={() => setOpen(open === index ? null : index)} className="flex w-full items-center justify-between gap-4 p-5 text-left font-semibold text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-700" aria-expanded={open === index}>{question}<ChevronDown className={`h-4 w-4 shrink-0 transition ${open === index ? 'rotate-180' : ''}`} /></button>{open === index && <p className="border-t border-stone-100 px-5 py-4 text-sm leading-6 text-stone-600">{answer}</p>}</section>)}</div>
      {visible.length === 0 && <div className="mt-6 rounded-xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500">No matching help topic.</div>}
    </PageShell>
  );
};

export const ContactPage: React.FC = () => (
  <PageShell eyebrow="Support" title="Contact support" intro="The final contact channel and service hours will be configured before production launch.">
    <div className="grid gap-5 sm:grid-cols-2">
      <article className="rounded-2xl border border-stone-200 bg-white p-6"><Mail className="h-6 w-6 text-amber-800" /><h2 className="mt-4 font-serif text-xl font-semibold">Email support</h2><p className="mt-2 text-sm leading-6 text-stone-500">A support address will be shown here when the support workflow is enabled.</p></article>
      <article className="rounded-2xl border border-stone-200 bg-white p-6"><FileText className="h-6 w-6 text-amber-800" /><h2 className="mt-4 font-serif text-xl font-semibold">Order help</h2><p className="mt-2 text-sm leading-6 text-stone-500">Keep your purchase or payment identifier ready when reporting a checkout or download issue.</p></article>
    </div>
  </PageShell>
);

export const NotFoundPage: React.FC = () => (
  <main className="flex min-h-[65vh] items-center justify-center bg-[#FAF8F5] px-4 text-center">
    <div><HelpCircle className="mx-auto h-10 w-10 text-amber-800" /><p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-amber-800">404</p><h1 className="mt-2 font-serif text-4xl font-semibold text-stone-950">Page not found</h1><p className="mt-3 text-sm text-stone-500">The page may have moved or the address may be incorrect.</p><Link to="/" className="mt-6 inline-flex rounded-xl bg-stone-950 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-900">Back to home</Link></div>
  </main>
);
