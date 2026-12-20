import { z } from 'zod';
import { nonEmptyString, slug } from '@/shared/helpers/validation';

export const createOrganizationSchema = z.object({
    name: nonEmptyString.max(255),
    slug: slug,
    description: z.string().nullable().optional(),
});
export type CreateOrganizationDto = z.infer<typeof createOrganizationSchema>;
