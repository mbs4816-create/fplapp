import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { templateApi, playersApi } from '../lib/api';
import { useAuthStore } from '../stores/auth';
import {
  Users,
  TrendingUp,
  TrendingDown,
  Crown,
  Lock,
  AlertCircle,
  Star,
} from 'lucide-react';
import clsx from 'clsx';

interface TemplatePlayer {
  id: number;
  webName: string;
  position: string;
  team: string;
  ownership: number;
  ownershipChange: number;
  price: number;
  expectedPoints: number;
  template: boolean;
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
          Upgrade to Plus to access Template Analysis and track top manager ownership patterns.
        </p>
        <a href="/subscription" className="btn-primary inline-block">
          Upgrade Now
        </a>
      </div>
    );
  }

  return <>{children}</>;
}

function OwnershipBadge({ ownership }: { ownership: number }) {
  return (
    <span className={clsx(
      'px-2 py-0.5 text-xs rounded-full',
      ownership >= 80 && 'bg-red-500/20 text-red-400',
      ownership >= 50 && ownership < 80 && 'bg-amber-500/20 text-amber-400',
      ownership >= 20 && ownership < 50 && 'bg-blue-500/20 text-blue-400',
      ownership < 20 && 'bg-gray-500/20 text-gray-400'
    )}>
      {ownership.toFixed(1)}%
    </span>
  );
}

