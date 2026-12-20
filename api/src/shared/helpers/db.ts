import { AppError } from './handleErrorApp';

interface SqliteLikeError {
    code?: unknown;
    message?: unknown;
}

function isSqliteError(error: unknown): error is SqliteLikeError {
    return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        typeof (error as SqliteLikeError).code === 'string' &&
        ((error as { code: string }).code.startsWith('SQLITE_') ||
            (error as { code: string }).code === 'ERR_SQLITE_ERROR')
    );
}

/**
 * Translates SQLite constraint failures into AppError so repositories do not
 * repeat the mapping. One `if` per code, written out: adding a case is a
 * line here, not a lookup table. Anything else is rethrown untouched and
 * surfaces as INTERNAL_ERROR.
 */
export function handleDbError(error: unknown): never {
    if (!isSqliteError(error)) throw error;
    const code = error.code as string;
    const message = typeof error.message === 'string' ? error.message : '';

    if (
        code === 'SQLITE_CONSTRAINT_UNIQUE' ||
        code === 'SQLITE_CONSTRAINT_PRIMARYKEY'
    ) {
        // message looks like "UNIQUE constraint failed: projects.id_organization, projects.slug"
        const columns = message.split('failed:')[1]?.trim();
        throw new AppError(
            'CONFLICT',
            columns ? `Duplicate value for: ${columns}` : 'Duplicate value',
        );
    }
    if (code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
        // On insert/update it means the parent does not exist; deletes
        // cascade in this schema, so the "child still references" case
        // cannot happen here.
        throw new AppError('NOT_FOUND', 'Referenced resource not found');
    }
    if (
        code === 'SQLITE_CONSTRAINT_CHECK' ||
        code === 'SQLITE_CONSTRAINT_NOTNULL'
    ) {
        throw new AppError('VALIDATION_ERROR', message || 'Invalid value');
    }
    throw error;
}
