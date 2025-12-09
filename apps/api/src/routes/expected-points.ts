import { Hono } from 'hono';
import { z } from 'zod';
import { getDatabase, expectedPoints, players, teams, fixtures, riskModels } from '@fplapp/database';
import { eq, and, desc, asc, gte, lte, inArray } from 'drizzle-orm';
import { optionalAuth, requireAuth, requireTier } from '../middleware/auth';
import type { ApiResponse, Position } from '@fplapp/types';

export const expectedPointsRoutes = new Hono();

// Get expected points for a gameweek
expectedPointsRoutes.get('/gw/:gw', optionalAuth, async (c) => {
  const gw = parseInt(c.req.param('gw'), 10);
  const position = c.req.query('position') as Position | undefined;
  const limit = parseInt(c.req.query('limit') || '50', 10);
  
  const db = getDatabase();
  
  let query = db.select({
    playerId: expectedPoints.playerId,
    gw: expectedPoints.gw,
    xpTotal: expectedPoints.xpTotal,
    xpGoal: expectedPoints.xpGoal,
    xpAssist: expectedPoints.xpAssist,
    xpClean: expectedPoints.xpClean,
    xpBonus: expectedPoints.xpBonus,
    xMinutes: expectedPoints.xMinutes,
    pMinutes60Plus: expectedPoints.pMinutes60Plus,
    playerName: players.webName,
    position: players.position,
    teamId: players.teamId,
    price: players.price,
    ownership: players.ownership,
  })
  .from(expectedPoints)
  .innerJoin(players, eq(expectedPoints.playerId, players.id))
  .where(eq(expectedPoints.gw, gw))
  .orderBy(desc(expectedPoints.xpTotal))
  .limit(limit);
  
  const results = await query;
  
  // Filter by position if specified
  const filtered = position 
    ? results.filter(r => r.position === position)
    : results;
  
  // Get team names
  const teamIds = [...new Set(filtered.map(r => r.teamId))];
  const teamData = await db.select({ id: teams.id, shortName: teams.shortName })
    .from(teams)
    .where(inArray(teams.id, teamIds));
  
  const teamMap = new Map(teamData.map(t => [t.id, t.shortName]));
  
  const enriched = filtered.map(r => ({
    ...r,
    teamName: teamMap.get(r.teamId) || 'UNK',
  }));
  
  const response: ApiResponse<typeof enriched> = {
    success: true,
    data: enriched,
  };
  
  return c.json(response);
});

// Get expected points for specific players across multiple GWs
expectedPointsRoutes.post('/players', optionalAuth, async (c) => {
  const body = await c.req.json();
  const { playerIds, startGw, endGw } = z.object({
    playerIds: z.array(z.number()),
    startGw: z.number().min(1).max(38),
    endGw: z.number().min(1).max(38),
  }).parse(body);
  
  const db = getDatabase();
  
  const xpData = await db.select()
    .from(expectedPoints)
    .where(and(
      inArray(expectedPoints.playerId, playerIds),
      gte(expectedPoints.gw, startGw),
      lte(expectedPoints.gw, endGw)
    ))
    .orderBy(asc(expectedPoints.gw));
  
  // Group by player
  const byPlayer: Record<number, typeof xpData> = {};
  for (const xp of xpData) {
    if (!byPlayer[xp.playerId]) {
      byPlayer[xp.playerId] = [];
    }
    byPlayer[xp.playerId].push(xp);
  }
  
  // Calculate totals per player
  const totals = Object.entries(byPlayer).map(([playerId, data]) => ({
    playerId: parseInt(playerId, 10),
    totalXp: data.reduce((sum, d) => sum + d.xpTotal, 0),
    avgXp: data.reduce((sum, d) => sum + d.xpTotal, 0) / data.length,
    gwCount: data.length,
    breakdown: data,
  }));
  
  const response: ApiResponse<typeof totals> = {
    success: true,
    data: totals,
  };
  
  return c.json(response);
});

// Get top picks by position for a GW
expectedPointsRoutes.get('/top-picks/:gw', optionalAuth, async (c) => {
  const gw = parseInt(c.req.param('gw'), 10);
  const budget = parseFloat(c.req.query('budget') || '100');
  
  const db = getDatabase();
  
  const allXp = await db.select({
    playerId: expectedPoints.playerId,
    xpTotal: expectedPoints.xpTotal,
    xMinutes: expectedPoints.xMinutes,
    playerName: players.webName,
    position: players.position,
    teamId: players.teamId,
    price: players.price,
    ownership: players.ownership,
    form: players.form,
  })
  .from(expectedPoints)
  .innerJoin(players, eq(expectedPoints.playerId, players.id))
  .where(and(
    eq(expectedPoints.gw, gw),
    lte(players.price, budget)
  ))
  .orderBy(desc(expectedPoints.xpTotal));
  
  // Group by position
  const byPosition = {
    GKP: allXp.filter(p => p.position === 'GKP').slice(0, 5),
    DEF: allXp.filter(p => p.position === 'DEF').slice(0, 10),
    MID: allXp.filter(p => p.position === 'MID').slice(0, 10),
    FWD: allXp.filter(p => p.position === 'FWD').slice(0, 5),
  };
  
  // Get team names
  const teamIds = [...new Set(allXp.map(p => p.teamId))];
  const teamData = await db.select({ id: teams.id, shortName: teams.shortName })
    .from(teams)
    .where(inArray(teams.id, teamIds));
  
  const teamMap = new Map(teamData.map(t => [t.id, t.shortName]));
  
  // Enrich with team names
  for (const pos of Object.keys(byPosition) as Position[]) {
    byPosition[pos] = byPosition[pos].map(p => ({
      ...p,
      teamName: teamMap.get(p.teamId) || 'UNK',
    }));
  }
  
  const response: ApiResponse<typeof byPosition> = {
    success: true,
    data: byPosition,
  };
  
  return c.json(response);
});

