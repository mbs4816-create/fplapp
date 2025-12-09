import { Hono } from 'hono';
import Stripe from 'stripe';
import { getDatabase, users } from '@fplapp/database';
import { eq } from 'drizzle-orm';
import { authMiddleware, AuthContext } from '../middleware/auth';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
});

const PRICE_IDS = {
  plus: {
    monthly: process.env.STRIPE_PRICE_PLUS_MONTHLY!,
    yearly: process.env.STRIPE_PRICE_PLUS_YEARLY!,
  },
  elite: {
    monthly: process.env.STRIPE_PRICE_ELITE_MONTHLY!,
    yearly: process.env.STRIPE_PRICE_ELITE_YEARLY!,
  },
};

const subscription = new Hono<{ Variables: AuthContext }>();

// All routes require authentication
subscription.use('/*', authMiddleware);

// Create Stripe checkout session
subscription.post('/checkout', async (c) => {
  const db = getDatabase();
  const userId = c.get('userId');
  const { planId, billing } = await c.req.json<{ planId: string; billing: 'monthly' | 'yearly' }>();

  if (!planId || !['plus', 'elite'].includes(planId)) {
    return c.json({ error: 'Invalid plan' }, 400);
  }

  if (!billing || !['monthly', 'yearly'].includes(billing)) {
    return c.json({ error: 'Invalid billing period' }, 400);
  }

  // Get user
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  // Get or create Stripe customer
  let customerId = user.stripeCustomerId;
  
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: {
        userId: user.id.toString(),
      },
    });
    customerId = customer.id;
    
    // Save customer ID
    await db.update(users)
      .set({ stripeCustomerId: customerId })
      .where(eq(users.id, userId));
  }

  // Get price ID
  const priceId = PRICE_IDS[planId as 'plus' | 'elite'][billing];

  if (!priceId) {
    return c.json({ error: 'Price not configured' }, 500);
  }

  // Create checkout session
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: `${process.env.FRONTEND_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.FRONTEND_URL}/checkout/cancel`,
    metadata: {
      userId: user.id.toString(),
      planId,
      billing,
    },
  });

  return c.json({ checkoutUrl: session.url });
});

// Verify checkout session
subscription.get('/verify/:sessionId', async (c) => {
  const db = getDatabase();
  const userId = c.get('userId');
  const sessionId = c.req.param('sessionId');

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.metadata?.userId !== userId.toString()) {
      return c.json({ error: 'Unauthorized' }, 403);
    }

    if (session.payment_status === 'paid') {
      const tier = session.metadata?.planId as 'plus' | 'elite';
      
      // Update user tier
      await db.update(users)
        .set({ 
          subscriptionTier: tier,
          subscriptionStatus: 'active',
        })
        .where(eq(users.id, userId));

      return c.json({ 
        status: 'complete', 
        tier,
      });
    }

    return c.json({ status: session.payment_status });
  } catch (error) {
    console.error('Session verification error:', error);
    return c.json({ error: 'Failed to verify session' }, 500);
  }
});

// Create customer portal session
subscription.post('/portal', async (c) => {
  const db = getDatabase();
  const userId = c.get('userId');

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user?.stripeCustomerId) {
    return c.json({ error: 'No subscription found' }, 400);
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${process.env.FRONTEND_URL}/subscription`,
  });

  return c.json({ url: session.url });
});

// Cancel subscription
subscription.post('/cancel', async (c) => {
  const db = getDatabase();
  const userId = c.get('userId');

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user?.stripeCustomerId) {
    return c.json({ error: 'No subscription found' }, 400);
  }

  // Get active subscriptions
  const subscriptions = await stripe.subscriptions.list({
    customer: user.stripeCustomerId,
    status: 'active',
  });

  // Cancel all active subscriptions
  for (const sub of subscriptions.data) {
    await stripe.subscriptions.cancel(sub.id);
  }

  // Update user
  await db.update(users)
    .set({ 
      subscriptionTier: 'free',
      subscriptionStatus: 'cancelled',
    })
    .where(eq(users.id, userId));

  return c.json({ success: true });
});

// Get subscription status
subscription.get('/status', async (c) => {
  const db = getDatabase();
  const userId = c.get('userId');

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  let currentPeriodEnd: string | undefined;

  if (user.stripeCustomerId) {
    const subscriptions = await stripe.subscriptions.list({
      customer: user.stripeCustomerId,
      status: 'active',
      limit: 1,
    });

    if (subscriptions.data.length > 0) {
      currentPeriodEnd = new Date(subscriptions.data[0].current_period_end * 1000).toISOString();
    }
  }

  return c.json({
    tier: user.subscriptionTier || 'free',
    status: user.subscriptionStatus || 'none',
    currentPeriodEnd,
  });
});

export default subscription;
