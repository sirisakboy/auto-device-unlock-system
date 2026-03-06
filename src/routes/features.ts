// ===========================================
// Feature Routes
// ===========================================

import { Router } from 'express';
import * as featureController from '../controllers/featureController.js';
import { auth, optionalAuth } from '../middleware/auth.js';

const router = Router();

/**
 * @route   GET /api/features
 * @desc    Get all available features
 * @access  Public (shows unlock status if authenticated)
 */
router.get('/', optionalAuth, featureController.getAllFeatures);

/**
 * @route   GET /api/features/my
 * @desc    Get unlocked features for current device
 * @access  Private
 */
router.get('/my', auth, featureController.getMyFeatures);

/**
 * @route   GET /api/features/:id
 * @desc    Get feature by ID
 * @access  Public
 */
router.get('/:id', optionalAuth, featureController.getFeatureById);

/**
 * @route   POST /api/features/:id/unlock
 * @desc    Unlock a feature
 * @access  Private
 */
router.post('/:id/unlock', auth, featureController.unlockFeature);

/**
 * @route   POST /api/features/:id/lock
 * @desc    Lock (revoke) a feature
 * @access  Private
 */
router.post('/:id/lock', auth, featureController.lockFeature);

export default router;
