import http from 'http';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env, isOriginAllowed, validateProductionEnv } from './config/env.js';
import { HabitatLayout } from './models/HabitatLayout.js';

async function startServer() {
  try {
    validateProductionEnv();
  } catch (err) {
    console.error(`[HabitatX] ${err.message}`);
    process.exit(1);
  }

  try {
    await connectDB();
    console.log('[HabitatX] Connected to MongoDB');
  } catch (err) {
    console.error('[HabitatX] MongoDB connection failed:', err.message);
    process.exit(1);
  }

  const app = createApp();
  const server = http.createServer(app);

  const io = new SocketIOServer(server, {
    cors: {
      origin(origin, callback) {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Socket origin not allowed by CORS: ${origin}`));
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  // Require valid JWT for Socket.IO connections
  io.use((socket, next) => {
    const authHeader = socket.handshake.headers?.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = socket.handshake.auth?.token || bearerToken;
    if (!token) {
      return next(new Error('Socket authentication required'));
    }
    try {
      const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
      socket.userId = decoded.id;
      return next();
    } catch {
      return next(new Error('Invalid socket authentication token'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('join-layout', async (layoutId) => {
      if (!layoutId || !mongoose.isValidObjectId(layoutId)) return;
      try {
        const ownsLayout = await HabitatLayout.exists({ _id: layoutId, userId: socket.userId });
        if (ownsLayout) {
          socket.join(`layout:${layoutId}`);
        }
      } catch {
        // Ignore invalid/unauthorized room join attempts
      }
    });

    socket.on('layout-updated', ({ layoutId, summary } = {}) => {
      if (typeof layoutId !== 'string' || !mongoose.isValidObjectId(layoutId)) return;
      const room = `layout:${layoutId}`;
      if (!socket.rooms.has(room)) return;
      const safeSummary =
        summary && typeof summary === 'object' && !Array.isArray(summary)
          ? {
              zoneCount: Number(summary.zoneCount) || 0,
              updatedAt: typeof summary.updatedAt === 'string' ? summary.updatedAt.slice(0, 40) : undefined,
            }
          : undefined;
      socket.to(room).emit('layout-sync', { layoutId, summary: safeSummary });
    });
  });

  app.set('io', io);

  server.listen(env.port, () => {
    console.log(`[HabitatX] Server listening on port ${env.port} (${env.nodeEnv})`);
  });

  let isShuttingDown = false;
  const gracefulShutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`[HabitatX] ${signal} received. Starting graceful shutdown...`);

    const forceTimer = setTimeout(() => {
      console.error('[HabitatX] Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
    forceTimer.unref();

    try {
      await new Promise((resolve) => io.close(resolve));
      await new Promise((resolve) => server.close(resolve));
      await disconnectDB();
      console.log('[HabitatX] Shutdown complete');
      process.exit(0);
    } catch (err) {
      console.error('[HabitatX] Error during shutdown:', err.message);
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

startServer();
