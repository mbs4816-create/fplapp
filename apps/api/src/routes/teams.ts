import { Hono } from 'hono';
import { getDatabase, teams, players, fixtures } from '@fplapp/database';
import { eq, and, or, desc, asc } from 'drizzle-orm';
import { optionalAuth } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';
import type { ApiResponse } from '@fplapp/types';

export const teamRoutes = new Hono();

// Get all teams
teamRoutes.get('/', optionalAuth, async (c) => {
  const db = getDatabase();
  
  const teamList = await db.select()
    .from(teams)
    .orderBy(asc(teams.name));
  
  const response: ApiResponse<typeof teamList> = {
    success: true,
    data: teamList,
  };
  
  return c.json(response);
});

// Get single team with details
teamRoutes.get('/:id', optionalAuth, async (c) => {
  const id = parseInt(c.req.param('id'), 10);
  const db = getDatabase();
  
  const team = await db.query.teams.findFirst({
    where: eq(teams.id, id),
  });
  
  if (!team) {
    throw new AppError(404, 'TEAM_NOT_FOUND', 'Team not found');
  }
  
  const response: ApiResponse<typeof team> = {
    success: true,
    data: team,
  };
  
  return c.json(response);
});

// Get team players
teamRoutes.get('/:id/players', optionalAuth, async (c) => {
  const id = parseInt(c.req.param('id'), 10);
  const db = getDatabase();
  
  const playerList = await db.select()
    .from(players)
    .where(eq(players.teamId, id))
    .orderBy(desc(players.totalPoints));
  
  const response: ApiResponse<typeof playerList> = {
    success: true,
    data: playerList,
  };
  
  return c.json(response);
});

// Get team fixtures
teamRoutes.get('/:id/fixtures', optionalAuth, async (c) => {
  const id = parseInt(c.req.param('id'), 10);
  const finished = c.req.query('finished');
  
  const db = getDatabase();
  
  let conditions = or(
    eq(fixtures.teamH, id),
    eq(fixtures.teamA, id)
  );
  
  if (finished === 'true') {
    conditions = and(conditions, eq(fixtures.finished, true));
  } else if (finished === 'false') {
    conditions = and(conditions, eq(fixtures.finished, false));
  }
  
  const fixtureList = await db.select()
    .from(fixtures)
    .where(conditions)
    .orderBy(asc(fixtures.event));
  
  // Get team names
  const teamList = await db.select({
    id: teams.id,
    name: teams.name,
    shortName: teams.shortName,
  }).from(teams);
  
  const teamMap = new Map(teamList.map(t => [t.id, t]));
  
  const enrichedFixtures = fixtureList.map(f => ({
    ...f,
    homeTeam: teamMap.get(f.teamH),
    awayTeam: teamMap.get(f.teamA),
    isHome: f.teamH === id,
    opponent: f.teamH === id ? teamMap.get(f.teamA) : teamMap.get(f.teamH),
  }));
  
  const response: ApiResponse<typeof enrichedFixtures> = {
    success: true,
    data: enrichedFixtures,
  };
  
  return c.json(response);
});

// Get team strength comparison
teamRoutes.get('/strength/comparison', optionalAuth, async (c) => {
  const db = getDatabase();
  
  const teamList = await db.select({
    id: teams.id,
    name: teams.name,
    shortName: teams.shortName,
    strengthAttackHome: teams.strengthAttackHome,
    strengthAttackAway: teams.strengthAttackAway,
    strengthDefenceHome: teams.strengthDefenceHome,
    strengthDefenceAway: teams.strengthDefenceAway,
    strengthOverallHome: teams.strengthOverallHome,
    strengthOverallAway: teams.strengthOverallAway,
    xGFor: teams.xGFor,
    xGAgainst: teams.xGAgainst,
    xGForPer90: teams.xGForPer90,
    xGAgainstPer90: teams.xGAgainstPer90,
  }).from(teams)
    .orderBy(desc(teams.strengthOverallHome));
  
  // Calculate combined attack/defence scores
  const enriched = teamList.map(t => ({
    ...t,
    attackRating: (t.strengthAttackHome + t.strengthAttackAway) / 2,
    defenceRating: (t.strengthDefenceHome + t.strengthDefenceAway) / 2,
    overallRating: (t.strengthOverallHome + t.strengthOverallAway) / 2,
  }));
  
  const response: ApiResponse<typeof enriched> = {
    success: true,
    data: enriched,
  };
  
  return c.json(response);
});

// Get teams sorted by fixture difficulty
teamRoutes.get('/fixture-difficulty', optionalAuth, async (c) => {
  const startGw = parseInt(c.req.query('start') || '1', 10);
  const endGw = parseInt(c.req.query('end') || '6', 10);
  
  const db = getDatabase();
  
  const teamList = await db.select().from(teams);
  const fixtureList = await db.select()
    .from(fixtures)
    .where(and(
      fixtures.event !== null,
      // TypeScript issue with event type
    ));
  
  // Filter fixtures in range
  const relevantFixtures = fixtureList.filter(
    f => f.event !== null && f.event >= startGw && f.event <= endGw
  );
  
  // Calculate average difficulty for each team
  const teamDifficulty = teamList.map(team => {
    const teamFixtures = relevantFixtures.filter(
      f => f.teamH === team.id || f.teamA === team.id
    );
    
    const totalDifficulty = teamFixtures.reduce((sum, f) => {
      return sum + (f.teamH === team.id ? f.difficultyH : f.difficultyA);
    }, 0);
    
    const avgDifficulty = teamFixtures.length > 0 
      ? totalDifficulty / teamFixtures.length 
      : 3;
    
    return {
      ...team,
      fixtureCount: teamFixtures.length,
      totalDifficulty,
      avgDifficulty,
      difficulties: teamFixtures.map(f => ({
        gw: f.event,
        difficulty: f.teamH === team.id ? f.difficultyH : f.difficultyA,
        isHome: f.teamH === team.id,
      })),
    };
  });
  
  // Sort by average difficulty (lower is better)
  teamDifficulty.sort((a, b) => a.avgDifficulty - b.avgDifficulty);
  
  const response: ApiResponse<typeof teamDifficulty> = {
    success: true,
    data: teamDifficulty,
    meta: {
      gwRange: { start: startGw, end: endGw },
    } as any,
  };
  
  return c.json(response);
});
