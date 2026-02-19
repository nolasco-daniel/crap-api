import express from 'express';
const router = express.Router();

import { adminProgress } from '../controllers/progressController.js';

// Single endpoint for all Progress operations
// POST /admin/progress
router.post('/', adminProgress);

export default router;