// Get captain picks for a GW
expectedPointsRoutes.get('/captains/:gw', optionalAuth, async (c) => {
  const gw = parseInt(c.req.param('gw'), 10);
  
  const db = getDatabase();
  
  const captainPicks = await db.select({
    playerId: expectedPoints.playerId,
    xpTotal: expectedPoints.xpTotal,
    xMinutes: expectedPoints.xMinutes,
    pMinutes60Plus: expectedPoints.pMinutes60Plus,
    playerName: players.webName,
    position: players.position,
    teamId: players.teamId,
    price: players.price,
    ownership: players.ownership,
    form: players.form,
  })
  .from(expectedPoints)
  .innerJoin(players, eq(expectedPoints.playerId, players.id))
  .where(eq(expectedPoints.gw, gw))
  .orderBy(desc(expectedPoints.xpTotal))
  .limit(20);
  
  // Get fixtures for context
  const fixtureData = await db.select()
    .from(fixtures)
    .where(eq(fixtures.event, gw));
  
  const teamIds = [...new Set(captainPicks.map(p => p.teamId))];
  const teamData = await db.select()
    .from(teams)
    .where(inArray(teams.id, teamIds));
  
  const teamMap = new Map(teamData.map(t => [t.id, t]));
  
  // Add fixture context
  const enriched = captainPicks.map(p => {
    const team = teamMap.get(p.teamId);
    const fixture = fixtureData.find(f => f.teamH === p.teamId || f.teamA === p.teamId);
    const isHome = fixture?.teamH === p.teamId;
    const opponentId = isHome ? fixture?.teamA : fixture?.teamH;
    const opponent = teamData.find(t => t.id === opponentId);
    
    return {
      ...p,
      teamName: team?.shortName || 'UNK',
      fixture: fixture ? {
        opponent: opponent?.shortName || 'UNK',
        isHome,
        difficulty: isHome ? fixture.difficultyH : fixture.difficultyA,
      } : null,
      captainPoints: p.xpTotal * 2,
    };
  });
  
  const response: ApiResponse<typeof enriched> = {
    success: true,
    data: enriched,
  };
  
  return c.json(response);
});

// Get risk-adjusted picks (requires Plus)
expectedPointsRoutes.get('/risk-adjusted/:gw', requireAuth, requireTier('plus'), async (c) => {
  const gw = parseInt(c.req.param('gw'), 10);
  
  const db = getDatabase();
  
  const xpData = await db.select({
    playerId: expectedPoints.playerId,
    xpTotal: expectedPoints.xpTotal,
    pMinutes60Plus: expectedPoints.pMinutes60Plus,
    pMinutes0: expectedPoints.pMinutes0,
    playerName: players.webName,
    position: players.position,
    teamId: players.teamId,
    price: players.price,
  })
  .from(expectedPoints)
  .innerJoin(players, eq(expectedPoints.playerId, players.id))
  .where(eq(expectedPoints.gw, gw));
  
  // Get risk models
  const playerIds = xpData.map(x => x.playerId);
  const risks = await db.select()
    .from(riskModels)
    .where(inArray(riskModels.playerId, playerIds));
  
  const riskMap = new Map(risks.map(r => [r.playerId, r]));
  
  // Calculate risk-adjusted XP
  const adjusted = xpData.map(x => {
    const risk = riskMap.get(x.playerId);
    const riskFactor = risk 
      ? 1 - (risk.rotationRisk * 0.3 + risk.injuryRisk * 0.4 + risk.fatigueScore * 0.2)
      : 0.9;
    
    const adjustedXp = x.xpTotal * riskFactor * x.pMinutes60Plus;
    
    return {
      ...x,
      adjustedXp,
      riskFactor,
      rotationRisk: risk?.rotationRisk || 0,
      injuryRisk: risk?.injuryRisk || 0,
      fatigueScore: risk?.fatigueScore || 0,
    };
  });
  
  // Sort by adjusted XP
  adjusted.sort((a, b) => b.adjustedXp - a.adjustedXp);
  
  const response: ApiResponse<typeof adjusted> = {
    success: true,
    data: adjusted.slice(0, 50),
  };
  
  return c.json(response);
});

// Get XP by value (points per million)
expectedPointsRoutes.get('/value/:gw', optionalAuth, async (c) => {
  const gw = parseInt(c.req.param('gw'), 10);
  const position = c.req.query('position') as Position | undefined;
  
  const db = getDatabase();
  
  let xpData = await db.select({
    playerId: expectedPoints.playerId,
    xpTotal: expectedPoints.xpTotal,
    playerName: players.webName,
    position: players.position,
    teamId: players.teamId,
    price: players.price,
    ownership: players.ownership,
  })
  .from(expectedPoints)
  .innerJoin(players, eq(expectedPoints.playerId, players.id))
  .where(eq(expectedPoints.gw, gw));
  
  if (position) {
    xpData = xpData.filter(x => x.position === position);
  }
  
  // Calculate value
  const withValue = xpData.map(x => ({
    ...x,
    valueScore: x.price > 0 ? x.xpTotal / x.price : 0,
  }));
  
  // Sort by value
  withValue.sort((a, b) => b.valueScore - a.valueScore);
  
  const response: ApiResponse<typeof withValue> = {
    success: true,
    data: withValue.slice(0, 50),
  };
  
  return c.json(response);
});
