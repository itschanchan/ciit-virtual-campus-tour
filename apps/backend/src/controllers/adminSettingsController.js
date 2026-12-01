import adminSettingsService from '../services/adminSettingsService.js';
import jwt from 'jsonwebtoken';

export const adminSettingsController = {
  getSettings: async (req, res) => {
    try {
      const adminId = req.user?.adminId || req.admin?.adminId;
      const admin = await adminSettingsService.getAdminSettings(adminId);
      res.status(200).json({ user: admin });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  updateSettings: async (req, res) => {
    try {
      const adminId = req.user?.adminId || req.admin?.adminId;
      const { username, email, currentPassword, newPassword } = req.body;

      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required' });
      }

      const updatedAdmin = await adminSettingsService.updateAdminSettings(adminId, {
        username,
        email,
        currentPassword,
        newPassword,
      });

      // Generate new access token if username or email changed
      let token = null;
      if (username !== undefined || email !== undefined) {
        token = jwt.sign(
          { adminId: updatedAdmin._id, username: updatedAdmin.username, role: updatedAdmin.role },
          process.env.ACCESS_TOKEN_SECRET,
          { expiresIn: '15m' }
        );
      }

      res.status(200).json({ user: updatedAdmin, token });
    } catch (error) {
      if (error.message === 'Current password is incorrect') {
        return res.status(401).json({ error: error.message });
      }
      if (error.message === 'Username already exists' || error.message === 'Email already exists') {
        return res.status(409).json({ error: error.message });
      }
      if (error.message === 'Invalid email format' || error.message === 'New password must be at least 8 characters' || error.message === 'No changes provided') {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({ error: error.message });
    }
  },
};

export default adminSettingsController;