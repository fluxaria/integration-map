'use client';

import { useCallback, useEffect, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { getVersion } from '../services/version.service';
import type { Version } from '../types';

interface UseVersionDetail {
  version: Version | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  setVersion: (version: Version) => void;
}

export function useVersionDetail(id: string): UseVersionDetail {
  const [version, setVersion] = useState<Version | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchVersion, setFetchVersion] = useState(0);

  const [lastId, setLastId] = useState(id);
  if (lastId !== id) {
    setLastId(id);
    setVersion(null);
    setLoading(true);
    setError(null);
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    (async () => {
      try {
        const entity = await getVersion(id, signal);
        if (signal.aborted) return;
        setVersion(entity);
        setLoading(false);
      } catch (err) {
        if (signal.aborted) return;
        setError(
          resolveApiError(err, {
            statusMessages: { 404: messages.versions.errors.notFound },
            fallback: messages.versions.errors.loadFailed,
          }),
        );
        setLoading(false);
      }
    })();

    return () => controller.abort();
  }, [id, fetchVersion]);

  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    setFetchVersion((version) => version + 1);
  }, []);

  return { version, loading, error, refetch, setVersion };
}
