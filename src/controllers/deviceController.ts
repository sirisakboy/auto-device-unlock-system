// ===========================================
// Device Controller - Handle device operations
// ===========================================

import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import prisma from '../utils/database.js';
import { generateTokenPair } from '../utils/jwt.js';
import { generateDeviceId, generateFingerprint, extractDeviceInfo } from '../utils/fingerprint.js';

/**
 * Register or get existing device
 * POST /api/device/register
 */
export const register = async (req: Request, res: Response) => {
  try {
    const { deviceId: providedDeviceId, fingerprint: providedFingerprint } = req.body;
    const deviceInfo = extractDeviceInfo(req.headers);

    // Generate or use provided device ID
    const deviceId = providedDeviceId || generateDeviceId(providedFingerprint);
    const fingerprint = providedFingerprint || generateFingerprint(deviceInfo);

    // Find or create device
    let device = await prisma.device.findUnique({
      where: { deviceId }
    });

    let isNewDevice = false;

    if (!device) {
      isNewDevice = true;
      device = await prisma.device.create({
        data: {
          deviceId,
          fingerprint,
          balance: parseFloat(process.env.DEFAULT_FREE_BALANCE || '100'),
        }
      });
    }

    // Create session
    const session = await prisma.deviceSession.create({
      data: {
        deviceId: device.id,
        token: generateTokenPair(deviceId, '').refreshToken,
        userAgent: deviceInfo.userAgent,
        ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      }
    });

    // Generate tokens
    const tokens = generateTokenPair(deviceId, session.token);

    // Update last active
    await prisma.device.update({
      where: { id: device.id },
      data: { lastActiveAt: new Date() }
    });

    res.status(isNewDevice ? 201 : 200).json({
      success: true,
      isNewDevice,
      data: {
        device: {
          id: device.id,
          deviceId: device.deviceId,
          balance: device.balance,
          createdAt: device.createdAt,
        },
        session: {
          id: session.id,
          expiresAt: session.expiresAt,
        },
        tokens: {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresIn: '30d',
        }
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to register device',
      code: 'REGISTER_FAILED'
    });
  }
};

/**
 * Get device info and balance
 * GET /api/device/me
 */
export const getDeviceInfo = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.deviceId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED'
      });
    }

    const device = await prisma.device.findUnique({
      where: { deviceId: req.deviceId },
      include: {
        features: {
          where: { isActive: true },
          include: {
            feature: true
          }
        },
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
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
        device: {
          id: device.id,
          deviceId: device.deviceId,
          balance: device.balance,
          totalSpent: device.totalSpent,
          totalEarned: device.totalEarned,
          isActive: device.isActive,
          createdAt: device.createdAt,
          lastActiveAt: device.lastActiveAt,
        },
        unlockedFeatures: device.features.map(f => ({
          id: f.feature.id,
          name: f.feature.name,
          displayName: f.feature.displayName,
          description: f.feature.description,
          category: f.feature.category,
          unlockedAt: f.unlockedAt,
          expiresAt: f.expiresAt,
          isPermanent: !f.expiresAt,
        })),
        recentTransactions: device.transactions.map(t => ({
          id: t.id,
          type: t.type,
          amount: t.amount,
          balanceAfter: t.balanceAfter,
          description: t.description,
          createdAt: t.createdAt,
        }))
      }
    });
  } catch (error) {
    console.error('Get device info error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get device info',
      code: 'GET_INFO_FAILED'
    });
  }
};

/**
 * Refresh token
 * POST /api/device/refresh
 */
export const refreshToken = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token required',
        code: 'MISSING_REFRESH_TOKEN'
      });
    }

    const session = await prisma.deviceSession.findUnique({
      where: { token: refreshToken },
      include: { device: true }
    });

    if (!session || !session.isActive || session.expiresAt < new Date()) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired refresh token',
        code: 'INVALID_REFRESH_TOKEN'
      });
    }

    // Generate new access token
    const tokens = generateTokenPair(session.device.deviceId, session.token);

    res.json({
      success: true,
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: '30d',
      }
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to refresh token',
      code: 'REFRESH_FAILED'
    });
  }
};

/**
 * Logout (invalidate session)
 * POST /api/device/logout
 */
export const logout = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.sessionId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED'
      });
    }

    await prisma.deviceSession.updateMany({
      where: { token: req.sessionId },
      data: { isActive: false }
    });

    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to logout',
      code: 'LOGOUT_FAILED'
    });
  }
};
