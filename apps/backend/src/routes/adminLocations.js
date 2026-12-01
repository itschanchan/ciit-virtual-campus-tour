import { Router } from 'express';
import adminLocationsController from '../controllers/adminLocationsController.js';
import adminSettingsController from '../controllers/adminSettingsController.js';
import verifyToken from '../../middleware/verifyToken.js';

const router = Router();

// All routes require authentication
router.use(verifyToken);

// Floor management endpoints
router.get('/locations', adminLocationsController.listFloors);
router.put('/locations/:floorId', adminLocationsController.updateFloor);
router.post('/locations/:floorId/reset', adminLocationsController.resetFloorTranscript);
router.get('/locations/:floorId/transcript/default', adminLocationsController.getDefaultTranscript);

// Backend status endpoint
router.get('/status', adminLocationsController.getBackendStatus);

// Admin settings endpoints
router.get('/settings', adminSettingsController.getSettings);
router.put('/settings', adminSettingsController.updateSettings);

export default router;