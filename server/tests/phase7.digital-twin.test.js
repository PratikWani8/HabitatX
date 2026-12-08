import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupTestDB, teardownTestDB } from './setup.js';

const app = createApp();

describe('Digital Twin Backend — Structure, Layers, Measurements & Simulations', () => {
  let tokenA = '';
  let tokenB = '';
  let layoutId = '';

  beforeAll(async () => {
    await setupTestDB();
    const resA = await request(app).post('/api/v1/auth/register').send({
      name: 'Twin Architect',
      email: 'twin@habitatx.space',
      password: 'Password123',
    });
    tokenA = resA.body.data.token;

    const resB = await request(app).post('/api/v1/auth/register').send({
      name: 'Other Engineer',
      email: 'other-twin@habitatx.space',
      password: 'Password123',
    });
    tokenB = resB.body.data.token;

    const mRes = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        missionName: 'Digital Twin Lunar Base',
        destination: 'Moon',
        crewSize: 4,
        missionDuration: 180,
        habitatShape: 'Modular',
        dimensions: {
          height: 3.5,
          modules: [
            { id: 'm1', label: 'Hab Core', x: 0, y: 0, width: 10, height: 8 },
            { id: 'm2', label: 'Lab Wing', x: 10, y: 1, width: 6, height: 6 },
          ],
        },
        seedStarterZones: false,
      });
    layoutId = mRes.body.data.layout._id;

    await request(app)
      .put(`/api/v1/layouts/${layoutId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        zones: [
          { zoneId: 'z_sleep', type: 'sleeping', name: 'Sleep Pods', x: 0.5, y: 0.5, width: 4, height: 3 },
          { zoneId: 'z_work', type: 'work', name: 'Science Lab', x: 4.8, y: 0.5, width: 4, height: 3 },
          { zoneId: 'z_corr', type: 'corridor', name: 'Main Spine', x: 0.5, y: 3.6, width: 12, height: 1.5 },
          { zoneId: 'z_eclss', type: 'life_support', name: 'ECLSS Core', x: 0.5, y: 5.2, width: 3, height: 2 },
          { zoneId: 'z_util', type: 'utility', name: 'Power Bay', x: 3.8, y: 5.2, width: 2.5, height: 2 },
          { zoneId: 'z_exit', type: 'emergency_exit', name: 'Airlock Exit', x: 12.6, y: 3.6, width: 1.5, height: 1.5 },
        ],
      });
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('serves structure, layers, measurements, and latest validation endpoints', async () => {
    const structRes = await request(app)
      .get(`/api/v1/visualization/${layoutId}/structure`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(structRes.status).toBe(200);
    expect(structRes.body.data.hull.shape).toBe('Modular');
    expect(structRes.body.data.exits).toBe(1);

    const layersRes = await request(app)
      .get(`/api/v1/visualization/${layoutId}/layers`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(layersRes.status).toBe(200);
    expect(layersRes.body.data.environment.hasEclss).toBe(true);
    expect(layersRes.body.data.environment.hasUtility).toBe(true);

    const measRes = await request(app)
      .get(`/api/v1/visualization/${layoutId}/measurements`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(measRes.status).toBe(200);
    expect(measRes.body.data.zones).toHaveLength(6);

    await request(app)
      .post(`/api/v1/validation/${layoutId}/run`)
      .set('Authorization', `Bearer ${tokenA}`);
    const latestRes = await request(app)
      .get(`/api/v1/validation/${layoutId}/latest`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(latestRes.status).toBe(200);
    expect(latestRes.body.data.overallScore).toBeGreaterThan(0);
  });

  it('computes graph-based crew movement, evacuation, and resource failure propagation', async () => {
    const crewRes = await request(app)
      .post(`/api/v1/simulations/${layoutId}/crew-movement`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(crewRes.status).toBe(200);
    expect(crewRes.body.data.available).toBe(true);
    expect(crewRes.body.data.paths.length).toBeGreaterThan(0);

    const evacRes = await request(app)
      .post(`/api/v1/simulations/${layoutId}/evacuation`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({});
    expect(evacRes.status).toBe(200);
    expect(evacRes.body.data.accessibleExits).toBe(1);

    const envFailRes = await request(app)
      .post(`/api/v1/simulations/${layoutId}/environment`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ failedZoneIds: ['z_eclss'] });
    expect(envFailRes.status).toBe(200);
    expect(envFailRes.body.data.isApproximateModel).toBe(true);
    const failedState = envFailRes.body.data.zones.find((z) => z.zoneId === 'z_eclss');
    expect(failedState.failed).toBe(true);
    expect(failedState.connectedToEclss).toBe(false);
  });

  it('enforces ownership authorization on visualization and simulation routes', async () => {
    const res1 = await request(app)
      .get(`/api/v1/visualization/${layoutId}/layers`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res1.status).toBe(403);

    const res2 = await request(app)
      .post(`/api/v1/simulations/${layoutId}/crew-movement`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res2.status).toBe(403);
  });
});
