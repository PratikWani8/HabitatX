import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupTestDB, teardownTestDB } from './setup.js';
import { calculateHabitatMetrics } from '../src/utils/geometry.js';

const app = createApp();

describe('Phase 2 — Missions, Layouts, Geometry & Ownership', () => {
  let tokenA = '';
  let tokenB = '';
  let missionId = '';
  let layoutId = '';

  beforeAll(async () => {
    await setupTestDB();
    const resA = await request(app).post('/api/v1/auth/register').send({
      name: 'User Alpha',
      email: 'alpha@habitatx.space',
      password: 'Password123',
    });
    tokenA = resA.body.data.token;

    const resB = await request(app).post('/api/v1/auth/register').send({
      name: 'User Beta',
      email: 'beta@habitatx.space',
      password: 'Password123',
    });
    tokenB = resB.body.data.token;
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('calculates exact rectangular and cylindrical habitat volumes', () => {
    const rect = calculateHabitatMetrics('Rectangular', { length: 16, width: 10, height: 3.5 }, 0.85);
    expect(rect.floorArea).toBe(160);
    expect(rect.internalVolume).toBe(560);
    expect(rect.usableVolume).toBe(476);

    const cyl = calculateHabitatMetrics('Cylindrical', { diameter: 10, height: 4 }, 0.8);
    expect(cyl.floorArea).toBeCloseTo(Math.PI * 25, 1);
    expect(cyl.internalVolume).toBeCloseTo(Math.PI * 25 * 4, 1);
  });

  it('creates a mission with auto-generated layout and updates dashboard stats', async () => {
    const res = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        missionName: 'Lunar South Pole Outpost',
        destination: 'Moon',
        crewSize: 4,
        missionDuration: 180,
        habitatShape: 'Rectangular',
        dimensions: { length: 16, width: 10, height: 3.5 },
        seedStarterZones: true,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.mission.calculatedMetrics.internalVolume).toBe(560);
    expect(res.body.data.layout).toBeTruthy();
    missionId = res.body.data.mission._id;
    layoutId = res.body.data.layout._id;
  });

  it('saves zone geometry and preserves exact configuration on reopen (Test Case 8)', async () => {
    const updatedZones = [
      {
        zoneId: 'z_sleep_1',
        type: 'sleeping',
        name: 'Crew Quarters 1',
        x: 1.5,
        y: 2.0,
        width: 3.5,
        height: 2.5,
        rotation: 90,
        capacity: 2,
        noiseLevel: 24,
        color: '#3B82F6',
      },
    ];

    const saveRes = await request(app)
      .put(`/api/v1/layouts/${layoutId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ zones: updatedZones });

    expect(saveRes.status).toBe(200);
    expect(saveRes.body.data.occupiedArea).toBeCloseTo(8.75, 2);

    const reopenRes = await request(app)
      .get(`/api/v1/layouts/${layoutId}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.data.zones).toHaveLength(1);
    expect(reopenRes.body.data.zones[0].x).toBe(1.5);
    expect(reopenRes.body.data.zones[0].rotation).toBe(90);
    expect(reopenRes.body.data.zones[0].width).toBe(3.5);
  });

  it('denies access when another user attempts to read or modify a layout (Test Case 7)', async () => {
    const getRes = await request(app)
      .get(`/api/v1/layouts/${layoutId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(getRes.status).toBe(403);

    const putRes = await request(app)
      .put(`/api/v1/layouts/${layoutId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ layoutName: 'Hijacked' });
    expect(putRes.status).toBe(403);

    const missionRes = await request(app)
      .get(`/api/v1/missions/${missionId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(missionRes.status).toBe(403);
  });

  it('duplicates a layout and creates a version snapshot', async () => {
    const dupRes = await request(app)
      .post(`/api/v1/layouts/${layoutId}/duplicate`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(dupRes.status).toBe(201);
    expect(dupRes.body.data.layoutName).toContain('(Copy)');

    const verRes = await request(app)
      .post(`/api/v1/layouts/${layoutId}/versions`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ note: 'Checkpoint 1' });
    expect(verRes.status).toBe(201);
    expect(verRes.body.data.version).toBe(2);
  });
});
