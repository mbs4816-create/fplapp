import { Hono } from 'hono';
import { z } from 'zod';
import { v4 as uuid } from 'uuid';
import { getDatabase, users, userSquads, userPlans, simulationResults } from '@fplapp/database';
import { eq, desc } from 'drizzle-orm';
import { requireAuth, requireTier } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';
import type { ApiResponse, Formation, Position } from '@fplapp/types';

export const userRoutes = new Hono();

const squadPlayerSchema = z.object({
  playerId: z.number(),
  position: z.enum(['GKP', 'DEF', 'MID', 'FWD']),
  isBenched: z.boolean(),
  benchOrder: z.number().nullable(),
  purchasePrice: z.number(),
});

const createSquadSchema = z.object({
  name: z.string().min(1).max(100),
  gw: z.number().min(1).max(38),
  formation: z.enum(['343', '352', '433', '442', '451', '532', '541', '523']),
  captain: z.number(),
  viceCaptain: z.number(),
  bank: z.number().min(0),
  freeTransfers: z.number().min(0).max(5),
  players: z.array(squadPlayerSchema).length(15),
});

// Get user's squads
userRoutes.get('/squads', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const db = getDatabase();
  
  const squads = await db.select()
    .from(userSquads)
    .where(eq(userSquads.userId, userId))
    .orderBy(desc(userSquads.updatedAt));
  
  const response: ApiResponse<typeof squads> = {
    success: true,
    data: squads,
  };
  
  return c.json(response);
});

// Get specific squad
userRoutes.get('/squads/:id', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const squadId = c.req.param('id');
  const db = getDatabase();
  
  const squad = await db.query.userSquads.findFirst({
    where: eq(userSquads.id, squadId),
  });
  
  if (!squad) {
    throw new AppError(404, 'SQUAD_NOT_FOUND', 'Squad not found');
  }
  
  if (squad.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this squad');
  }
  
  const response: ApiResponse<typeof squad> = {
    success: true,
    data: squad,
  };
  
  return c.json(response);
});

// Create new squad
userRoutes.post('/squads', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const body = await c.req.json();
  const data = createSquadSchema.parse(body);
  
  // Validate squad
  validateSquad(data.players, data.formation, data.captain, data.viceCaptain);
  
  const db = getDatabase();
  const squadId = uuid();
  
  await db.insert(userSquads).values({
    id: squadId,
    userId,
    name: data.name,
    gw: data.gw,
    formation: data.formation,
    captain: data.captain,
    viceCaptain: data.viceCaptain,
    bank: data.bank,
    freeTransfers: data.freeTransfers,
    players: data.players,
  });
  
  const response: ApiResponse<{ id: string }> = {
    success: true,
    data: { id: squadId },
  };
  
  return c.json(response, 201);
});

// Update squad
userRoutes.put('/squads/:id', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const squadId = c.req.param('id');
  const body = await c.req.json();
  const data = createSquadSchema.partial().parse(body);
  
  const db = getDatabase();
  
  const existing = await db.query.userSquads.findFirst({
    where: eq(userSquads.id, squadId),
  });
  
  if (!existing) {
    throw new AppError(404, 'SQUAD_NOT_FOUND', 'Squad not found');
  }
  
  if (existing.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this squad');
  }
  
  if (data.players && data.formation) {
    validateSquad(
      data.players,
      data.formation,
      data.captain || existing.captain,
      data.viceCaptain || existing.viceCaptain
    );
  }
  
  await db.update(userSquads)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(userSquads.id, squadId));
  
  const response: ApiResponse<{ id: string }> = {
    success: true,
    data: { id: squadId },
  };
  
  return c.json(response);
});

// Delete squad
userRoutes.delete('/squads/:id', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const squadId = c.req.param('id');
  
  const db = getDatabase();
  
  const existing = await db.query.userSquads.findFirst({
    where: eq(userSquads.id, squadId),
  });
  
  if (!existing) {
    throw new AppError(404, 'SQUAD_NOT_FOUND', 'Squad not found');
  }
  
  if (existing.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this squad');
  }
  
  await db.delete(userSquads).where(eq(userSquads.id, squadId));
  
  return c.json({ success: true });
});

