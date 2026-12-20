'use client';

import { useCallback, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { toOrganizationPayload, type OrganizationFormValues } from '../schemas/organization.schema';
import { createOrganization } from '../services/organization.service';
import type { Organization } from '../types';

interface UseCreateOrganization {
  submit: (values: OrganizationFormValues) => Promise<void>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

export function useCreateOrganization(
  onCreated: (organization: Organization) => void,
): UseCreateOrganization {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (values: OrganizationFormValues) => {
      setLoading(true);
      setError(null);
      try {
        const organization = await createOrganization(toOrganizationPayload(values));
        onCreated(organization);
      } catch (err) {
        setError(
          resolveApiError(err, {
            statusMessages: { 409: messages.organizations.errors.duplicateSlug },
            fallback: messages.organizations.errors.createFailed,
          }),
        );
      } finally {
        setLoading(false);
      }
    },
    [onCreated],
  );

  const clearError = useCallback(() => setError(null), []);
  return { submit, loading, error, clearError };
}
