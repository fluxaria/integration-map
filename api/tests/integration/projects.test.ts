import { beforeEach, describe, expect, it } from 'bun:test';
import request from 'supertest';
import { app } from '../helpers/app';
import { truncateAll } from '../helpers/db';
import {
    MISSING_ID,
    createOrganization,
    createProject,
    createVersion,
} from '../helpers/fixtures';

beforeEach(() => {
    truncateAll();
});

describe('POST /v1/organizations/:organizationId/projects', () => {
    it('crea un proyecto dentro de la organización', async () => {
        const organizationId = await createOrganization();
        const res = await request(app)
            .post(`/v1/organizations/${organizationId}/projects`)
            .send({ name: 'People', slug: 'people' })
            .expect(200);
        expect(res.body.data).toMatchObject({
            id_organization: organizationId,
            name: 'People',
            slug: 'people',
            description: null,
        });
    });

    it('responde 404 si la organización no existe', async () => {
        const res = await request(app)
            .post(`/v1/organizations/${MISSING_ID}/projects`)
            .send({ name: 'People', slug: 'people' })
            .expect(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('responde 409 con un slug repetido en la misma organización', async () => {
        const organizationId = await createOrganization();
        await createProject(organizationId, { slug: 'people' });
        const res = await request(app)
            .post(`/v1/organizations/${organizationId}/projects`)
            .send({ name: 'Other', slug: 'people' })
            .expect(409);
        expect(res.body.error.code).toBe('CONFLICT');
    });

    it('permite el mismo slug en organizaciones distintas', async () => {
        const a = await createOrganization();
        const b = await createOrganization();
        await createProject(a, { slug: 'people' });
        await createProject(b, { slug: 'people' });
    });

    it('responde 400 con un slug inválido', async () => {
        const organizationId = await createOrganization();
        const res = await request(app)
            .post(`/v1/organizations/${organizationId}/projects`)
            .send({ name: 'X', slug: '-bad' })
            .expect(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});

describe('GET /v1/organizations/:organizationId/projects', () => {
    it('lista solo los proyectos de esa organización', async () => {
        const a = await createOrganization();
        const b = await createOrganization();
        const p1 = await createProject(a);
        await createProject(b);
        const res = await request(app)
            .get(`/v1/organizations/${a}/projects`)
            .expect(200);
        expect(res.body.data.map((p: { id: string }) => p.id)).toEqual([p1]);
    });

    it('responde 404 si la organización no existe', async () => {
        await request(app)
            .get(`/v1/organizations/${MISSING_ID}/projects`)
            .expect(404);
    });
});

describe('GET /v1/projects/:projectId', () => {
    it('devuelve el proyecto', async () => {
        const organizationId = await createOrganization();
        const id = await createProject(organizationId, { name: 'People' });
        const res = await request(app).get(`/v1/projects/${id}`).expect(200);
        expect(res.body.data.name).toBe('People');
    });

    it('responde 404 con un id inexistente', async () => {
        await request(app).get(`/v1/projects/${MISSING_ID}`).expect(404);
    });
});

describe('PATCH /v1/projects/:projectId', () => {
    it('actualiza nombre y descripción', async () => {
        const organizationId = await createOrganization();
        const id = await createProject(organizationId);
        const res = await request(app)
            .patch(`/v1/projects/${id}`)
            .send({ name: 'Renamed', description: 'desc' })
            .expect(200);
        expect(res.body.data).toMatchObject({
            name: 'Renamed',
            description: 'desc',
        });
    });

    it('responde 404 con un id inexistente', async () => {
        await request(app)
            .patch(`/v1/projects/${MISSING_ID}`)
            .send({ name: 'x' })
            .expect(404);
    });
});

describe('DELETE /v1/projects/:projectId', () => {
    it('borra el proyecto y sus versiones en cascada', async () => {
        const organizationId = await createOrganization();
        const id = await createProject(organizationId);
        const versionId = await createVersion(id);
        await request(app).delete(`/v1/projects/${id}`).expect(200);
        await request(app).get(`/v1/projects/${id}`).expect(404);
        await request(app).get(`/v1/versions/${versionId}`).expect(404);
    });

    it('responde 404 con un id inexistente', async () => {
        await request(app).delete(`/v1/projects/${MISSING_ID}`).expect(404);
    });
});
