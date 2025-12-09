import type { MiddlewareHandler } from 'hono';
import { createClient } from 'redis';
import { AppError } from './error-handler';

// In-memory fallback when Redis is not available
const inMemoryStore = new Map<string, { count: number; resetAt: number }>();

let redisClient: ReturnType<typeof createClient> | null = null;

async function getRedisClient() {
  if (redisClient) return redisClient;
  
  if (process.env.REDIS_URL) {
    try {
      redisClient = createClient({ url: process.env.REDIS_URL });
      await redisClient.connect();
      return redisClient;
    } catch (error) {
      console.warn('Redis not available, using in-memory rate limiting');
      return null;
    }
  }
  return null;
}

const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS = 100; // 100 requests per minute

export const rateLimiter: MiddlewareHandler = async (c, next) => {
  const ip = c.req.header('x-forwarded-for') || 
             c.req.header('x-real-ip') || 
             'unknown';
  
  const key = `ratelimit:${ip}`;
  const now = Date.now();
  
  const redis = await getRedisClient();
  
  if (redis) {
    // Redis-based rate limiting
    try {
      const multi = redis.multi();
      multi.incr(key);
      multi.pExpire(key, WINDOW_MS);
      const results = await multi.exec();
      const count = results?.[0] as number;
      
      if (count > MAX_REQUESTS) {
        throw new AppError(429, 'RATE_LIMITED', 'Too many requests, please try again later');
      }
    } catch (error) {
      if (error instanceof AppError) throw error;
      // If Redis fails, fall through to in-memory
    }
  } else {
    // In-memory rate limiting
    const record = inMemoryStore.get(key);
    
    if (record) {
      if (now > record.resetAt) {
        inMemoryStore.set(key, { count: 1, resetAt: now + WINDOW_MS });
      } else {
        record.count++;
        if (record.count > MAX_REQUESTS) {
          throw new AppError(429, 'RATE_LIMITED', 'Too many requests, please try again later');
        }
      }
    } else {
      inMemoryStore.set(key, { count: 1, resetAt: now + WINDOW_MS });
    }
    
    // Cleanup old entries periodically
    if (inMemoryStore.size > 10000) {
      for (const [k, v] of inMemoryStore) {
        if (now > v.resetAt) {
          inMemoryStore.delete(k);
        }
      }
    }
  }
  
  await next();
};
