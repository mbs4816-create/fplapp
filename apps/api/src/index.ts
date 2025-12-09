import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { prettyJSON } from 'hono/pretty-json';
import { secureHeaders } from 'hono/secure-headers';

import { authRoutes } from './routes/auth';
import { playerRoutes } from './routes/players';
import { fixtureRoutes } from './routes/fixtures';
import { teamRoutes } from './routes/teams';
import { userRoutes } from './routes/user';
import { plannerRoutes } from './routes/planner';
import { templateRoutes } from './routes/template';
import { simulationRoutes } from './routes/simulation';
import { expectedPointsRoutes } from './routes/expected-points';
import { webhookRoutes } from './routes/webhooks';
import subscriptionRoutes from './routes/subscription';
import { errorHandler } from './middleware/error-handler';
import { rateLimiter } from './middleware/rate-limiter';

const app = new Hono();

// Global middleware
app.use('*', logger());
app.use('*', prettyJSON());
app.use('*', secureHeaders());
app.use('*', cors({
  origin: process.env.CORS_ORIGIN || '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Rate limiting for non-webhook routes
app.use('/api/*', rateLimiter);

// Health check
app.get('/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }));

// API routes
app.route('/api/auth', authRoutes);
app.route('/api/players', playerRoutes);
app.route('/api/fixtures', fixtureRoutes);
app.route('/api/teams', teamRoutes);
app.route('/api/user', userRoutes);
app.route('/api/planner', plannerRoutes);
app.route('/api/template', templateRoutes);
app.route('/api/simulate', simulationRoutes);
app.route('/api/expected-points', expectedPointsRoutes);
app.route('/api/subscription', subscriptionRoutes);
app.route('/webhooks', webhookRoutes);

// Error handling
app.onError(errorHandler);

// 404 handler
app.notFound((c) => {
  return c.json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${c.req.path} not found`,
    },
  }, 404);
});

const port = parseInt(process.env.PORT || '3001', 10);

console.log(`🚀 FPL App API starting on port ${port}`);

serve({
  fetch: app.fetch,
  port,
});

export default app;
