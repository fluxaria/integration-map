import { z } from 'zod';
import { nonEmptyString, uuid } from '@/shared/helpers/validation';

export const cloneVersionSchema = z.object({
    label: nonEmptyString.max(255).optional(),
    // Target project. Defaults to the original's project.
    id_project: uuid.optional(),
});
export type CloneVersionDto = z.infer<typeof cloneVersionSchema>;
