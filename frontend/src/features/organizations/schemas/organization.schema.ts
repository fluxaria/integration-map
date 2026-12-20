import { z } from 'zod';
import { KEBAB_ID_PATTERN } from '@/shared/lib/slug';
import { messages } from '@/shared/messages';
import type { CreateOrganizationPayload, Organization } from '../types';

const copy = messages.organizations.validation;

export const organizationFormSchema = z.object({
  name: z.string().trim().min(1, copy.nameRequired).max(255, copy.nameMax),
  slug: z
    .string()
    .trim()
    .min(1, copy.slugRequired)
    .max(100, copy.slugMax)
    .regex(KEBAB_ID_PATTERN, copy.slugFormat),
  description: z.string().trim(),
});

export type OrganizationFormValues = z.infer<typeof organizationFormSchema>;

export const EMPTY_ORGANIZATION_FORM: OrganizationFormValues = {
  name: '',
  slug: '',
  description: '',
};

export function toOrganizationFormValues(organization: Organization): OrganizationFormValues {
  return {
    name: organization.name,
    slug: organization.slug,
    description: organization.description ?? '',
  };
}

// Empty optional text becomes null, never '': the API stores exactly what
// it receives and the UI shows "No description" for null.
export function toOrganizationPayload(values: OrganizationFormValues): CreateOrganizationPayload {
  return {
    name: values.name,
    slug: values.slug,
    description: values.description || null,
  };
}
