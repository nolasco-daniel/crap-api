import express from 'express';
const router = express.Router();

import { 
  createAdmin,
  requestOTP,
  adminLogin,
  getDashboardStats 
} from '../controllers/accountController.js';
import { greetAdmin } from '../controllers/greetController.js';

import { authentication } from '../middleware/authentication.js';
import authorization from '../middleware/authorization.js';

// Add JSON body parser for this route
router.use(express.json());

// Admin creation - NO authentication required
router.post('/admin', createAdmin);

// Apply authentication only to specific routes that need protection
router.get('/dashboard/stats', authentication, getDashboardStats);

// Public routes - no authentication needed
router.post('/login', adminLogin);
router.post('/request-otp', requestOTP);
router.get('/greet', greetAdmin);

export default router;
