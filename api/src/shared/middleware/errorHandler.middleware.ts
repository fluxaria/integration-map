import type { NextFunction, Request, Response } from 'express';
import { handleErrorApp } from '@/shared/helpers/handleErrorApp';
import { handleResponse } from '@/shared/helpers/handleResponse';

// Registered last. Express 5 forwards rejected async handlers here, so
// routers never need try/catch.
export function errorHandler(
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction,
): void {
    const envelope = handleErrorApp(err);
    if (envelope.error.code === 'INTERNAL_ERROR') {
        console.error('[error] unhandled:', err);
    }
    handleResponse(res, envelope);
}
