import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { subscriptionApi } from '../lib/api';
import { useAuthStore } from '../stores/auth';
import {
  Check,
  X,
  Crown,
  Zap,
  Shield,
  Loader2,
  CreditCard,
  Star,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';

interface PlanFeature {
  name: string;
  free: boolean | string;
  plus: boolean | string;
  elite: boolean | string;
}

const features: PlanFeature[] = [
  { name: 'Player Stats & Analysis', free: true, plus: true, elite: true },
  { name: 'Fixture Difficulty Ratings', free: true, plus: true, elite: true },
  { name: 'Squad Builder', free: true, plus: true, elite: true },
  { name: 'Expected Points (xPts)', free: '3 players/day', plus: true, elite: true },
  { name: 'Transfer Optimizer', free: false, plus: true, elite: true },
  { name: 'Template Analysis', free: false, plus: true, elite: true },
  { name: 'News Aggregation', free: 'Basic', plus: 'Full', elite: 'Full + Alerts' },
  { name: 'xG & Advanced Stats', free: false, plus: true, elite: true },
  { name: 'Odds Integration', free: false, plus: true, elite: true },
  { name: 'Monte Carlo Simulations', free: false, plus: false, elite: true },
  { name: 'Rank Projections', free: false, plus: false, elite: true },
  { name: 'Chip Timing Analysis', free: false, plus: false, elite: true },
  { name: 'API Access', free: false, plus: false, elite: true },
  { name: 'Priority Support', free: false, plus: false, elite: true },
];

const plans = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    priceId: null,
    icon: Shield,
    description: 'Basic FPL tools for casual managers',
    color: 'gray',
  },
  {
    id: 'plus',
    name: 'Plus',
    price: 4.99,
    priceId: 'price_plus_monthly',
    icon: Zap,
    description: 'Advanced analytics for serious managers',
    color: 'blue',
    popular: true,
  },
  {
    id: 'elite',
    name: 'Elite',
    price: 9.99,
    priceId: 'price_elite_monthly',
    icon: Crown,
    description: 'Full suite with simulations & API access',
    color: 'amber',
  },
];

function FeatureValue({ value }: { value: boolean | string }) {
  if (value === true) {
    return <Check className="mx-auto text-fpl-green" size={20} />;
  }
  if (value === false) {
    return <X className="mx-auto text-gray-600" size={20} />;
  }
  return <span className="text-sm text-gray-300">{value}</span>;
}

