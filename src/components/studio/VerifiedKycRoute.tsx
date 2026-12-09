import React, { useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
import { KycRequiredDialog } from './KycRequiredDialog';
import { useKycCreationGate } from '../../hooks/useKycCreationGate';

export const VerifiedKycRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { verified, dialogOpen, closeDialog, openDialog } = useKycCreationGate();

  useEffect(() => {
    if (verified === false) openDialog();
  }, [openDialog, verified]);

  if (verified === null) {
    return <div className="flex min-h-[50vh] items-center justify-center text-sm text-stone-500"><span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-stone-300 border-t-amber-800" />Checking seller verification…</div>;
  }

  if (!verified) {
    return (
      <>
        <div className="mx-auto flex min-h-[55vh] max-w-xl items-center px-4 py-16">
          <div className="w-full rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-amber-800" />
            <h1 className="mt-4 font-serif text-2xl font-semibold text-stone-950">KYC verification required</h1>
            <p className="mt-2 text-sm leading-6 text-stone-600">Complete your KYC before creating marketplace listings.</p>
            <button type="button" onClick={openDialog} className="mt-5 rounded-xl bg-stone-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-900">View next step</button>
          </div>
        </div>
        <KycRequiredDialog open={dialogOpen} onClose={closeDialog} />
      </>
    );
  }

  return <>{children}</>;
};
