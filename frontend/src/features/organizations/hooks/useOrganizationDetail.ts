'use client';

import { useCallback, useEffect, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { getOrganization } from '../services/organization.service';
import type { Organization } from '../types';

interface UseOrganizationDetail {
  organization: Organization | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  // Lets a dialog that already has the updated entity avoid a round trip.
  setOrganization: (organization: Organization) => void;
}

// `id` may be null while the parent entity is still loading (a project
// page only knows its organization once the project arrives).
export function useOrganizationDetail(id: string | null): UseOrganizationDetail {
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchVersion, setFetchVersion] = useState(0);

  const [lastId, setLastId] = useState(id);
  if (lastId !== id) {
    setLastId(id);
    setOrganization(null);
    setLoading(true);
    setError(null);
  }

  useEffect(() => {
    if (id === null) return;
    const controller = new AbortController();
    const { signal } = controller;

    (async () => {
      try {
        const entity = await getOrganization(id, signal);
        if (signal.aborted) return;
        setOrganization(entity);
        setLoading(false);
      } catch (err) {
        if (signal.aborted) return;
        setError(
          resolveApiError(err, {
            statusMessages: { 404: messages.organizations.errors.notFound },
            fallback: messages.organizations.errors.loadFailed,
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

  return { organization, loading, error, refetch, setOrganization };
}
