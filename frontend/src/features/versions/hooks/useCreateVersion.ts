'use client';

import { useCallback, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { createVersion } from '../services/version.service';
import type { CreateVersionPayload, Version } from '../types';

interface UseCreateVersion {
  submit: (payload: CreateVersionPayload) => Promise<void>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

export function useCreateVersion(
  projectId: string,
  onCreated: (version: Version) => void,
): UseCreateVersion {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (payload: CreateVersionPayload) => {
      setLoading(true);
      setError(null);
      try {
        const version = await createVersion(projectId, payload);
        onCreated(version);
      } catch (err) {
        setError(resolveApiError(err, { fallback: messages.versions.errors.createFailed }));
      } finally {
        setLoading(false);
      }
    },
    [projectId, onCreated],
  );

  const clearError = useCallback(() => setError(null), []);
  return { submit, loading, error, clearError };
}
