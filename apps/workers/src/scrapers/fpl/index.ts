import { getDatabase, teams, players, fixtures, gameweeks, playerHistory } from '@fplapp/database';
import { eq, and } from 'drizzle-orm';
import type {
  FPLBootstrapResponse,
  FPLFixturesResponse,
  FPLLiveResponse,
  FPLPlayerHistoryResponse,
  Player,
  Team,
  Fixture,
  Gameweek,
} from '@fplapp/types';

const FPL_BASE_URL = 'https://fantasy.premierleague.com/api';

async function fetchJSON<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'FPL-App/1.0 (Contact: support@fplapp.com)',
    },
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  
  return response.json() as Promise<T>;
}

/**
 * Fetch and store the main FPL bootstrap data
 * Contains teams, players, and gameweeks
 */
export async function runFPLBootstrap(): Promise<void> {
  console.log('Fetching FPL bootstrap data...');
  
  const data = await fetchJSON<FPLBootstrapResponse>(`${FPL_BASE_URL}/bootstrap-static/`);
  const db = getDatabase();
  
  // Upsert teams
  console.log(`Processing ${data.teams.length} teams...`);
  for (const team of data.teams) {
    const teamData = {
      fplId: team.id,
      name: team.name,
      shortName: team.short_name,
      strengthOverallHome: team.strength_overall_home,
      strengthOverallAway: team.strength_overall_away,
      strengthAttackHome: team.strength_attack_home,
      strengthAttackAway: team.strength_attack_away,
      strengthDefenceHome: team.strength_defence_home,
      strengthDefenceAway: team.strength_defence_away,
      updatedAt: new Date(),
    };
    
    const existing = await db.select().from(teams).where(eq(teams.fplId, team.id)).limit(1);
    
    if (existing.length > 0) {
      await db.update(teams).set(teamData).where(eq(teams.fplId, team.id));
    } else {
      await db.insert(teams).values(teamData);
    }
  }
  
  // Upsert gameweeks
  console.log(`Processing ${data.events.length} gameweeks...`);
  for (const gw of data.events) {
    const gwData = {
      fplId: gw.id,
      name: gw.name,
      deadlineTime: new Date(gw.deadline_time),
      averageScore: gw.average_entry_score || null,
      highestScore: gw.highest_score || null,
      isCurrent: gw.is_current,
      isNext: gw.is_next,
      finished: gw.finished,
      dataChecked: gw.data_checked,
      chipPlays: gw.chip_plays || [],
      mostCaptained: gw.most_captained || null,
      mostViceCaptained: gw.most_vice_captained || null,
      topElement: gw.top_element || null,
      topElementPoints: gw.top_element_info?.points || null,
      updatedAt: new Date(),
    };
    
    const existing = await db.select().from(gameweeks).where(eq(gameweeks.fplId, gw.id)).limit(1);
    
    if (existing.length > 0) {
      await db.update(gameweeks).set(gwData).where(eq(gameweeks.fplId, gw.id));
    } else {
      await db.insert(gameweeks).values(gwData);
    }
  }
  
  // Upsert players
  console.log(`Processing ${data.elements.length} players...`);
  for (const player of data.elements) {
    // Map position from element_type
    const positionMap: Record<number, string> = {
      1: 'GKP',
      2: 'DEF',
      3: 'MID',
      4: 'FWD',
    };
    
    const playerData = {
      fplId: player.id,
      firstName: player.first_name,
      lastName: player.second_name,
      webName: player.web_name,
      teamId: player.team, // Note: This is the FPL team ID, might need lookup
      position: positionMap[player.element_type] || 'UNK',
      nowCost: player.now_cost,
      costChangeStart: player.cost_change_start,
      costChangeEvent: player.cost_change_event,
      totalPoints: player.total_points,
      eventPoints: player.event_points,
      pointsPerGame: parseFloat(player.points_per_game) || 0,
      form: parseFloat(player.form) || 0,
      selectedByPercent: parseFloat(player.selected_by_percent) || 0,
      minutes: player.minutes,
      goalsScored: player.goals_scored,
      assists: player.assists,
      cleanSheets: player.clean_sheets,
      goalsConceded: player.goals_conceded,
      ownGoals: player.own_goals,
      penaltiesSaved: player.penalties_saved,
      penaltiesMissed: player.penalties_missed,
      yellowCards: player.yellow_cards,
      redCards: player.red_cards,
      saves: player.saves,
      bonus: player.bonus,
      bps: player.bps,
      influence: parseFloat(player.influence) || 0,
      creativity: parseFloat(player.creativity) || 0,
      threat: parseFloat(player.threat) || 0,
      ictIndex: parseFloat(player.ict_index) || 0,
      starts: player.starts || 0,
      expectedGoals: parseFloat(player.expected_goals || '0'),
      expectedAssists: parseFloat(player.expected_assists || '0'),
      expectedGoalInvolvements: parseFloat(player.expected_goal_involvements || '0'),
      expectedGoalsConceded: parseFloat(player.expected_goals_conceded || '0'),
      chanceOfPlayingNextRound: player.chance_of_playing_next_round,
      chanceOfPlayingThisRound: player.chance_of_playing_this_round,
      news: player.news || null,
      newsAdded: player.news_added ? new Date(player.news_added) : null,
      status: player.status,
      transfersIn: player.transfers_in,
      transfersOut: player.transfers_out,
      transfersInEvent: player.transfers_in_event,
      transfersOutEvent: player.transfers_out_event,
      dreamteamCount: player.dreamteam_count || 0,
      inDreamteam: player.in_dreamteam || false,
      updatedAt: new Date(),
    };
    
    const existing = await db.select().from(players).where(eq(players.fplId, player.id)).limit(1);
    
    if (existing.length > 0) {
      await db.update(players).set(playerData).where(eq(players.fplId, player.id));
    } else {
      await db.insert(players).values(playerData);
    }
  }
  
  console.log('FPL bootstrap data updated successfully');
}

