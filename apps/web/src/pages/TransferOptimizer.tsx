import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { plannerApi, playersApi } from '../lib/api';
import { useAuthStore } from '../stores/auth';
import {
  ArrowRightLeft,
  TrendingUp,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Loader2,
  Lock,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';

interface TransferSuggestion {
  out: {
    id: number;
    webName: string;
    position: string;
    price: number;
    expectedPoints: number;
  };
  in: {
    id: number;
    webName: string;
    position: string;
    price: number;
    expectedPoints: number;
  };
  netGain: number;
  urgency: 'high' | 'medium' | 'low';
  reason: string;
}

function TierGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  const hasAccess = user?.subscriptionTier === 'plus' || user?.subscriptionTier === 'elite';

  if (!hasAccess) {
    return (
      <div className="card p-12 text-center">
        <Lock className="mx-auto mb-4 text-gray-500" size={48} />
        <h3 className="text-xl font-semibold text-white mb-2">Plus Feature</h3>
        <p className="text-gray-400 mb-6">
          Upgrade to Plus to access the Transfer Optimizer and get AI-powered transfer suggestions.
        </p>
        <a href="/subscription" className="btn-primary inline-block">
          Upgrade Now
        </a>
      </div>
    );
  }

  return <>{children}</>;
}

function TransferCard({ suggestion }: { suggestion: TransferSuggestion }) {
  return (
    <div className="card p-4 card-hover">
      <div className="flex items-center justify-between mb-4">
        <span className={clsx(
          'px-2 py-1 text-xs font-semibold rounded',
          suggestion.urgency === 'high' && 'bg-red-500/20 text-red-400',
          suggestion.urgency === 'medium' && 'bg-amber-500/20 text-amber-400',
          suggestion.urgency === 'low' && 'bg-green-500/20 text-green-400'
        )}>
          {suggestion.urgency.toUpperCase()} PRIORITY
        </span>
        <span className={clsx(
          'font-semibold',
          suggestion.netGain > 0 ? 'text-fpl-green' : 'text-gray-400'
        )}>
          +{suggestion.netGain.toFixed(1)} xPts
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Player Out */}
        <div className="flex-1 text-center">
          <div className="w-16 h-16 rounded-full bg-red-500/20 mx-auto mb-2 flex items-center justify-center">
            <span className="text-sm font-medium text-red-400">OUT</span>
          </div>
          <p className="font-medium text-white">{suggestion.out.webName}</p>
          <p className="text-sm text-gray-400">£{(suggestion.out.price / 10).toFixed(1)}m</p>
          <p className="text-xs text-red-400">{suggestion.out.expectedPoints.toFixed(1)} xPts</p>
        </div>

        {/* Arrow */}
        <ArrowRightLeft className="text-fpl-green" size={24} />

        {/* Player In */}
        <div className="flex-1 text-center">
          <div className="w-16 h-16 rounded-full bg-green-500/20 mx-auto mb-2 flex items-center justify-center">
            <span className="text-sm font-medium text-green-400">IN</span>
          </div>
          <p className="font-medium text-white">{suggestion.in.webName}</p>
          <p className="text-sm text-gray-400">£{(suggestion.in.price / 10).toFixed(1)}m</p>
          <p className="text-xs text-green-400">{suggestion.in.expectedPoints.toFixed(1)} xPts</p>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-700">
        <p className="text-sm text-gray-400">{suggestion.reason}</p>
      </div>
    </div>
  );
}

