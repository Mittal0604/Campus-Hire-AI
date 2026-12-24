import 'dotenv/config';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import adminRoutes from './routes/admin.routes.js';
import authRoutes from './routes/auth.routes.js';
import interviewRoutes from './routes/interview.routes.js';
import jobRoutes from './routes/job.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import scanRoutes from './routes/scan.routes.js';
import { handleWebhook } from './controllers/payment.controller.js';
import './models/User.js';
import './models/JobRole.js';
import './models/ResumeScan.js';
import './models/InterviewSession.js';

const app = express();
const port = process.env.PORT || 5000;

app.set('trust proxy', 1);

const normalizeOrigin = (url) => url?.trim().replace(/\/+$/, '');
const defaultClientUrl =
  process.env.VERCEL === '1'
    ? 'https://campus-hire-ai-c52b.vercel.app'
    : 'http://localhost:5173';
const allowedOrigins = Array.from(
  new Set([
    ...(process.env.CLIENT_URL || defaultClientUrl)
      .split(',')
      .map(normalizeOrigin)
      .filter(Boolean),
    ...(process.env.VERCEL === '1'
      ? ['https://campus-hire-ai-c52b.vercel.app']
      : []),
  ])
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);

const requireDbConnection = async (_req, res, next) => {
  try {
    await connectDB();
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: 'Database connection is not configured on the server.',
      });
    }
    return next();
  } catch (error) {
    return next(error);
  }
};

// Mount Razorpay webhook before express.json() so signature verification receives the raw body.
app.post(
  '/api/payments/webhook',
  requireDbConnection,
  express.raw({ type: 'application/json' }),
  handleWebhook
);

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/', (_req, res) => {
  res.status(200).json({
    name: 'CampusHire AI API',
    status: 'ok',
    health: '/api/health',
  });
});

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', requireDbConnection, authRoutes);
app.use('/api/jobs', requireDbConnection, jobRoutes);
app.use('/api/admin', requireDbConnection, adminRoutes);
app.use('/api/scans', requireDbConnection, scanRoutes);
app.use('/api/payments', requireDbConnection, paymentRoutes);
app.use('/api/interviews', requireDbConnection, interviewRoutes);

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || 'Internal server error',
  });
});

const start = async () => {
  try {
    await connectDB();
    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

if (!process.env.VERCEL) {
  start();
}

export default app;
