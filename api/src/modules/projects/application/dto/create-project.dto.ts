import { z } from 'zod';
import { nonEmptyString, slug } from '@/shared/helpers/validation';

// id_organization comes from the URL, not the body.
export const createProjectSchema = z.object({
    name: nonEmptyString.max(255),
    slug: slug,
    description: z.string().nullable().optional(),
});
export type CreateProjectDto = z.infer<typeof createProjectSchema>;
