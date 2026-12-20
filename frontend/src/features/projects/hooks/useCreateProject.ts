'use client';

import { useCallback, useState } from 'react';
import { resolveApiError } from '@/shared/lib/api-error';
import { messages } from '@/shared/messages';
import { toProjectPayload, type ProjectFormValues } from '../schemas/project.schema';
import { createProject } from '../services/project.service';
import type { Project } from '../types';

interface UseCreateProject {
  submit: (values: ProjectFormValues) => Promise<void>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

export function useCreateProject(
  organizationId: string,
  onCreated: (project: Project) => void,
): UseCreateProject {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (values: ProjectFormValues) => {
      setLoading(true);
      setError(null);
      try {
        const project = await createProject(organizationId, toProjectPayload(values));
        onCreated(project);
      } catch (err) {
        setError(
          resolveApiError(err, {
            statusMessages: { 409: messages.projects.errors.duplicateSlug },
            fallback: messages.projects.errors.createFailed,
          }),
        );
      } finally {
        setLoading(false);
      }
    },
    [organizationId, onCreated],
  );

  const clearError = useCallback(() => setError(null), []);
  return { submit, loading, error, clearError };
}
