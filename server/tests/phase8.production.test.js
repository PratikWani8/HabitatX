import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupTestDB, teardownTestDB } from './setup.js';
import { env, isOriginAllowed, validateProductionEnv } from '../src/config/env.js';
import { sanitizeInputs } from '../src/middleware/sanitize.js';

const app = createApp();

describe('Phase 8 — Production Readiness & Hardening', () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('reports connected database readiness on /api/v1/ready and /api/v1/health', async () => {
    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body.data.database).toBe('connected');

    const ready = await request(app).get('/api/v1/ready');
    expect(ready.status).toBe(200);
    expect(ready.body.data.status).toBe('ready');
    expect(ready.body.data.database).toBe('connected');
  });

  it('rejects missing or placeholder JWT_SECRET when NODE_ENV=production', () => {
    const prevNodeEnv = env.nodeEnv;
    const prevSecret = process.env.JWT_SECRET;

    try {
      env.nodeEnv = 'production';
      process.env.JWT_SECRET = 'habitatx_dev_jwt_secret_change_in_production_2026';
      expect(() => validateProductionEnv()).toThrow(/JWT_SECRET/);

      process.env.JWT_SECRET = 'short-secret';
      expect(() => validateProductionEnv()).toThrow(/JWT_SECRET/);

      process.env.JWT_SECRET = 'a'.repeat(32);
      expect(() => validateProductionEnv()).not.toThrow();
    } finally {
      env.nodeEnv = prevNodeEnv;
      if (prevSecret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = prevSecret;
      }
    }
  });

  it('validates CORS origins cleanly', () => {
    const prevAllowed = [...env.allowedOrigins];
    try {
      env.allowedOrigins = ['https://habitatx.example.com', 'https://app.habitatx.example.com'];
      expect(isOriginAllowed(undefined)).toBe(true);
      expect(isOriginAllowed('https://habitatx.example.com/')).toBe(true);
      expect(isOriginAllowed('https://app.habitatx.example.com')).toBe(true);
      expect(isOriginAllowed('https://evil.example.com')).toBe(false);
    } finally {
      env.allowedOrigins = prevAllowed;
    }
  });

  it('strips NoSQL operator keys and prototype-pollution properties in sanitizeInputs', () => {
    const req = {
      body: {
        email: 'engineer@habitatx.space',
        $where: 'malicious()',
        nested: { $ne: '', 'dotted.key': 'bad', safe: 42 },
      },
      query: { $gt: '0', page: '1' },
      params: { id: '507f1f77bcf86cd799439011' },
    };
    let nextCalled = false;
    sanitizeInputs(req, {}, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(true);
    expect(req.body.$where).toBeUndefined();
    expect(req.body.nested.$ne).toBeUndefined();
    expect(req.body.nested['dotted.key']).toBeUndefined();
    expect(req.body.nested.safe).toBe(42);
    expect(req.query.$gt).toBeUndefined();
    expect(req.query.page).toBe('1');
  });

  it('rejects malformed ObjectId route params with 400 before querying MongoDB', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Sec Tester',
      email: 'sec@habitatx.space',
      password: 'Password123',
    });
    const token = reg.body.data.token;

    const badLayout = await request(app)
      .get('/api/v1/layouts/not-a-valid-object-id')
      .set('Authorization', `Bearer ${token}`);
    expect(badLayout.status).toBe(400);
    expect(badLayout.body.success).toBe(false);

    const badMissionQuery = await request(app)
      .get('/api/v1/layouts?missionId=invalid-id')
      .set('Authorization', `Bearer ${token}`);
    expect(badMissionQuery.status).toBe(400);
  });
});
