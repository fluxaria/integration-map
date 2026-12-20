'use client';

import { useCallback, useEffect, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { listVersions } from '../services/version.service';
import type { VersionSummary } from '../types';

interface UseVersions {
  versions: VersionSummary[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useVersions(projectId: string): UseVersions {
  const [versions, setVersions] = useState<VersionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchVersion, setFetchVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    (async () => {
      try {
        const list = await listVersions(projectId, signal);
        if (signal.aborted) return;
        setVersions(list);
        setLoading(false);
      } catch (err) {
        if (signal.aborted) return;
        setError(resolveApiError(err, { fallback: messages.versions.errors.loadFailed }));
        setLoading(false);
      }
    })();

    return () => controller.abort();
  }, [projectId, fetchVersion]);

  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    setFetchVersion((version) => version + 1);
  }, []);

  return { versions, loading, error, refetch };
}
