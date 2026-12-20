import { z } from 'zod';
import { createVersionSchema } from './create-version.dto';

// The single update: any subset of label, notes and the full content.
export const updateVersionSchema = createVersionSchema.partial();
export type UpdateVersionDto = z.infer<typeof updateVersionSchema>;
