import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import mongoose from 'mongoose';
import adminSettingsService from '../src/services/adminSettingsService.js';
import Admin from '../models/Admins.js';

describe('adminSettingsService', () => {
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
  });

  afterEach(async () => {
    await Admin.deleteMany({});
  });

  describe('getAdminSettings', () => {
    it('returns admin without password', async () => {
      const admin = await adminSettingsService.getAdminSettings(adminId);

      expect(admin.username).toBe('testadmin');
      expect(admin.email).toBe('test@ciit.edu');
      expect(admin.role).toBe('admin');
      expect(admin.password).toBeUndefined();
    });

    it('throws error for non-existent admin', async () => {
      const fakeId = new mongoose.Types.ObjectId().toString();
      await expect(
        adminSettingsService.getAdminSettings(fakeId)
      ).rejects.toThrow('Admin not found');
    });
  });

  describe('updateAdminSettings', () => {
    it('updates username', async () => {
      const result = await adminSettingsService.updateAdminSettings(adminId, {
        username: 'newadmin',
        currentPassword: 'password123',
      });

      expect(result.username).toBe('newadmin');
    });

    it('updates email', async () => {
      const result = await adminSettingsService.updateAdminSettings(adminId, {
        email: 'new@ciit.edu',
        currentPassword: 'password123',
      });

      expect(result.email).toBe('new@ciit.edu');
    });

    it('updates password', async () => {
      const result = await adminSettingsService.updateAdminSettings(adminId, {
        currentPassword: 'password123',
        newPassword: 'newpassword123',
      });

      expect(result.username).toBe('testadmin');
    });

    it('updates multiple fields', async () => {
      const result = await adminSettingsService.updateAdminSettings(adminId, {
        username: 'multiadmin',
        email: 'multi@ciit.edu',
        currentPassword: 'password123',
        newPassword: 'newpassword123',
      });

      expect(result.username).toBe('multiadmin');
      expect(result.email).toBe('multi@ciit.edu');
    });

    it('throws error for incorrect current password', async () => {
      await expect(
        adminSettingsService.updateAdminSettings(adminId, {
          username: 'newadmin',
          currentPassword: 'wrongpassword',
        })
      ).rejects.toThrow('Current password is incorrect');
    });

    it('throws error for duplicate username', async () => {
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

      await expect(
        adminSettingsService.updateAdminSettings(adminId, {
          username: 'otheradmin',
          currentPassword: 'password123',
        })
      ).rejects.toThrow('Username already exists');
    });

    it('throws error for duplicate email', async () => {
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

      await expect(
        adminSettingsService.updateAdminSettings(adminId, {
          email: 'other@ciit.edu',
          currentPassword: 'password123',
        })
      ).rejects.toThrow('Email already exists');
    });

    it('throws error for invalid email format', async () => {
      await expect(
        adminSettingsService.updateAdminSettings(adminId, {
          email: 'invalid-email',
          currentPassword: 'password123',
        })
      ).rejects.toThrow('Invalid email format');
    });

    it('throws error for new password too short', async () => {
      await expect(
        adminSettingsService.updateAdminSettings(adminId, {
          currentPassword: 'password123',
          newPassword: 'short',
        })
      ).rejects.toThrow('New password must be at least 8 characters');
    });

    it('throws error when no changes provided', async () => {
      await expect(
        adminSettingsService.updateAdminSettings(adminId, {
          currentPassword: 'password123',
        })
      ).rejects.toThrow('No changes provided');
    });

    it('throws error for non-existent admin', async () => {
      const fakeId = new mongoose.Types.ObjectId().toString();
      await expect(
        adminSettingsService.updateAdminSettings(fakeId, {
          username: 'newadmin',
          currentPassword: 'password123',
        })
      ).rejects.toThrow('Admin not found');
    });

    it('hashes new password', async () => {
      await adminSettingsService.updateAdminSettings(adminId, {
        currentPassword: 'password123',
        newPassword: 'newpassword123',
      });

      const admin = await Admin.findById(adminId);
      const isMatch = await admin.comparePassword('newpassword123');
      expect(isMatch).toBe(true);
    });
  });
});