/**
 * Fetch live gameweek data during active matches
 */
export async function runFPLLive(gameweek: number): Promise<void> {
  console.log(`Fetching FPL live data for GW${gameweek}...`);
  
  const data = await fetchJSON<FPLLiveResponse>(`${FPL_BASE_URL}/event/${gameweek}/live/`);
  const db = getDatabase();
  
  // Update player stats from live data
  for (const element of data.elements) {
    const stats = element.stats;
    
    await db.update(players)
      .set({
        eventPoints: stats.total_points,
        minutes: stats.minutes,
        goalsScored: stats.goals_scored,
        assists: stats.assists,
        bonus: stats.bonus,
        bps: stats.bps,
        cleanSheets: stats.clean_sheets,
        goalsConceded: stats.goals_conceded,
        ownGoals: stats.own_goals,
        penaltiesSaved: stats.penalties_saved,
        penaltiesMissed: stats.penalties_missed,
        yellowCards: stats.yellow_cards,
        redCards: stats.red_cards,
        saves: stats.saves,
        updatedAt: new Date(),
      })
      .where(eq(players.fplId, element.id));
  }
  
  console.log(`Updated live stats for ${data.elements.length} players`);
}

/**
 * Fetch detailed player history
 */
export async function runFPLPlayerHistory(playerId: number): Promise<void> {
  console.log(`Fetching history for player ${playerId}...`);
  
  const data = await fetchJSON<FPLPlayerHistoryResponse>(`${FPL_BASE_URL}/element-summary/${playerId}/`);
  const db = getDatabase();
  
  // Store current season history
  for (const gw of data.history) {
    const historyData = {
      playerId: playerId, // FPL ID
      gameweek: gw.round,
      season: '2024-25', // TODO: Get dynamically
      opponentTeamId: gw.opponent_team,
      wasHome: gw.was_home,
      kickoffTime: new Date(gw.kickoff_time),
      teamHScore: gw.team_h_score || 0,
      teamAScore: gw.team_a_score || 0,
      totalPoints: gw.total_points,
      minutes: gw.minutes,
      goalsScored: gw.goals_scored,
      assists: gw.assists,
      cleanSheets: gw.clean_sheets,
      goalsConceded: gw.goals_conceded,
      ownGoals: gw.own_goals,
      penaltiesSaved: gw.penalties_saved,
      penaltiesMissed: gw.penalties_missed,
      yellowCards: gw.yellow_cards,
      redCards: gw.red_cards,
      saves: gw.saves,
      bonus: gw.bonus,
      bps: gw.bps,
      influence: parseFloat(gw.influence || '0'),
      creativity: parseFloat(gw.creativity || '0'),
      threat: parseFloat(gw.threat || '0'),
      ictIndex: parseFloat(gw.ict_index || '0'),
      expectedGoals: parseFloat(gw.expected_goals || '0'),
      expectedAssists: parseFloat(gw.expected_assists || '0'),
      expectedGoalInvolvements: parseFloat(gw.expected_goal_involvements || '0'),
      expectedGoalsConceded: parseFloat(gw.expected_goals_conceded || '0'),
      value: gw.value,
      transfersBalance: gw.transfers_balance,
      selected: gw.selected,
      transfersIn: gw.transfers_in,
      transfersOut: gw.transfers_out,
      updatedAt: new Date(),
    };
    
    const existing = await db.select()
      .from(playerHistory)
      .where(and(
        eq(playerHistory.playerId, playerId),
        eq(playerHistory.gameweek, gw.round),
        eq(playerHistory.season, '2024-25')
      ))
      .limit(1);
    
    if (existing.length > 0) {
      await db.update(playerHistory)
        .set(historyData)
        .where(and(
          eq(playerHistory.playerId, playerId),
          eq(playerHistory.gameweek, gw.round),
          eq(playerHistory.season, '2024-25')
        ));
    } else {
      await db.insert(playerHistory).values(historyData);
    }
  }
  
  console.log(`Updated ${data.history.length} gameweek records for player ${playerId}`);
}