// Get user's simulation history
userRoutes.get('/simulations', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const db = getDatabase();
  
  const simulations = await db.select()
    .from(simulationResults)
    .where(eq(simulationResults.userId, userId))
    .orderBy(desc(simulationResults.createdAt))
    .limit(20);
  
  const response: ApiResponse<typeof simulations> = {
    success: true,
    data: simulations,
  };
  
  return c.json(response);
});

// Helper function to validate squad
function validateSquad(
  players: z.infer<typeof squadPlayerSchema>[],
  formation: Formation,
  captain: number,
  viceCaptain: number
) {
  // Check total players
  if (players.length !== 15) {
    throw new AppError(400, 'INVALID_SQUAD', 'Squad must have exactly 15 players');
  }
  
  // Check captain/vice captain are in squad
  const playerIds = new Set(players.map(p => p.playerId));
  if (!playerIds.has(captain)) {
    throw new AppError(400, 'INVALID_CAPTAIN', 'Captain must be in the squad');
  }
  if (!playerIds.has(viceCaptain)) {
    throw new AppError(400, 'INVALID_VICE_CAPTAIN', 'Vice captain must be in the squad');
  }
  
  // Count by position
  const positionCounts: Record<Position, number> = {
    GKP: 0,
    DEF: 0,
    MID: 0,
    FWD: 0,
  };
  
  for (const player of players) {
    positionCounts[player.position]++;
  }
  
  // Validate position counts (2 GK, 5 DEF, 5 MID, 3 FWD)
  if (positionCounts.GKP !== 2) {
    throw new AppError(400, 'INVALID_SQUAD', 'Squad must have exactly 2 goalkeepers');
  }
  if (positionCounts.DEF !== 5) {
    throw new AppError(400, 'INVALID_SQUAD', 'Squad must have exactly 5 defenders');
  }
  if (positionCounts.MID !== 5) {
    throw new AppError(400, 'INVALID_SQUAD', 'Squad must have exactly 5 midfielders');
  }
  if (positionCounts.FWD !== 3) {
    throw new AppError(400, 'INVALID_SQUAD', 'Squad must have exactly 3 forwards');
  }
  
  // Validate formation matches starting XI
  const startingXI = players.filter(p => !p.isBenched);
  if (startingXI.length !== 11) {
    throw new AppError(400, 'INVALID_SQUAD', 'Must have exactly 11 starting players');
  }
  
  const startingCounts: Record<Position, number> = {
    GKP: 0,
    DEF: 0,
    MID: 0,
    FWD: 0,
  };
  
  for (const player of startingXI) {
    startingCounts[player.position]++;
  }
  
  // Parse formation (e.g., '433' -> 4 DEF, 3 MID, 3 FWD)
  const [def, mid, fwd] = formation.split('').map(Number);
  
  if (startingCounts.GKP !== 1) {
    throw new AppError(400, 'INVALID_FORMATION', 'Must have exactly 1 starting goalkeeper');
  }
  if (startingCounts.DEF !== def) {
    throw new AppError(400, 'INVALID_FORMATION', `Formation ${formation} requires ${def} defenders`);
  }
  if (startingCounts.MID !== mid) {
    throw new AppError(400, 'INVALID_FORMATION', `Formation ${formation} requires ${mid} midfielders`);
  }
  if (startingCounts.FWD !== fwd) {
    throw new AppError(400, 'INVALID_FORMATION', `Formation ${formation} requires ${fwd} forwards`);
  }
  
  // Validate bench order
  const benchPlayers = players.filter(p => p.isBenched);
  const benchOrders = benchPlayers.map(p => p.benchOrder).filter(o => o !== null);
  
  if (benchOrders.length !== 4) {
    throw new AppError(400, 'INVALID_BENCH', 'All 4 bench players must have a bench order');
  }
  
  const uniqueOrders = new Set(benchOrders);
  if (uniqueOrders.size !== 4) {
    throw new AppError(400, 'INVALID_BENCH', 'Bench orders must be unique');
  }
}
