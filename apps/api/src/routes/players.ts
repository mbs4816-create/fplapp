import { Hono } from 'hono';
import { z } from 'zod';
import { getDatabase, players, playerHistory, xgStats, expectedPoints, riskModels, teams } from '@fplapp/database';
import { eq, desc, asc, and, gte, lte, inArray, like, sql } from 'drizzle-orm';
import { optionalAuth } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';
import type { ApiResponse, Position } from '@fplapp/types';

export const playerRoutes = new Hono();

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(100).default(50),
  position: z.enum(['GKP', 'DEF', 'MID', 'FWD']).optional(),
  team: z.coerce.number().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  search: z.string().optional(),
  sortBy: z.enum(['price', 'points', 'form', 'ownership', 'xp']).default('points'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// Get all players with filtering and pagination
playerRoutes.get('/', optionalAuth, async (c) => {
  const query = querySchema.parse(c.req.query());
  const db = getDatabase();
  
  const conditions = [];
  
  if (query.position) {
    conditions.push(eq(players.position, query.position as Position));
  }
  
  if (query.team) {
    conditions.push(eq(players.teamId, query.team));
  }
  
  if (query.minPrice) {
    conditions.push(gte(players.price, query.minPrice));
  }
  
  if (query.maxPrice) {
    conditions.push(lte(players.price, query.maxPrice));
  }
  
  if (query.search) {
    conditions.push(like(players.webName, `%${query.search}%`));
  }
  
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  
  // Get sort column
  const sortColumn = {
    price: players.price,
    points: players.totalPoints,
    form: players.form,
    ownership: players.ownership,
    xp: players.totalPoints, // Will be joined with expected_points
  }[query.sortBy];
  
  const orderBy = query.sortOrder === 'desc' ? desc(sortColumn) : asc(sortColumn);
  
  const offset = (query.page - 1) * query.perPage;
  
  const [playerList, countResult] = await Promise.all([
    db.select({
      id: players.id,
      fplId: players.fplId,
      name: players.name,
      webName: players.webName,
      teamId: players.teamId,
      teamName: teams.shortName,
      position: players.position,
      price: players.price,
      ownership: players.ownership,
      status: players.status,
      news: players.news,
      form: players.form,
      pointsPerGame: players.pointsPerGame,
      totalPoints: players.totalPoints,
      minutes: players.minutes,
      goalsScored: players.goalsScored,
      assists: players.assists,
      cleanSheets: players.cleanSheets,
      chanceOfPlayingNextRound: players.chanceOfPlayingNextRound,
    })
    .from(players)
    .leftJoin(teams, eq(players.teamId, teams.id))
    .where(whereClause)
    .orderBy(orderBy)
    .limit(query.perPage)
    .offset(offset),
    
    db.select({ count: sql<number>`count(*)` })
      .from(players)
      .where(whereClause),
  ]);
  
  const total = Number(countResult[0]?.count || 0);
  
  const response: ApiResponse<typeof playerList> = {
    success: true,
    data: playerList,
    meta: {
      page: query.page,
      perPage: query.perPage,
      total,
      totalPages: Math.ceil(total / query.perPage),
    },
  };
  
  return c.json(response);
});

// Get single player with full details
playerRoutes.get('/:id', optionalAuth, async (c) => {
  const id = parseInt(c.req.param('id'), 10);
  const db = getDatabase();
  
  const player = await db.query.players.findFirst({
    where: eq(players.id, id),
  });
  
  if (!player) {
    throw new AppError(404, 'PLAYER_NOT_FOUND', 'Player not found');
  }
  
  // Get team info
  const team = await db.query.teams.findFirst({
    where: eq(teams.id, player.teamId),
  });
  
  // Get risk model
  const risk = await db.query.riskModels.findFirst({
    where: eq(riskModels.playerId, id),
  });
  
  const response: ApiResponse<{
    player: typeof player;
    team: typeof team;
    risk: typeof risk;
  }> = {
    success: true,
    data: {
      player,
      team: team || null,
      risk: risk || null,
    },
  };
  
  return c.json(response);
});

// Get player history
playerRoutes.get('/:id/history', optionalAuth, async (c) => {
  const id = parseInt(c.req.param('id'), 10);
  const db = getDatabase();
  
  const history = await db.select()
    .from(playerHistory)
    .where(eq(playerHistory.playerId, id))
    .orderBy(desc(playerHistory.gw));
  
  const response: ApiResponse<typeof history> = {
    success: true,
    data: history,
  };
  
  return c.json(response);
});

// Get player xG stats
playerRoutes.get('/:id/xg-stats', optionalAuth, async (c) => {
  const id = parseInt(c.req.param('id'), 10);
  const db = getDatabase();
  
  const stats = await db.select()
    .from(xgStats)
    .where(eq(xgStats.playerId, id))
    .orderBy(desc(xgStats.season));
  
  const response: ApiResponse<typeof stats> = {
    success: true,
    data: stats,
  };
  
  return c.json(response);
});

// Get player forecast / expected points
playerRoutes.get('/:id/forecast', optionalAuth, async (c) => {
  const id = parseInt(c.req.param('id'), 10);
  const gwCount = parseInt(c.req.query('gws') || '6', 10);
  
  const db = getDatabase();
  
  const forecast = await db.select()
    .from(expectedPoints)
    .where(eq(expectedPoints.playerId, id))
    .orderBy(asc(expectedPoints.gw))
    .limit(gwCount);
  
  const response: ApiResponse<typeof forecast> = {
    success: true,
    data: forecast,
  };
  
  return c.json(response);
});

// Compare players
playerRoutes.post('/compare', optionalAuth, async (c) => {
  const body = await c.req.json();
  const { playerIds } = z.object({
    playerIds: z.array(z.number()).min(2).max(5),
  }).parse(body);
  
  const db = getDatabase();
  
  const playerData = await db.select({
    id: players.id,
    name: players.webName,
    teamName: teams.shortName,
    position: players.position,
    price: players.price,
    ownership: players.ownership,
    form: players.form,
    totalPoints: players.totalPoints,
    pointsPerGame: players.pointsPerGame,
    minutes: players.minutes,
    goalsScored: players.goalsScored,
    assists: players.assists,
    cleanSheets: players.cleanSheets,
    ictIndex: players.ictIndex,
    influence: players.influence,
    creativity: players.creativity,
    threat: players.threat,
    expectedGoals: players.expectedGoals,
    expectedAssists: players.expectedAssists,
  })
  .from(players)
  .leftJoin(teams, eq(players.teamId, teams.id))
  .where(inArray(players.id, playerIds));
  
  // Get xG stats for comparison
  const xgStatsData = await db.select()
    .from(xgStats)
    .where(inArray(xgStats.playerId, playerIds));
  
  // Get upcoming expected points
  const forecasts = await db.select()
    .from(expectedPoints)
    .where(inArray(expectedPoints.playerId, playerIds))
    .orderBy(asc(expectedPoints.gw))
    .limit(playerIds.length * 6);
  
  const response: ApiResponse<{
    players: typeof playerData;
    xgStats: typeof xgStatsData;
    forecasts: typeof forecasts;
  }> = {
    success: true,
    data: {
      players: playerData,
      xgStats: xgStatsData,
      forecasts,
    },
  };
  
  return c.json(response);
});

// Search players
playerRoutes.get('/search/:query', optionalAuth, async (c) => {
  const searchQuery = c.req.param('query');
  const db = getDatabase();
  
  const results = await db.select({
    id: players.id,
    fplId: players.fplId,
    name: players.webName,
    fullName: players.name,
    teamName: teams.shortName,
    position: players.position,
    price: players.price,
  })
  .from(players)
  .leftJoin(teams, eq(players.teamId, teams.id))
  .where(like(players.webName, `%${searchQuery}%`))
  .limit(20);
  
  const response: ApiResponse<typeof results> = {
    success: true,
    data: results,
  };
  
  return c.json(response);
});
