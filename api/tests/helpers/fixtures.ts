import request from 'supertest';
import sample from '../fixtures/architecture.sample.json';
import { app } from './app';

// Fixtures always go through the API, never straight to the DB, so a test
// exercises the same path the frontend will.
export const MISSING_ID = '00000000-0000-0000-0000-00000000dead';

let seq = 0;
export function nextSeq(): number {
    seq += 1;
    return seq;
}

export const sampleContent = sample;

export async function createOrganization(
    overrides: Record<string, unknown> = {},
): Promise<string> {
    const n = nextSeq();
    const res = await request(app)
        .post('/v1/organizations')
        .send({ name: `Org ${n}`, slug: `org-${n}`, ...overrides })
        .expect(200);
    return res.body.data.id as string;
}

export async function createProject(
    organizationId: string,
    overrides: Record<string, unknown> = {},
): Promise<string> {
    const n = nextSeq();
    const res = await request(app)
        .post(`/v1/organizations/${organizationId}/projects`)
        .send({ name: `Project ${n}`, slug: `project-${n}`, ...overrides })
        .expect(200);
    return res.body.data.id as string;
}

export async function createVersion(
    projectId: string,
    overrides: Record<string, unknown> = {},
): Promise<string> {
    const n = nextSeq();
    const res = await request(app)
        .post(`/v1/projects/${projectId}/versions`)
        .send({ label: `v${n}`, ...overrides })
        .expect(200);
    return res.body.data.id as string;
}
