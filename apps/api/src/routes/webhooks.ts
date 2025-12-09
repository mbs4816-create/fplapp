import { Hono } from 'hono';
import Stripe from 'stripe';
import { getDatabase, users } from '@fplapp/database';
import { eq } from 'drizzle-orm';
import type { SubscriptionTier } from '@fplapp/types';

export const webhookRoutes = new Hono();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2023-10-16',
});

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

// Price ID to tier mapping
const priceToTier: Record<string, SubscriptionTier> = {
  [process.env.STRIPE_PLUS_PRICE_ID || 'price_plus']: 'plus',
  [process.env.STRIPE_ELITE_PRICE_ID || 'price_elite']: 'elite',
};

webhookRoutes.post('/stripe', async (c) => {
  const body = await c.req.text();
  const sig = c.req.header('stripe-signature');
  
  if (!sig) {
    return c.json({ error: 'Missing stripe-signature header' }, 400);
  }
  
  let event: Stripe.Event;
  
  try {
    event = stripe.webhooks.constructEvent(body, sig, endpointSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return c.json({ error: 'Webhook signature verification failed' }, 400);
  }
  
  const db = getDatabase();
  
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      
      if (session.mode === 'subscription' && session.customer && session.subscription) {
        const customerId = typeof session.customer === 'string' ? session.customer : session.customer.id;
        const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription.id;
        
        // Get subscription details
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const priceId = subscription.items.data[0]?.price.id;
        const tier = priceToTier[priceId] || 'free';
        
        // Find user by Stripe customer ID or email
        const email = session.customer_email;
        
        if (email) {
          await db.update(users)
            .set({
              stripeCustomerId: customerId,
              stripeSubscriptionId: subscriptionId,
              subscriptionTier: tier,
              updatedAt: new Date(),
            })
            .where(eq(users.email, email));
          
          console.log(`Updated user ${email} to tier ${tier}`);
        }
      }
      break;
    }
    
    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id;
      const priceId = subscription.items.data[0]?.price.id;
      const tier = priceToTier[priceId] || 'free';
      
      // Update user tier
      await db.update(users)
        .set({
          subscriptionTier: subscription.status === 'active' ? tier : 'free',
          updatedAt: new Date(),
        })
        .where(eq(users.stripeCustomerId, customerId));
      
      console.log(`Subscription updated for customer ${customerId}: ${tier}`);
      break;
    }
    
    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id;
      
      // Downgrade to free tier
      await db.update(users)
        .set({
          subscriptionTier: 'free',
          stripeSubscriptionId: null,
          updatedAt: new Date(),
        })
        .where(eq(users.stripeCustomerId, customerId));
      
      console.log(`Subscription cancelled for customer ${customerId}`);
      break;
    }
    
    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id;
      
      if (customerId) {
        // Could send notification to user, temporarily downgrade, etc.
        console.log(`Payment failed for customer ${customerId}`);
      }
      break;
    }
    
    default:
      console.log(`Unhandled event type: ${event.type}`);
  }
  
  return c.json({ received: true });
});

// Create checkout session
webhookRoutes.post('/create-checkout', async (c) => {
  const body = await c.req.json();
  const { tier, email, successUrl, cancelUrl } = body;
  
  if (!['plus', 'elite'].includes(tier)) {
    return c.json({ error: 'Invalid tier' }, 400);
  }
  
  const priceId = tier === 'plus' 
    ? process.env.STRIPE_PLUS_PRICE_ID 
    : process.env.STRIPE_ELITE_PRICE_ID;
  
  if (!priceId) {
    return c.json({ error: 'Price not configured' }, 500);
  }
  
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      customer_email: email,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: successUrl || `${process.env.FRONTEND_URL}/subscription/success`,
      cancel_url: cancelUrl || `${process.env.FRONTEND_URL}/subscription/cancel`,
    });
    
    return c.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error('Error creating checkout session:', error);
    return c.json({ error: 'Failed to create checkout session' }, 500);
  }
});

// Create customer portal session
webhookRoutes.post('/customer-portal', async (c) => {
  const body = await c.req.json();
  const { customerId, returnUrl } = body;
  
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl || `${process.env.FRONTEND_URL}/account`,
    });
    
    return c.json({ url: session.url });
  } catch (error) {
    console.error('Error creating portal session:', error);
    return c.json({ error: 'Failed to create portal session' }, 500);
  }
});
