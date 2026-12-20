'use client';

import { useCallback, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { toOrganizationPayload, type OrganizationFormValues } from '../schemas/organization.schema';
import { updateOrganization } from '../services/organization.service';
import type { Organization } from '../types';

interface UseUpdateOrganization {
  submit: (id: string, values: OrganizationFormValues) => Promise<void>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

export function useUpdateOrganization(
  onUpdated: (organization: Organization) => void,
): UseUpdateOrganization {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (id: string, values: OrganizationFormValues) => {
      setLoading(true);
      setError(null);
      try {
        const organization = await updateOrganization(id, toOrganizationPayload(values));
        onUpdated(organization);
      } catch (err) {
        setError(
          resolveApiError(err, {
            statusMessages: { 409: messages.organizations.errors.duplicateSlug },
            fallback: messages.organizations.errors.updateFailed,
          }),
        );
      } finally {
        setLoading(false);
      }
    },
    [onUpdated],
  );

  const clearError = useCallback(() => setError(null), []);
  return { submit, loading, error, clearError };
}
