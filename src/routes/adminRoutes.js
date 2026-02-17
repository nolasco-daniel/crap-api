const express = require('express');
const router = express.Router();
const { 
  createAdmin,
  requestOTP,
  adminLogin,
  getDashboardStats 
} = require('../controllers/adminController');
const { authentication } = require('../middleware/authentication');
const authorization = require('../middleware/authorization');

// Public admin routes (no authentication required)
router.post('/request-otp', requestOTP);
router.post('/login', adminLogin);
router.post('/admin', createAdmin);

// Apply both authentication AND authorization to protected routes
router.use(authentication);
router.use(authorization);

// Dashboard (protected with JWT + API key)
router.get('/dashboard/stats', getDashboardStats);

module.exports = router;
