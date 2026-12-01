import Admin from '../../models/Admins.js';

async function getAdminSettings(adminId) {
  const admin = await Admin.findById(adminId).select('-password').lean();
  if (!admin) {
    throw new Error('Admin not found');
  }
  return admin;
}

async function updateAdminSettings(adminId, { username, email, currentPassword, newPassword }) {
  const admin = await Admin.findById(adminId);
  if (!admin) {
    throw new Error('Admin not found');
  }

  // Verify current password
  const isMatch = await admin.comparePassword(currentPassword);
  if (!isMatch) {
    throw new Error('Current password is incorrect');
  }

  const updates = {};

  if (username !== undefined && username !== admin.username) {
    const existing = await Admin.findOne({ username, _id: { $ne: adminId } });
    if (existing) {
      throw new Error('Username already exists');
    }
    updates.username = username.trim().toLowerCase();
  }

  if (email !== undefined && email !== admin.email) {
    const existing = await Admin.findOne({ email, _id: { $ne: adminId } });
    if (existing) {
      throw new Error('Email already exists');
    }
    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Invalid email format');
    }
    updates.email = email.trim().toLowerCase();
  }

  if (newPassword) {
    if (newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters');
    }
    updates.password = newPassword; // Will be hashed by pre-save hook
  }

  if (Object.keys(updates).length === 0) {
    throw new Error('No changes provided');
  }

  Object.assign(admin, updates);
  await admin.save();

  const { password, ...adminWithoutPassword } = admin.toObject();
  return adminWithoutPassword;
}

const adminSettingsService = {
  getAdminSettings,
  updateAdminSettings,
};

export default adminSettingsService;