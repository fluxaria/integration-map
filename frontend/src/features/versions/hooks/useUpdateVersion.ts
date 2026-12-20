'use client';

import { useCallback, useState } from 'react';
import { extractApiErrorDetails, resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import type { ApiErrorDetail } from '@/shared/types/api';
import { updateVersion } from '../services/version.service';
import type { UpdateVersionPayload, Version } from '../types';

interface UseUpdateVersion {
  submit: (id: string, payload: UpdateVersionPayload) => Promise<void>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

// `onRejected` receives the API's field-level details so the form can mark
// the exact rows; the generic message still goes to `error` for anything
// that could not be mapped.
export function useUpdateVersion(
  onUpdated: (version: Version) => void,
  onRejected?: (details: ApiErrorDetail[]) => boolean,
): UseUpdateVersion {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (id: string, payload: UpdateVersionPayload) => {
      setLoading(true);
      setError(null);
      try {
        const version = await updateVersion(id, payload);
        onUpdated(version);
      } catch (err) {
        const details = extractApiErrorDetails(err);
        const mapped = details.length > 0 && onRejected ? onRejected(details) : false;
        setError(
          mapped
            ? messages.versions.errors.apiRejected
            : resolveApiError(err, { fallback: messages.versions.errors.updateFailed }),
        );
      } finally {
        setLoading(false);
      }
    },
    [onUpdated, onRejected],
  );

  const clearError = useCallback(() => setError(null), []);
  return { submit, loading, error, clearError };
}
