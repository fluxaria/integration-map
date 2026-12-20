import { z } from 'zod';
import { nonEmptyString } from '@/shared/helpers/validation';
import { architectureContentSchema } from '../../domain/architecture-content';

// id_project comes from the URL. Without content the service builds an
// empty map from the organization and project names.
export const createVersionSchema = z.object({
    label: nonEmptyString.max(255),
    notes: z.string().nullable().optional(),
    content: architectureContentSchema.optional(),
});
export type CreateVersionDto = z.infer<typeof createVersionSchema>;
