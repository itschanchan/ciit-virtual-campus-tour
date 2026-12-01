import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import floorService from '../src/services/floorService.js';
import FloorCustomization from '../models/FloorCustomization.js';
import Admin from '../models/Admins.js';
import mongoose from 'mongoose';

describe('floorService', () => {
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
    await FloorCustomization.deleteMany({});
    await Admin.deleteMany({});
  });

  describe('getAllFloorsWithCustomizations', () => {
    it('returns all 13 floors with correct structure', async () => {
      const floors = await floorService.getAllFloorsWithCustomizations(adminId);
      
      expect(floors).toHaveLength(13);
      expect(floors[0].id).toBe('LG');
      expect(floors[12].id).toBe('11F');
      
      floors.forEach(floor => {
        expect(floor).toHaveProperty('id');
        expect(floor).toHaveProperty('index');
        expect(floor).toHaveProperty('displayName');
        expect(floor).toHaveProperty('customName');
        expect(floor).toHaveProperty('effectiveName');
        expect(floor).toHaveProperty('defaultTranscriptFile');
        expect(floor).toHaveProperty('customTranscript');
        expect(floor).toHaveProperty('effectiveTranscript');
        expect(floor).toHaveProperty('hasDefaultTranscript');
        expect(floor).toHaveProperty('hasCustomTranscript');
      });
    });

    it('includes customizations when they exist', async () => {
      await FloorCustomization.create({
        floorId: 'LG',
        customName: 'Custom Lobby',
        customTranscript: 'Custom transcript',
        updatedBy: adminId,
      });

      const floors = await floorService.getAllFloorsWithCustomizations(adminId);
      const lgFloor = floors.find(f => f.id === 'LG');
      
      expect(lgFloor.customName).toBe('Custom Lobby');
      expect(lgFloor.effectiveName).toBe('Custom Lobby');
      expect(lgFloor.customTranscript).toBe('Custom transcript');
      expect(lgFloor.effectiveTranscript).toBe('Custom transcript');
      expect(lgFloor.hasCustomTranscript).toBe(true);
    });
  });

  describe('updateFloorCustomization', () => {
    it('creates new customization', async () => {
      const result = await floorService.updateFloorCustomization('LG', {
        customName: 'Main Lobby',
        customTranscript: 'Updated transcript',
      }, adminId);

      expect(result.customName).toBe('Main Lobby');
      expect(result.effectiveName).toBe('Main Lobby');
      expect(result.customTranscript).toBe('Updated transcript');
      expect(result.effectiveTranscript).toBe('Updated transcript');
      expect(result.hasCustomTranscript).toBe(true);
    });

    it('updates existing customization', async () => {
      await FloorCustomization.create({
        floorId: 'LG',
        customName: 'Old Name',
        customTranscript: 'Old transcript',
        updatedBy: adminId,
      });

      const result = await floorService.updateFloorCustomization('LG', {
        customName: 'New Name',
      }, adminId);

      expect(result.customName).toBe('New Name');
      expect(result.customTranscript).toBe('Old transcript');
    });

    it('throws error for invalid floorId', async () => {
      await expect(
        floorService.updateFloorCustomization('INVALID', { customName: 'Test' }, adminId)
      ).rejects.toThrow('Invalid floor ID');
    });

    it('allows empty customName', async () => {
      const result = await floorService.updateFloorCustomization('LG', {
        customName: '',
      }, adminId);

      expect(result.customName).toBeNull();
      expect(result.effectiveName).toBe('Lower ground');
    });
  });

  describe('resetFloorTranscript', () => {
    it('clears custom transcript for floor with default', async () => {
      await FloorCustomization.create({
        floorId: 'LG',
        customName: 'Custom Name',
        customTranscript: 'Custom transcript',
        updatedBy: adminId,
      });

      const result = await floorService.resetFloorTranscript('LG', adminId);

      expect(result.customTranscript).toBeNull();
      expect(result.hasCustomTranscript).toBe(false);
      expect(result.effectiveTranscript).toContain('Glitch Tower');
      expect(result.customName).toBe('Custom Name');
    });

    it('clears custom transcript for floor without default', async () => {
      await FloorCustomization.create({
        floorId: '1F',
        customTranscript: 'Custom transcript',
        updatedBy: adminId,
      });

      const result = await floorService.resetFloorTranscript('1F', adminId);

      expect(result.customTranscript).toBeNull();
      expect(result.hasCustomTranscript).toBe(false);
      expect(result.effectiveTranscript).toBe('');
    });

    it('throws error for invalid floorId', async () => {
      await expect(
        floorService.resetFloorTranscript('INVALID', adminId)
      ).rejects.toThrow('Invalid floor ID');
    });
  });

  describe('getDefaultTranscript', () => {
    it('returns default transcript for floor with default', async () => {
      const result = await floorService.getDefaultTranscript('LG');

      expect(result.floorId).toBe('LG');
      expect(result.transcript).toContain('Glitch Tower');
      expect(result.sourceFile).toBe('CIIT_Glitch_Virtual_Campus_Transcript_1.md');
    });

    it('throws error for floor without default', async () => {
      await expect(
        floorService.getDefaultTranscript('1F')
      ).rejects.toThrow('No default transcript for this floor');
    });

    it('throws error for invalid floorId', async () => {
      await expect(
        floorService.getDefaultTranscript('INVALID')
      ).rejects.toThrow('Invalid floor ID');
    });
  });
});