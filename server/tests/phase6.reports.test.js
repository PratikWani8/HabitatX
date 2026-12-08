import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupTestDB, teardownTestDB } from './setup.js';

const app = createApp();

describe('Phase 6 — Mission Reports (PDF, CSV, JSON)', () => {
  let token = '';
  let otherToken = '';
  let layoutId = '';
  let reportId = '';

  beforeAll(async () => {
    await setupTestDB();
    const resA = await request(app).post('/api/v1/auth/register').send({
      name: 'Report Lead',
      email: 'reports@habitatx.space',
      password: 'Password123',
    });
    token = resA.body.data.token;

    const resB = await request(app).post('/api/v1/auth/register').send({
      name: 'Other User',
      email: 'other@habitatx.space',
      password: 'Password123',
    });
    otherToken = resB.body.data.token;

    const mRes = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        missionName: 'Gateway Orbital Station',
        destination: 'Low Earth Orbit',
        crewSize: 4,
        missionDuration: 90,
        habitatShape: 'Rectangular',
        dimensions: { length: 14, width: 8, height: 3.5 },
        seedStarterZones: true,
      });
    layoutId = mRes.body.data.layout._id;
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('generates a report backed by real project data and exports PDF, CSV, and JSON', async () => {
    const genRes = await request(app)
      .post('/api/v1/reports/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ layoutId, reportType: 'full' });

    expect(genRes.status).toBe(201);
    reportId = genRes.body.data._id;
    expect(genRes.body.data.reportMetadata.snapshot.mission.missionName).toBe(
      'Gateway Orbital Station'
    );

    const jsonRes = await request(app)
      .get(`/api/v1/reports/${reportId}/download?format=json`)
      .set('Authorization', `Bearer ${token}`);
    expect(jsonRes.status).toBe(200);
    expect(jsonRes.headers['content-type']).toContain('application/json');

    const csvRes = await request(app)
      .get(`/api/v1/reports/${reportId}/download?format=csv`)
      .set('Authorization', `Bearer ${token}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('RecordType,ID');

    const pdfRes = await request(app)
      .get(`/api/v1/reports/${reportId}/download?format=pdf`)
      .set('Authorization', `Bearer ${token}`)
      .buffer(true);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.body.slice(0, 4).toString()).toBe('%PDF');
  });

  it('denies report access to other users', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/${reportId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(res.status).toBe(403);
  });
});
