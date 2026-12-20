import type { NextFunction, Request, Response } from 'express';

export function requestLogger() {
    return (req: Request, res: Response, next: NextFunction): void => {
        const start = performance.now();
        res.on('finish', () => {
            const ms = Math.round(performance.now() - start);
            console.log(
                `[req] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`,
            );
        });
        next();
    };
}
