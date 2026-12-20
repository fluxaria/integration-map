import { Router } from 'express';
import { organizationService } from '@/config/infrastructure/container';
import { handleResponse } from '@/shared/helpers/handleResponse';

const organizationRouter = Router();

// Handlers are thin: no validation here, the service parses the DTO and any
// throw lands in the errorHandler through Express 5's async support.

organizationRouter.get('/organizations', async (_req, res) => {
    const organizations = await organizationService.list();
    handleResponse(res, { status: true, data: organizations });
});

organizationRouter.post('/organizations', async (req, res) => {
    const organization = await organizationService.create(req.body);
    handleResponse(res, { status: true, data: organization });
});

organizationRouter.get('/organizations/:organizationId', async (req, res) => {
    const organization = await organizationService.findById(
        req.params.organizationId!,
    );
    handleResponse(res, { status: true, data: organization });
});

organizationRouter.patch('/organizations/:organizationId', async (req, res) => {
    const organization = await organizationService.update(
        req.params.organizationId!,
        req.body,
    );
    handleResponse(res, { status: true, data: organization });
});

organizationRouter.delete(
    '/organizations/:organizationId',
    async (req, res) => {
        await organizationService.delete(req.params.organizationId!);
        handleResponse(res, { status: true, data: null });
    },
);

export default organizationRouter;
