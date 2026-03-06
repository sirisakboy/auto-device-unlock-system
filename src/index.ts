// ===========================================
// Auto Device Unlock System - Main Entry Point
// ===========================================

import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import deviceRoutes from './routes/device.js';
import featureRoutes from './routes/features.js';
import walletRoutes from './routes/wallet.js';
import prisma from './utils/database.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// ===========================================
// Middleware
// ===========================================

// CORS
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',');
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

// ===========================================
// Routes
// ===========================================

// Health check
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🚀 Auto Device Unlock System API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// API info
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'Auto Device Unlock System API',
    version: '1.0.0',
    endpoints: {
      auth: {
        'POST /api/device/register': 'Register or get existing device',
        'GET /api/device/me': 'Get current device info (requires auth)',
        'POST /api/device/refresh': 'Refresh access token',
        'POST /api/device/logout': 'Logout and invalidate session',
      },
      features: {
        'GET /api/features': 'Get all available features',
        'GET /api/features/my': 'Get unlocked features (requires auth)',
        'GET /api/features/:id': 'Get feature by ID',
        'POST /api/features/:id/unlock': 'Unlock a feature (requires auth)',
        'POST /api/features/:id/lock': 'Lock a feature (requires auth)',
      },
      wallet: {
        'GET /api/wallet': 'Get wallet balance (requires auth)',
        'POST /api/wallet/topup': 'Top up balance (requires auth)',
        'POST /api/wallet/deduct': 'Deduct balance (requires auth)',
        'GET /api/wallet/transactions': 'Get transaction history (requires auth)',
        'POST /api/wallet/refund': 'Refund transaction (requires auth)',
      },
    },
  });
});

// API routes
app.use('/api/device', deviceRoutes);
app.use('/api/features', featureRoutes);
app.use('/api/wallet', walletRoutes);

// ===========================================
// Error Handling
// ===========================================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not found',
    code: 'NOT_FOUND',
  });
});

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error',
    code: err.code || 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// ===========================================
// Server Start
// ===========================================

const startServer = async () => {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connected');

    // Start server
    app.listen(PORT, () => {
      console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🚀 Auto Device Unlock System                            ║
║                                                           ║
║   Server running on http://localhost:${PORT}                  ║
║   Environment: ${process.env.NODE_ENV || 'development'}                            ║
║                                                           ║
║   API Docs: http://localhost:${PORT}/api                      ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🔄 Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🔄 Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

startServer();