export default function TemplateAnalysis() {
  const [rank, setRank] = useState<'1k' | '10k' | '100k'>('10k');
  const [position, setPosition] = useState<string>('all');

  // Mock data - in production from API
  const templatePlayers: TemplatePlayer[] = [
    { id: 1, webName: 'Haaland', position: 'FWD', team: 'MCI', ownership: 92.5, ownershipChange: 2.3, price: 145, expectedPoints: 7.2, template: true },
    { id: 2, webName: 'Salah', position: 'MID', team: 'LIV', ownership: 88.3, ownershipChange: -1.2, price: 128, expectedPoints: 6.8, template: true },
    { id: 3, webName: 'Palmer', position: 'MID', team: 'CHE', ownership: 85.1, ownershipChange: 8.7, price: 62, expectedPoints: 5.9, template: true },
    { id: 4, webName: 'Saka', position: 'MID', team: 'ARS', ownership: 72.3, ownershipChange: 3.2, price: 102, expectedPoints: 5.5, template: true },
    { id: 5, webName: 'Gabriel', position: 'DEF', team: 'ARS', ownership: 68.9, ownershipChange: 5.1, price: 58, expectedPoints: 4.8, template: true },
    { id: 6, webName: 'Isak', position: 'FWD', team: 'NEW', ownership: 62.4, ownershipChange: 12.3, price: 82, expectedPoints: 5.2, template: false },
    { id: 7, webName: 'Watkins', position: 'FWD', team: 'AVL', ownership: 45.6, ownershipChange: -4.2, price: 89, expectedPoints: 4.1, template: false },
    { id: 8, webName: 'Schar', position: 'DEF', team: 'NEW', ownership: 43.2, ownershipChange: 2.8, price: 52, expectedPoints: 3.9, template: false },
    { id: 9, webName: 'Martinez', position: 'GKP', team: 'AVL', ownership: 55.8, ownershipChange: -2.1, price: 52, expectedPoints: 4.2, template: true },
    { id: 10, webName: 'Alexander-Arnold', position: 'DEF', team: 'LIV', ownership: 38.9, ownershipChange: 15.6, price: 82, expectedPoints: 5.4, template: false },
  ];

  const risers = templatePlayers
    .filter(p => p.ownershipChange > 5)
    .sort((a, b) => b.ownershipChange - a.ownershipChange);

  const fallers = templatePlayers
    .filter(p => p.ownershipChange < -2)
    .sort((a, b) => a.ownershipChange - b.ownershipChange);

  const filtered = templatePlayers.filter(
    p => position === 'all' || p.position === position
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Template Analysis</h1>
        <p className="text-gray-400 mt-1">
          Track ownership patterns among top managers to find differentials and avoid traps
        </p>
      </div>

      <TierGate>
        {/* Rank selector */}
        <div className="flex gap-2">
          {(['1k', '10k', '100k'] as const).map(r => (
            <button
              key={r}
              onClick={() => setRank(r)}
              className={clsx(
                'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                rank === r
                  ? 'bg-fpl-green text-fpl-dark'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              )}
            >
              Top {r}
            </button>
          ))}
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="text-fpl-green" size={20} />
              <span className="text-sm text-gray-400">Template Players</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {templatePlayers.filter(p => p.template).length}
            </p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 mb-2">
              <Crown className="text-amber-400" size={20} />
              <span className="text-sm text-gray-400">Most Owned</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {templatePlayers[0].webName}
            </p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="text-green-400" size={20} />
              <span className="text-sm text-gray-400">Rising Fast</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {risers[0]?.webName || 'N/A'}
            </p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="text-red-400" size={20} />
              <span className="text-sm text-gray-400">Falling Fast</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {fallers[0]?.webName || 'N/A'}
            </p>
          </div>
        </div>

        {/* Movement alerts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Risers */}
          <div className="card p-4">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <TrendingUp className="text-green-400" size={20} />
              Ownership Rising
            </h3>
            <div className="space-y-3">
              {risers.map(player => (
                <div key={player.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                      <span className="text-xs text-green-400">{player.position}</span>
                    </div>
                    <div>
                      <p className="text-white font-medium">{player.webName}</p>
                      <p className="text-xs text-gray-400">{player.team}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-green-400 font-medium">+{player.ownershipChange.toFixed(1)}%</p>
                    <p className="text-xs text-gray-400">{player.ownership.toFixed(1)}% total</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Fallers */}
          <div className="card p-4">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <TrendingDown className="text-red-400" size={20} />
              Ownership Falling
            </h3>
            <div className="space-y-3">
              {fallers.length > 0 ? fallers.map(player => (
                <div key={player.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center">
                      <span className="text-xs text-red-400">{player.position}</span>
                    </div>
                    <div>
                      <p className="text-white font-medium">{player.webName}</p>
                      <p className="text-xs text-gray-400">{player.team}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-red-400 font-medium">{player.ownershipChange.toFixed(1)}%</p>
                    <p className="text-xs text-gray-400">{player.ownership.toFixed(1)}% total</p>
                  </div>
                </div>
              )) : (
                <p className="text-gray-400 text-sm">No significant fallers this week</p>
              )}
            </div>
          </div>
        </div>

        {/* Full template table */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-gray-700 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Template Overview</h3>
            <div className="flex gap-2">
              {['all', 'GKP', 'DEF', 'MID', 'FWD'].map(pos => (
                <button
                  key={pos}
                  onClick={() => setPosition(pos)}
                  className={clsx(
                    'px-3 py-1 rounded text-sm',
                    position === pos
                      ? 'bg-fpl-green text-fpl-dark'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  )}
                >
                  {pos === 'all' ? 'All' : pos}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-800/50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400">Player</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400">Pos</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400">Team</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">Ownership</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">Change</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">Price</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">xPts</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-400">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {filtered.map(player => (
                  <tr key={player.id} className="hover:bg-gray-800/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {player.template && <Star className="text-amber-400" size={14} />}
                        <span className="text-white font-medium">{player.webName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={clsx(
                        'px-2 py-0.5 text-xs rounded',
                        player.position === 'GKP' && 'bg-amber-500/20 text-amber-400',
                        player.position === 'DEF' && 'bg-blue-500/20 text-blue-400',
                        player.position === 'MID' && 'bg-green-500/20 text-green-400',
                        player.position === 'FWD' && 'bg-red-500/20 text-red-400'
                      )}>
                        {player.position}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400">{player.team}</td>
                    <td className="px-4 py-3 text-right">
                      <OwnershipBadge ownership={player.ownership} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={clsx(
                        player.ownershipChange > 0 ? 'text-green-400' : 'text-red-400'
                      )}>
                        {player.ownershipChange > 0 ? '+' : ''}{player.ownershipChange.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-300">
                      £{(player.price / 10).toFixed(1)}m
                    </td>
                    <td className="px-4 py-3 text-right text-fpl-green font-medium">
                      {player.expectedPoints.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {player.template ? (
                        <span className="px-2 py-0.5 bg-fpl-green/20 text-fpl-green text-xs rounded">
                          Template
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 text-xs rounded">
                          Differential
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Differential picks */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <AlertCircle className="text-purple-400" size={20} />
            Differential Opportunities
          </h3>
          <p className="text-gray-400 text-sm mb-4">
            High-value players with low template ownership (&lt;30%) who could provide rank gains.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { name: 'Son', team: 'TOT', ownership: 18.2, xPts: 5.1, upside: 'Armband option vs weak defenses' },
              { name: 'Diaz', team: 'LIV', ownership: 12.5, xPts: 4.8, upside: 'Form player, fixture proof' },
              { name: 'Cunha', team: 'WOL', ownership: 8.9, xPts: 4.3, upside: 'Penalties + set pieces' },
            ].map((p, i) => (
              <div key={i} className="bg-gray-700/50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-medium">{p.name}</span>
                  <span className="text-xs text-gray-400">{p.team}</span>
                </div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-gray-400">{p.ownership}% owned</span>
                  <span className="text-fpl-green">{p.xPts} xPts</span>
                </div>
                <p className="text-xs text-purple-300">{p.upside}</p>
              </div>
            ))}
          </div>
        </div>
      </TierGate>
    </div>
  );
}
