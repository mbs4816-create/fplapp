import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { playersApi, teamsApi } from '../lib/api';
import { Search, Filter, ChevronDown, TrendingUp, TrendingDown } from 'lucide-react';
import clsx from 'clsx';

const positions = ['All', 'GKP', 'DEF', 'MID', 'FWD'];

function PositionBadge({ position }: { position: string }) {
  return (
    <span className={clsx(
      'px-2 py-0.5 text-xs font-semibold rounded',
      position === 'GKP' && 'position-gkp',
      position === 'DEF' && 'position-def',
      position === 'MID' && 'position-mid',
      position === 'FWD' && 'position-fwd'
    )}>
      {position}
    </span>
  );
}

function PlayerRow({ player }: { player: any }) {
  const priceChange = player.costChangeEvent || 0;
  
  return (
    <tr className="border-b border-gray-700 hover:bg-gray-800/50 transition-colors">
      <td className="py-4 px-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-sm font-semibold">
            {player.webName?.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="font-medium text-white">{player.webName}</p>
            <p className="text-sm text-gray-400">{player.teamName}</p>
          </div>
        </div>
      </td>
      <td className="py-4 px-4">
        <PositionBadge position={player.position} />
      </td>
      <td className="py-4 px-4">
        <div className="flex items-center gap-1">
          <span className="text-white">£{(player.nowCost / 10).toFixed(1)}m</span>
          {priceChange !== 0 && (
            <span className={clsx(
              'flex items-center text-xs',
              priceChange > 0 ? 'text-green-400' : 'text-red-400'
            )}>
              {priceChange > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {Math.abs(priceChange / 10).toFixed(1)}
            </span>
          )}
        </div>
      </td>
      <td className="py-4 px-4 text-white">{player.totalPoints}</td>
      <td className="py-4 px-4 text-fpl-green font-medium">{player.form}</td>
      <td className="py-4 px-4 text-gray-300">{player.selectedByPercent}%</td>
      <td className="py-4 px-4 text-gray-300">{player.pointsPerGame}</td>
      <td className="py-4 px-4">
        <span className={clsx(
          'px-2 py-1 text-xs rounded',
          player.status === 'a' ? 'bg-green-500/20 text-green-400' :
          player.status === 'd' ? 'bg-amber-500/20 text-amber-400' :
          'bg-red-500/20 text-red-400'
        )}>
          {player.status === 'a' ? 'Available' : player.status === 'd' ? 'Doubtful' : 'Unavailable'}
        </span>
      </td>
    </tr>
  );
}

export default function Players() {
  const [search, setSearch] = useState('');
  const [position, setPosition] = useState('All');
  const [teamFilter, setTeamFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState('totalPoints');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const { data: players, isLoading } = useQuery({
    queryKey: ['players', position, teamFilter],
    queryFn: () => playersApi.getAll({
      position: position !== 'All' ? position : undefined,
      team: teamFilter || undefined,
    }),
  });

  const { data: teams } = useQuery({
    queryKey: ['teams'],
    queryFn: () => teamsApi.getAll(),
  });

  const filteredPlayers = players?.data
    ?.filter((p: any) =>
      p.webName?.toLowerCase().includes(search.toLowerCase()) ||
      p.firstName?.toLowerCase().includes(search.toLowerCase()) ||
      p.lastName?.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a: any, b: any) => {
      const aVal = a[sortBy] || 0;
      const bVal = b[sortBy] || 0;
      return sortOrder === 'desc' ? bVal - aVal : aVal - bVal;
    }) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Players</h1>
        <p className="text-gray-400 mt-1">Browse and analyze all Premier League players</p>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search players..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-fpl-green"
            />
          </div>

          {/* Position filter */}
          <div className="flex gap-2">
            {positions.map((pos) => (
              <button
                key={pos}
                onClick={() => setPosition(pos)}
                className={clsx(
                  'px-4 py-2 rounded-lg font-medium transition-colors',
                  position === pos
                    ? 'bg-fpl-green text-fpl-purple'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                )}
              >
                {pos}
              </button>
            ))}
          </div>

          {/* Team filter */}
          <div className="relative">
            <select
              value={teamFilter || ''}
              onChange={(e) => setTeamFilter(e.target.value ? Number(e.target.value) : null)}
              className="appearance-none w-full md:w-48 px-4 py-2 pr-10 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-fpl-green"
            >
              <option value="">All Teams</option>
              {teams?.data?.map((team: any) => (
                <option key={team.id} value={team.fplId}>{team.name}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
          </div>
        </div>
      </div>

      {/* Players table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700/50">
              <tr>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Player</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Pos</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Price</th>
                <th
                  className="text-left py-3 px-4 text-gray-400 font-medium cursor-pointer hover:text-white"
                  onClick={() => {
                    setSortBy('totalPoints');
                    setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                  }}
                >
                  Pts {sortBy === 'totalPoints' && (sortOrder === 'desc' ? '↓' : '↑')}
                </th>
                <th
                  className="text-left py-3 px-4 text-gray-400 font-medium cursor-pointer hover:text-white"
                  onClick={() => {
                    setSortBy('form');
                    setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                  }}
                >
                  Form {sortBy === 'form' && (sortOrder === 'desc' ? '↓' : '↑')}
                </th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Sel%</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">PPG</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [...Array(10)].map((_, i) => (
                  <tr key={i} className="border-b border-gray-700">
                    <td className="py-4 px-4"><div className="skeleton h-10 w-40" /></td>
                    <td className="py-4 px-4"><div className="skeleton h-6 w-12" /></td>
                    <td className="py-4 px-4"><div className="skeleton h-6 w-16" /></td>
                    <td className="py-4 px-4"><div className="skeleton h-6 w-10" /></td>
                    <td className="py-4 px-4"><div className="skeleton h-6 w-10" /></td>
                    <td className="py-4 px-4"><div className="skeleton h-6 w-12" /></td>
                    <td className="py-4 px-4"><div className="skeleton h-6 w-10" /></td>
                    <td className="py-4 px-4"><div className="skeleton h-6 w-20" /></td>
                  </tr>
                ))
              ) : (
                filteredPlayers.map((player: any) => (
                  <PlayerRow key={player.id} player={player} />
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {!isLoading && filteredPlayers.length === 0 && (
          <div className="py-12 text-center text-gray-400">
            No players found matching your criteria
          </div>
        )}
      </div>
    </div>
  );
}
