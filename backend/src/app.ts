import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import path from 'path';
import { env } from './config/env';
import { basePrisma } from './config/database';
import { errorHandler } from './middleware/error.middleware';
import { tenantMiddleware } from './middleware/tenant.middleware';
import { requireActiveSubscription } from './middleware/subscription.middleware';
import { globalLimiter, authLimiter, uploadLimiter } from './middleware/rate-limit.middleware';
import compression from 'compression';

import authRouter from './modules/auth/auth.router';
import auditRouter from './modules/audit/audit.router';
import departmentsRouter from './modules/departments/department.router';
import academicYearsRouter from './modules/academic-years/academic-year.router';
import batchesRouter from './modules/batches/batch.router';
import semestersRouter from './modules/semesters/semester.router';
import usersRouter from './modules/users/user.router';
import teamsRouter from './modules/teams/team.router';
import projectsRouter from './modules/projects/project.router';
import guidesRouter from './modules/guides/guide.router';
import milestonesRouter from './modules/milestones/milestone.router';
import { submissionsRouter, filesRouter } from './modules/submissions/submission.router';
import reviewsRouter from './modules/reviews/review.router';
import schedulesRouter from './modules/schedules/schedule.router';
import evaluationsRouter from './modules/evaluations/evaluation.router';
import notificationsRouter from './modules/notifications/notification.router';
import announcementsRouter from './modules/announcements/announcement.router';
import reportsRouter from './modules/reports/report.router';
import settingsRouter from './modules/settings/settings.router';
import chatRouter from './modules/chat/chat.router';
import institutionsRouter from './modules/institutions/institution.router';
import superAdminRouter from './modules/super-admin/super-admin.router';

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = (env.CORSORIGIN || 'http://localhost:5173').split(',').map(o => o.trim());

app.use(cors({
  origin: (origin, callback) => {
    
    if (!origin) return callback(null, true);
    if (
      allowedOrigins.includes(origin) ||
      allowedOrigins.includes('*') ||
      process.env.NODE_ENV === 'development' ||
      origin.startsWith('http://localhost:') ||
      origin.startsWith('http://127.0.0.1:')
    ) {
      return callback(null, true);
    }
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Cookie', 'X-Institution-Slug'],
}));
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression()); // gzip/brotli compression for all responses
morgan.token('tenant', (req: any) => req.institution?.slug || '-');
app.use(morgan(':method :url :status [tenant=:tenant] :res[content-length] - :response-time ms'));
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.use(globalLimiter);

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/signup', authLimiter);
app.use('/api/auth/refresh', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);
app.use('/api/auth/reset-password', authLimiter);
app.use('/api/institutions/register', authLimiter);

app.use('/api/auth/bulk-import', uploadLimiter);
app.use('/api/users/bulk-import', uploadLimiter);
app.use('/api/submissions', uploadLimiter);

// Cache-Control for rarely-changing reference data
const REFERENCE_DATA_ROUTES = [
  '/api/departments',
  '/api/academic-years',
  '/api/semesters',
  '/api/batches',
];
app.use((req, res, next) => {
  if (req.method === 'GET' && REFERENCE_DATA_ROUTES.some(r => req.path.startsWith(r))) {
    // `no-cache` = browser must revalidate (ETag -> cheap 304) so newly added /
    // deleted records show up immediately after a mutation.
    res.set('Cache-Control', 'private, no-cache');
  }
  next();
});

app.use('/api', tenantMiddleware);
app.use('/api', requireActiveSubscription);

app.use('/api/auth', authRouter);
app.use('/api/institutions', institutionsRouter);
app.use('/api/super-admin', superAdminRouter);
app.use('/api/departments', departmentsRouter);
app.use('/api/academic-years', academicYearsRouter);
app.use('/api/batches', batchesRouter);
app.use('/api/semesters', semestersRouter);
app.use('/api/users', usersRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/guides', guidesRouter);
app.use('/api/milestones', milestonesRouter);
app.use('/api/submissions', submissionsRouter);
app.use('/api/files', filesRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/schedules', schedulesRouter);
app.use('/api/evaluations', evaluationsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/announcements', announcementsRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/audit', auditRouter);
app.use('/api/chat', chatRouter);

app.get('/health', async (_req, res) => {
  try {
    await basePrisma.$queryRawUnsafe('SELECT 1');
    res.json({
      status: 'ok',
      database: 'connected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(503).json({
      status: 'degraded',
      database: 'disconnected',
      error: err?.message || 'Database check failed',
      timestamp: new Date().toISOString(),
    });
  }
});

import { createServer } from 'http';
import { initSocket } from './config/socket';

app.use(errorHandler);

const httpServer = createServer(app);
initSocket(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`APTS Server running on port ${env.PORT} [${env.NODE_ENV}]`);
});

export default app;