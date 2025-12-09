import { Hono } from 'hono';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { getDatabase, users } from '@fplapp/database';
import { eq } from 'drizzle-orm';
import { signToken, requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';
import type { ApiResponse } from '@fplapp/types';

export const authRoutes = new Hono();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fplTeamId: z.number().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

// Register new user
authRoutes.post('/register', async (c) => {
  const body = await c.req.json();
  const { email, password, fplTeamId } = registerSchema.parse(body);
  
  const db = getDatabase();
  
  // Check if user exists
  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
  });
  
  if (existing) {
    throw new AppError(400, 'USER_EXISTS', 'An account with this email already exists');
  }
  
  // Hash password
  const hashedPassword = await bcrypt.hash(password, 12);
  
  // Create user
  const userId = uuid();
  await db.insert(users).values({
    id: userId,
    email,
    hashedPassword,
    fplTeamId: fplTeamId || null,
    subscriptionTier: 'free',
  });
  
  // Generate token
  const token = signToken({
    userId,
    email,
    tier: 'free',
  });
  
  const response: ApiResponse<{ token: string; user: { id: string; email: string; tier: string } }> = {
    success: true,
    data: {
      token,
      user: { id: userId, email, tier: 'free' },
    },
  };
  
  return c.json(response, 201);
});

// Login
authRoutes.post('/login', async (c) => {
  const body = await c.req.json();
  const { email, password } = loginSchema.parse(body);
  
  const db = getDatabase();
  
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });
  
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  
  const valid = await bcrypt.compare(password, user.hashedPassword);
  
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  
  const token = signToken({
    userId: user.id,
    email: user.email,
    tier: user.subscriptionTier,
  });
  
  const response: ApiResponse<{ token: string; user: { id: string; email: string; tier: string; fplTeamId: number | null } }> = {
    success: true,
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        tier: user.subscriptionTier,
        fplTeamId: user.fplTeamId,
      },
    },
  };
  
  return c.json(response);
});

// Get current user
authRoutes.get('/me', requireAuth, async (c) => {
  const { userId } = c.get('user');
  
  const db = getDatabase();
  
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: {
      id: true,
      email: true,
      fplTeamId: true,
      subscriptionTier: true,
      createdAt: true,
    },
  });
  
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }
  
  const response: ApiResponse<typeof user> = {
    success: true,
    data: user,
  };
  
  return c.json(response);
});

// Update FPL team ID
authRoutes.post('/connect-fpl-team', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const body = await c.req.json();
  const { fplTeamId } = z.object({ fplTeamId: z.number() }).parse(body);
  
  const db = getDatabase();
  
  await db.update(users)
    .set({ fplTeamId, updatedAt: new Date() })
    .where(eq(users.id, userId));
  
  const response: ApiResponse<{ fplTeamId: number }> = {
    success: true,
    data: { fplTeamId },
  };
  
  return c.json(response);
});
