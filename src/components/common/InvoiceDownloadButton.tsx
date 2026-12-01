import React, { useState } from 'react';
import { FileDown, LoaderCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { accountApi, getErrorMessage } from '../../lib/api-client';
import type { InvoiceSummary } from '../../types/account';

export const InvoiceDownloadButton: React.FC<{ invoice: InvoiceSummary }> = ({ invoice }) => {
  const { showToast } = useApp();
  const [busy, setBusy] = useState(false);

  const download = async () => {
    if (busy || !invoice.downloadAvailable) return;
    setBusy(true);
    try {
      const response = await accountApi.downloadInvoice(invoice.id);
      const anchor = document.createElement('a');
      anchor.href = response.data.url;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      showToast('Invoice ready', 'Your invoice PDF download has started.', 'success');
    } catch (error) {
      showToast('Invoice unavailable', getErrorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (invoice.status === 'failed') {
    return <span className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"><FileDown className="h-4 w-4" />Invoice unavailable</span>;
  }

  if (!invoice.downloadAvailable) {
    return <span className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800"><LoaderCircle className="h-4 w-4 animate-spin" />Invoice processing</span>;
  }

  return <button type="button" onClick={download} disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-60">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}{busy ? 'Preparing…' : 'Download invoice'}</button>;
};
