import { existsSync } from 'node:fs';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { config } from './config.js';
import { HttpError } from './errors.js';
import { auditRoutes } from './routes/audit.js';
import { authRoutes } from './routes/auth.js';
import { notificationRoutes } from './routes/notifications.js';
import { reportRoutes } from './routes/reports.js';
import { summaryRoutes } from './routes/summary.js';
import { userRoutes } from './routes/users.js';

// Builds the Express app without starting it, so the tests can run it on their own port.
export function createApp() {
  const app = express();
  if (config.isProduction) app.set('trust proxy', 1);   // the host's proxy handles HTTPS

  app.use(helmet());
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  app.get('/api/health', (req, res) => {
    const up = mongoose.connection.readyState === 1;
    res.status(up ? 200 : 503).json({ ok: up, database: up ? 'up' : 'down', version: config.version });
  });
  app.use('/api/auth', authRoutes());
  app.use('/api/reports', reportRoutes);
  app.use('/api/audit', auditRoutes);
  app.use('/api/summary', summaryRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api', () => { throw new HttpError(404, 'No such API endpoint.'); });

  // After `npm run build` in client/, this server also delivers the React app.
  // Unknown paths get index.html so that React Router can show the right page.
  if (existsSync(config.clientDist)) {
    app.use(express.static(config.clientDist));
    app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: config.clientDist }));
  }

  // Every error ends here and leaves as JSON. Details of unexpected ones go to the log only.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message, ...(err.fields && { fields: err.fields }) });
    }
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'The request body is not valid JSON.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'The request is too large.' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  return app;
}