export default function Subscription() {
  const { user, updateTier } = useAuthStore();
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const currentTier = user?.subscriptionTier || 'free';

  const { mutate: subscribe, isPending } = useMutation({
    mutationFn: async (planId: string) => {
      if (planId === 'free') {
        // Downgrade to free
        return subscriptionApi.cancel();
      }
      // Create checkout session
      const { checkoutUrl } = await subscriptionApi.createCheckout(planId, billing);
      window.location.href = checkoutUrl;
    },
    onSuccess: (_, planId) => {
      if (planId === 'free') {
        updateTier('free');
        toast.success('Subscription cancelled');
      }
    },
    onError: () => {
      toast.error('Failed to process subscription');
    },
  });

  const { mutate: openPortal, isPending: isPortalLoading } = useMutation({
    mutationFn: subscriptionApi.portal,
    onSuccess: ({ url }) => {
      window.location.href = url;
    },
    onError: () => {
      toast.error('Failed to open billing portal');
    },
  });

  const yearlyDiscount = 20;
  const getPrice = (monthlyPrice: number) => {
    if (billing === 'yearly') {
      return ((monthlyPrice * 12 * (100 - yearlyDiscount)) / 100 / 12).toFixed(2);
    }
    return monthlyPrice.toFixed(2);
  };

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white">Choose Your Plan</h1>
        <p className="text-gray-400 mt-2">
          Unlock advanced features and dominate your mini-leagues
        </p>
      </div>

      {/* Billing toggle */}
      <div className="flex items-center justify-center gap-4">
        <button
          onClick={() => setBilling('monthly')}
          className={clsx(
            'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
            billing === 'monthly'
              ? 'bg-fpl-green text-fpl-dark'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          )}
        >
          Monthly
        </button>
        <button
          onClick={() => setBilling('yearly')}
          className={clsx(
            'px-4 py-2 rounded-lg text-sm font-medium transition-colors relative',
            billing === 'yearly'
              ? 'bg-fpl-green text-fpl-dark'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          )}
        >
          Yearly
          <span className="absolute -top-2 -right-2 px-1.5 py-0.5 bg-amber-500 text-xs text-fpl-dark rounded font-bold">
            -{yearlyDiscount}%
          </span>
        </button>
      </div>

      {/* Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
        {plans.map(plan => {
          const Icon = plan.icon;
          const isCurrent = currentTier === plan.id;
          const isUpgrade = 
            (currentTier === 'free' && plan.id !== 'free') ||
            (currentTier === 'plus' && plan.id === 'elite');
          const isDowngrade =
            (currentTier === 'plus' && plan.id === 'free') ||
            (currentTier === 'elite' && plan.id !== 'elite');

          return (
            <div
              key={plan.id}
              className={clsx(
                'card p-6 relative',
                plan.popular && 'ring-2 ring-fpl-green',
                isCurrent && 'bg-gray-700/50'
              )}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="px-3 py-1 bg-fpl-green text-fpl-dark text-xs font-bold rounded-full flex items-center gap-1">
                    <Star size={12} />
                    Most Popular
                  </span>
                </div>
              )}

              <div className="text-center mb-6">
                <div className={clsx(
                  'w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center',
                  plan.color === 'gray' && 'bg-gray-500/20',
                  plan.color === 'blue' && 'bg-blue-500/20',
                  plan.color === 'amber' && 'bg-amber-500/20',
                )}>
                  <Icon className={clsx(
                    'w-8 h-8',
                    plan.color === 'gray' && 'text-gray-400',
                    plan.color === 'blue' && 'text-blue-400',
                    plan.color === 'amber' && 'text-amber-400',
                  )} />
                </div>
                <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                <p className="text-sm text-gray-400 mt-1">{plan.description}</p>
              </div>

              <div className="text-center mb-6">
                <div className="flex items-baseline justify-center">
                  <span className="text-4xl font-bold text-white">
                    £{plan.price > 0 ? getPrice(plan.price) : '0'}
                  </span>
                  {plan.price > 0 && (
                    <span className="text-gray-400 ml-1">/mo</span>
                  )}
                </div>
                {billing === 'yearly' && plan.price > 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    £{((plan.price * 12 * (100 - yearlyDiscount)) / 100).toFixed(2)} billed yearly
                  </p>
                )}
              </div>

              <ul className="space-y-3 mb-6">
                {features.slice(0, 6).map(feature => {
                  const value = feature[plan.id as keyof typeof feature] as boolean | string;
                  const hasFeature = value === true || typeof value === 'string';
                  
                  return (
                    <li key={feature.name} className="flex items-center gap-2">
                      {hasFeature ? (
                        <Check className="text-fpl-green flex-shrink-0" size={16} />
                      ) : (
                        <X className="text-gray-600 flex-shrink-0" size={16} />
                      )}
                      <span className={clsx(
                        'text-sm',
                        hasFeature ? 'text-gray-300' : 'text-gray-600'
                      )}>
                        {feature.name}
                        {typeof value === 'string' && (
                          <span className="text-xs text-gray-500 ml-1">({value})</span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {isCurrent ? (
                <button
                  className="w-full py-2 px-4 bg-gray-600 text-gray-300 rounded-lg cursor-default"
                  disabled
                >
                  Current Plan
                </button>
              ) : (
                <button
                  onClick={() => subscribe(plan.id)}
                  disabled={isPending}
                  className={clsx(
                    'w-full py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                    isUpgrade && 'bg-fpl-green text-fpl-dark hover:bg-fpl-green/90',
                    isDowngrade && 'bg-gray-600 text-gray-300 hover:bg-gray-500',
                    !isUpgrade && !isDowngrade && 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                  )}
                >
                  {isPending ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : isUpgrade ? (
                    'Upgrade'
                  ) : isDowngrade ? (
                    'Downgrade'
                  ) : (
                    'Select'
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Feature comparison table */}
      <div className="card overflow-hidden max-w-5xl mx-auto">
        <div className="p-4 border-b border-gray-700">
          <h3 className="text-lg font-semibold text-white">Feature Comparison</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-800/50">
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Feature</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-400">Free</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-blue-400">Plus</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-amber-400">Elite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {features.map(feature => (
                <tr key={feature.name} className="hover:bg-gray-800/30">
                  <td className="px-4 py-3 text-gray-300">{feature.name}</td>
                  <td className="px-4 py-3 text-center">
                    <FeatureValue value={feature.free} />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <FeatureValue value={feature.plus} />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <FeatureValue value={feature.elite} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage subscription */}
      {currentTier !== 'free' && (
        <div className="card p-6 max-w-xl mx-auto text-center">
          <CreditCard className="mx-auto mb-4 text-gray-400" size={32} />
          <h3 className="text-lg font-semibold text-white mb-2">Manage Subscription</h3>
          <p className="text-gray-400 text-sm mb-4">
            Update payment method, view invoices, or cancel your subscription
          </p>
          <button
            onClick={() => openPortal()}
            disabled={isPortalLoading}
            className="btn-primary inline-flex items-center gap-2"
          >
            {isPortalLoading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              'Open Billing Portal'
            )}
          </button>
        </div>
      )}

      {/* FAQ */}
      <div className="max-w-3xl mx-auto">
        <h3 className="text-xl font-bold text-white text-center mb-6">
          Frequently Asked Questions
        </h3>
        <div className="space-y-4">
          {[
            {
              q: 'Can I cancel anytime?',
              a: 'Yes, you can cancel your subscription at any time. You\'ll continue to have access until the end of your billing period.',
            },
            {
              q: 'What payment methods do you accept?',
              a: 'We accept all major credit cards, debit cards, and PayPal through our secure payment provider Stripe.',
            },
            {
              q: 'Is there a free trial?',
              a: 'The Free tier gives you permanent access to basic features. Upgrade anytime to unlock advanced analytics.',
            },
            {
              q: 'Can I switch plans?',
              a: 'Yes, you can upgrade or downgrade at any time. Changes take effect immediately, and we\'ll prorate any differences.',
            },
          ].map((faq, i) => (
            <div key={i} className="card p-4">
              <h4 className="text-white font-medium mb-2">{faq.q}</h4>
              <p className="text-gray-400 text-sm">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
