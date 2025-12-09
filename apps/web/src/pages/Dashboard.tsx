import { useQuery } from '@tanstack/react-query';
import { playersApi, fixturesApi } from '../lib/api';
import { useAuthStore } from '../stores/auth';
import {
  TrendingUp,
  Users,
  Calendar,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Crown,
} from 'lucide-react';
import clsx from 'clsx';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon: React.ReactNode;
  color: string;
}

function StatCard({ title, value, change, icon, color }: StatCardProps) {
  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-400">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {change !== undefined && (
            <div className={clsx(
              'flex items-center mt-2 text-sm',
              change >= 0 ? 'text-green-400' : 'text-red-400'
            )}>
              {change >= 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              <span>{Math.abs(change)}% from last GW</span>
            </div>
          )}
        </div>
        <div className={clsx(
          'w-12 h-12 rounded-xl flex items-center justify-center',
          color
        )}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function TopPicksCard() {
  const { data: topPicks, isLoading } = useQuery({
    queryKey: ['topPicks', 1],
    queryFn: () => playersApi.getTopPicks(1, 5),
  });

  if (isLoading) {
    return (
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Top Picks This GW</h3>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="skeleton h-6 w-32" />
              <div className="skeleton h-6 w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Top Picks This GW</h3>
        <Crown className="text-amber-400" size={20} />
      </div>
      <div className="space-y-3">
        {topPicks?.data?.slice(0, 5).map((player: any, index: number) => (
          <div key={player.id} className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-gray-500 w-5">{index + 1}</span>
              <div>
                <p className="text-white font-medium">{player.webName}</p>
                <p className="text-sm text-gray-400">{player.teamName}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-fpl-green font-semibold">{player.expectedPoints?.toFixed(1)}</p>
              <p className="text-xs text-gray-400">xPts</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function UpcomingFixtures() {
  const { data: fixtures, isLoading } = useQuery({
    queryKey: ['fixtures', 1],
    queryFn: () => fixturesApi.getAll(1),
  });

  if (isLoading) {
    return (
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Upcoming Fixtures</h3>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton h-12 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Upcoming Fixtures</h3>
        <Calendar className="text-gray-400" size={20} />
      </div>
      <div className="space-y-2">
        {fixtures?.data?.slice(0, 6).map((fixture: any) => (
          <div key={fixture.id} className="flex items-center justify-between py-2 border-b border-gray-700 last:border-0">
            <div className="flex items-center gap-4 flex-1">
              <span className="text-gray-300 text-right flex-1">{fixture.homeTeam}</span>
              <span className="text-gray-500 text-sm">vs</span>
              <span className="text-gray-300 flex-1">{fixture.awayTeam}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-400 text-sm">
              <Clock size={14} />
              <span>{new Date(fixture.kickoffTime).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuthStore();

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div>
        <h1 className="text-2xl font-bold text-white">
          Welcome back{user?.email ? `, ${user.email.split('@')[0]}` : ''}!
        </h1>
        <p className="text-gray-400 mt-1">
          Here's your FPL intelligence overview
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Current GW"
          value="GW 16"
          icon={<Calendar size={24} className="text-white" />}
          color="bg-fpl-green/20"
        />
        <StatCard
          title="Top xPts Player"
          value="Haaland"
          icon={<Target size={24} className="text-white" />}
          color="bg-blue-500/20"
        />
        <StatCard
          title="Players Tracked"
          value="687"
          change={2.4}
          icon={<Users size={24} className="text-white" />}
          color="bg-purple-500/20"
        />
        <StatCard
          title="Price Changes"
          value="+12 / -8"
          icon={<TrendingUp size={24} className="text-white" />}
          color="bg-amber-500/20"
        />
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TopPicksCard />
        <UpcomingFixtures />
      </div>

      {/* Quick actions */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <a
            href="/squad-builder"
            className="p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors text-center"
          >
            <Users className="mx-auto mb-2 text-fpl-green" size={24} />
            <span className="text-gray-300">Build Squad</span>
          </a>
          <a
            href="/players"
            className="p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors text-center"
          >
            <Target className="mx-auto mb-2 text-blue-400" size={24} />
            <span className="text-gray-300">Browse Players</span>
          </a>
          <a
            href="/fixtures"
            className="p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors text-center"
          >
            <Calendar className="mx-auto mb-2 text-purple-400" size={24} />
            <span className="text-gray-300">View Fixtures</span>
          </a>
          <a
            href="/transfer-optimizer"
            className="p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors text-center"
          >
            <TrendingUp className="mx-auto mb-2 text-amber-400" size={24} />
            <span className="text-gray-300">Optimize</span>
          </a>
        </div>
      </div>
    </div>
  );
}
