// ===========================================
// Feature Controller - Handle feature unlock operations
// ===========================================

import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import prisma from '../utils/database.js';

/**
 * Get all available features
 * GET /api/features
 */
export const getAllFeatures = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { category } = req.query;

    const where: any = { isActive: true };
    
    if (category) {
      where.category = category;
    }

    const features = await prisma.feature.findMany({
      where,
      orderBy: [{ category: 'asc' }, { price: 'asc' }],
    });

    // If authenticated, check which features are unlocked
    let unlockedFeatureIds: number[] = [];
    
    if (req.deviceId) {
      const userFeatures = await prisma.deviceFeature.findMany({
        where: {
          deviceId: (await prisma.device.findUnique({ where: { deviceId: req.deviceId } }))?.id,
          isActive: true,
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } }
          ]
        },
        select: { featureId: true }
      });
      
      unlockedFeatureIds = userFeatures.map(f => f.featureId);
    }

    const featuresWithStatus = features.map(f => ({
      ...f,
      isUnlocked: unlockedFeatureIds.includes(f.id),
      metadata: f.metadata ? JSON.parse(f.metadata) : null,
    }));

    res.json({
      success: true,
      data: featuresWithStatus
    });
  } catch (error) {
    console.error('Get features error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch features',
      code: 'FETCH_FEATURES_FAILED'
    });
  }
};

/**
 * Get feature by ID
 * GET /api/features/:id
 */
export const getFeatureById = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const featureId = parseInt(req.params.id);

    const feature = await prisma.feature.findUnique({
      where: { id: featureId }
    });

    if (!feature) {
      return res.status(404).json({
        success: false,
        error: 'Feature not found',
        code: 'FEATURE_NOT_FOUND'
      });
    }

    let isUnlocked = false;
    let unlockInfo = null;

    if (req.deviceId) {
      const device = await prisma.device.findUnique({ where: { deviceId: req.deviceId } });
      
      if (device) {
        const deviceFeature = await prisma.deviceFeature.findFirst({
          where: {
            deviceId: device.id,
            featureId: feature.id,
            isActive: true,
            OR: [
              { expiresAt: null },
              { expiresAt: { gt: new Date() } }
            ]
          }
        });

        isUnlocked = !!deviceFeature;
        
        if (deviceFeature) {
          unlockInfo = {
            unlockedAt: deviceFeature.unlockedAt,
            expiresAt: deviceFeature.expiresAt,
            isPermanent: !deviceFeature.expiresAt,
          };
        }
      }
    }

    res.json({
      success: true,
      data: {
        ...feature,
        isUnlocked,
        unlockInfo,
        metadata: feature.metadata ? JSON.parse(feature.metadata) : null,
      }
    });
  } catch (error) {
    console.error('Get feature error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch feature',
      code: 'FETCH_FEATURE_FAILED'
    });
  }
};

/**
 * Unlock a feature
 * POST /api/features/:id/unlock
 */
