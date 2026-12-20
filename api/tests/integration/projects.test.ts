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
    it('creates a project inside the organization', async () => {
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

    it('responds 404 if the organization does not exist', async () => {
        const res = await request(app)
            .post(`/v1/organizations/${MISSING_ID}/projects`)
            .send({ name: 'People', slug: 'people' })
            .expect(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('responds 409 to a slug repeated in the same organization', async () => {
        const organizationId = await createOrganization();
        await createProject(organizationId, { slug: 'people' });
        const res = await request(app)
            .post(`/v1/organizations/${organizationId}/projects`)
            .send({ name: 'Other', slug: 'people' })
            .expect(409);
        expect(res.body.error.code).toBe('CONFLICT');
    });

    it('allows the same slug in different organizations', async () => {
        const a = await createOrganization();
        const b = await createOrganization();
        await createProject(a, { slug: 'people' });
        await createProject(b, { slug: 'people' });
    });

    it('responds 400 to an invalid slug', async () => {
        const organizationId = await createOrganization();
        const res = await request(app)
            .post(`/v1/organizations/${organizationId}/projects`)
            .send({ name: 'X', slug: '-bad' })
            .expect(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});

describe('GET /v1/organizations/:organizationId/projects', () => {
    it('lists only the projects of that organization', async () => {
        const a = await createOrganization();
        const b = await createOrganization();
        const p1 = await createProject(a);
        await createProject(b);
        const res = await request(app)
            .get(`/v1/organizations/${a}/projects`)
            .expect(200);
        expect(res.body.data.map((p: { id: string }) => p.id)).toEqual([p1]);
    });

    it('responds 404 if the organization does not exist', async () => {
        await request(app)
            .get(`/v1/organizations/${MISSING_ID}/projects`)
            .expect(404);
    });
});

describe('GET /v1/projects/:projectId', () => {
    it('returns the project', async () => {
        const organizationId = await createOrganization();
        const id = await createProject(organizationId, { name: 'People' });
        const res = await request(app).get(`/v1/projects/${id}`).expect(200);
        expect(res.body.data.name).toBe('People');
    });

    it('responds 404 to an unknown id', async () => {
        await request(app).get(`/v1/projects/${MISSING_ID}`).expect(404);
    });
});

describe('PATCH /v1/projects/:projectId', () => {
    it('updates name and description', async () => {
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

    it('responds 404 to an unknown id', async () => {
        await request(app)
            .patch(`/v1/projects/${MISSING_ID}`)
            .send({ name: 'x' })
            .expect(404);
    });
});

describe('DELETE /v1/projects/:projectId', () => {
    it('deletes the project and cascades to its versions', async () => {
        const organizationId = await createOrganization();
        const id = await createProject(organizationId);
        const versionId = await createVersion(id);
        await request(app).delete(`/v1/projects/${id}`).expect(200);
        await request(app).get(`/v1/projects/${id}`).expect(404);
        await request(app).get(`/v1/versions/${versionId}`).expect(404);
    });

    it('responds 404 to an unknown id', async () => {
        await request(app).delete(`/v1/projects/${MISSING_ID}`).expect(404);
    });
});