export default function TransferOptimizer() {
  const [horizon, setHorizon] = useState(3); // weeks to plan
  const [budget, setBudget] = useState(0);

  // Mock suggestions - in production, this comes from the API
  const suggestions: TransferSuggestion[] = [
    {
      out: { id: 1, webName: 'Rashford', position: 'MID', price: 75, expectedPoints: 3.2 },
      in: { id: 2, webName: 'Palmer', position: 'MID', price: 62, expectedPoints: 6.8 },
      netGain: 3.6,
      urgency: 'high',
      reason: 'Palmer has excellent fixtures (BOU, EVE, LEI) and is in top form. Rashford has declining returns.',
    },
    {
      out: { id: 3, webName: 'Trippier', position: 'DEF', price: 65, expectedPoints: 2.8 },
      in: { id: 4, webName: 'Gabriel', position: 'DEF', price: 58, expectedPoints: 5.1 },
      netGain: 2.3,
      urgency: 'medium',
      reason: 'Arsenal defense has best clean sheet odds. Newcastle fixtures worsen.',
    },
    {
      out: { id: 5, webName: 'Alvarez', position: 'FWD', price: 70, expectedPoints: 2.5 },
      in: { id: 6, webName: 'Isak', position: 'FWD', price: 82, expectedPoints: 5.2 },
      netGain: 2.7,
      urgency: 'low',
      reason: 'Isak nailed starter with high xG. Alvarez rotation risk with Haaland return.',
    },
  ];

  const { mutate: runOptimizer, isPending } = useMutation({
    mutationFn: () => plannerApi.optimize({
      squadIds: [],
      budget,
      weeks: horizon,
    }),
    onSuccess: () => {
      toast.success('Optimization complete!');
    },
    onError: () => {
      toast.error('Optimization failed');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Transfer Optimizer</h1>
        <p className="text-gray-400 mt-1">
          AI-powered transfer suggestions based on xG, fixtures, and ownership
        </p>
      </div>

      <TierGate>
        {/* Settings */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Optimization Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Planning Horizon
              </label>
              <select
                value={horizon}
                onChange={(e) => setHorizon(Number(e.target.value))}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-fpl-green"
              >
                <option value={1}>1 Gameweek</option>
                <option value={3}>3 Gameweeks</option>
                <option value={5}>5 Gameweeks</option>
                <option value={10}>10 Gameweeks</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Available Budget
              </label>
              <input
                type="number"
                value={budget / 10}
                onChange={(e) => setBudget(Number(e.target.value) * 10)}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-fpl-green"
                placeholder="0.0"
                step="0.1"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() => runOptimizer()}
                disabled={isPending}
                className="w-full btn-primary py-2 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Optimizing...
                  </>
                ) : (
                  <>
                    <TrendingUp size={16} />
                    Run Optimizer
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card p-4">
            <p className="text-sm text-gray-400">Total xPts Gain</p>
            <p className="text-2xl font-bold text-fpl-green">+8.6</p>
          </div>
          <div className="card p-4">
            <p className="text-sm text-gray-400">Suggested Transfers</p>
            <p className="text-2xl font-bold text-white">{suggestions.length}</p>
          </div>
          <div className="card p-4">
            <p className="text-sm text-gray-400">Net Cost</p>
            <p className="text-2xl font-bold text-white">-£0.7m</p>
          </div>
          <div className="card p-4">
            <p className="text-sm text-gray-400">Fixture Swing</p>
            <p className="text-2xl font-bold text-green-400">+2.3</p>
          </div>
        </div>

        {/* Transfer suggestions */}
        <div>
          <h3 className="text-lg font-semibold text-white mb-4">Suggested Transfers</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {suggestions.map((suggestion, i) => (
              <TransferCard key={i} suggestion={suggestion} />
            ))}
          </div>
        </div>

        {/* Fixture analysis */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Fixture Analysis</h3>
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <CheckCircle className="text-green-400 mt-1" size={20} />
              <div>
                <p className="text-white font-medium">Arsenal (DEF/MID)</p>
                <p className="text-sm text-gray-400">
                  Excellent run: BOU (H), EVE (A), WOL (H), NEW (A), MUN (H). 
                  Best clean sheet odds in the league.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <CheckCircle className="text-green-400 mt-1" size={20} />
              <div>
                <p className="text-white font-medium">Chelsea (MID/FWD)</p>
                <p className="text-sm text-gray-400">
                  Good fixtures with high goal expectation. Palmer essential pick.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <AlertTriangle className="text-amber-400 mt-1" size={20} />
              <div>
                <p className="text-white font-medium">Newcastle (All)</p>
                <p className="text-sm text-gray-400">
                  Tough run: LIV (A), MCI (H), ARS (A). Consider selling assets.
                </p>
              </div>
            </div>
          </div>
        </div>
      </TierGate>
    </div>
  );
}
