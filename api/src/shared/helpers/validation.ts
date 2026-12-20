import { z } from 'zod';

// z.guid() rather than z.uuid(): uuid() enforces RFC 9562 variant bits and
// rejects hand-written test ids like 00000000-0000-0000-0000-00000000dead.
export const uuid = z.guid();

export const nonEmptyString = z.string().trim().min(1);

export const slug = z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(
        /^[a-z0-9][a-z0-9-]*$/,
        'slug must be lowercase letters, numbers and hyphens, starting with a letter or number',
    );

/**
 * Repository guard: a malformed id returns null instead of reaching SQL, so
 * `findById('whatever')` is simply "not found" and never a query error.
 */
export function parseOrNull<T>(schema: z.ZodType<T>, value: unknown): T | null {
    const result = schema.safeParse(value);
    return result.success ? result.data : null;
}
