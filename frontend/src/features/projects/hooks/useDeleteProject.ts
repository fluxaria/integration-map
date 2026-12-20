'use client';

import { useCallback, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { deleteProject } from '../services/project.service';

interface UseDeleteProject {
  remove: (id: string) => Promise<void>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

export function useDeleteProject(onDeleted: () => void): UseDeleteProject {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = useCallback(
    async (id: string) => {
      setLoading(true);
      setError(null);
      try {
        await deleteProject(id);
        onDeleted();
      } catch (err) {
        setError(resolveApiError(err, { fallback: messages.projects.errors.deleteFailed }));
      } finally {
        setLoading(false);
      }
    },
    [onDeleted],
  );

  const clearError = useCallback(() => setError(null), []);
  return { remove, loading, error, clearError };
}
