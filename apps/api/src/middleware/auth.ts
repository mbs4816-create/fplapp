import type { MiddlewareHandler } from 'hono';
import jwt from 'jsonwebtoken';
import { getDatabase, users } from '@fplapp/database';
import { eq } from 'drizzle-orm';
import { AppError } from './error-handler';
import type { SubscriptionTier } from '@fplapp/types';

export interface JWTPayload {
  userId: string;
  email: string;
  tier: SubscriptionTier;
}

declare module 'hono' {
  interface ContextVariableMap {
    user: JWTPayload;
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'development-secret-change-in-production';

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): JWTPayload {
  return jwt.verify(token, JWT_SECRET) as JWTPayload;
}

export const requireAuth: MiddlewareHandler = async (c, next) => {
  const authHeader = c.req.header('Authorization');
  
  if (!authHeader?.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHORIZED', 'Missing or invalid authorization header');
  }
  
  const token = authHeader.substring(7);
  
  try {
    const payload = verifyToken(token);
    
    // Optionally verify user still exists and get latest tier
    const db = getDatabase();
    const user = await db.query.users.findFirst({
      where: eq(users.id, payload.userId),
      columns: { id: true, email: true, subscriptionTier: true },
    });
    
    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'User not found');
    }
    
    c.set('user', {
      userId: user.id,
      email: user.email,
      tier: user.subscriptionTier,
    });
    
    await next();
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }
};

export const requireTier = (minTier: SubscriptionTier): MiddlewareHandler => {
  const tierRank: Record<SubscriptionTier, number> = {
    free: 0,
    plus: 1,
    elite: 2,
  };
  
  return async (c, next) => {
    const user = c.get('user');
    
    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    
    if (tierRank[user.tier] < tierRank[minTier]) {
      throw new AppError(403, 'INSUFFICIENT_TIER', `This feature requires ${minTier} subscription or higher`);
    }
    
    await next();
  };
};

export const optionalAuth: MiddlewareHandler = async (c, next) => {
  const authHeader = c.req.header('Authorization');
  
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    
    try {
      const payload = verifyToken(token);
      c.set('user', payload);
    } catch {
      // Invalid token is fine for optional auth
    }
  }
  
  await next();
};
