import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupTestDB, teardownTestDB } from './setup.js';

const app = createApp();

describe('Phase 1 — Auth & Dashboard API', () => {
  let token = '';

  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('returns healthy status from /api/v1/health', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('operational');
  });

  it('registers a new engineer with hashed password and returns JWT', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Commander Maya',
      email: 'maya@habitatx.space',
      password: 'Password123',
      organization: 'Orbital Dynamics Lab',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('maya@habitatx.space');
    expect(res.body.data.user.password).toBeUndefined();
    token = res.body.data.token;
  });

  it('rejects duplicate email registration', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Duplicate',
      email: 'maya@habitatx.space',
      password: 'Password123',
    });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and rejects wrong password', async () => {
    const bad = await request(app).post('/api/v1/auth/login').send({
      email: 'maya@habitatx.space',
      password: 'WrongPassword1',
    });
    expect(bad.status).toBe(401);

    const good = await request(app).post('/api/v1/auth/login').send({
      email: 'maya@habitatx.space',
      password: 'Password123',
    });
    expect(good.status).toBe(200);
    expect(good.body.data.token).toBeTruthy();
    token = good.body.data.token;
  });

  it('blocks protected endpoints without JWT and serves profile with JWT', async () => {
    const unauth = await request(app).get('/api/v1/auth/me');
    expect(unauth.status).toBe(401);

    const auth = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(auth.status).toBe(200);
    expect(auth.body.data.user.name).toBe('Commander Maya');
  });

  it('returns empty-state real dashboard overview and analytics for new user', async () => {
    const ov = await request(app)
      .get('/api/v1/dashboard/overview')
      .set('Authorization', `Bearer ${token}`);
    expect(ov.status).toBe(200);
    expect(ov.body.data.totalDesigns).toBe(0);
    expect(ov.body.data.activeMissions).toBe(0);

    const an = await request(app)
      .get('/api/v1/dashboard/analytics')
      .set('Authorization', `Bearer ${token}`);
    expect(an.status).toBe(200);
    expect(Array.isArray(an.body.data.scoreDistribution)).toBe(true);

    const rp = await request(app)
      .get('/api/v1/dashboard/recent-projects')
      .set('Authorization', `Bearer ${token}`);
    expect(rp.status).toBe(200);
    expect(rp.body.data).toEqual([]);
  });
});
