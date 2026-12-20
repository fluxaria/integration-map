import { Router } from 'express';
import { installService } from '@/config/infrastructure/container';

const healthRouter = Router();

// Public and I/O free: a load balancer probe must not depend on the DB.
healthRouter.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
});

// Deeper check for humans: touches the DB so it tells if the file is usable.
healthRouter.get('/diagnostics', (_req, res) => {
    res.json({
        status: 'ok',
        version: process.env.npm_package_version ?? null,
        db_installed: installService.isInstalled(),
    });
});

export default healthRouter;
