import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '../index.js';
import FloorCustomization from '../models/FloorCustomization.js';
import Admin from '../models/Admins.js';
import jwt from 'jsonwebtoken';

describe('Admin Locations API', () => {
  let adminToken;
  let adminId;

  beforeEach(async () => {
    // Create test admin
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
    await FloorCustomization.deleteMany({});
    await Admin.deleteMany({});
  });

  describe('GET /api/admin/locations', () => {
    it('returns 13 floors in correct order', async () => {
      const response = await request(app)
        .get('/api/admin/locations')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.floors).toHaveLength(13);
      expect(response.body.floors[0].id).toBe('LG');
      expect(response.body.floors[1].id).toBe('UG');
      expect(response.body.floors[2].id).toBe('1F');
      expect(response.body.floors[12].id).toBe('11F');
    });

    it('returns 401 without token', async () => {
      await request(app)
        .get('/api/admin/locations')
        .expect(401);
    });

    it('includes default transcript mapping', async () => {
      const response = await request(app)
        .get('/api/admin/locations')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const lgFloor = response.body.floors.find(f => f.id === 'LG');
      expect(lgFloor.defaultTranscriptFile).toBe('CIIT_Glitch_Virtual_Campus_Transcript_1.md');
      expect(lgFloor.hasDefaultTranscript).toBe(true);
    });
  });

  describe('PUT /api/admin/locations/:floorId', () => {
    it('saves custom name and transcript', async () => {
      const response = await request(app)
        .put('/api/admin/locations/LG')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customName: 'Main Lobby',
          customTranscript: 'Custom transcript content',
        })
        .expect(200);

      expect(response.body.floor.customName).toBe('Main Lobby');
      expect(response.body.floor.effectiveName).toBe('Main Lobby');
      expect(response.body.floor.customTranscript).toBe('Custom transcript content');
      expect(response.body.floor.effectiveTranscript).toBe('Custom transcript content');
      expect(response.body.floor.hasCustomTranscript).toBe(true);
    });

    it('saves only custom name', async () => {
      const response = await request(app)
        .put('/api/admin/locations/UG')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ customName: 'Upper Ground Level' })
        .expect(200);

      expect(response.body.floor.customName).toBe('Upper Ground Level');
      expect(response.body.floor.customTranscript).toBeNull();
    });

    it('saves only custom transcript', async () => {
      const response = await request(app)
        .put('/api/admin/locations/4F')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ customTranscript: 'New transcript' })
        .expect(200);

      expect(response.body.floor.customName).toBeNull();
      expect(response.body.floor.customTranscript).toBe('New transcript');
    });

    it('toggles a floor off and persists the enabled state', async () => {
      const response = await request(app)
        .put('/api/admin/locations/UG')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isEnabled: false })
        .expect(200);

      expect(response.body.floor.isEnabled).toBe(false);

      const list = await request(app)
        .get('/api/admin/locations')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const floor = list.body.floors.find(f => f.id === 'UG');
      expect(floor.isEnabled).toBe(false);
    });

    it('returns 400 when no fields provided', async () => {
      await request(app)
        .put('/api/admin/locations/LG')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({})
        .expect(400);
    });

    it('returns 404 for invalid floorId', async () => {
      await request(app)
        .put('/api/admin/locations/INVALID')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ customName: 'Test' })
        .expect(404);
    });

    it('persists changes across requests', async () => {
      await request(app)
        .put('/api/admin/locations/1F')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ customName: 'First Floor Custom' })
        .expect(200);

      const response = await request(app)
        .get('/api/admin/locations')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const floor = response.body.floors.find(f => f.id === '1F');
      expect(floor.effectiveName).toBe('First Floor Custom');
    });
  });

  describe('GET /api/locations', () => {
    it('returns availability for all fixed floors', async () => {
      const response = await request(app)
        .get('/api/locations')
        .expect(200);

      expect(response.body.floors).toHaveLength(13);
      expect(response.body.floors[0]).toEqual({ id: 'LG', isEnabled: true });
    });

    it('reports a floor as disabled after an admin turns it off', async () => {
      await request(app)
        .put('/api/admin/locations/UG')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isEnabled: false })
        .expect(200);

      const response = await request(app)
        .get('/api/locations')
        .expect(200);

      const floor = response.body.floors.find(f => f.id === 'UG');
      expect(floor.isEnabled).toBe(false);
    });
  });

  describe('POST /api/admin/locations/:floorId/reset', () => {
    it('resets transcript to default for floor with default', async () => {
      // First set custom transcript
      await request(app)
        .put('/api/admin/locations/LG')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ customTranscript: 'Custom transcript' })
        .expect(200);

      // Then reset
      const response = await request(app)
        .post('/api/admin/locations/LG/reset')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.floor.customTranscript).toBeNull();
      expect(response.body.floor.hasCustomTranscript).toBe(false);
      expect(response.body.floor.effectiveTranscript).toContain('Glitch Tower');
    });

    it('clears transcript for floor without default', async () => {
      // First set custom transcript on floor without default
      await request(app)
        .put('/api/admin/locations/1F')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ customTranscript: 'Custom transcript' })
        .expect(200);

      // Then reset
      const response = await request(app)
        .post('/api/admin/locations/1F/reset')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.floor.customTranscript).toBeNull();
      expect(response.body.floor.hasCustomTranscript).toBe(false);
      expect(response.body.floor.effectiveTranscript).toBe('');
    });

    it('does not affect custom name', async () => {
      await request(app)
        .put('/api/admin/locations/LG')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ customName: 'Custom Name', customTranscript: 'Custom transcript' })
        .expect(200);

      const response = await request(app)
        .post('/api/admin/locations/LG/reset')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.floor.customName).toBe('Custom Name');
      expect(response.body.floor.effectiveName).toBe('Custom Name');
    });
  });

  describe('GET /api/admin/locations/:floorId/transcript/default', () => {
    it('returns default transcript for floor with default', async () => {
      const response = await request(app)
        .get('/api/admin/locations/LG/transcript/default')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.floorId).toBe('LG');
      expect(response.body.transcript).toContain('Glitch Tower');
      expect(response.body.sourceFile).toBe('CIIT_Glitch_Virtual_Campus_Transcript_1.md');
    });

    it('returns 404 for floor without default', async () => {
      await request(app)
        .get('/api/admin/locations/1F/transcript/default')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });
});