import express from 'express';
import { Router } from 'express';
import { getProgressStats, getDifficultyStats, getTopicAnalytics, getLevelAnalytics } from '../controllers/progressController.js';
import { authentication } from '../middleware/authentication.js';

const router = Router();

router.use(express.json());

router.use(authentication);

// Topic progress statistics
router.get('/stats', getProgressStats);

// Topic difficulty statistics  
router.get('/difficulty', getDifficultyStats);

// Comprehensive topic analytics (all in one call)
router.get('/analytics', getTopicAnalytics);

// Level analytics (separate specialized endpoint)
router.get('/level-analytics', getLevelAnalytics);

export default router;
