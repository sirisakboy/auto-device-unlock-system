// ===========================================
// Wallet Controller - Handle balance operations
// ===========================================

import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import prisma from '../utils/database.js';

/**
 * Get wallet balance
 * GET /api/wallet
 */
export const getBalance = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.deviceId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED'
      });
    }

    const device = await prisma.device.findUnique({
      where: { deviceId: req.deviceId }
    });

    if (!device) {
      return res.status(404).json({
        success: false,
        error: 'Device not found',
        code: 'DEVICE_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      data: {
        balance: device.balance,
        currency: process.env.CURRENCY_SYMBOL || '฿',
        totalSpent: device.totalSpent,
        totalEarned: device.totalEarned,
      }
    });
  } catch (error) {
    console.error('Get balance error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get balance',
      code: 'GET_BALANCE_FAILED'
    });
  }
};

/**
 * Top up balance
 * POST /api/wallet/topup
 */
export const topup = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.deviceId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED'
      });
    }

    const { amount, reference } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid amount',
        code: 'INVALID_AMOUNT'
      });
    }

    const device = await prisma.device.findUnique({
      where: { deviceId: req.deviceId }
    });

    if (!device) {
      return res.status(404).json({
        success: false,
        error: 'Device not found',
        code: 'DEVICE_NOT_FOUND'
      });
    }

    // Perform transaction
    const result = await prisma.$transaction(async (tx) => {
      const updatedDevice = await tx.device.update({
        where: { id: device.id },
        data: {
          balance: { increment: amount },
          totalEarned: { increment: amount },
        }
      });

      const transaction = await tx.transaction.create({
        data: {
          deviceId: device.id,
          type: 'CREDIT',
          amount,
          balanceBefore: device.balance,
          balanceAfter: updatedDevice.balance,
          description: 'Balance top-up',
          reference: reference || `topup_${Date.now()}`,
        }
      });

      return { updatedDevice, transaction };
    });

    res.json({
      success: true,
      message: 'Balance topped up successfully',
      data: {
        amount,
        balance: {
          before: device.balance,
          after: result.updatedDevice.balance,
        },
        transaction: {
          id: result.transaction.id,
          reference: result.transaction.reference,
        }
      }
    });
  } catch (error) {
    console.error('Topup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to top up balance',
      code: 'TOPUP_FAILED'
    });
  }
};

/**
 * Deduct balance (for purchases)
 * POST /api/wallet/deduct
 */
export const deduct = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.deviceId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED'
      });
    }

    const { amount, description, reference } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid amount',
        code: 'INVALID_AMOUNT'
      });
    }

    const device = await prisma.device.findUnique({
      where: { deviceId: req.deviceId }
    });

    if (!device) {
      return res.status(404).json({
        success: false,
        error: 'Device not found',
        code: 'DEVICE_NOT_FOUND'
      });
    }

    if (device.balance < amount) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient balance',
        code: 'INSUFFICIENT_BALANCE',
        data: {
          required: amount,
          available: device.balance,
          needed: amount - device.balance,
        }
      });
    }

    // Perform transaction
    const result = await prisma.$transaction(async (tx) => {
      const updatedDevice = await tx.device.update({
        where: { id: device.id },
        data: {
          balance: { decrement: amount },
          totalSpent: { increment: amount },
        }
      });

      const transaction = await tx.transaction.create({
        data: {
          deviceId: device.id,
          type: 'DEBIT',
          amount,
          balanceBefore: device.balance,
          balanceAfter: updatedDevice.balance,
          description: description || 'Balance deduction',
          reference: reference || `deduct_${Date.now()}`,
        }
      });

      return { updatedDevice, transaction };
    });

    res.json({
      success: true,
      message: 'Balance deducted successfully',
      data: {
        amount,
        balance: {
          before: device.balance,
          after: result.updatedDevice.balance,
        },
        transaction: {
          id: result.transaction.id,
          reference: result.transaction.reference,
        }
      }
    });
  } catch (error) {
    console.error('Deduct error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to deduct balance',
      code: 'DEDUCT_FAILED'
    });
  }
};

/**
 * Get transaction history
 * GET /api/wallet/transactions
 */
export const getTransactions = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.deviceId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED'
      });
    }

    const { limit = 50, offset = 0, type } = req.query;

    const device = await prisma.device.findUnique({
      where: { deviceId: req.deviceId }
    });

    if (!device) {
      return res.status(404).json({
        success: false,
        error: 'Device not found',
        code: 'DEVICE_NOT_FOUND'
      });
    }

    const where: any = { deviceId: device.id };
    
    if (type) {
      where.type = type;
    }

    const transactions = await prisma.transaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });

    const total = await prisma.transaction.count({ where });

    res.json({
      success: true,
      data: {
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
        transactions: transactions.map(t => ({
          id: t.id,
          type: t.type,
          amount: t.amount,
          balanceAfter: t.balanceAfter,
          description: t.description,
          reference: t.reference,
          createdAt: t.createdAt,
        }))
      }
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch transactions',
      code: 'FETCH_TRANSACTIONS_FAILED'
    });
  }
};

/**
 * Refund transaction
 * POST /api/wallet/refund
 */
export const refund = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.deviceId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED'
      });
    }

    const { transactionId, reason } = req.body;

    if (!transactionId) {
      return res.status(400).json({
        success: false,
        error: 'Transaction ID required',
        code: 'MISSING_TRANSACTION_ID'
      });
    }

    const device = await prisma.device.findUnique({
      where: { deviceId: req.deviceId }
    });

    if (!device) {
      return res.status(404).json({
        success: false,
        error: 'Device not found',
        code: 'DEVICE_NOT_FOUND'
      });
    }

    // Get original transaction
    const originalTransaction = await prisma.transaction.findUnique({
      where: { id: parseInt(transactionId) }
    });

    if (!originalTransaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found',
        code: 'TRANSACTION_NOT_FOUND'
      });
    }

    if (originalTransaction.deviceId !== device.id) {
      return res.status(403).json({
        success: false,
        error: 'Transaction does not belong to this device',
        code: 'FORBIDDEN'
      });
    }

    // Perform refund
    const result = await prisma.$transaction(async (tx) => {
      const updatedDevice = await tx.device.update({
        where: { id: device.id },
        data: {
          balance: { increment: originalTransaction.amount },
          totalSpent: { decrement: originalTransaction.amount },
        }
      });

      const refundTransaction = await tx.transaction.create({
        data: {
          deviceId: device.id,
          type: 'REFUND',
          amount: originalTransaction.amount,
          balanceBefore: device.balance,
          balanceAfter: updatedDevice.balance,
          description: `Refund: ${reason || originalTransaction.description}`,
          reference: `refund_${originalTransaction.id}_${Date.now()}`,
          metadata: JSON.stringify({ originalTransactionId: originalTransaction.id }),
        }
      });

      return { updatedDevice, refundTransaction };
    });

    res.json({
      success: true,
      message: 'Refund processed successfully',
      data: {
        refundedAmount: originalTransaction.amount,
        balance: {
          before: device.balance,
          after: result.updatedDevice.balance,
        },
        transaction: {
          id: result.refundTransaction.id,
          reference: result.refundTransaction.reference,
        }
      }
    });
  } catch (error) {
    console.error('Refund error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process refund',
      code: 'REFUND_FAILED'
    });
  }
};
