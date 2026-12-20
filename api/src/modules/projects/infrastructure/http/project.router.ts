import { Router } from 'express';
import { projectService } from '@/config/infrastructure/container';
import { handleResponse } from '@/shared/helpers/handleResponse';

const projectRouter = Router();

// ===== Nested under the organization: list and create =====

projectRouter.get(
    '/organizations/:organizationId/projects',
    async (req, res) => {
        const projects = await projectService.listByOrganization(
            req.params.organizationId!,
        );
        handleResponse(res, { status: true, data: projects });
    },
);

projectRouter.post(
    '/organizations/:organizationId/projects',
    async (req, res) => {
        const project = await projectService.create(
            req.params.organizationId!,
            req.body,
        );
        handleResponse(res, { status: true, data: project });
    },
);

// ===== Flat: operations on one project =====

projectRouter.get('/projects/:projectId', async (req, res) => {
    const project = await projectService.findById(req.params.projectId!);
    handleResponse(res, { status: true, data: project });
});

projectRouter.patch('/projects/:projectId', async (req, res) => {
    const project = await projectService.update(
        req.params.projectId!,
        req.body,
    );
    handleResponse(res, { status: true, data: project });
});

projectRouter.delete('/projects/:projectId', async (req, res) => {
    await projectService.delete(req.params.projectId!);
    handleResponse(res, { status: true, data: null });
});

export default projectRouter;
