import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { config } from './config';
import { logger } from './logger';

const app = express();

app.use(helmet());
app.use(cors()); // Allow routing from Gateway
app.use(express.json());

// Request logging via Morgan & Winston
app.use(morgan(':remote-addr - :method :url :status :res[content-length] - :response-time ms', {
  stream: {
    write: (message: string) => logger.http(message.trim())
  }
}));

// In-memory mock database for initial setup (before DB migrations)
const mockUsers: any[] = [];

// Zod schemas for input validation
const RegisterSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  name: z.string().min(1, 'Name is required'),
});

const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// JWT Helpers
const generateTokens = (user: { id: string; email: string }) => {
  const accessToken = jwt.sign(
    { sub: user.id, email: user.email },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN }
  );
  const refreshToken = jwt.sign(
    { sub: user.id, email: user.email },
    config.JWT_REFRESH_SECRET,
    { expiresIn: config.JWT_REFRESH_EXPIRES_IN }
  );
  return { accessToken, refreshToken };
};

// 1. Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'UP',
    timestamp: new Date().toISOString(),
    service: 'Auth-Service'
  });
});

// 2. Register Endpoint
app.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validated = RegisterSchema.parse(req.body);
    
    // Check if user exists
    const exists = mockUsers.find(u => u.email.toLowerCase() === validated.email.toLowerCase());
    if (exists) {
      res.status(400).json({ error: 'Conflict', message: 'Email already registered' });
      return;
    }

    // Secure password hashing
    const hashedPassword = await bcrypt.hash(validated.password, 10);
    const newUser = {
      id: `usr_${Math.random().toString(36).substr(2, 9)}`,
      email: validated.email,
      password: hashedPassword,
      name: validated.name,
      createdAt: new Date().toISOString()
    };

    mockUsers.push(newUser);
    logger.info(`User registered successfully: ${newUser.id}`);

    const tokens = generateTokens(newUser);
    res.status(201).json({
      user: { id: newUser.id, email: newUser.email, name: newUser.name },
      ...tokens
    });
  } catch (error) {
    next(error);
  }
});

// 3. Login Endpoint
app.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validated = LoginSchema.parse(req.body);

    const user = mockUsers.find(u => u.email.toLowerCase() === validated.email.toLowerCase());
    if (!user || !(await bcrypt.compare(validated.password, user.password))) {
      res.status(401).json({ error: 'Unauthorized', message: 'Invalid email or password' });
      return;
    }

    logger.info(`User logged in successfully: ${user.id}`);
    const tokens = generateTokens(user);
    res.status(200).json({
      user: { id: user.id, email: user.email, name: user.name },
      ...tokens
    });
  } catch (error) {
    next(error);
  }
});

// 4. Verify/Profile Endpoint (Requires Authorization header)
app.get('/me', (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Unauthorized', message: 'Authorization header is missing or malformed' });
      return;
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.JWT_SECRET) as any;
    
    const user = mockUsers.find(u => u.id === decoded.sub);
    if (!user) {
      res.status(404).json({ error: 'Not Found', message: 'User not found' });
      return;
    }

    res.status(200).json({
      id: user.id,
      email: user.email,
      name: user.name
    });
  } catch (error: any) {
    logger.warn(`Authentication token verification failed: ${error.message}`);
    res.status(401).json({ error: 'Unauthorized', message: 'Token is invalid or expired' });
  }
});

// Zod error formatter & Global Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof z.ZodError) {
    res.status(400).json({
      error: 'Validation Error',
      details: err.errors.map(e => ({ path: e.path.join('.'), message: e.message }))
    });
    return;
  }

  logger.error(`Error in Auth-Service: ${err.message}`, { stack: err.stack });
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: config.NODE_ENV === 'production' 
      ? 'An unexpected error occurred. Please contact system administrator.' 
      : err.message
  });
});

// Start server
const server = app.listen(config.PORT, () => {
  logger.info(`Auth Service running on port ${config.PORT} in ${config.NODE_ENV} mode`);
});

// Graceful Shutdown
const shutdown = () => {
  logger.info('Received shutdown signal. Gracefully closing HTTP server for Auth Service...');
  server.close(() => {
    logger.info('HTTP server closed. Exiting process.');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Shutdown timed out. Force exiting...');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
