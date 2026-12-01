import { Router } from 'express';
import publicTranscriptsController from '../controllers/publicTranscriptsController.js';

const router = Router();

// Public transcript endpoints (no authentication required)
router.get('/transcripts', publicTranscriptsController.getAllTranscripts);
router.get('/transcripts/:floorId', publicTranscriptsController.getTranscript);

export default router;