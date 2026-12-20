import { z } from 'zod';
import { KEBAB_ID_PATTERN } from '@/shared/lib/slug';
import { messages } from '@/shared/messages';
import type { CreateProjectPayload, Project } from '../types';

const copy = messages.projects.validation;

export const projectFormSchema = z.object({
  name: z.string().trim().min(1, copy.nameRequired).max(255, copy.nameMax),
  slug: z
    .string()
    .trim()
    .min(1, copy.slugRequired)
    .max(100, copy.slugMax)
    .regex(KEBAB_ID_PATTERN, copy.slugFormat),
  description: z.string().trim(),
});

export type ProjectFormValues = z.infer<typeof projectFormSchema>;

export const EMPTY_PROJECT_FORM: ProjectFormValues = { name: '', slug: '', description: '' };

export function toProjectFormValues(project: Project): ProjectFormValues {
  return {
    name: project.name,
    slug: project.slug,
    description: project.description ?? '',
  };
}

export function toProjectPayload(values: ProjectFormValues): CreateProjectPayload {
  return {
    name: values.name,
    slug: values.slug,
    description: values.description || null,
  };
}
