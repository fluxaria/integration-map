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
    projectId = await createProject(organizationId, { name: 'Mapa People' });
});

describe('POST /v1/projects/:projectId/versions', () => {
    it('crea una versión vacía con meta tomada de organización y proyecto', async () => {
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
            meta: { company: 'Nortia Retail', title: 'Mapa People' },
            owners: [],
            systems: [],
            integrations: [],
        });
        expect(res.body.data.content.meta.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('crea una versión con el JSON completo del POC', async () => {
        const res = await request(app)
            .post(`/v1/projects/${projectId}/versions`)
            .send({ label: 'as-is', content: sampleContent })
            .expect(200);
        expect(res.body.data.content).toEqual(sampleContent);
    });

    it('responde 400 si el content tiene una propiedad desconocida', async () => {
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

    it('responde 400 con un enum inválido y señala el campo', async () => {
        const content = structuredClone(sampleContent);
        content.systems[0]!.type = 'mainframe' as never;
        const res = await request(app)
            .post(`/v1/projects/${projectId}/versions`)
            .send({ label: 'x', content })
            .expect(400);
        expect(res.body.error.details[0].field).toBe('content.systems.0.type');
    });

    it('responde 400 si una integración apunta a un sistema inexistente', async () => {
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

    it('responde 400 con ids de sistema duplicados', async () => {
        const content = structuredClone(sampleContent);
        content.systems[1]!.id = content.systems[0]!.id;
        const res = await request(app)
            .post(`/v1/projects/${projectId}/versions`)
            .send({ label: 'x', content })
            .expect(400);
        expect(res.body.error.details[0].field).toBe('content.systems.1.id');
    });

    it('responde 404 si el proyecto no existe', async () => {
        await request(app)
            .post(`/v1/projects/${MISSING_ID}/versions`)
            .send({ label: 'x' })
            .expect(404);
    });
});

describe('GET /v1/projects/:projectId/versions', () => {
    it('lista las versiones sin content, la más reciente primero', async () => {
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

    it('responde 404 si el proyecto no existe', async () => {
        await request(app)
            .get(`/v1/projects/${MISSING_ID}/versions`)
            .expect(404);
    });
});

describe('GET /v1/versions/:versionId', () => {
    it('devuelve la versión con su content', async () => {
        const id = await createVersion(projectId, { content: sampleContent });
        const res = await request(app).get(`/v1/versions/${id}`).expect(200);
        expect(res.body.data.content.systems).toHaveLength(
            sampleContent.systems.length,
        );
    });

    it('responde 404 con un id inexistente', async () => {
        await request(app).get(`/v1/versions/${MISSING_ID}`).expect(404);
    });
});

describe('PATCH /v1/versions/:versionId', () => {
    it('actualiza label y notes sin tocar el content', async () => {
        const id = await createVersion(projectId, { content: sampleContent });
        const res = await request(app)
            .patch(`/v1/versions/${id}`)
            .send({ label: 'renamed', notes: 'n' })
            .expect(200);
        expect(res.body.data).toMatchObject({ label: 'renamed', notes: 'n' });
        expect(res.body.data.content).toEqual(sampleContent);
    });

    it('reemplaza el content entero', async () => {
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

    it('responde 400 con un content inválido y no modifica el guardado', async () => {
        const id = await createVersion(projectId, { content: sampleContent });
        await request(app)
            .patch(`/v1/versions/${id}`)
            .send({ content: { meta: {} } })
            .expect(400);
        const res = await request(app).get(`/v1/versions/${id}`).expect(200);
        expect(res.body.data.content).toEqual(sampleContent);
    });

    it('responde 404 con un id inexistente', async () => {
        await request(app)
            .patch(`/v1/versions/${MISSING_ID}`)
            .send({ label: 'x' })
            .expect(404);
    });
});

describe('DELETE /v1/versions/:versionId', () => {
    it('borra la versión', async () => {
        const id = await createVersion(projectId);
        await request(app).delete(`/v1/versions/${id}`).expect(200);
        await request(app).get(`/v1/versions/${id}`).expect(404);
    });

    it('borrar el original deja id_cloned_from a null en la copia', async () => {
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

    it('responde 404 con un id inexistente', async () => {
        await request(app).delete(`/v1/versions/${MISSING_ID}`).expect(404);
    });
});

describe('POST /v1/versions/:versionId/clone', () => {
    it('clona en el mismo proyecto con label "(copy)" y el mismo content', async () => {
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

    it('acepta label y proyecto destino', async () => {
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

    it('responde 404 si el proyecto destino no existe', async () => {
        const id = await createVersion(projectId);
        await request(app)
            .post(`/v1/versions/${id}/clone`)
            .send({ id_project: MISSING_ID })
            .expect(404);
    });

    it('responde 404 con un id inexistente', async () => {
        await request(app).post(`/v1/versions/${MISSING_ID}/clone`).expect(404);
    });
});
