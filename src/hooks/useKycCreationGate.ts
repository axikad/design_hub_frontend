import { useCallback, useEffect, useState } from 'react';
import { studioApi } from '../lib/api-client';

export const useKycCreationGate = () => {
  const [verified, setVerified] = useState<boolean | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    studioApi.sellerKyc(controller.signal)
      .then((response) => setVerified(response.data.status === 'verified'))
      .catch(() => {
        if (!controller.signal.aborted) setVerified(false);
      });
    return () => controller.abort();
  }, []);

  const requireVerifiedKyc = useCallback((action: () => void) => {
    if (verified === true) action();
    else setDialogOpen(true);
  }, [verified]);

  return {
    verified,
    dialogOpen,
    closeDialog: useCallback(() => setDialogOpen(false), []),
    openDialog: useCallback(() => setDialogOpen(true), []),
    requireVerifiedKyc,
  };
};
