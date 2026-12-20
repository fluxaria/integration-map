import { ZodError } from 'zod';

// Business codes get appended to this union as they appear.
export type ErrorCode =
    | 'NOT_FOUND'
    | 'VALIDATION_ERROR'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'CONFLICT'
    | 'INTERNAL_ERROR';

export interface ErrorDetail {
    field: string;
    message: string;
}

export interface ErrorEnvelope {
    status: false;
    error: {
        code: ErrorCode;
        message: string;
        details?: ErrorDetail[];
    };
}

export class AppError extends Error {
    constructor(
        public readonly code: ErrorCode,
        message: string,
        public readonly details?: ErrorDetail[],
    ) {
        super(message);
        this.name = 'AppError';
    }
}

function isBodyParserError(error: unknown): boolean {
    // body-parser tags its errors with `type`; a malformed JSON body is a
    // client error, not an internal one.
    return (
        typeof error === 'object' &&
        error !== null &&
        'type' in error &&
        typeof (error as { type: unknown }).type === 'string' &&
        (error as { type: string }).type.startsWith('entity.')
    );
}

export function zodIssuesToDetails(error: ZodError): ErrorDetail[] {
    return error.issues.map((issue) => ({
        field: issue.path.length > 0 ? issue.path.join('.') : '(root)',
        message: issue.message,
    }));
}

/**
 * Translates anything thrown anywhere into the error envelope. Unknown
 * errors become an opaque INTERNAL_ERROR: the real message goes to the log,
 * never to the client.
 */
export function handleErrorApp(error: unknown): ErrorEnvelope {
    if (error instanceof AppError) {
        return {
            status: false,
            error: {
                code: error.code,
                message: error.message,
                ...(error.details ? { details: error.details } : {}),
            },
        };
    }
    if (error instanceof ZodError) {
        return {
            status: false,
            error: {
                code: 'VALIDATION_ERROR',
                message: 'Validation failed',
                details: zodIssuesToDetails(error),
            },
        };
    }
    if (isBodyParserError(error)) {
        return {
            status: false,
            error: {
                code: 'VALIDATION_ERROR',
                message: 'Malformed request body',
            },
        };
    }
    return {
        status: false,
        error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    };
}
