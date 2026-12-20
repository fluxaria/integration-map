import { describe, expect, it } from 'bun:test';
import { z } from 'zod';
import { AppError, handleErrorApp } from '@/shared/helpers/handleErrorApp';
import { handleDbError } from '@/shared/helpers/db';

describe('handleErrorApp', () => {
    it('maps AppError to its code', () => {
        const envelope = handleErrorApp(new AppError('NOT_FOUND', 'Nope'));
        expect(envelope.error.code).toBe('NOT_FOUND');
        expect(envelope.error.message).toBe('Nope');
    });

    it('maps ZodError to VALIDATION_ERROR with details per field', () => {
        const result = z.object({ a: z.object({ b: z.string() }) }).safeParse({
            a: { b: 1 },
        });
        const envelope = handleErrorApp(result.error);
        expect(envelope.error.code).toBe('VALIDATION_ERROR');
        expect(envelope.error.details?.[0]?.field).toBe('a.b');
    });

    it('hides the message of unknown errors', () => {
        const envelope = handleErrorApp(new Error('secret'));
        expect(envelope.error.code).toBe('INTERNAL_ERROR');
        expect(envelope.error.message).not.toContain('secret');
    });
});

describe('handleDbError', () => {
    it('translates UNIQUE to CONFLICT with the columns', () => {
        const err = Object.assign(
            new Error('UNIQUE constraint failed: organizations.slug'),
            { code: 'SQLITE_CONSTRAINT_UNIQUE' },
        );
        expect(() => handleDbError(err)).toThrow(AppError);
        try {
            handleDbError(err);
        } catch (e) {
            expect((e as AppError).code).toBe('CONFLICT');
            expect((e as AppError).message).toContain('organizations.slug');
        }
    });

    it('translates FOREIGNKEY to NOT_FOUND', () => {
        const err = Object.assign(new Error('FOREIGN KEY constraint failed'), {
            code: 'SQLITE_CONSTRAINT_FOREIGNKEY',
        });
        try {
            handleDbError(err);
        } catch (e) {
            expect((e as AppError).code).toBe('NOT_FOUND');
        }
    });

    it('rethrows errors that do not come from SQLite', () => {
        expect(() => handleDbError(new Error('other'))).toThrow('other');
    });
});
