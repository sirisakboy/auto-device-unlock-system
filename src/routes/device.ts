// ===========================================
// Device Routes
// ===========================================

import { Router } from 'express';
import * as deviceController from '../controllers/deviceController.js';
import { auth } from '../middleware/auth.js';

const router = Router();

/**
 * @route   POST /api/device/register
 * @desc    Register new device or get existing device info
 * @access  Public
 */
router.post('/register', deviceController.register);

/**
 * @route   GET /api/device/me
 * @desc    Get current device info and balance
 * @access  Private
 */
router.get('/me', auth, deviceController.getDeviceInfo);

/**
 * @route   POST /api/device/refresh
 * @desc    Refresh access token
 * @access  Public
 */
router.post('/refresh', deviceController.refreshToken);

/**
 * @route   POST /api/device/logout
 * @desc    Logout and invalidate session
 * @access  Private
 */
router.post('/logout', auth, deviceController.logout);

export default router;
