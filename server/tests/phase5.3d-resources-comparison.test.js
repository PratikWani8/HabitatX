import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupTestDB, teardownTestDB } from './setup.js';

const app = createApp();

describe('Phase 5 — 3D Visualization, Resources, Evacuation Sim & Comparison', () => {
  let token = '';
  let layout1 = '';
  let layout2 = '';

  beforeAll(async () => {
    await setupTestDB();
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Systems Engineer',
      email: 'sys@habitatx.space',
      password: 'Password123',
    });
    token = res.body.data.token;

    const m1 = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        missionName: 'Lunar Alpha',
        destination: 'Moon',
        crewSize: 4,
        missionDuration: 180,
        habitatShape: 'Rectangular',
        dimensions: { length: 16, width: 10, height: 3.5 },
        seedStarterZones: true,
      });
    layout1 = m1.body.data.layout._id;

    const dup = await request(app)
      .post(`/api/v1/layouts/${layout1}/duplicate`)
      .set('Authorization', `Bearer ${token}`);
    layout2 = dup.body.data._id;

    await request(app).post(`/api/v1/validation/${layout1}/run`).set('Authorization', `Bearer ${token}`);
    await request(app).post(`/api/v1/validation/${layout2}/run`).set('Authorization', `Bearer ${token}`);
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('Test Case 6: recalculates resource and storage requirements when mission duration increases', async () => {
    const shortRes = await request(app)
      .post('/api/v1/resources/calculate')
      .set('Authorization', `Bearer ${token}`)
      .send({ crewSize: 4, missionDuration: 60, waterRecyclingEfficiency: 85 });

    const longRes = await request(app)
      .post('/api/v1/resources/calculate')
      .set('Authorization', `Bearer ${token}`)
      .send({ crewSize: 4, missionDuration: 180, waterRecyclingEfficiency: 85 });

    expect(shortRes.status).toBe(200);
    expect(longRes.status).toBe(200);

    const shortWater = shortRes.body.data.items.find((i) => i.key === 'water');
    const longWater = longRes.body.data.items.find((i) => i.key === 'water');
    expect(longWater.totalGross).toBeCloseTo(shortWater.totalGross * 3, 1);
    expect(longWater.totalNetResupply).toBeLessThan(longWater.totalGross);
    expect(longRes.body.data.summary.totalStorageVolumeM3).toBeGreaterThan(
      shortRes.body.data.summary.totalStorageVolumeM3
    );
  });

  it('generates 3D scene synchronized with 2D zones and simulates exit blockage', async () => {
    const visRes = await request(app)
      .get(`/api/v1/visualization/${layout1}`)
      .set('Authorization', `Bearer ${token}`);
    expect(visRes.status).toBe(200);
    expect(visRes.body.data.hull.width).toBe(16);
    expect(visRes.body.data.zones.length).toBeGreaterThan(0);

    const exitZone = visRes.body.data.zones.find((z) => z.type === 'emergency_exit');
    const evacRes = await request(app)
      .post(`/api/v1/evacuation/${layout1}/simulate`)
      .set('Authorization', `Bearer ${token}`)
      .send({ disabledExitIds: [exitZone.zoneId] });
    expect(evacRes.status).toBe(200);
    expect(evacRes.body.data.accessibleExits).toBe(0);
    expect(evacRes.body.data.unreachableZones.length).toBeGreaterThan(0);
  });

  it('creates and retrieves a side-by-side comparison of layouts', async () => {
    const cmpRes = await request(app)
      .post('/api/v1/comparisons')
      .set('Authorization', `Bearer ${token}`)
      .send({
        comparisonName: 'Lunar Trade Study 1',
        layoutIds: [layout1, layout2],
      });

    expect(cmpRes.status).toBe(201);
    expect(cmpRes.body.data.rows).toHaveLength(2);
    expect(cmpRes.body.data.bestByCategory.overallScore).toBeTruthy();
  });
});
