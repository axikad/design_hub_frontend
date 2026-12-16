import React, { useEffect, useState } from 'react';
import { Building2, Clock3, Mail, MapPin, MessageCircle, Phone, RefreshCw } from 'lucide-react';
import { marketplaceApi } from '../lib/api-client';
import type { ContactUsData } from '../types/marketplace';

const actionClass = 'group flex min-h-36 flex-col rounded-2xl border border-stone-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700';

export const ContactPage: React.FC = () => {
  const [contact, setContact] = useState<ContactUsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    marketplaceApi.contactUs(controller.signal)
      .then((response) => setContact(response.data))
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') return;
        setError(reason instanceof Error ? reason.message : 'Unable to load contact information.');
      })
      .finally(() => setLoading(false));
    return controller;
  };

  useEffect(() => {
    const controller = load();
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <main className="min-h-[70vh] bg-[#FAF8F5] py-14">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="h-3 w-28 animate-pulse rounded bg-stone-200" />
          <div className="mt-4 h-12 max-w-lg animate-pulse rounded-xl bg-stone-200" />
          <div className="mt-5 h-6 max-w-2xl animate-pulse rounded bg-stone-200" />
          <div className="mt-10 grid gap-5 sm:grid-cols-2"><div className="h-40 animate-pulse rounded-2xl bg-stone-200" /><div className="h-40 animate-pulse rounded-2xl bg-stone-200" /></div>
        </div>
      </main>
    );
  }

  if (error || !contact) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#FAF8F5] px-4">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center">
          <h1 className="font-serif text-2xl font-semibold text-stone-950">Contact information is unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-stone-500">{error || 'Please try again shortly.'}</p>
          <button type="button" onClick={load} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-stone-950 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-900"><RefreshCw className="h-4 w-4" />Try again</button>
        </div>
      </main>
    );
  }

  if (!contact.enabled) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#FAF8F5] px-4 text-center">
        <div className="max-w-lg"><MessageCircle className="mx-auto h-10 w-10 text-amber-800" /><h1 className="mt-5 font-serif text-4xl font-semibold text-stone-950">Contact support is currently unavailable</h1><p className="mt-3 text-sm leading-6 text-stone-500">Please check again later.</p></div>
      </main>
    );
  }

  const hasActions = contact.email.enabled || contact.phone.enabled || contact.whatsapp.enabled || contact.map.enabled;

  return (
    <main className="min-h-[70vh] bg-[#FAF8F5] py-14 sm:py-18">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-800">Support</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold text-stone-950 sm:text-5xl">{contact.heading}</h1>
        <p className="mt-5 max-w-3xl text-base leading-7 text-stone-600">{contact.description}</p>

        {hasActions ? <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {contact.email.enabled && contact.email.actionUrl && <ActionCard href={contact.email.actionUrl} icon={<Mail />} title="Email support" value={contact.email.value} />}
          {contact.phone.enabled && contact.phone.actionUrl && <ActionCard href={contact.phone.actionUrl} icon={<Phone />} title="Call support" value={contact.phone.value} />}
          {contact.whatsapp.enabled && contact.whatsapp.actionUrl && <ActionCard href={contact.whatsapp.actionUrl} icon={<MessageCircle />} title="WhatsApp" value={contact.whatsapp.value} external />}
          {contact.map.enabled && contact.map.actionUrl && <ActionCard href={contact.map.actionUrl} icon={<MapPin />} title="Open location" value="View in Google Maps" external />}
        </div> : <div className="mt-10 rounded-2xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">No direct contact channel is currently enabled.</div>}

        {(contact.address.enabled || contact.businessHours) && <section className="mt-8 grid gap-5 rounded-2xl border border-stone-200 bg-white p-6 sm:grid-cols-2">
          {contact.address.enabled && contact.address.value && <div className="flex gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800"><Building2 className="h-5 w-5" /></span><div><h2 className="font-semibold text-stone-950">Office address</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-stone-600">{contact.address.value}</p></div></div>}
          {contact.businessHours && <div className="flex gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800"><Clock3 className="h-5 w-5" /></span><div><h2 className="font-semibold text-stone-950">Business hours</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-stone-600">{contact.businessHours}</p></div></div>}
        </section>}
      </div>
    </main>
  );
};

const ActionCard: React.FC<{ href: string; icon: React.ReactNode; title: string; value: string | null; external?: boolean }> = ({ href, icon, title, value, external = false }) => (
  <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined} className={actionClass}>
    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-800 transition group-hover:bg-amber-100">{React.cloneElement(icon as React.ReactElement<{ className?: string }>, { className: 'h-5 w-5' })}</span>
    <h2 className="mt-5 font-serif text-xl font-semibold text-stone-950">{title}</h2>
    <p className="mt-2 break-words text-sm leading-6 text-stone-500">{value}</p>
  </a>
);
