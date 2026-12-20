import { Router } from 'express';
import { versionService } from '@/config/infrastructure/container';
import { handleResponse } from '@/shared/helpers/handleResponse';

const versionRouter = Router();

// ===== Nested under the project: list (summaries) and create =====

versionRouter.get('/projects/:projectId/versions', async (req, res) => {
    const versions = await versionService.listByProject(req.params.projectId!);
    handleResponse(res, { status: true, data: versions });
});

versionRouter.post('/projects/:projectId/versions', async (req, res) => {
    const version = await versionService.create(
        req.params.projectId!,
        req.body,
    );
    handleResponse(res, { status: true, data: version });
});

// ===== Flat: operations on one version (with content) =====

versionRouter.get('/versions/:versionId', async (req, res) => {
    const version = await versionService.findById(req.params.versionId!);
    handleResponse(res, { status: true, data: version });
});

versionRouter.patch('/versions/:versionId', async (req, res) => {
    const version = await versionService.update(
        req.params.versionId!,
        req.body,
    );
    handleResponse(res, { status: true, data: version });
});

versionRouter.delete('/versions/:versionId', async (req, res) => {
    await versionService.delete(req.params.versionId!);
    handleResponse(res, { status: true, data: null });
});

// POST rather than PATCH: it creates a new resource.
versionRouter.post('/versions/:versionId/clone', async (req, res) => {
    const version = await versionService.clone(req.params.versionId!, req.body);
    handleResponse(res, { status: true, data: version });
});

export default versionRouter;
