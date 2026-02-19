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

// Apply both authentication AND authorization to protected routes
router.use(authentication);
router.use(authorization);

router.get('/greet', greetAdmin)
router.post('/login', adminLogin);
router.post('/admin', createAdmin);
router.post('/request-otp', requestOTP);


router.get('/dashboard/stats', getDashboardStats);

export default router;
