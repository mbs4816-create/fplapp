import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/auth';
import { Lock, Zap, Crown } from 'lucide-react';
import clsx from 'clsx';

type Tier = 'free' | 'plus' | 'elite';

interface SubscriptionGuardProps {
  requiredTier: Tier;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

const tierHierarchy: Record<Tier, number> = {
  free: 0,
  plus: 1,
  elite: 2,
};

const tierInfo: Record<Tier, { name: string; icon: typeof Lock; color: string }> = {
  free: { name: 'Free', icon: Lock, color: 'gray' },
  plus: { name: 'Plus', icon: Zap, color: 'blue' },
  elite: { name: 'Elite', icon: Crown, color: 'amber' },
};

export function useHasAccess(requiredTier: Tier): boolean {
  const { user } = useAuthStore();
  const currentTier = user?.subscriptionTier || 'free';
  return tierHierarchy[currentTier] >= tierHierarchy[requiredTier];
}

export function SubscriptionGuard({ requiredTier, children, fallback }: SubscriptionGuardProps) {
  const hasAccess = useHasAccess(requiredTier);
  const navigate = useNavigate();
  const info = tierInfo[requiredTier];
  const Icon = info.icon;

  if (hasAccess) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <div className="card p-12 text-center">
      <div className={clsx(
        'w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center',
        info.color === 'gray' && 'bg-gray-500/20',
        info.color === 'blue' && 'bg-blue-500/20',
        info.color === 'amber' && 'bg-amber-500/20',
      )}>
        <Icon className={clsx(
          'w-10 h-10',
          info.color === 'gray' && 'text-gray-400',
          info.color === 'blue' && 'text-blue-400',
          info.color === 'amber' && 'text-amber-400',
        )} />
      </div>
      <h3 className="text-xl font-semibold text-white mb-2">{info.name} Feature</h3>
      <p className="text-gray-400 mb-6 max-w-md mx-auto">
        Upgrade to {info.name} to unlock this feature and get access to advanced analytics.
      </p>
      <button
        onClick={() => navigate('/subscription')}
        className="btn-primary inline-flex items-center gap-2"
      >
        <Icon size={16} />
        Upgrade to {info.name}
      </button>
    </div>
  );
}

export function FeatureBadge({ tier }: { tier: Tier }) {
  const info = tierInfo[tier];
  const Icon = info.icon;

  return (
    <span className={clsx(
      'inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded',
      info.color === 'blue' && 'bg-blue-500/20 text-blue-400',
      info.color === 'amber' && 'bg-amber-500/20 text-amber-400',
    )}>
      <Icon size={12} />
      {info.name}
    </span>
  );
}

export default SubscriptionGuard;
