import { describe, expect, it } from 'bun:test';
import request from 'supertest';
import { app } from '../helpers/app';

describe('GET /v1/health', () => {
    it('responde ok sin envelope', async () => {
        const res = await request(app).get('/v1/health').expect(200);
        expect(res.body).toEqual({ status: 'ok' });
    });
});

describe('GET /v1/diagnostics', () => {
    it('informa de que el schema está instalado', async () => {
        const res = await request(app).get('/v1/diagnostics').expect(200);
        expect(res.body.status).toBe('ok');
        expect(res.body.db_installed).toBe(true);
    });
});

describe('Rutas inexistentes', () => {
    it('responde 404 NOT_FOUND con envelope de error', async () => {
        const res = await request(app).get('/v1/nope').expect(404);
        expect(res.body.status).toBe(false);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('responde 400 VALIDATION_ERROR con un body JSON malformado', async () => {
        const res = await request(app)
            .post('/v1/nope')
            .set('Content-Type', 'application/json')
            .send('{"broken":')
            .expect(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
});
