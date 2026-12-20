'use client';

import { useCallback, useEffect, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { listOrganizations } from '../services/organization.service';
import type { Organization } from '../types';

interface UseOrganizations {
  organizations: Organization[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useOrganizations(): UseOrganizations {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchVersion, setFetchVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    (async () => {
      try {
        const list = await listOrganizations(signal);
        if (signal.aborted) return;
        setOrganizations(list);
        setLoading(false);
      } catch (err) {
        if (signal.aborted) return;
        setError(resolveApiError(err, { fallback: messages.organizations.errors.loadFailed }));
        setLoading(false);
      }
    })();

    return () => controller.abort();
  }, [fetchVersion]);

  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    setFetchVersion((version) => version + 1);
  }, []);

  return { organizations, loading, error, refetch };
}
