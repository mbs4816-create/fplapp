import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { simulationApi } from '../lib/api';
import { useAuthStore } from '../stores/auth';
import {
  Play,
  BarChart3,
  Target,
  Trophy,
  Lock,
  Loader2,
  TrendingUp,
  Percent,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';

interface SimulationResult {
  rank: {
    median: number;
    p10: number;
    p90: number;
    best: number;
    worst: number;
  };
  points: {
    median: number;
    p10: number;
    p90: number;
  };
  captainHits: {
    [captain: string]: number;
  };
  chipTiming: {
    bestTripleCaptain: number;
    bestBenchBoost: number;
    bestFreeHit: number;
  };
  weeklyProjections: {
    gameweek: number;
    expectedPoints: number;
    floor: number;
    ceiling: number;
  }[];
}

function TierGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  const hasAccess = user?.subscriptionTier === 'elite';

  if (!hasAccess) {
    return (
      <div className="card p-12 text-center">
        <Lock className="mx-auto mb-4 text-gray-500" size={48} />
        <h3 className="text-xl font-semibold text-white mb-2">Elite Feature</h3>
        <p className="text-gray-400 mb-6">
          Upgrade to Elite to access Monte Carlo Simulations and advanced probability analysis.
        </p>
        <a href="/subscription" className="btn-primary inline-block">
          Upgrade Now
        </a>
      </div>
    );
  }

  return <>{children}</>;
}

