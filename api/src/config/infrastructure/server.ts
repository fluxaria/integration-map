import cors from 'cors';
import express, { type Router } from 'express';
import type { Server as HttpServer } from 'node:http';
import { env } from '@/config/env';
import { AppError } from '@/shared/helpers/handleErrorApp';
import { errorHandler, requestLogger } from '@/shared/middleware';

export class Server {
    private app = express();

    constructor(private readonly routers: Router[]) {
        this.app.use(cors());
        if (env.LOG_REQUESTS ?? env.NODE_ENV === 'development') {
            this.app.use(requestLogger());
        }
        // 10mb: a version's content is the whole architecture JSON. The
        // sample files are ~25kb, so this leaves plenty of room without
        // letting a client post something absurd.
        this.app.use(express.json({ limit: '10mb' }));
        this.app.use(express.urlencoded({ extended: true }));
        this.registerRouters();
        this.app.all('/*path', (_req, _res, next) => {
            next(new AppError('NOT_FOUND', 'Route not found'));
        });
        this.app.use(errorHandler);
    }

    private registerRouters(): void {
        // Routers declare their full path (/organizations/...); only the
        // API version prefix lives here.
        for (const router of this.routers) this.app.use('/v1/', router);
    }

    listen(): HttpServer {
        return this.app.listen(env.PORT, () => {
            console.log(
                `[server] listening on port ${env.PORT} (${env.NODE_ENV})`,
            );
        });
    }

    getApp() {
        return this.app;
    }
}
