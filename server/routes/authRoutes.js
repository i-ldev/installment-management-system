const express = require('express');
const rateLimit = require('express-rate-limit');
const { register, login, logout, getMe, getUsers, updateUser, deleteUser } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5, 
  message: { message: 'Too many login attempts. Account locked for 10 minutes.' }
});

router.post('/login', loginLimiter, login);
router.post('/logout', logout);

router.get('/me', protect, getMe);

router.route('/register').post(protect, authorize('admin'), register);
router.route('/users').get(protect, authorize('admin'), getUsers);
router.route('/users/:id')
  .put(protect, authorize('admin'), updateUser)
  .delete(protect, authorize('admin'), deleteUser);

module.exports = router;