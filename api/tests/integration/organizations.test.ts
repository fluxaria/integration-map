import { beforeEach, describe, expect, it } from 'bun:test';
import request from 'supertest';
import { app } from '../helpers/app';
import { truncateAll } from '../helpers/db';
import {
    MISSING_ID,
    createOrganization,
    createProject,
} from '../helpers/fixtures';

beforeEach(() => {
    truncateAll();
});

describe('POST /v1/organizations', () => {
    it('creates an organization and returns its props in snake_case', async () => {
        const res = await request(app)
            .post('/v1/organizations')
            .send({ name: 'Nortia Retail', slug: 'nortia' })
            .expect(200);
        expect(res.body.status).toBe(true);
        expect(res.body.data).toMatchObject({
            name: 'Nortia Retail',
            slug: 'nortia',
            description: null,
        });
        expect(res.body.data.id).toMatch(/^[0-9a-f-]{36}$/);
        expect(res.body.data.created_at).toBe(res.body.data.updated_at);
    });

    it('responds 400 to an invalid slug', async () => {
        const res = await request(app)
            .post('/v1/organizations')
            .send({ name: 'X', slug: 'Not Valid' })
            .expect(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(res.body.error.details[0].field).toBe('slug');
    });

    it('responds 400 without a name', async () => {
        const res = await request(app)
            .post('/v1/organizations')
            .send({ slug: 'x' })
            .expect(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('responds 409 to a duplicate slug', async () => {
        await createOrganization({ slug: 'dup' });
        const res = await request(app)
            .post('/v1/organizations')
            .send({ name: 'Other', slug: 'dup' })
            .expect(409);
        expect(res.body.error.code).toBe('CONFLICT');
        expect(res.body.error.message).toContain('organizations.slug');
    });
});

describe('GET /v1/organizations', () => {
    it('lists organizations in creation order', async () => {
        const a = await createOrganization();
        const b = await createOrganization();
        const res = await request(app).get('/v1/organizations').expect(200);
        expect(res.body.data.map((o: { id: string }) => o.id)).toEqual([a, b]);
    });
});

describe('GET /v1/organizations/:organizationId', () => {
    it('returns the organization', async () => {
        const id = await createOrganization({ name: 'Nortia Retail' });
        const res = await request(app)
            .get(`/v1/organizations/${id}`)
            .expect(200);
        expect(res.body.data.name).toBe('Nortia Retail');
    });

    it('responds 404 to an unknown id', async () => {
        const res = await request(app)
            .get(`/v1/organizations/${MISSING_ID}`)
            .expect(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('responds 404 to a malformed id', async () => {
        const res = await request(app)
            .get('/v1/organizations/not-a-uuid')
            .expect(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });
});

describe('PATCH /v1/organizations/:organizationId', () => {
    it('updates only the fields sent and touches updated_at', async () => {
        const id = await createOrganization({ name: 'Old', slug: 'old' });
        const res = await request(app)
            .patch(`/v1/organizations/${id}`)
            .send({ description: 'Retail' })
            .expect(200);
        expect(res.body.data).toMatchObject({
            name: 'Old',
            slug: 'old',
            description: 'Retail',
        });
        expect(res.body.data.updated_at >= res.body.data.created_at).toBe(true);
    });

    it('responds 409 when changing to a slug already in use', async () => {
        await createOrganization({ slug: 'taken' });
        const id = await createOrganization();
        const res = await request(app)
            .patch(`/v1/organizations/${id}`)
            .send({ slug: 'taken' })
            .expect(409);
        expect(res.body.error.code).toBe('CONFLICT');
    });

    it('responds 404 to an unknown id', async () => {
        await request(app)
            .patch(`/v1/organizations/${MISSING_ID}`)
            .send({ name: 'x' })
            .expect(404);
    });
});

describe('DELETE /v1/organizations/:organizationId', () => {
    it('deletes the organization and cascades to its projects', async () => {
        const id = await createOrganization();
        const projectId = await createProject(id);
        const res = await request(app)
            .delete(`/v1/organizations/${id}`)
            .expect(200);
        expect(res.body).toEqual({ status: true, data: null });
        await request(app).get(`/v1/organizations/${id}`).expect(404);
        await request(app).get(`/v1/projects/${projectId}`).expect(404);
    });

    it('responds 404 to an unknown id', async () => {
        await request(app)
            .delete(`/v1/organizations/${MISSING_ID}`)
            .expect(404);
    });
});
