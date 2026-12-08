import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { setupTestDB, teardownTestDB } from './setup.js';

const app = createApp();

describe('Phase 4 — Optimization & AI Assistant', () => {
  let token = '';
  let layoutId = '';

  beforeAll(async () => {
    await setupTestDB();
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'AI Architect',
      email: 'ai@habitatx.space',
      password: 'Password123',
    });
    token = res.body.data.token;

    const mRes = await request(app)
      .post('/api/v1/missions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        missionName: 'Mars Transit Habitat',
        destination: 'Mars',
        crewSize: 4,
        missionDuration: 240,
        habitatShape: 'Rectangular',
        dimensions: { length: 16, width: 10, height: 3.5 },
        seedStarterZones: false,
      });
    layoutId = mRes.body.data.layout._id;

    // Seed a layout with overlap + noise conflict
    await request(app)
      .put(`/api/v1/layouts/${layoutId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        zones: [
          { zoneId: 'z_sleep', type: 'sleeping', name: 'Sleep Quarters', x: 0.5, y: 0.5, width: 4, height: 3, noiseLevel: 25 },
          { zoneId: 'z_exer', type: 'exercise', name: 'Exercise Area', x: 3.5, y: 0.5, width: 3, height: 3, noiseLevel: 75 },
          { zoneId: 'z_corr', type: 'corridor', name: 'Corridor', x: 0.5, y: 4.0, width: 10, height: 1.5, noiseLevel: 40 },
          { zoneId: 'z_exit', type: 'emergency_exit', name: 'Exit 1', x: 10.6, y: 4.0, width: 1.5, height: 1.5, noiseLevel: 20 },
        ],
      });
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('generates optimization suggestions that resolve conflicts and raise score', async () => {
    const res = await request(app)
      .post(`/api/v1/optimization/${layoutId}/suggestions`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.optimizedScore).toBeGreaterThan(res.body.data.originalScore);
    expect(res.body.data.changes.length).toBeGreaterThan(0);

    // Apply optimization and confirm version snapshot created
    const applyRes = await request(app)
      .post(`/api/v1/optimization/${layoutId}/apply`)
      .set('Authorization', `Bearer ${token}`)
      .send({ proposedZones: res.body.data.proposedZones });

    expect(applyRes.status).toBe(200);
    expect(applyRes.body.data.layout.version).toBe(2);
    expect(applyRes.body.data.score.criticalCount).toBe(0);
  });

  it('responds to NL commands with validated structured actions and requires confirmation to execute', async () => {
    const chatRes = await request(app)
      .post('/api/v1/assistant/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({
        layoutId,
        message: 'Move the exercise area away from the sleeping zone.',
        language: 'hi',
      });

    expect(chatRes.status).toBe(200);
    expect(chatRes.body.data.reply).toContain('हिंदी');
    expect(chatRes.body.data.requiresConfirmation).toBe(true);
    expect(chatRes.body.data.proposedActions[0].action).toBe('MOVE_ZONE');

    // Unconfirmed execution must be rejected
    const unconfirmed = await request(app)
      .post('/api/v1/assistant/execute')
      .set('Authorization', `Bearer ${token}`)
      .send({
        layoutId,
        actions: chatRes.body.data.proposedActions,
        confirmed: false,
      });
    expect(unconfirmed.status).toBe(400);

    // Confirmed execution succeeds
    const confirmed = await request(app)
      .post('/api/v1/assistant/execute')
      .set('Authorization', `Bearer ${token}`)
      .send({
        layoutId,
        actions: chatRes.body.data.proposedActions,
        confirmed: true,
      });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.applied).toHaveLength(1);
  });

  it('uses Groq chat completions API with openai/gpt-oss-120b when GROQ_API_KEY is configured', async () => {
    const prevKey = env.groqApiKey;
    const prevModel = env.groqModel;
    env.groqApiKey = 'test_groq_key';
    env.groqModel = 'openai/gpt-oss-120b';

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content:
                'Relocating exercise module to maximize acoustic isolation.\n```actions\n[{"action":"MOVE_ZONE","zoneId":"z_exer","position":{"x":12,"y":6}}]\n```',
            },
          },
        ],
      }),
    });

    try {
      const statusRes = await request(app)
        .get('/api/v1/assistant/status')
        .set('Authorization', `Bearer ${token}`);
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.provider).toBe('groq');
      expect(statusRes.body.data.model).toBe('openai/gpt-oss-120b');

      const chatRes = await request(app)
        .post('/api/v1/assistant/chat')
        .set('Authorization', `Bearer ${token}`)
        .send({
          layoutId,
          message: 'Improve acoustic isolation for the exercise bay.',
        });

      expect(chatRes.status).toBe(200);
      expect(chatRes.body.data.provider).toBe('groq');
      expect(chatRes.body.data.model).toBe('openai/gpt-oss-120b');
      expect(chatRes.body.data.reply).toContain('Relocating exercise module');
      expect(chatRes.body.data.proposedActions).toEqual([
        { action: 'MOVE_ZONE', zoneId: 'z_exer', position: { x: 12, y: 6 } },
      ]);

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [calledUrl, calledInit] = fetchSpy.mock.calls[0];
      expect(calledUrl).toBe('https://api.groq.com/openai/v1/chat/completions');
      expect(calledInit.headers.Authorization).toBe('Bearer test_groq_key');
    } finally {
      fetchSpy.mockRestore();
      env.groqApiKey = prevKey;
      env.groqModel = prevModel;
    }
  });
});
