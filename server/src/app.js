import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import warehouseRoutes from './routes/warehouses.routes.js';
import bayRoutes from './routes/bays.routes.js';
import slotRoutes from './routes/slots.routes.js';
import bookingRoutes from './routes/bookings.routes.js';
import guardRoutes from './routes/guard.routes.js';
import eventRoutes from './routes/events.routes.js';
import truckRoutes from './routes/trucks.routes.js';
import driverPassRoutes from './routes/driverPass.routes.js';
import trackingRoutes from './routes/tracking.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'dockgate-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/warehouses', warehouseRoutes);
  app.use('/api/bays', bayRoutes);
  app.use('/api/slots', slotRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/guard', guardRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/trucks', truckRoutes);
  app.use('/api/driver-pass', driverPassRoutes);
  app.use('/api/tracking', trackingRoutes);

  app.use((req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: `Route ${req.method} ${req.originalUrl} not found`,
      },
    });
  });

  app.use(errorHandler);

  return app;
}
