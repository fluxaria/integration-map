import type { Response } from 'express';
import type { ErrorCode, ErrorEnvelope } from './handleErrorApp';

export interface SuccessEnvelope<T> {
    status: true;
    data: T;
    total?: number;
}

export type Envelope<T> = SuccessEnvelope<T> | ErrorEnvelope;

const STATUS_BY_CODE: Record<ErrorCode, number> = {
    NOT_FOUND: 404,
    VALIDATION_ERROR: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    CONFLICT: 409,
    INTERNAL_ERROR: 500,
};

// Every success is a 200, including POST and DELETE: the client only ever
// branches on `status`, never on the HTTP code.
export function handleResponse<T>(res: Response, envelope: Envelope<T>): void {
    const httpStatus = envelope.status
        ? 200
        : (STATUS_BY_CODE[envelope.error.code] ?? 400);
    res.status(httpStatus).json(envelope);
}
