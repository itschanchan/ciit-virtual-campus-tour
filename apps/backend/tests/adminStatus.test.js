import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import app from '../index.js';
import Admin from '../models/Admins.js';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

describe('Admin Status API', () => {
  let adminToken;
  let adminId;

  beforeEach(async () => {
    const admin = new Admin({
      username: 'testadmin',
      email: 'test@ciit.edu',
      password: 'password123',
      first_name: 'Test',
      last_name: 'Admin',
      date_of_birth: new Date('1990-01-01'),
      address: 'Test Address',
      contact_number: '1234567890',
      role: 'admin',
    });
    await admin.save();
    adminId = admin._id.toString();

    adminToken = jwt.sign(
      { adminId, username: 'testadmin', role: 'admin' },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: '15m' }
    );
  });

  afterEach(async () => {
    await Admin.deleteMany({});
  });

  describe('GET /api/admin/status', () => {
    it('returns all three status fields', async () => {
      const response = await request(app)
        .get('/api/admin/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('mongodb');
      expect(response.body).toHaveProperty('analyticsIndexes');
      expect(response.body).toHaveProperty('api');
      expect(response.body).toHaveProperty('checkedAt');
    });

    it('returns valid mongodb status', async () => {
      const response = await request(app)
        .get('/api/admin/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(['connected', 'disconnected', 'connecting', 'error']).toContain(response.body.mongodb);
    });

    it('returns valid analytics indexes status', async () => {
      const response = await request(app)
        .get('/api/admin/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(['ensured', 'missing', 'error']).toContain(response.body.analyticsIndexes);
    });

    it('returns api as running', async () => {
      const response = await request(app)
        .get('/api/admin/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(['running', 'degraded']).toContain(response.body.api);
    });

    it('returns checkedAt as ISO date string', async () => {
      const response = await request(app)
        .get('/api/admin/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(() => new Date(response.body.checkedAt)).not.toThrow();
      expect(new Date(response.body.checkedAt).toISOString()).toBe(response.body.checkedAt);
    });

    it('returns 401 without token', async () => {
      await request(app)
        .get('/api/admin/status')
        .expect(401);
    });

    it('responds within reasonable time', async () => {
      const start = Date.now();
      await request(app)
        .get('/api/admin/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(5000); // 5 second requirement
    });
  });
});