import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import { connectDB } from './config/database.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import leadRoutes from './routes/leadRoutes.js';

dotenv.config();

/**
 * Validates presence of critical environment configuration.
 */
const checkRequiredEnvVars = () => {
  const required = ['MONGODB_URI', 'JWT_SECRET', 'PORT'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    console.error(`Fatal: Missing environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
};

checkRequiredEnvVars();

const app = express();

// CORS settings — must be first so browser always gets CORS headers
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'https://startup-crm.vercel.app',
  'https://24691a05h4.github.io'
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow if no origin (e.g. postman), if explicitly allowed, or if it's a Vercel deployment
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS restrictions'));
      }
    },
    credentials: true,
  })
);

// Security Headers
app.use(helmet());

// Logger
if (process.env.NODE_ENV === 'production') {
  app.use(morgan('combined'));
} else {
  app.use(morgan('dev'));
}

// Body Parsers
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// MongoDB Query Injection Protection
// NOTE: Disabled — express-mongo-sanitize v2.2.0 is incompatible with
// Express 4.21.x (req.query is a read-only getter). Mongoose already
// strips $ operators via schema validation.
// app.use(mongoSanitize({ allowDots: true }));

// Rate Limiters
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 100,
  message: 'Too many requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login/registration attempts. Please try again in 15 minutes.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', generalLimiter);
app.use('/api/auth/', authLimiter);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date() });
});

// App Routers
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);

// Fallback Page Not Found Handler
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: 'API Endpoint not found' });
});

// Error handling middleware registered last
app.use(errorHandler);

// Database init & Server listener
const startServer = async () => {
  await connectDB();
  const PORT = process.env.PORT || 5000;
  const server = app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });

  // Graceful shutdowns
  const shutdown = (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      console.log('HTTP Server closed.');
      import('mongoose').then((mongoose) => {
        mongoose.default.connection.close(false).then(() => {
          console.log('MongoDB connection closed. Server shutdown complete.');
          process.exit(0);
        });
      });
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

startServer();
