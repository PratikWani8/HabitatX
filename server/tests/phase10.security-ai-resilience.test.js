import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { env, validateProductionEnv } from '../src/config/env.js';
import { applyValidatedActions, generateAssistantReply } from '../src/services/ai/aiAssistantService.js';
import { HabitatLayout } from '../src/models/HabitatLayout.js';
import { Validation } from '../src/models/Validation.js';
import { Report } from '../src/models/Report.js';
import { Comparison } from '../src/models/Comparison.js';
import { setupTestDB, teardownTestDB } from './setup.js';

const app = createApp();

describe('Phase 10 — Security Validation, Cascading Deletes & AI Resilience', () => {
  let tokenA = '';
  let tokenB = '';
  let missionId = '';
  let layoutId1 = '';
  let layoutId2 = '';
  let comparisonId = '';

  beforeAll(async () => {
    await setupTestDB();
    const resA = await request(app).post('/api/v1/auth/register').send({
      name: 'Security Lead',
      email: 'seclead@habitatx.space',
      password: 'Password123',
    });
    tokenA = resA.body.data.token;

    const resB = await request(app).post('/api/v1/auth/register').send({
      name: 'Unauthorized Peer',
      email: 'peer@habitatx.space',
      password: 'Password123',
    });
    tokenB = resB.body.data.token;

    const mRes = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        missionName: 'Resilience Test Mission',
        destination: 'Moon',
        crewSize: 4,
        missionDuration: 180,
        habitatShape: 'Rectangular',
        dimensions: { length: 16, width: 10, height: 3.5 },
        seedStarterZones: true,
      });
    missionId = mRes.body.data.mission._id;
    layoutId1 = mRes.body.data.layout._id;

    const dup = await request(app)
      .post(`/api/v1/layouts/${layoutId1}/duplicate`)
      .set('Authorization', `Bearer ${tokenA}`);
    layoutId2 = dup.body.data._id;

    await request(app)
      .post(`/api/v1/validation/${layoutId1}/run`)
      .set('Authorization', `Bearer ${tokenA}`);

    await request(app)
      .post('/api/v1/reports/generate')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ layoutId: layoutId1, reportType: 'full' });

    const cmp = await request(app)
      .post('/api/v1/comparisons')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ comparisonName: 'Cascade Study', layoutIds: [layoutId1, layoutId2] });
    comparisonId = cmp.body.data.comparison._id;
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('rejects malicious profileImage URLs, corrupt report images, invalid resource inputs, and wildcard CORS in prod', async () => {
    const badProfile = await request(app)
      .put('/api/v1/auth/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ profileImage: 'javascript:alert(1)' });
    expect(badProfile.status).toBe(400);

    const badImgReport = await request(app)
      .post('/api/v1/reports/generate')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ layoutId: layoutId1, reportType: 'full', layoutImageBase64: 'not-a-valid-data-uri' });
    expect(badImgReport.status).toBe(400);

    const badResources = await request(app)
      .post('/api/v1/resources/calculate')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ crewSize: 0, missionDuration: -10 });
    expect(badResources.status).toBe(400);

    const badRules = await request(app)
      .post(`/api/v1/validation/${layoutId1}/run`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ customRules: { injectedKey: 999 } });
    expect(badRules.status).toBe(400);

    const badCompare = await request(app)
      .post('/api/v1/comparisons')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ comparisonName: 'Bad IDs', layoutIds: ['not-an-id', layoutId1] });
    expect(badCompare.status).toBe(400);

    const prevEnv = env.nodeEnv;
    const prevOrigins = [...env.allowedOrigins];
    const prevSecret = process.env.JWT_SECRET;
    try {
      env.nodeEnv = 'production';
      process.env.JWT_SECRET = 'x'.repeat(32);
      env.allowedOrigins = ['*'];
      expect(() => validateProductionEnv()).toThrow(/Wildcard CORS/);
    } finally {
      env.nodeEnv = prevEnv;
      env.allowedOrigins = prevOrigins;
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });

  it('falls back cleanly to deterministic copilot on upstream 429 rate-limit and timeout aborts', async () => {
    const prevKey = env.groqApiKey;
    env.groqApiKey = 'test_key';

    const layout = {
      layoutName: 'Lunar Hab',
      zones: [
        { zoneId: 'z_sl', type: 'sleeping', name: 'Sleep', x: 1, y: 1, width: 3, height: 2.5, noiseLevel: 25 },
        { zoneId: 'z_ex', type: 'exercise', name: 'Gym', x: 4, y: 1, width: 3, height: 2.5, noiseLevel: 75 },
      ],
    };
    const mission = {
      missionName: 'Moon Alpha',
      destination: 'Moon',
      crewSize: 4,
      missionDuration: 180,
      habitatShape: 'Rectangular',
      dimensions: { length: 16, width: 10, height: 3.5 },
    };

    const rateLimitSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 429,
    });
    try {
      const res429 = await generateAssistantReply({
        prompt: 'Move exercise away from sleeping',
        layout,
        mission,
        language: 'mr',
      });
      expect(res429.provider).toBe('deterministic-local');
      expect(res429.reply).toContain('मराठी');
      expect(res429.proposedActions[0].action).toBe('MOVE_ZONE');
    } finally {
      rateLimitSpy.mockRestore();
    }

    const timeoutSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          });
        })
    );
    try {
      const resTimeout = await generateAssistantReply({
        prompt: 'What is my safety score?',
        layout,
        mission,
        language: 'en',
        timeoutMs: 25,
      });
      expect(resTimeout.provider).toBe('deterministic-local');
      expect(resTimeout.reply).toContain('Current Overall Score');
    } finally {
      timeoutSpy.mockRestore();
      env.groqApiKey = prevKey;
    }
  });

  it('rejects out-of-bounds resize/rotate/add AI actions and supports valid mutations', () => {
    const mission = {
      habitatShape: 'Rectangular',
      dimensions: { length: 16, width: 10, height: 3.5 },
    };
    const layout = {
      zones: [
        { zoneId: 'z1', type: 'sleeping', name: 'Sleep', x: 1, y: 1, width: 3, height: 2.5, rotation: 0 },
      ],
    };

    const res = applyValidatedActions(
      [
        { action: 'UNKNOWN_CMD' },
        { action: 'RESIZE_ZONE', zoneId: 'z1', dimensions: { width: 50, height: 3 } },
        { action: 'ROTATE_ZONE', zoneId: 'z1', rotation: 'NaN' },
        { action: 'ADD_ZONE', zone: { type: 'storage', x: 0, y: 0, width: 20, height: 4 } },
        { action: 'CHANGE_ZONE_PROPERTIES', zoneId: 'z1', properties: { name: 'Sleep Prime', acousticIsolation: 12 } },
      ],
      layout,
      mission
    );

    expect(res.applied).toHaveLength(1);
    expect(res.rejected).toHaveLength(4);
    expect(res.zones[0].name).toBe('Sleep Prime');
    expect(res.zones[0].customProperties.acousticIsolation).toBe(12);
  });

  it('enforces ownership across delete/simulation endpoints and cascades cleanup on layout & mission deletion', async () => {
    const unauthDelLayout = await request(app)
      .delete(`/api/v1/layouts/${layoutId1}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(unauthDelLayout.status).toBe(403);

    const unauthDelMission = await request(app)
      .delete(`/api/v1/missions/${missionId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(unauthDelMission.status).toBe(403);

    const unauthDelCmp = await request(app)
      .delete(`/api/v1/comparisons/${comparisonId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(unauthDelCmp.status).toBe(403);

    // Deleting layoutId1 cascades to Validations, Reports, and Comparison.layoutIds
    const delLayoutRes = await request(app)
      .delete(`/api/v1/layouts/${layoutId1}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delLayoutRes.status).toBe(200);

    expect(await Validation.countDocuments({ layoutId: layoutId1 })).toBe(0);
    expect(await Report.countDocuments({ layoutId: layoutId1 })).toBe(0);
    const cmpAfterLayoutDel = await Comparison.findById(comparisonId).lean();
    expect(cmpAfterLayoutDel.layoutIds.map((id) => id.toString())).toEqual([layoutId2]);

    // Deleting mission cascades to remaining layoutId2
    const delMissionRes = await request(app)
      .delete(`/api/v1/missions/${missionId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delMissionRes.status).toBe(200);
    expect(await HabitatLayout.countDocuments({ missionId })).toBe(0);
    const cmpAfterMissionDel = await Comparison.findById(comparisonId).lean();
    expect(cmpAfterMissionDel.layoutIds).toHaveLength(0);
  });
});
