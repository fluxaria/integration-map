'use client';

import { useCallback, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { cloneVersion } from '../services/version.service';
import type { CloneVersionPayload, Version } from '../types';

interface UseCloneVersion {
  clone: (id: string, payload: CloneVersionPayload) => Promise<void>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

export function useCloneVersion(onCloned: (version: Version) => void): UseCloneVersion {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clone = useCallback(
    async (id: string, payload: CloneVersionPayload) => {
      setLoading(true);
      setError(null);
      try {
        const version = await cloneVersion(id, payload);
        onCloned(version);
      } catch (err) {
        setError(resolveApiError(err, { fallback: messages.versions.errors.cloneFailed }));
      } finally {
        setLoading(false);
      }
    },
    [onCloned],
  );

  const clearError = useCallback(() => setError(null), []);
  return { clone, loading, error, clearError };
}
