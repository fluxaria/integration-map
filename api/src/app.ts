import { Server } from '@/config/infrastructure/server';
import healthRouter from '@/modules/health/infrastructure/http/health.router';
import organizationRouter from '@/modules/organizations/infrastructure/http/organization.router';
import projectRouter from '@/modules/projects/infrastructure/http/project.router';
import versionRouter from '@/modules/versions/infrastructure/http/version.router';

// Explicit list, no auto-discovery: reading this file tells you every
// route family the API exposes.
export function createServer(): Server {
    return new Server([
        healthRouter,
        organizationRouter,
        projectRouter,
        versionRouter,
    ]);
}
