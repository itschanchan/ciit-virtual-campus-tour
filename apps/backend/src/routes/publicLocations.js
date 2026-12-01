import { Router } from 'express';
import publicLocationsController from '../controllers/publicLocationsController.js';

const router = Router();

// Public floor availability used by the tour sidebar.
router.get('/', publicLocationsController.listFloorStates);

export default router;
