import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { env, isOriginAllowed } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import missionRoutes from './routes/missionRoutes.js';
import layoutRoutes from './routes/layoutRoutes.js';
import validationRoutes from './routes/validationRoutes.js';
import scoringRoutes from './routes/scoringRoutes.js';
import optimizationRoutes from './routes/optimizationRoutes.js';
import assistantRoutes from './routes/assistantRoutes.js';
import visualizationRoutes from './routes/visualizationRoutes.js';
import resourceRoutes from './routes/resourceRoutes.js';
import evacuationRoutes from './routes/evacuationRoutes.js';
import comparisonRoutes from './routes/comparisonRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import simulationRoutes from './routes/simulationRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { sanitizeInputs } from './middleware/sanitize.js';
import { sendSuccess, sendError } from './utils/apiResponse.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (env.trustProxy !== false) {
    app.set('trust proxy', env.trustProxy);
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'same-site' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin not allowed by CORS: ${origin}`));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(sanitizeInputs);

  if (env.nodeEnv === 'production') {
    app.use(morgan('combined'));
  } else if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please try again shortly.' },
  });

  app.use('/api/v1', apiLimiter);

  app.get('/api/v1/health', (_req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    sendSuccess(
      res,
      {
        status: 'operational',
        service: 'HabitatX API',
        version: '1.0.0',
        database: dbReady ? 'connected' : 'disconnected',
        uptimeSeconds: Math.floor(process.uptime()),
      },
      'Healthy'
    );
  });

  app.get('/api/v1/ready', (_req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    if (!dbReady) {
      return sendError(res, 'Database connection is not ready', 503);
    }
    return sendSuccess(res, { status: 'ready', database: 'connected' }, 'Ready');
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);
  app.use('/api/v1/missions', missionRoutes);
  app.use('/api/v1/layouts', layoutRoutes);
  app.use('/api/v1/validation', validationRoutes);
  app.use('/api/v1/scoring', scoringRoutes);
  app.use('/api/v1/optimization', optimizationRoutes);
  app.use('/api/v1/assistant', assistantRoutes);
  app.use('/api/v1/visualization', visualizationRoutes);
  app.use('/api/v1/resources', resourceRoutes);
  app.use('/api/v1/evacuation', evacuationRoutes);
  app.use('/api/v1/comparisons', comparisonRoutes);
  app.use('/api/v1/reports', reportRoutes);
  app.use('/api/v1/simulations', simulationRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
