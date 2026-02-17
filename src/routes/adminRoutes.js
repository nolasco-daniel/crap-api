const express = require('express');
const router = express.Router();

const { 
  createAdmin,
  requestOTP,
  adminLogin,
  greetAdmin,
  getDashboardStats 
} = require('../controllers/accountController');

const { authentication } = require('../middleware/authentication');
const authorization = require('../middleware/authorization');

// Apply both authentication AND authorization to protected routes
router.use(authentication);
router.use(authorization);

router.get('/greet', greetAdmin)
router.post('/login', adminLogin);
router.post('/admin', createAdmin);
router.post('/request-otp', requestOTP);


router.get('/dashboard/stats', getDashboardStats);

module.exports = router;
