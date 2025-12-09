import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fixturesApi, teamsApi } from '../lib/api';
import { Calendar, ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import clsx from 'clsx';

interface Fixture {
  id: number;
  gameweek: number;
  homeTeam: string;
  homeTeamShort: string;
  awayTeam: string;
  awayTeamShort: string;
  kickoffTime: string;
  homeScore?: number;
  awayScore?: number;
  finished: boolean;
  difficulty: {
    home: number;
    away: number;
  };
}

interface Team {
  id: number;
  name: string;
  shortName: string;
  strength: number;
}

// Mock fixtures data
const mockFixtures: Fixture[] = [
  { id: 1, gameweek: 20, homeTeam: 'Arsenal', homeTeamShort: 'ARS', awayTeam: 'Manchester United', awayTeamShort: 'MUN', kickoffTime: '2024-01-20T15:00:00Z', finished: false, difficulty: { home: 2, away: 4 } },
  { id: 2, gameweek: 20, homeTeam: 'Liverpool', homeTeamShort: 'LIV', awayTeam: 'Chelsea', awayTeamShort: 'CHE', kickoffTime: '2024-01-20T17:30:00Z', finished: false, difficulty: { home: 2, away: 4 } },
  { id: 3, gameweek: 20, homeTeam: 'Manchester City', homeTeamShort: 'MCI', awayTeam: 'Bournemouth', awayTeamShort: 'BOU', kickoffTime: '2024-01-21T14:00:00Z', finished: false, difficulty: { home: 1, away: 5 } },
  { id: 4, gameweek: 20, homeTeam: 'Tottenham', homeTeamShort: 'TOT', awayTeam: 'Aston Villa', awayTeamShort: 'AVL', kickoffTime: '2024-01-21T16:30:00Z', finished: false, difficulty: { home: 3, away: 3 } },
  { id: 5, gameweek: 20, homeTeam: 'Newcastle', homeTeamShort: 'NEW', awayTeam: 'Brighton', awayTeamShort: 'BHA', kickoffTime: '2024-01-20T12:30:00Z', finished: false, difficulty: { home: 2, away: 3 } },
];

const mockTeams: Team[] = [
  { id: 1, name: 'Arsenal', shortName: 'ARS', strength: 5 },
  { id: 2, name: 'Aston Villa', shortName: 'AVL', strength: 4 },
  { id: 3, name: 'Bournemouth', shortName: 'BOU', strength: 2 },
  { id: 4, name: 'Brentford', shortName: 'BRE', strength: 3 },
  { id: 5, name: 'Brighton', shortName: 'BHA', strength: 3 },
  { id: 6, name: 'Chelsea', shortName: 'CHE', strength: 4 },
  { id: 7, name: 'Crystal Palace', shortName: 'CRY', strength: 3 },
  { id: 8, name: 'Everton', shortName: 'EVE', strength: 2 },
  { id: 9, name: 'Fulham', shortName: 'FUL', strength: 3 },
  { id: 10, name: 'Liverpool', shortName: 'LIV', strength: 5 },
  { id: 11, name: 'Luton', shortName: 'LUT', strength: 2 },
  { id: 12, name: 'Manchester City', shortName: 'MCI', strength: 5 },
  { id: 13, name: 'Manchester United', shortName: 'MUN', strength: 4 },
  { id: 14, name: 'Newcastle', shortName: 'NEW', strength: 4 },
  { id: 15, name: 'Nottingham Forest', shortName: 'NFO', strength: 2 },
  { id: 16, name: 'Sheffield United', shortName: 'SHU', strength: 1 },
  { id: 17, name: 'Tottenham', shortName: 'TOT', strength: 4 },
  { id: 18, name: 'West Ham', shortName: 'WHU', strength: 3 },
  { id: 19, name: 'Wolves', shortName: 'WOL', strength: 3 },
  { id: 20, name: 'Burnley', shortName: 'BUR', strength: 2 },
];

// Mock FDR data for 6 gameweeks
const mockFDR: Record<string, { gw: number; opponent: string; home: boolean; difficulty: number }[]> = {
  'ARS': [
    { gw: 20, opponent: 'MUN', home: true, difficulty: 3 },
    { gw: 21, opponent: 'BOU', home: false, difficulty: 2 },
    { gw: 22, opponent: 'EVE', home: true, difficulty: 2 },
    { gw: 23, opponent: 'WOL', home: false, difficulty: 2 },
    { gw: 24, opponent: 'NEW', home: true, difficulty: 3 },
    { gw: 25, opponent: 'MCI', home: false, difficulty: 5 },
  ],
  'LIV': [
    { gw: 20, opponent: 'CHE', home: true, difficulty: 3 },
    { gw: 21, opponent: 'BUR', home: false, difficulty: 2 },
    { gw: 22, opponent: 'BRE', home: true, difficulty: 2 },
    { gw: 23, opponent: 'ARS', home: false, difficulty: 5 },
    { gw: 24, opponent: 'FUL', home: true, difficulty: 2 },
    { gw: 25, opponent: 'TOT', home: false, difficulty: 4 },
  ],
  'MCI': [
    { gw: 20, opponent: 'BOU', home: true, difficulty: 1 },
    { gw: 21, opponent: 'LUT', home: false, difficulty: 1 },
    { gw: 22, opponent: 'SHU', home: true, difficulty: 1 },
    { gw: 23, opponent: 'CRY', home: false, difficulty: 2 },
    { gw: 24, opponent: 'BHA', home: true, difficulty: 2 },
    { gw: 25, opponent: 'ARS', home: true, difficulty: 4 },
  ],
  'CHE': [
    { gw: 20, opponent: 'LIV', home: false, difficulty: 5 },
    { gw: 21, opponent: 'WHU', home: true, difficulty: 2 },
    { gw: 22, opponent: 'NFO', home: false, difficulty: 2 },
    { gw: 23, opponent: 'WOL', home: true, difficulty: 2 },
    { gw: 24, opponent: 'MUN', home: false, difficulty: 4 },
    { gw: 25, opponent: 'EVE', home: true, difficulty: 2 },
  ],
};

function DifficultyBadge({ difficulty, opponent, home }: { difficulty: number; opponent: string; home: boolean }) {
  return (
    <div className={clsx(
      'w-full py-2 px-1 text-center rounded text-xs font-medium',
      difficulty === 1 && 'bg-green-600 text-white',
      difficulty === 2 && 'bg-green-500 text-white',
      difficulty === 3 && 'bg-gray-500 text-white',
      difficulty === 4 && 'bg-red-500 text-white',
      difficulty === 5 && 'bg-red-700 text-white',
    )}>
      {opponent} {home ? '(H)' : '(A)'}
    </div>
  );
}

function FixtureCard({ fixture }: { fixture: Fixture }) {
  const kickoff = new Date(fixture.kickoffTime);
  
  return (
    <div className="card p-4 card-hover">
      <div className="text-xs text-gray-400 mb-3">
        {kickoff.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} • {kickoff.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
      </div>
      <div className="flex items-center justify-between">
        <div className="flex-1 text-right">
          <p className="text-white font-medium">{fixture.homeTeam}</p>
          <div className={clsx(
            'text-xs mt-1 inline-block px-2 py-0.5 rounded',
            fixture.difficulty.home <= 2 && 'bg-green-500/20 text-green-400',
            fixture.difficulty.home === 3 && 'bg-gray-500/20 text-gray-400',
            fixture.difficulty.home >= 4 && 'bg-red-500/20 text-red-400',
          )}>
            FDR {fixture.difficulty.home}
          </div>
        </div>
        <div className="mx-4 text-center">
          {fixture.finished ? (
            <div className="text-xl font-bold text-white">
              {fixture.homeScore} - {fixture.awayScore}
            </div>
          ) : (
            <div className="text-lg text-gray-400">vs</div>
          )}
        </div>
        <div className="flex-1 text-left">
          <p className="text-white font-medium">{fixture.awayTeam}</p>
          <div className={clsx(
            'text-xs mt-1 inline-block px-2 py-0.5 rounded',
            fixture.difficulty.away <= 2 && 'bg-green-500/20 text-green-400',
            fixture.difficulty.away === 3 && 'bg-gray-500/20 text-gray-400',
            fixture.difficulty.away >= 4 && 'bg-red-500/20 text-red-400',
          )}>
            FDR {fixture.difficulty.away}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Fixtures() {
  const [currentGameweek, setCurrentGameweek] = useState(20);
  const [view, setView] = useState<'fixtures' | 'fdr'>('fixtures');

  const gameweekFixtures = mockFixtures.filter(f => f.gameweek === currentGameweek);
  const fdrTeams = Object.keys(mockFDR);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Fixtures & FDR</h1>
          <p className="text-gray-400 mt-1">
            View upcoming fixtures and fixture difficulty ratings
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setView('fixtures')}
            className={clsx(
              'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              view === 'fixtures'
                ? 'bg-fpl-green text-fpl-dark'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            )}
          >
            <Calendar size={16} className="inline mr-2" />
            Fixtures
          </button>
          <button
            onClick={() => setView('fdr')}
            className={clsx(
              'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              view === 'fdr'
                ? 'bg-fpl-green text-fpl-dark'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            )}
          >
            <Shield size={16} className="inline mr-2" />
            FDR Ticker
          </button>
        </div>
      </div>

      {view === 'fixtures' && (
        <>
          {/* Gameweek selector */}
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => setCurrentGameweek(gw => Math.max(1, gw - 1))}
              className="p-2 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            <div className="text-center">
              <p className="text-2xl font-bold text-white">Gameweek {currentGameweek}</p>
              <p className="text-sm text-gray-400">
                {new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
              </p>
            </div>
            <button
              onClick={() => setCurrentGameweek(gw => Math.min(38, gw + 1))}
              className="p-2 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Fixtures list */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {gameweekFixtures.map(fixture => (
              <FixtureCard key={fixture.id} fixture={fixture} />
            ))}
          </div>

          {gameweekFixtures.length === 0 && (
            <div className="card p-12 text-center">
              <Calendar className="mx-auto mb-4 text-gray-600" size={48} />
              <p className="text-gray-400">No fixtures for this gameweek</p>
            </div>
          )}
        </>
      )}

      {view === 'fdr' && (
        <>
          {/* FDR Legend */}
          <div className="card p-4">
            <div className="flex items-center justify-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-green-600" />
                <span className="text-sm text-gray-400">Very Easy (1)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-green-500" />
                <span className="text-sm text-gray-400">Easy (2)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-gray-500" />
                <span className="text-sm text-gray-400">Medium (3)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-red-500" />
                <span className="text-sm text-gray-400">Hard (4)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-red-700" />
                <span className="text-sm text-gray-400">Very Hard (5)</span>
              </div>
            </div>
          </div>

          {/* FDR Ticker */}
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-800/50">
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 sticky left-0 bg-gray-800">
                      Team
                    </th>
                    {[20, 21, 22, 23, 24, 25].map(gw => (
                      <th key={gw} className="px-2 py-3 text-center text-xs font-medium text-gray-400 min-w-[80px]">
                        GW{gw}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-400">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {fdrTeams.map(team => {
                    const fixtures = mockFDR[team];
                    const totalDifficulty = fixtures.reduce((sum, f) => sum + f.difficulty, 0);
                    
                    return (
                      <tr key={team} className="hover:bg-gray-800/30">
                        <td className="px-4 py-3 sticky left-0 bg-fpl-dark">
                          <span className="text-white font-medium">{team}</span>
                        </td>
                        {fixtures.map(fixture => (
                          <td key={fixture.gw} className="px-2 py-2">
                            <DifficultyBadge
                              difficulty={fixture.difficulty}
                              opponent={fixture.opponent}
                              home={fixture.home}
                            />
                          </td>
                        ))}
                        <td className="px-4 py-3 text-center">
                          <span className={clsx(
                            'font-bold',
                            totalDifficulty <= 12 && 'text-green-400',
                            totalDifficulty > 12 && totalDifficulty <= 18 && 'text-gray-400',
                            totalDifficulty > 18 && 'text-red-400',
                          )}>
                            {totalDifficulty}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Team recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card p-4">
              <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-500" />
                Best Fixtures (GW20-25)
              </h3>
              <div className="space-y-2">
                {['MCI', 'ARS', 'CHE'].map(team => (
                  <div key={team} className="flex items-center justify-between py-2 border-b border-gray-700 last:border-0">
                    <span className="text-white font-medium">{mockTeams.find(t => t.shortName === team)?.name}</span>
                    <span className="text-green-400 font-bold">
                      {mockFDR[team]?.reduce((sum, f) => sum + f.difficulty, 0) || 'N/A'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card p-4">
              <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-500" />
                Hardest Fixtures (GW20-25)
              </h3>
              <div className="space-y-2">
                {['LIV'].map(team => (
                  <div key={team} className="flex items-center justify-between py-2 border-b border-gray-700 last:border-0">
                    <span className="text-white font-medium">{mockTeams.find(t => t.shortName === team)?.name}</span>
                    <span className="text-red-400 font-bold">
                      {mockFDR[team]?.reduce((sum, f) => sum + f.difficulty, 0) || 'N/A'}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-sm text-gray-500 mt-3">
                Consider selling assets from teams with tough fixture runs.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
