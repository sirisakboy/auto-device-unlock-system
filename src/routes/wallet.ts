// ===========================================
// Wallet Routes
// ===========================================

import { Router } from 'express';
import * as walletController from '../controllers/walletController.js';
import { auth } from '../middleware/auth.js';

const router = Router();

/**
 * @route   GET /api/wallet
 * @desc    Get wallet balance
 * @access  Private
 */
router.get('/', auth, walletController.getBalance);

/**
 * @route   POST /api/wallet/topup
 * @desc    Top up wallet balance
 * @access  Private
 */
router.post('/topup', auth, walletController.topup);

/**
 * @route   POST /api/wallet/deduct
 * @desc    Deduct balance (for purchases)
 * @access  Private
 */
router.post('/deduct', auth, walletController.deduct);

/**
 * @route   GET /api/wallet/transactions
 * @desc    Get transaction history
 * @access  Private
 */
router.get('/transactions', auth, walletController.getTransactions);

/**
 * @route   POST /api/wallet/refund
 * @desc    Refund a transaction
 * @access  Private
 */
router.post('/refund', auth, walletController.refund);

export default router;