/**
 * Fetch all fixtures
 */
export async function runFPLFixtures(): Promise<void> {
  console.log('Fetching FPL fixtures...');
  
  const data = await fetchJSON<FPLFixturesResponse>(`${FPL_BASE_URL}/fixtures/`);
  const db = getDatabase();
  
  for (const fixture of data) {
    const fixtureData = {
      fplId: fixture.id,
      gameweek: fixture.event || null,
      homeTeamId: fixture.team_h,
      awayTeamId: fixture.team_a,
      homeTeamDifficulty: fixture.team_h_difficulty,
      awayTeamDifficulty: fixture.team_a_difficulty,
      kickoffTime: fixture.kickoff_time ? new Date(fixture.kickoff_time) : null,
      finished: fixture.finished,
      started: fixture.started,
      homeScore: fixture.team_h_score,
      awayScore: fixture.team_a_score,
      stats: fixture.stats || [],
      updatedAt: new Date(),
    };
    
    const existing = await db.select().from(fixtures).where(eq(fixtures.fplId, fixture.id)).limit(1);
    
    if (existing.length > 0) {
      await db.update(fixtures).set(fixtureData).where(eq(fixtures.fplId, fixture.id));
    } else {
      await db.insert(fixtures).values(fixtureData);
    }
  }
  
  console.log(`Updated ${data.length} fixtures`);
}

/**
 * Fetch all player histories (batch job)
 */
export async function runFPLAllPlayerHistories(): Promise<void> {
  console.log('Fetching all player histories...');
  
  const db = getDatabase();
  const allPlayers = await db.select({ fplId: players.fplId }).from(players);
  
  let processed = 0;
  const total = allPlayers.length;
  
  for (const player of allPlayers) {
    try {
      await runFPLPlayerHistory(player.fplId);
      processed++;
      
      // Rate limiting - 1 request per second
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (processed % 50 === 0) {
        console.log(`Progress: ${processed}/${total} players`);
      }
    } catch (error) {
      console.error(`Error fetching history for player ${player.fplId}:`, error);
    }
  }
  
  console.log(`Completed fetching histories for ${processed} players`);
}
