import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { playersApi } from '../lib/api';
import { Plus, X, Save, RotateCcw, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';

interface SquadPlayer {
  id: number;
  webName: string;
  position: string;
  teamName: string;
  nowCost: number;
  expectedPoints?: number;
}

const BUDGET = 1000; // £100.0m
const FORMATION = {
  GKP: 2,
  DEF: 5,
  MID: 5,
  FWD: 3,
};
const STARTING_XI = {
  GKP: 1,
  DEF: { min: 3, max: 5 },
  MID: { min: 2, max: 5 },
  FWD: { min: 1, max: 3 },
};

function PositionSlot({
  position,
  player,
  onAdd,
  onRemove,
}: {
  position: string;
  player?: SquadPlayer;
  onAdd: () => void;
  onRemove: () => void;
}) {
  if (player) {
    return (
      <div className="relative group">
        <div className={clsx(
          'w-20 h-24 rounded-lg flex flex-col items-center justify-center p-2',
          position === 'GKP' && 'bg-yellow-500/20 border border-yellow-500/50',
          position === 'DEF' && 'bg-green-500/20 border border-green-500/50',
          position === 'MID' && 'bg-blue-500/20 border border-blue-500/50',
          position === 'FWD' && 'bg-red-500/20 border border-red-500/50'
        )}>
          <span className="text-xs text-white font-medium text-center truncate w-full">
            {player.webName}
          </span>
          <span className="text-xs text-gray-400">{player.teamName?.substring(0, 3)}</span>
          <span className="text-xs text-fpl-green">£{(player.nowCost / 10).toFixed(1)}m</span>
        </div>
        <button
          onClick={onRemove}
          className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <X size={12} className="text-white" />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={onAdd}
      className={clsx(
        'w-20 h-24 rounded-lg border-2 border-dashed flex items-center justify-center transition-colors',
        position === 'GKP' && 'border-yellow-500/30 hover:border-yellow-500/60',
        position === 'DEF' && 'border-green-500/30 hover:border-green-500/60',
        position === 'MID' && 'border-blue-500/30 hover:border-blue-500/60',
        position === 'FWD' && 'border-red-500/30 hover:border-red-500/60'
      )}
    >
      <Plus className="text-gray-400" size={24} />
    </button>
  );
}

export default function SquadBuilder() {
  const [squad, setSquad] = useState<(SquadPlayer | null)[]>(Array(15).fill(null));
  const [selectedPosition, setSelectedPosition] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');

  const { data: players } = useQuery({
    queryKey: ['players', selectedPosition],
    queryFn: () => playersApi.getAll({
      position: selectedPosition || undefined,
    }),
    enabled: searchOpen,
  });

  const squadByPosition = {
    GKP: squad.slice(0, 2),
    DEF: squad.slice(2, 7),
    MID: squad.slice(7, 12),
    FWD: squad.slice(12, 15),
  };

  const totalCost = squad.reduce((sum, p) => sum + (p?.nowCost || 0), 0);
  const remainingBudget = BUDGET - totalCost;
  const playerCount = squad.filter(Boolean).length;

  const handleAddPlayer = (position: string, slotIndex: number) => {
    setSelectedPosition(position);
    setSelectedSlot(slotIndex);
    setSearchOpen(true);
    setSearch('');
  };

  const handleSelectPlayer = (player: any) => {
    if (selectedSlot === null) return;

    // Check if player already in squad
    if (squad.some(p => p?.id === player.id)) {
      toast.error('Player already in squad');
      return;
    }

    // Check budget
    if (player.nowCost > remainingBudget + (squad[selectedSlot]?.nowCost || 0)) {
      toast.error('Insufficient budget');
      return;
    }

    // Check team limit (max 3 per team)
    const sameTeamCount = squad.filter(p => p && p.teamName === player.teamName).length;
    if (sameTeamCount >= 3 && squad[selectedSlot]?.teamName !== player.teamName) {
      toast.error('Maximum 3 players per team');
      return;
    }

    const newSquad = [...squad];
    newSquad[selectedSlot] = {
      id: player.id,
      webName: player.webName,
      position: player.position,
      teamName: player.teamName,
      nowCost: player.nowCost,
      expectedPoints: player.expectedPoints,
    };
    setSquad(newSquad);
    setSearchOpen(false);
    setSelectedSlot(null);
    setSelectedPosition(null);
  };

  const handleRemovePlayer = (slotIndex: number) => {
    const newSquad = [...squad];
    newSquad[slotIndex] = null;
    setSquad(newSquad);
  };

  const handleReset = () => {
    setSquad(Array(15).fill(null));
    toast.success('Squad reset');
  };

  const handleSave = () => {
    if (playerCount < 15) {
      toast.error('Please select 15 players');
      return;
    }
    // Save squad logic here
    toast.success('Squad saved!');
  };

  const filteredPlayers = players?.data
    ?.filter((p: any) =>
      p.webName?.toLowerCase().includes(search.toLowerCase())
    )
    .slice(0, 20) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Squad Builder</h1>
          <p className="text-gray-400 mt-1">Build your dream FPL team</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleReset} className="btn-secondary flex items-center gap-2">
            <RotateCcw size={16} />
            Reset
          </button>
          <button onClick={handleSave} className="btn-primary flex items-center gap-2">
            <Save size={16} />
            Save Squad
          </button>
        </div>
      </div>

      {/* Budget bar */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-gray-400">Budget</span>
          <span className={clsx(
            'font-semibold',
            remainingBudget >= 0 ? 'text-fpl-green' : 'text-red-400'
          )}>
            £{(remainingBudget / 10).toFixed(1)}m remaining
          </span>
        </div>
        <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
          <div
            className={clsx(
              'h-full transition-all',
              remainingBudget >= 0 ? 'bg-fpl-green' : 'bg-red-500'
            )}
            style={{ width: `${Math.min(100, (totalCost / BUDGET) * 100)}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-sm text-gray-400">
          <span>Spent: £{(totalCost / 10).toFixed(1)}m</span>
          <span>Players: {playerCount}/15</span>
        </div>
      </div>

      {/* Pitch view */}
      <div className="card p-6 bg-gradient-to-b from-green-900/30 to-green-800/20">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Goalkeepers */}
          <div className="flex justify-center gap-4">
            {squadByPosition.GKP.map((player, i) => (
              <PositionSlot
                key={`GKP-${i}`}
                position="GKP"
                player={player || undefined}
                onAdd={() => handleAddPlayer('GKP', i)}
                onRemove={() => handleRemovePlayer(i)}
              />
            ))}
          </div>

          {/* Defenders */}
          <div className="flex justify-center gap-4">
            {squadByPosition.DEF.map((player, i) => (
              <PositionSlot
                key={`DEF-${i}`}
                position="DEF"
                player={player || undefined}
                onAdd={() => handleAddPlayer('DEF', i + 2)}
                onRemove={() => handleRemovePlayer(i + 2)}
              />
            ))}
          </div>

          {/* Midfielders */}
          <div className="flex justify-center gap-4">
            {squadByPosition.MID.map((player, i) => (
              <PositionSlot
                key={`MID-${i}`}
                position="MID"
                player={player || undefined}
                onAdd={() => handleAddPlayer('MID', i + 7)}
                onRemove={() => handleRemovePlayer(i + 7)}
              />
            ))}
          </div>

          {/* Forwards */}
          <div className="flex justify-center gap-4">
            {squadByPosition.FWD.map((player, i) => (
              <PositionSlot
                key={`FWD-${i}`}
                position="FWD"
                player={player || undefined}
                onAdd={() => handleAddPlayer('FWD', i + 12)}
                onRemove={() => handleRemovePlayer(i + 12)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Player search modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                Select {selectedPosition}
              </h3>
              <button onClick={() => setSearchOpen(false)}>
                <X className="text-gray-400 hover:text-white" size={24} />
              </button>
            </div>
            <div className="p-4 border-b border-gray-700">
              <input
                type="text"
                placeholder="Search players..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-fpl-green"
                autoFocus
              />
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {filteredPlayers.map((player: any) => (
                <button
                  key={player.id}
                  onClick={() => handleSelectPlayer(player)}
                  className="w-full p-3 flex items-center justify-between hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-600 flex items-center justify-center">
                      {player.webName?.substring(0, 2)}
                    </div>
                    <div className="text-left">
                      <p className="text-white font-medium">{player.webName}</p>
                      <p className="text-sm text-gray-400">{player.teamName}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-fpl-green font-medium">£{(player.nowCost / 10).toFixed(1)}m</p>
                    <p className="text-sm text-gray-400">{player.totalPoints} pts</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
