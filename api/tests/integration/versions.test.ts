import { beforeEach, describe, expect, it } from 'bun:test';
import request from 'supertest';
import { app } from '../helpers/app';
import { truncateAll } from '../helpers/db';
import {
    MISSING_ID,
    createOrganization,
    createProject,
    createVersion,
    sampleContent,
} from '../helpers/fixtures';

let projectId: string;

beforeEach(async () => {
    truncateAll();
    const organizationId = await createOrganization({ name: 'Nortia Retail' });
    projectId = await createProject(organizationId, { name: 'People map' });
});

describe('POST /v1/projects/:projectId/versions', () => {
    it('creates an empty version with meta taken from the organization and project', async () => {
        const res = await request(app)
            .post(`/v1/projects/${projectId}/versions`)
            .send({ label: '0.1' })
            .expect(200);
        expect(res.body.data).toMatchObject({
            id_project: projectId,
            id_cloned_from: null,
            label: '0.1',
            notes: null,
        });
        expect(res.body.data.content).toMatchObject({
            meta: { company: 'Nortia Retail', title: 'People map' },
            owners: [],
            systems: [],
            integrations: [],
        });
        expect(res.body.data.content.meta.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('creates a version with the full sample map', async () => {
        const res = await request(app)
            .post(`/v1/projects/${projectId}/versions`)
            .send({ label: 'as-is', content: sampleContent })
            .expect(200);
        expect(res.body.data.content).toEqual(sampleContent);
    });

    it('responds 400 if the content has an unknown property', async () => {
        const res = await request(app)
            .post(`/v1/projects/${projectId}/versions`)
            .send({
                label: 'x',
                content: { ...sampleContent, extra: true },
            })
            .expect(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(res.body.error.details[0].field).toBe('content');
    });

    it('responds 400 to an invalid enum and points at the field', async () => {
        const content = structuredClone(sampleContent);
        content.systems[0]!.type = 'mainframe' as never;
        const res = await request(app)
            .post(`/v1/projects/${projectId}/versions`)
            .send({ label: 'x', content })
            .expect(400);
        expect(res.body.error.details[0].field).toBe('content.systems.0.type');
    });

    it('responds 400 if an integration points at an unknown system', async () => {
        const content = structuredClone(sampleContent);
        content.integrations[0]!.to = 'ghost';
        const res = await request(app)
            .post(`/v1/projects/${projectId}/versions`)
            .send({ label: 'x', content })
            .expect(400);
        expect(res.body.error.details[0]).toEqual({
            field: 'content.integrations.0.to',
            message: 'unknown system "ghost"',
        });
    });

    it('responds 400 to duplicate system ids', async () => {
        const content = structuredClone(sampleContent);
        content.systems[1]!.id = content.systems[0]!.id;
        const res = await request(app)
            .post(`/v1/projects/${projectId}/versions`)
            .send({ label: 'x', content })
            .expect(400);
        expect(res.body.error.details[0].field).toBe('content.systems.1.id');
    });

    it('responds 404 if the project does not exist', async () => {
        await request(app)
            .post(`/v1/projects/${MISSING_ID}/versions`)
            .send({ label: 'x' })
            .expect(404);
    });
});

describe('GET /v1/projects/:projectId/versions', () => {
    it('lists versions without content, most recent first', async () => {
        const first = await createVersion(projectId);
        await new Promise((r) => setTimeout(r, 2));
        const second = await createVersion(projectId);
        const res = await request(app)
            .get(`/v1/projects/${projectId}/versions`)
            .expect(200);
        expect(res.body.data.map((v: { id: string }) => v.id)).toEqual([
            second,
            first,
        ]);
        expect(res.body.data[0]).not.toHaveProperty('content');
    });

    it('responds 404 if the project does not exist', async () => {
        await request(app)
            .get(`/v1/projects/${MISSING_ID}/versions`)
            .expect(404);
    });
});

describe('GET /v1/versions/:versionId', () => {
    it('returns the version with its content', async () => {
        const id = await createVersion(projectId, { content: sampleContent });
        const res = await request(app).get(`/v1/versions/${id}`).expect(200);
        expect(res.body.data.content.systems).toHaveLength(
            sampleContent.systems.length,
        );
    });

    it('responds 404 to an unknown id', async () => {
        await request(app).get(`/v1/versions/${MISSING_ID}`).expect(404);
    });
});

describe('PATCH /v1/versions/:versionId', () => {
    it('updates label and notes without touching the content', async () => {
        const id = await createVersion(projectId, { content: sampleContent });
        const res = await request(app)
            .patch(`/v1/versions/${id}`)
            .send({ label: 'renamed', notes: 'n' })
            .expect(200);
        expect(res.body.data).toMatchObject({ label: 'renamed', notes: 'n' });
        expect(res.body.data.content).toEqual(sampleContent);
    });

    it('replaces the whole content', async () => {
        const id = await createVersion(projectId, { content: sampleContent });
        const content = structuredClone(sampleContent);
        content.integrations = [];
        const res = await request(app)
            .patch(`/v1/versions/${id}`)
            .send({ content })
            .expect(200);
        expect(res.body.data.content.integrations).toEqual([]);
        expect(res.body.data.content.systems).toHaveLength(
            sampleContent.systems.length,
        );
    });

    it('responds 400 to invalid content and leaves the stored one unchanged', async () => {
        const id = await createVersion(projectId, { content: sampleContent });
        await request(app)
            .patch(`/v1/versions/${id}`)
            .send({ content: { meta: {} } })
            .expect(400);
        const res = await request(app).get(`/v1/versions/${id}`).expect(200);
        expect(res.body.data.content).toEqual(sampleContent);
    });

    it('responds 404 to an unknown id', async () => {
        await request(app)
            .patch(`/v1/versions/${MISSING_ID}`)
            .send({ label: 'x' })
            .expect(404);
    });
});

describe('DELETE /v1/versions/:versionId', () => {
    it('deletes the version', async () => {
        const id = await createVersion(projectId);
        await request(app).delete(`/v1/versions/${id}`).expect(200);
        await request(app).get(`/v1/versions/${id}`).expect(404);
    });

    it('deleting the original sets id_cloned_from to null on the copy', async () => {
        const id = await createVersion(projectId);
        const clone = await request(app)
            .post(`/v1/versions/${id}/clone`)
            .expect(200);
        await request(app).delete(`/v1/versions/${id}`).expect(200);
        const res = await request(app)
            .get(`/v1/versions/${clone.body.data.id}`)
            .expect(200);
        expect(res.body.data.id_cloned_from).toBeNull();
    });

    it('responds 404 to an unknown id', async () => {
        await request(app).delete(`/v1/versions/${MISSING_ID}`).expect(404);
    });
});

describe('POST /v1/versions/:versionId/clone', () => {
    it('clones into the same project with label "(copy)" and the same content', async () => {
        const id = await createVersion(projectId, {
            label: 'as-is',
            notes: 'n',
            content: sampleContent,
        });
        const res = await request(app)
            .post(`/v1/versions/${id}/clone`)
            .expect(200);
        expect(res.body.data.id).not.toBe(id);
        expect(res.body.data).toMatchObject({
            id_project: projectId,
            id_cloned_from: id,
            label: 'as-is (copy)',
            notes: 'n',
        });
        expect(res.body.data.content).toEqual(sampleContent);
    });

    it('accepts a label and a target project', async () => {
        const id = await createVersion(projectId);
        const organizationId = await createOrganization();
        const otherProject = await createProject(organizationId);
        const res = await request(app)
            .post(`/v1/versions/${id}/clone`)
            .send({ label: 'to-be', id_project: otherProject })
            .expect(200);
        expect(res.body.data).toMatchObject({
            id_project: otherProject,
            label: 'to-be',
        });
    });

    it('responds 404 if the target project does not exist', async () => {
        const id = await createVersion(projectId);
        await request(app)
            .post(`/v1/versions/${id}/clone`)
            .send({ id_project: MISSING_ID })
            .expect(404);
    });

    it('responds 404 to an unknown id', async () => {
        await request(app).post(`/v1/versions/${MISSING_ID}/clone`).expect(404);
    });
});