export const unlockFeature = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.deviceId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED'
      });
    }

    const featureId = parseInt(req.params.id);

    // Get feature
    const feature = await prisma.feature.findUnique({
      where: { id: featureId }
    });

    if (!feature) {
      return res.status(404).json({
        success: false,
        error: 'Feature not found',
        code: 'FEATURE_NOT_FOUND'
      });
    }

    if (!feature.isActive) {
      return res.status(400).json({
        success: false,
        error: 'Feature is not available',
        code: 'FEATURE_NOT_AVAILABLE'
      });
    }

    // Get device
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

    if (!device.isActive) {
      return res.status(400).json({
        success: false,
        error: 'Device is deactivated',
        code: 'DEVICE_DEACTIVATED'
      });
    }

    // Check if already unlocked
    const existingUnlock = await prisma.deviceFeature.findFirst({
      where: {
        deviceId: device.id,
        featureId: feature.id,
        isActive: true,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } }
        ]
      }
    });

    if (existingUnlock) {
      return res.status(400).json({
        success: false,
        error: 'Feature already unlocked',
        code: 'ALREADY_UNLOCKED',
        data: {
          unlockedAt: existingUnlock.unlockedAt,
          expiresAt: existingUnlock.expiresAt,
        }
      });
    }

    // Check balance
    if (device.balance < feature.price) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient balance',
        code: 'INSUFFICIENT_BALANCE',
        data: {
          required: feature.price,
          available: device.balance,
          needed: feature.price - device.balance,
        }
      });
    }

    // Perform transaction (atomic)
    const result = await prisma.$transaction(async (tx) => {
      // Deduct balance
      const updatedDevice = await tx.device.update({
        where: { id: device.id },
        data: {
          balance: { decrement: feature.price },
          totalSpent: { increment: feature.price },
        }
      });

      // Create transaction record
      const transaction = await tx.transaction.create({
        data: {
          deviceId: device.id,
          type: 'DEBIT',
          amount: feature.price,
          balanceBefore: device.balance,
          balanceAfter: updatedDevice.balance,
          description: `Unlocked feature: ${feature.displayName}`,
          reference: `unlock_${featureId}_${Date.now()}`,
        }
      });

      // Unlock feature
      const expiresAt = feature.duration 
        ? new Date(Date.now() + feature.duration * 24 * 60 * 60 * 1000)
        : null;

      const deviceFeature = await tx.deviceFeature.upsert({
        where: {
          deviceId_featureId: {
            deviceId: device.id,
            featureId: feature.id,
          }
        },
        update: {
          isActive: true,
          unlockedAt: new Date(),
          expiresAt,
        },
        create: {
          deviceId: device.id,
          featureId: feature.id,
          unlockedAt: new Date(),
          expiresAt,
          isActive: true,
        }
      });

      return { updatedDevice, transaction, deviceFeature };
    });

    res.json({
      success: true,
      message: 'Feature unlocked successfully',
      data: {
        feature: {
          id: feature.id,
          name: feature.name,
          displayName: feature.displayName,
        },
        balance: {
          before: device.balance,
          after: result.updatedDevice.balance,
          spent: feature.price,
        },
        unlock: {
          unlockedAt: result.deviceFeature.unlockedAt,
          expiresAt: result.deviceFeature.expiresAt,
          isPermanent: !result.deviceFeature.expiresAt,
        }
      }
    });
  } catch (error) {
    console.error('Unlock feature error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to unlock feature',
      code: 'UNLOCK_FAILED'
    });
  }
};

/**
 * Lock a feature (revoke access)
 * POST /api/features/:id/lock
 */
export const lockFeature = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.deviceId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED'
      });
    }

    const featureId = parseInt(req.params.id);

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

    // Deactivate the feature unlock
    await prisma.deviceFeature.updateMany({
      where: {
        deviceId: device.id,
        featureId,
        isActive: true
      },
      data: {
        isActive: false
      }
    });

    res.json({
      success: true,
      message: 'Feature locked successfully'
    });
  } catch (error) {
    console.error('Lock feature error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to lock feature',
      code: 'LOCK_FAILED'
    });
  }
};

/**
 * Get unlocked features for current device
 * GET /api/features/my
 */
export const getMyFeatures = async (req: AuthenticatedRequest, res: Response) => {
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
          },
          orderBy: { unlockedAt: 'desc' }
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

    const unlockedFeatures = device.features
      .filter(f => !f.expiresAt || f.expiresAt > new Date())
      .map(f => ({
        id: f.feature.id,
        name: f.feature.name,
        displayName: f.feature.displayName,
        description: f.feature.description,
        category: f.feature.category,
        price: f.feature.price,
        duration: f.feature.duration,
        unlockedAt: f.unlockedAt,
        expiresAt: f.expiresAt,
        isPermanent: !f.expiresAt,
      }));

    res.json({
      success: true,
      data: {
        total: unlockedFeatures.length,
        features: unlockedFeatures,
      }
    });
  } catch (error) {
    console.error('Get my features error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch unlocked features',
      code: 'FETCH_MY_FEATURES_FAILED'
    });
  }
};