function RankDistribution({ result }: { result: SimulationResult }) {
  const ranks = [
    { label: 'Best Case', value: result.rank.best, color: 'text-green-400' },
    { label: '10th %ile', value: result.rank.p10, color: 'text-blue-400' },
    { label: 'Median', value: result.rank.median, color: 'text-white' },
    { label: '90th %ile', value: result.rank.p90, color: 'text-amber-400' },
    { label: 'Worst Case', value: result.rank.worst, color: 'text-red-400' },
  ];

  return (
    <div className="space-y-4">
      {ranks.map(rank => (
        <div key={rank.label} className="flex items-center justify-between">
          <span className="text-gray-400">{rank.label}</span>
          <span className={clsx('font-medium', rank.color)}>
            {rank.value.toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function Simulation() {
  const [simulations, setSimulations] = useState(1000);
  const [result, setResult] = useState<SimulationResult | null>(null);

  // Mock result for UI demo
  const mockResult: SimulationResult = {
    rank: {
      median: 85432,
      p10: 42156,
      p90: 156789,
      best: 12543,
      worst: 298765,
    },
    points: {
      median: 2156,
      p10: 2298,
      p90: 2012,
    },
    captainHits: {
      'Haaland': 45.2,
      'Salah': 32.8,
      'Palmer': 12.5,
      'Saka': 6.3,
      'Other': 3.2,
    },
    chipTiming: {
      bestTripleCaptain: 29,
      bestBenchBoost: 34,
      bestFreeHit: 32,
    },
    weeklyProjections: [
      { gameweek: 20, expectedPoints: 52, floor: 38, ceiling: 72 },
      { gameweek: 21, expectedPoints: 48, floor: 32, ceiling: 68 },
      { gameweek: 22, expectedPoints: 55, floor: 40, ceiling: 78 },
      { gameweek: 23, expectedPoints: 46, floor: 30, ceiling: 65 },
      { gameweek: 24, expectedPoints: 58, floor: 42, ceiling: 82 },
    ],
  };

  const { mutate: runSimulation, isPending } = useMutation({
    mutationFn: () => simulationApi.run(simulations),
    onSuccess: () => {
      setResult(mockResult);
      toast.success(`${simulations.toLocaleString()} simulations complete!`);
    },
    onError: () => {
      toast.error('Simulation failed');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Monte Carlo Simulation</h1>
        <p className="text-gray-400 mt-1">
          Run thousands of season simulations to understand rank probabilities and optimal strategies
        </p>
      </div>

      <TierGate>
        {/* Simulation controls */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Run Simulation</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Number of Simulations
              </label>
              <select
                value={simulations}
                onChange={(e) => setSimulations(Number(e.target.value))}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-fpl-green"
              >
                <option value={100}>100 (Quick)</option>
                <option value={1000}>1,000 (Standard)</option>
                <option value={10000}>10,000 (Detailed)</option>
                <option value={100000}>100,000 (Comprehensive)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Variance Model
              </label>
              <select
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-fpl-green"
              >
                <option value="standard">Standard</option>
                <option value="high">High Variance</option>
                <option value="low">Low Variance</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={() => runSimulation()}
                disabled={isPending}
                className="w-full btn-primary py-2 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Running...
                  </>
                ) : (
                  <>
                    <Play size={16} />
                    Run Simulation
                  </>
                )}
              </button>
            </div>
          </div>
          <p className="text-sm text-gray-500 mt-4">
            Simulations use expected points, form variance, fixture difficulty, and historical patterns.
          </p>
        </div>

        {result && (
          <>
            {/* Key metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Trophy className="text-amber-400" size={20} />
                  <span className="text-sm text-gray-400">Median Rank</span>
                </div>
                <p className="text-2xl font-bold text-white">
                  {result.rank.median.toLocaleString()}
                </p>
              </div>
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="text-fpl-green" size={20} />
                  <span className="text-sm text-gray-400">Median Points</span>
                </div>
                <p className="text-2xl font-bold text-white">
                  {result.points.median.toLocaleString()}
                </p>
              </div>
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="text-green-400" size={20} />
                  <span className="text-sm text-gray-400">Top 10% Chance</span>
                </div>
                <p className="text-2xl font-bold text-green-400">
                  12.5%
                </p>
              </div>
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Percent className="text-blue-400" size={20} />
                  <span className="text-sm text-gray-400">Top 100k Prob</span>
                </div>
                <p className="text-2xl font-bold text-blue-400">
                  67.3%
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Rank distribution */}
              <div className="card p-6">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <BarChart3 className="text-fpl-green" size={20} />
                  Rank Distribution
                </h3>
                <RankDistribution result={result} />
                <div className="mt-6 h-32 bg-gray-700/50 rounded-lg flex items-center justify-center">
                  <span className="text-gray-500 text-sm">Distribution Chart</span>
                </div>
              </div>

              {/* Captain analysis */}
              <div className="card p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Optimal Captain Distribution</h3>
                <div className="space-y-3">
                  {Object.entries(result.captainHits).map(([captain, percentage]) => (
                    <div key={captain}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-white">{captain}</span>
                        <span className="text-gray-400">{percentage}%</span>
                      </div>
                      <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-fpl-green rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Chip timing */}
            <div className="card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Optimal Chip Timing</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-700/50 rounded-lg p-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-red-500/20 mx-auto mb-3 flex items-center justify-center">
                    <span className="text-red-400 font-bold">3x</span>
                  </div>
                  <p className="text-white font-medium">Triple Captain</p>
                  <p className="text-2xl font-bold text-fpl-green mt-2">GW{result.chipTiming.bestTripleCaptain}</p>
                  <p className="text-xs text-gray-400 mt-1">Haaland vs Bournemouth</p>
                </div>
                <div className="bg-gray-700/50 rounded-lg p-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-blue-500/20 mx-auto mb-3 flex items-center justify-center">
                    <span className="text-blue-400 font-bold">BB</span>
                  </div>
                  <p className="text-white font-medium">Bench Boost</p>
                  <p className="text-2xl font-bold text-fpl-green mt-2">GW{result.chipTiming.bestBenchBoost}</p>
                  <p className="text-xs text-gray-400 mt-1">Double Gameweek</p>
                </div>
                <div className="bg-gray-700/50 rounded-lg p-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-purple-500/20 mx-auto mb-3 flex items-center justify-center">
                    <span className="text-purple-400 font-bold">FH</span>
                  </div>
                  <p className="text-white font-medium">Free Hit</p>
                  <p className="text-2xl font-bold text-fpl-green mt-2">GW{result.chipTiming.bestFreeHit}</p>
                  <p className="text-xs text-gray-400 mt-1">Blank Gameweek</p>
                </div>
              </div>
            </div>

            {/* Weekly projections */}
            <div className="card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Weekly Point Projections</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="px-4 py-2 text-left text-sm text-gray-400">Gameweek</th>
                      <th className="px-4 py-2 text-right text-sm text-gray-400">Floor (10%)</th>
                      <th className="px-4 py-2 text-right text-sm text-gray-400">Expected</th>
                      <th className="px-4 py-2 text-right text-sm text-gray-400">Ceiling (90%)</th>
                      <th className="px-4 py-2 text-left text-sm text-gray-400">Range</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {result.weeklyProjections.map(week => (
                      <tr key={week.gameweek}>
                        <td className="px-4 py-3 text-white font-medium">GW{week.gameweek}</td>
                        <td className="px-4 py-3 text-right text-red-400">{week.floor}</td>
                        <td className="px-4 py-3 text-right text-white font-medium">{week.expectedPoints}</td>
                        <td className="px-4 py-3 text-right text-green-400">{week.ceiling}</td>
                        <td className="px-4 py-3">
                          <div className="w-32 h-2 bg-gray-700 rounded-full overflow-hidden relative">
                            <div
                              className="absolute h-full bg-gradient-to-r from-red-400 via-gray-400 to-green-400"
                              style={{
                                left: `${((week.floor - 20) / 80) * 100}%`,
                                right: `${100 - ((week.ceiling - 20) / 80) * 100}%`,
                              }}
                            />
                            <div
                              className="absolute w-1 h-full bg-white"
                              style={{ left: `${((week.expectedPoints - 20) / 80) * 100}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {!result && (
          <div className="card p-12 text-center">
            <BarChart3 className="mx-auto mb-4 text-gray-600" size={48} />
            <p className="text-gray-400">
              Configure your simulation parameters and click "Run Simulation" to see results
            </p>
          </div>
        )}
      </TierGate>
    </div>
  );
}
