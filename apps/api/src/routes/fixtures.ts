import { Hono } from 'hono';
import { z } from 'zod';
import { getDatabase, fixtures, teams, matchOdds, gameweeks } from '@fplapp/database';
import { eq, and, gte, lte, or, desc, asc, sql } from 'drizzle-orm';
import { optionalAuth } from '../middleware/auth';
import type { ApiResponse } from '@fplapp/types';

export const fixtureRoutes = new Hono();

// Get all fixtures with optional gameweek filter
fixtureRoutes.get('/', optionalAuth, async (c) => {
  const gw = c.req.query('gw');
  const from = c.req.query('from');
  const to = c.req.query('to');
  
  const db = getDatabase();
  
  const conditions = [];
  
  if (gw) {
    conditions.push(eq(fixtures.event, parseInt(gw, 10)));
  }
  
  if (from) {
    conditions.push(gte(fixtures.event, parseInt(from, 10)));
  }
  
  if (to) {
    conditions.push(lte(fixtures.event, parseInt(to, 10)));
  }
  
  const homeTeam = db.select({
    id: teams.id,
    name: teams.name,
    shortName: teams.shortName,
  }).from(teams).as('homeTeam');
  
  const awayTeam = db.select({
    id: teams.id,
    name: teams.name,
    shortName: teams.shortName,
  }).from(teams).as('awayTeam');
  
  const fixtureList = await db.select({
    id: fixtures.id,
    fplId: fixtures.fplId,
    event: fixtures.event,
    teamH: fixtures.teamH,
    teamA: fixtures.teamA,
    teamHScore: fixtures.teamHScore,
    teamAScore: fixtures.teamAScore,
    difficultyH: fixtures.difficultyH,
    difficultyA: fixtures.difficultyA,
    kickoffTime: fixtures.kickoffTime,
    finished: fixtures.finished,
    started: fixtures.started,
  })
  .from(fixtures)
  .where(conditions.length > 0 ? and(...conditions) : undefined)
  .orderBy(asc(fixtures.event), asc(fixtures.kickoffTime));
  
  // Get team names separately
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
  }));
  
  const response: ApiResponse<typeof enrichedFixtures> = {
    success: true,
    data: enrichedFixtures,
  };
  
  return c.json(response);
});

// Get fixtures for a specific gameweek
fixtureRoutes.get('/gw/:gw', optionalAuth, async (c) => {
  const gw = parseInt(c.req.param('gw'), 10);
  const db = getDatabase();
  
  const fixtureList = await db.select()
    .from(fixtures)
    .where(eq(fixtures.event, gw))
    .orderBy(asc(fixtures.kickoffTime));
  
  const teamList = await db.select({
    id: teams.id,
    name: teams.name,
    shortName: teams.shortName,
    strengthAttackHome: teams.strengthAttackHome,
    strengthAttackAway: teams.strengthAttackAway,
    strengthDefenceHome: teams.strengthDefenceHome,
    strengthDefenceAway: teams.strengthDefenceAway,
  }).from(teams);
  
  const teamMap = new Map(teamList.map(t => [t.id, t]));
  
  // Get odds for this gameweek's fixtures
  const fixtureIds = fixtureList.map(f => f.id);
  const odds = await db.select()
    .from(matchOdds)
    .where(sql`${matchOdds.fixtureId} IN ${fixtureIds}`);
  
  const oddsMap = new Map(odds.map(o => [o.fixtureId, o]));
  
  const enrichedFixtures = fixtureList.map(f => ({
    ...f,
    homeTeam: teamMap.get(f.teamH),
    awayTeam: teamMap.get(f.teamA),
    odds: oddsMap.get(f.id) || null,
  }));
  
  const response: ApiResponse<typeof enrichedFixtures> = {
    success: true,
    data: enrichedFixtures,
  };
  
  return c.json(response);
});

// Get fixtures for a specific team
fixtureRoutes.get('/team/:teamId', optionalAuth, async (c) => {
  const teamId = parseInt(c.req.param('teamId'), 10);
  const limit = parseInt(c.req.query('limit') || '10', 10);
  const upcoming = c.req.query('upcoming') === 'true';
  
  const db = getDatabase();
  
  let whereClause = or(
    eq(fixtures.teamH, teamId),
    eq(fixtures.teamA, teamId)
  );
  
  if (upcoming) {
    whereClause = and(
      whereClause,
      eq(fixtures.finished, false)
    );
  }
  
  const fixtureList = await db.select()
    .from(fixtures)
    .where(whereClause)
    .orderBy(upcoming ? asc(fixtures.kickoffTime) : desc(fixtures.kickoffTime))
    .limit(limit);
  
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
    isHome: f.teamH === teamId,
    opponent: f.teamH === teamId ? teamMap.get(f.teamA) : teamMap.get(f.teamH),
    difficulty: f.teamH === teamId ? f.difficultyH : f.difficultyA,
  }));
  
  const response: ApiResponse<typeof enrichedFixtures> = {
    success: true,
    data: enrichedFixtures,
  };
  
  return c.json(response);
});

// Get fixture difficulty matrix
fixtureRoutes.get('/difficulty', optionalAuth, async (c) => {
  const startGw = parseInt(c.req.query('start') || '1', 10);
  const endGw = parseInt(c.req.query('end') || '38', 10);
  
  const db = getDatabase();
  
  const teamList = await db.select().from(teams);
  const fixtureList = await db.select()
    .from(fixtures)
    .where(and(
      gte(fixtures.event, startGw),
      lte(fixtures.event, endGw)
    ))
    .orderBy(asc(fixtures.event));
  
  // Build difficulty matrix
  const matrix: Record<number, Record<number, { opponent: string; difficulty: number; isHome: boolean }>> = {};
  
  for (const team of teamList) {
    matrix[team.id] = {};
    
    for (const fixture of fixtureList) {
      if (fixture.event === null) continue;
      
      if (fixture.teamH === team.id) {
        const opponent = teamList.find(t => t.id === fixture.teamA);
        matrix[team.id][fixture.event] = {
          opponent: opponent?.shortName || 'UNK',
          difficulty: fixture.difficultyH,
          isHome: true,
        };
      } else if (fixture.teamA === team.id) {
        const opponent = teamList.find(t => t.id === fixture.teamH);
        matrix[team.id][fixture.event] = {
          opponent: opponent?.shortName || 'UNK',
          difficulty: fixture.difficultyA,
          isHome: false,
        };
      }
    }
  }
  
  const response: ApiResponse<{
    teams: typeof teamList;
    matrix: typeof matrix;
    gwRange: { start: number; end: number };
  }> = {
    success: true,
    data: {
      teams: teamList,
      matrix,
      gwRange: { start: startGw, end: endGw },
    },
  };
  
  return c.json(response);
});

// Get current and upcoming gameweeks
fixtureRoutes.get('/gameweeks', optionalAuth, async (c) => {
  const db = getDatabase();
  
  const gwList = await db.select()
    .from(gameweeks)
    .orderBy(asc(gameweeks.fplId));
  
  const current = gwList.find(gw => gw.isCurrent);
  const next = gwList.find(gw => gw.isNext);
  
  const response: ApiResponse<{
    gameweeks: typeof gwList;
    current: typeof current;
    next: typeof next;
  }> = {
    success: true,
    data: {
      gameweeks: gwList,
      current: current || null,
      next: next || null,
    },
  };
  
  return c.json(response);
});
