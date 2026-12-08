import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupTestDB, teardownTestDB } from './setup.js';

const app = createApp();

describe('Phase 3 — Engineering Validation, Evacuation Graph & Scoring', () => {
  let token = '';
  let missionId = '';
  let layoutId = '';

  beforeAll(async () => {
    await setupTestDB();
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Validation Engineer',
      email: 'val@habitatx.space',
      password: 'Password123',
    });
    token = res.body.data.token;

    const mRes = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        missionName: 'Validation Test Mission',
        destination: 'Moon',
        crewSize: 4,
        missionDuration: 180,
        habitatShape: 'Rectangular',
        dimensions: { length: 16, width: 10, height: 3.5 },
        createInitialLayout: true,
        seedStarterZones: false,
      });

    missionId = mRes.body.data.mission._id;
    layoutId = mRes.body.data.layout._id;
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('Test Case 1: detects overlapping zones as a critical error', async () => {
    await request(app)
      .put(`/api/v1/layouts/${layoutId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        zones: [
          { zoneId: 'z1', type: 'sleeping', name: 'Sleep A', x: 1, y: 1, width: 4, height: 3 },
          { zoneId: 'z2', type: 'work', name: 'Work A', x: 3, y: 2, width: 4, height: 3 },
        ],
      });

    const valRes = await request(app)
      .post(`/api/v1/validation/${layoutId}/run`)
      .set('Authorization', `Bearer ${token}`);

    expect(valRes.status).toBe(200);
    const overlapIssue = valRes.body.data.issues.find((i) => i.category === 'Zone Overlap');
    expect(overlapIssue).toBeTruthy();
    expect(overlapIssue.severity).toBe('critical');
    expect(overlapIssue.location.overlapArea).toBeCloseTo(4, 1);
  });

  it('Test Case 2: flags exercise zone adjacent to sleeping zone as a noise conflict warning', async () => {
    await request(app)
      .put(`/api/v1/layouts/${layoutId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        zones: [
          {
            zoneId: 'z_sleep',
            type: 'sleeping',
            name: 'Sleep Quarters',
            x: 1,
            y: 1,
            width: 3,
            height: 3,
            noiseLevel: 25,
          },
          {
            zoneId: 'z_exer',
            type: 'exercise',
            name: 'Exercise Bay',
            x: 4.1,
            y: 1,
            width: 3,
            height: 3,
            noiseLevel: 75,
          },
        ],
      });

    const valRes = await request(app)
      .post(`/api/v1/validation/${layoutId}/run`)
      .set('Authorization', `Bearer ${token}`);

    const noiseIssue = valRes.body.data.issues.find((i) => i.category === 'Noise Conflict');
    expect(noiseIssue).toBeTruthy();
    expect(noiseIssue.severity).toBe('warning');
  });

  it('Test Case 3 & 4: flags blocked emergency exit and unreachable crew zone as critical', async () => {
    await request(app)
      .put(`/api/v1/layouts/${layoutId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        zones: [
          { zoneId: 'z_sleep', type: 'sleeping', name: 'Isolated Quarters', x: 1, y: 1, width: 3, height: 3 },
          { zoneId: 'z_exit', type: 'emergency_exit', name: 'South Hatch', x: 12, y: 7, width: 1.5, height: 1.5 },
          { zoneId: 'z_block', type: 'storage', name: 'Cargo Blocker', x: 12, y: 7, width: 2, height: 2 },
        ],
      });

    const valRes = await request(app)
      .post(`/api/v1/validation/${layoutId}/run`)
      .set('Authorization', `Bearer ${token}`);

    const blocked = valRes.body.data.issues.find((i) => i.category === 'Blocked Emergency Exit');
    const unreachable = valRes.body.data.issues.find((i) => i.category === 'Evacuation Route');
    expect(blocked).toBeTruthy();
    expect(blocked.severity).toBe('critical');
    expect(unreachable).toBeTruthy();
    expect(unreachable.severity).toBe('critical');
    expect(valRes.body.data.evacuationAnalysis.unreachableZones).toContain('Isolated Quarters');
  });

  it('Test Case 5 & Scoring: passes boundary and evacuation checks for a well-connected layout', async () => {
    await request(app)
      .put(`/api/v1/layouts/${layoutId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        zones: [
          { zoneId: 'z_sleep', type: 'sleeping', name: 'Sleep', x: 0.5, y: 0.5, width: 6, height: 3.5, noiseLevel: 25 },
          { zoneId: 'z_corr', type: 'corridor', name: 'Spine', x: 0.5, y: 4.1, width: 13, height: 1.5, noiseLevel: 40 },
          { zoneId: 'z_exit1', type: 'emergency_exit', name: 'Exit East', x: 13.7, y: 4.1, width: 1.5, height: 1.5 },
          { zoneId: 'z_exit2', type: 'emergency_exit', name: 'Exit West', x: 0.5, y: 5.7, width: 1.5, height: 1.5 },
          { zoneId: 'z_work', type: 'work', name: 'Lab', x: 6.7, y: 0.5, width: 5, height: 3.5, noiseLevel: 55 },
          { zoneId: 'z_med', type: 'medical', name: 'Med Bay', x: 2.2, y: 5.7, width: 3, height: 2.5, noiseLevel: 30 },
          { zoneId: 'z_food', type: 'food', name: 'Galley', x: 5.4, y: 5.7, width: 3, height: 2.5, noiseLevel: 45 },
          { zoneId: 'z_stor', type: 'storage', name: 'Storage', x: 8.6, y: 5.7, width: 3.5, height: 4, noiseLevel: 30 },
          { zoneId: 'z_hyg', type: 'hygiene', name: 'Hygiene', x: 12.2, y: 1.5, width: 2.5, height: 2.5, noiseLevel: 50 },
          { zoneId: 'z_exer', type: 'exercise', name: 'Exercise', x: 12.2, y: 5.7, width: 3, height: 3, noiseLevel: 75 },
        ],
      });

    const valRes = await request(app)
      .post(`/api/v1/validation/${layoutId}/run`)
      .set('Authorization', `Bearer ${token}`);

    expect(valRes.status).toBe(200);
    expect(valRes.body.data.criticalCount).toBe(0);
    expect(valRes.body.data.overallScore).toBeGreaterThanOrEqual(80);
    expect(valRes.body.data.passedChecks.some((c) => c.category === 'Habitat Boundary')).toBe(true);
    expect(valRes.body.data.passedChecks.some((c) => c.category === 'Evacuation Connectivity')).toBe(true);

    const scoreRes = await request(app)
      .get(`/api/v1/scoring/${layoutId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(scoreRes.status).toBe(200);
    expect(scoreRes.body.data.history.length).toBeGreaterThanOrEqual(4);
  });
});
