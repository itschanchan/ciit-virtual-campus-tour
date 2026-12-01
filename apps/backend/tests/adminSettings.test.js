import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '../index.js';
import Admin from '../models/Admins.js';
import jwt from 'jsonwebtoken';

describe('Admin Settings API', () => {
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

  describe('GET /api/admin/settings', () => {
    it('returns current admin settings', async () => {
      const response = await request(app)
        .get('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.user).toBeDefined();
      expect(response.body.user.username).toBe('testadmin');
      expect(response.body.user.email).toBe('test@ciit.edu');
      expect(response.body.user.role).toBe('admin');
      expect(response.body.user.password).toBeUndefined();
    });

    it('returns 401 without token', async () => {
      await request(app)
        .get('/api/admin/settings')
        .expect(401);
    });
  });

  describe('PUT /api/admin/settings', () => {
    it('updates username with current password', async () => {
      const response = await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          username: 'newadmin',
          currentPassword: 'password123',
        })
        .expect(200);

      expect(response.body.user.username).toBe('newadmin');
      expect(response.body.token).toBeDefined();
    });

    it('updates email with current password', async () => {
      const response = await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'new@ciit.edu',
          currentPassword: 'password123',
        })
        .expect(200);

      expect(response.body.user.email).toBe('new@ciit.edu');
      expect(response.body.token).toBeDefined();
    });

    it('updates password with current password', async () => {
      const response = await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          currentPassword: 'password123',
          newPassword: 'newpassword123',
        })
        .expect(200);

      expect(response.body.user).toBeDefined();
      // Token not required for password-only change
    });

    it('returns 400 when current password missing', async () => {
      await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ username: 'newadmin' })
        .expect(400);
    });

    it('returns 401 for incorrect current password', async () => {
      await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          username: 'newadmin',
          currentPassword: 'wrongpassword',
        })
        .expect(401);
    });

    it('returns 409 for duplicate username', async () => {
      // Create another admin
      const admin2 = new Admin({
        username: 'otheradmin',
        email: 'other@ciit.edu',
        password: 'password123',
        first_name: 'Other',
        last_name: 'Admin',
        date_of_birth: new Date('1990-01-01'),
        address: 'Test Address',
        contact_number: '1234567890',
        role: 'admin',
      });
      await admin2.save();

      await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          username: 'otheradmin',
          currentPassword: 'password123',
        })
        .expect(409);
    });

    it('returns 409 for duplicate email', async () => {
      const admin2 = new Admin({
        username: 'otheradmin2',
        email: 'other@ciit.edu',
        password: 'password123',
        first_name: 'Other',
        last_name: 'Admin',
        date_of_birth: new Date('1990-01-01'),
        address: 'Test Address',
        contact_number: '1234567890',
        role: 'admin',
      });
      await admin2.save();

      await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'other@ciit.edu',
          currentPassword: 'password123',
        })
        .expect(409);
    });

    it('returns 400 for invalid email format', async () => {
      await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'invalid-email',
          currentPassword: 'password123',
        })
        .expect(400);
    });

    it('returns 400 for new password too short', async () => {
      await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          currentPassword: 'password123',
          newPassword: 'short',
        })
        .expect(400);
    });

    it('returns 400 when no changes provided', async () => {
      await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ currentPassword: 'password123' })
        .expect(400);
    });

    it('updates multiple fields at once', async () => {
      const response = await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          username: 'updatedadmin',
          email: 'updated@ciit.edu',
          currentPassword: 'password123',
          newPassword: 'newpassword123',
        })
        .expect(200);

      expect(response.body.user.username).toBe('updatedadmin');
      expect(response.body.user.email).toBe('updated@ciit.edu');
      expect(response.body.token).toBeDefined();
    });
  });
});