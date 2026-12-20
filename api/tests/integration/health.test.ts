import { describe, expect, it } from 'bun:test';
import request from 'supertest';
import { app } from '../helpers/app';

describe('GET /v1/health', () => {
    it('responds ok without envelope', async () => {
        const res = await request(app).get('/v1/health').expect(200);
        expect(res.body).toEqual({ status: 'ok' });
    });
});

describe('GET /v1/diagnostics', () => {
    it('reports that the schema is installed', async () => {
        const res = await request(app).get('/v1/diagnostics').expect(200);
        expect(res.body.status).toBe('ok');
        expect(res.body.db_installed).toBe(true);
    });
});

describe('Unknown routes', () => {
    it('responds 404 NOT_FOUND with an error envelope', async () => {
        const res = await request(app).get('/v1/nope').expect(404);
        expect(res.body.status).toBe(false);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('responds 400 VALIDATION_ERROR to a malformed JSON body', async () => {
        const res = await request(app)
            .post('/v1/nope')
            .set('Content-Type', 'application/json')
            .send('{"broken":')
            .expect(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
