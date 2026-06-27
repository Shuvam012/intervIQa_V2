import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createProxyMiddleware, Options } from 'http-proxy-middleware';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { logger } from './logger';

const app = express();

// 1. Tight Security Headers (Helmet)
app.use(helmet());

// 2. Strict CORS Configuration
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',') 
  : ['http://localhost:3000'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      logger.warn(`CORS blocked request from origin: ${origin}`);
      callback(new Error('Blocked by CORS policy'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// 3. Rate Limiting (Prevent Brute Force/DOS)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    status: 429,
    message: 'Too many requests from this IP, please try again after 15 minutes.'
  },
  handler: (req: Request, res: Response, next: NextFunction, options) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip} on path: ${req.path}`);
    res.status(options.statusCode).send(options.message);
  }
});
app.use(limiter);

// 4. Morgan Request Logger routed via Winston
app.use(morgan(':remote-addr - :method :url :status :res[content-length] - :response-time ms', {
  stream: {
    write: (message: string) => logger.http(message.trim())
  }
}));

// 5. Root Health Check Endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ 
    status: 'UP', 
    timestamp: new Date().toISOString(),
    service: 'API-Gateway'
  });
});

// Helper for proxy event logging
const createProxyOpts = (target: string, serviceName: string): Options => ({
  target,
  changeOrigin: true,
  pathRewrite: {
    [`^/api/v1/${serviceName}`]: '', // strip prefix when forwarding
  },
  on: {
    proxyReq: (proxyReq, req, res) => {
      logger.info(`Proxying request to ${serviceName}: ${req.method} ${req.url}`);
      // Pass client headers correctly
      if (req.headers.authorization) {
        proxyReq.setHeader('Authorization', req.headers.authorization);
      }
    },
    proxyRes: (proxyRes, req, res) => {
      logger.debug(`Received response from ${serviceName}: ${proxyRes.statusCode}`);
    },
    error: (err, req, res) => {
      logger.error(`Proxy error for service ${serviceName}: ${err.message}`);
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        error: 'Bad Gateway', 
        message: `Service ${serviceName} is currently unavailable.` 
      }));
    }
  }
});

// 6. Service Proxy Routers
app.use('/api/v1/auth', createProxyMiddleware(createProxyOpts(config.services.auth, 'auth')));
app.use('/api/v1/resumes', createProxyMiddleware(createProxyOpts(config.services.resume, 'resumes')));
app.use('/api/v1/interviews', createProxyMiddleware(createProxyOpts(config.services.interview, 'interviews')));
app.use('/api/v1/reports', createProxyMiddleware(createProxyOpts(config.services.report, 'reports')));

// 7. 404 Route handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Not Found', message: `Route ${req.originalUrl} not found.` });
});

// 8. Global Error Handler (Production-ready: does not leak stack traces)
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error(`Unhandled system error: ${err.message}`, { stack: err.stack });
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' 
      ? 'An unexpected error occurred. Please contact system administrator.' 
      : err.message
  });
});

// Start Server
const server = app.listen(config.port, () => {
  logger.info(`API Gateway started successfully on port ${config.port} in ${process.env.NODE_ENV || 'development'} mode`);
});

// 9. Graceful Shutdown Handlers (Production necessity)
const shutdown = () => {
  logger.info('Received shutdown signal. Gracefully closing HTTP server...');
  server.close(() => {
    logger.info('HTTP server closed. Exiting process.');
    process.exit(0);
  });

  // Timeout force quit
  setTimeout(() => {
    logger.error('Shutdown timed out. Force exiting...');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
