// ===========================================
// JWT Utility - Token generation and verification
// ===========================================

import jwt, { SignOptions } from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

interface JWTPayload {
  deviceId: string;
  sessionId: string;
  iat?: number;
  exp?: number;
  iss?: string;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Generate access token for device
 */
export const generateAccessToken = (deviceId: string, sessionId: string): string => {
  const payload: JWTPayload = {
    deviceId,
    sessionId,
  };

  return jwt.sign(payload, process.env.JWT_SECRET as string, {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
    issuer: process.env.JWT_ISSUER || 'auto-device-unlock-system',
  } as any);
};

/**
 * Generate refresh token
 */
export const generateRefreshToken = (): string => {
  return uuidv4();
};

/**
 * Generate token pair
 */
export const generateTokenPair = (deviceId: string, sessionId: string): TokenPair => {
  const accessToken = generateAccessToken(deviceId, sessionId);
  const refreshToken = generateRefreshToken();
  
  return {
    accessToken,
    refreshToken,
    expiresIn: 30, // days
  };
};

/**
 * Verify token
 */
export const verifyToken = (token: string): JWTPayload | null => {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string) as JWTPayload;
    return payload;
  } catch (error) {
    return null;
  }
};

/**
 * Decode token without verification
 */
export const decodeToken = (token: string): JWTPayload | null => {
  const decoded = jwt.decode(token) as JWTPayload | null;
  return decoded;
};
