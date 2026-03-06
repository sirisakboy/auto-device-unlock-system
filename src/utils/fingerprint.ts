// ===========================================
// Device Fingerprint Utility
// ===========================================

import crypto from 'crypto';

interface DeviceInfo {
  userAgent?: string;
  platform?: string;
  screenResolution?: string;
  timezone?: string;
  language?: string;
}

/**
 * Generate a unique device fingerprint
 */
export const generateFingerprint = (deviceInfo: DeviceInfo = {}): string => {
  const {
    userAgent = 'unknown',
    platform = 'unknown',
    screenResolution = 'unknown',
    timezone = 'unknown',
    language = 'unknown',
  } = deviceInfo;

  const fingerprintData = `${userAgent}|${platform}|${screenResolution}|${timezone}|${language}|${Date.now()}`;
  
  return crypto
    .createHash('sha256')
    .update(fingerprintData)
    .digest('hex');
};

/**
 * Generate a simple device ID from fingerprint
 */
export const generateDeviceId = (fingerprint?: string): string => {
  if (fingerprint) {
    return `dev_${fingerprint.substring(0, 16)}`;
  }
  
  return `dev_${crypto.randomBytes(16).toString('hex')}`;
};

/**
 * Verify if device info matches stored fingerprint
 */
export const verifyFingerprint = (
  storedFingerprint: string,
  currentDeviceInfo: DeviceInfo
): boolean => {
  // Note: This is a simplified check
  // In production, you might want more sophisticated fingerprinting
  const currentFingerprint = generateFingerprint(currentDeviceInfo);
  
  // Compare the base parts (excluding timestamp)
  const storedBase = storedFingerprint.substring(0, 64);
  const currentBase = currentFingerprint.substring(0, 64);
  
  return storedBase === currentBase;
};

/**
 * Extract device info from request headers
 */
export const extractDeviceInfo = (headers: Record<string, string | string[] | undefined>): DeviceInfo => {
  return {
    userAgent: Array.isArray(headers['user-agent']) ? headers['user-agent'][0] : (headers['user-agent'] || 'unknown'),
    platform: Array.isArray(headers['x-platform']) ? headers['x-platform'][0] : (headers['x-platform'] || 'unknown'),
    screenResolution: Array.isArray(headers['x-screen-resolution']) ? headers['x-screen-resolution'][0] : (headers['x-screen-resolution'] || 'unknown'),
    timezone: Array.isArray(headers['x-timezone']) ? headers['x-timezone'][0] : (headers['x-timezone'] || 'unknown'),
    language: Array.isArray(headers['accept-language']) ? headers['accept-language'][0] : (headers['accept-language'] || 'unknown'),
  };
};
