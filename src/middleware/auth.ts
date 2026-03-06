// ===========================================
// Authentication Middleware
// ===========================================

import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt.js';
import prisma from '../utils/database.js';

export interface AuthenticatedRequest extends Request {
  deviceId?: string;
  sessionId?: string;
  device?: any;
}

/**
 * Verify JWT token and attach device info to request
 */
export const auth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const header = req.headers.authorization;
    
    if (!header) {
      return res.status(401).json({ 
        error: 'Missing Authorization header',
        code: 'MISSING_AUTH_HEADER'
      });
    }

    const parts = header.split(' ');
    
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({ 
        error: 'Invalid Authorization header format',
        code: 'INVALID_AUTH_FORMAT'
      });
    }

    const [, token] = parts;
    const payload = verifyToken(token);

    if (!payload) {
      return res.status(401).json({ 
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }

    // Verify session is still active
    const session = await prisma.deviceSession.findUnique({
      where: { token: payload.sessionId },
      include: { device: true }
    });

    if (!session || !session.isActive) {
      return res.status(401).json({ 
        error: 'Session expired or invalid',
        code: 'INVALID_SESSION'
      });
    }

    if (session.expiresAt < new Date()) {
      return res.status(401).json({ 
        error: 'Session expired',
        code: 'SESSION_EXPIRED'
      });
    }

    // Attach to request
    req.deviceId = payload.deviceId;
    req.sessionId = payload.sessionId;
    req.device = session.device;

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
};

/**
 * Optional auth - doesn't fail if no token
 */
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const header = req.headers.authorization;
    
    if (header) {
      const parts = header.split(' ');
      
      if (parts.length === 2 && parts[0] === 'Bearer') {
        const [, token] = parts;
        const payload = verifyToken(token);

        if (payload) {
          const session = await prisma.deviceSession.findUnique({
            where: { token: payload.sessionId },
            include: { device: true }
          });

          if (session && session.isActive && session.expiresAt > new Date()) {
            req.deviceId = payload.deviceId;
            req.sessionId = payload.sessionId;
            req.device = session.device;
          }
        }
      }
    }

    next();
  } catch (error) {
    // Silently fail for optional auth
    next();
  }
};
