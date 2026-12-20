'use client';

import { useCallback, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { deleteVersion } from '../services/version.service';

interface UseDeleteVersion {
  remove: (id: string) => Promise<void>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

export function useDeleteVersion(onDeleted: () => void): UseDeleteVersion {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = useCallback(
    async (id: string) => {
      setLoading(true);
      setError(null);
      try {
        await deleteVersion(id);
        onDeleted();
      } catch (err) {
        setError(resolveApiError(err, { fallback: messages.versions.errors.deleteFailed }));
      } finally {
        setLoading(false);
      }
    },
    [onDeleted],
  );

  const clearError = useCallback(() => setError(null), []);
  return { remove, loading, error, clearError };
}
