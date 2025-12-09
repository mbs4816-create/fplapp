import { Hono } from 'hono';
import { z } from 'zod';
import { v4 as uuid } from 'uuid';
import { getDatabase, userPlans, players, expectedPoints, fixtures, teams } from '@fplapp/database';
import { eq, desc, and, gte, lte, inArray } from 'drizzle-orm';
import { requireAuth, requireTier } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';
import type { ApiResponse, TransferPlan, ChipType } from '@fplapp/types';

export const plannerRoutes = new Hono();

const transferMoveSchema = z.object({
  gw: z.number().min(1).max(38),
  playerOutId: z.number(),
  playerInId: z.number(),
  costChange: z.number(),
  xpChange: z.number(),
  isFreeTransfer: z.boolean(),
});

const chipUsageSchema = z.object({
  gw: z.number().min(1).max(38),
  chip: z.enum(['wildcard', 'freehit', 'benchboost', 'triplecaptain']),
  expectedBoost: z.number(),
});

const createPlanSchema = z.object({
  name: z.string().min(1).max(100),
  startGw: z.number().min(1).max(38),
  endGw: z.number().min(1).max(38),
  moves: z.array(transferMoveSchema),
  chips: z.array(chipUsageSchema),
  projectedPoints: z.number(),
  projectedBank: z.number(),
});

// Get all user plans
plannerRoutes.get('/', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const db = getDatabase();
  
  const plans = await db.select()
    .from(userPlans)
    .where(eq(userPlans.userId, userId))
    .orderBy(desc(userPlans.updatedAt));
  
  const response: ApiResponse<typeof plans> = {
    success: true,
    data: plans,
  };
  
  return c.json(response);
});

// Get specific plan
plannerRoutes.get('/:id', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const planId = c.req.param('id');
  const db = getDatabase();
  
  const plan = await db.query.userPlans.findFirst({
    where: eq(userPlans.id, planId),
  });
  
  if (!plan) {
    throw new AppError(404, 'PLAN_NOT_FOUND', 'Plan not found');
  }
  
  if (plan.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this plan');
  }
  
  const response: ApiResponse<typeof plan> = {
    success: true,
    data: plan,
  };
  
  return c.json(response);
});

// Create new plan
plannerRoutes.post('/', requireAuth, async (c) => {
  const { userId, tier } = c.get('user');
  const body = await c.req.json();
  const data = createPlanSchema.parse(body);
  
  // Check tier limits
  const gwSpan = data.endGw - data.startGw + 1;
  if (tier === 'free' && gwSpan > 4) {
    throw new AppError(403, 'TIER_LIMIT', 'Free tier limited to 4-week plans. Upgrade to Plus for 12-week plans.');
  }
  if (tier === 'plus' && gwSpan > 12) {
    throw new AppError(403, 'TIER_LIMIT', 'Plus tier limited to 12-week plans. Upgrade to Elite for unlimited.');
  }
  
  const db = getDatabase();
  const planId = uuid();
  
  await db.insert(userPlans).values({
    id: planId,
    userId,
    name: data.name,
    startGw: data.startGw,
    endGw: data.endGw,
    planJson: {
      moves: data.moves,
      chips: data.chips,
      projectedPoints: data.projectedPoints,
      projectedBank: data.projectedBank,
    },
  });
  
  const response: ApiResponse<{ id: string }> = {
    success: true,
    data: { id: planId },
  };
  
  return c.json(response, 201);
});

// Update plan
plannerRoutes.put('/:id', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const planId = c.req.param('id');
  const body = await c.req.json();
  const data = createPlanSchema.partial().parse(body);
  
  const db = getDatabase();
  
  const existing = await db.query.userPlans.findFirst({
    where: eq(userPlans.id, planId),
  });
  
  if (!existing) {
    throw new AppError(404, 'PLAN_NOT_FOUND', 'Plan not found');
  }
  
  if (existing.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this plan');
  }
  
  const updateData: Partial<typeof existing> = {
    updatedAt: new Date(),
  };
  
  if (data.name) updateData.name = data.name;
  if (data.startGw) updateData.startGw = data.startGw;
  if (data.endGw) updateData.endGw = data.endGw;
  
  if (data.moves || data.chips || data.projectedPoints !== undefined || data.projectedBank !== undefined) {
    updateData.planJson = {
      moves: data.moves || existing.planJson.moves,
      chips: data.chips || existing.planJson.chips,
      projectedPoints: data.projectedPoints ?? existing.planJson.projectedPoints,
      projectedBank: data.projectedBank ?? existing.planJson.projectedBank,
    };
  }
  
  await db.update(userPlans)
    .set(updateData)
    .where(eq(userPlans.id, planId));
  
  const response: ApiResponse<{ id: string }> = {
    success: true,
    data: { id: planId },
  };
  
  return c.json(response);
});

// Delete plan
plannerRoutes.delete('/:id', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const planId = c.req.param('id');
  
  const db = getDatabase();
  
  const existing = await db.query.userPlans.findFirst({
    where: eq(userPlans.id, planId),
  });
  
  if (!existing) {
    throw new AppError(404, 'PLAN_NOT_FOUND', 'Plan not found');
  }
  
  if (existing.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this plan');
  }
  
  await db.delete(userPlans).where(eq(userPlans.id, planId));
  
  return c.json({ success: true });
});

// Get transfer suggestions
plannerRoutes.post('/suggest', requireAuth, async (c) => {
  const body = await c.req.json();
  const { currentSquad, budget, gw, maxTransfers } = z.object({
    currentSquad: z.array(z.number()),
    budget: z.number(),
    gw: z.number().min(1).max(38),
    maxTransfers: z.number().min(1).max(5).default(2),
  }).parse(body);
  
  const db = getDatabase();
  
  // Get current squad players
  const squadPlayers = await db.select()
    .from(players)
    .where(inArray(players.id, currentSquad));
  
  // Get all expected points for this GW
  const xpData = await db.select()
    .from(expectedPoints)
    .where(eq(expectedPoints.gw, gw));
  
  const xpMap = new Map(xpData.map(x => [x.playerId, x.xpTotal]));
  
  // Find players with higher XP than current squad
  const suggestions: Array<{
    out: typeof squadPlayers[0];
    in: typeof squadPlayers[0];
    xpGain: number;
    costChange: number;
  }> = [];
  
  for (const outPlayer of squadPlayers) {
    const outXp = xpMap.get(outPlayer.id) || 0;
    
    // Find potential replacements
    const replacements = await db.select()
      .from(players)
      .where(and(
        eq(players.position, outPlayer.position),
        lte(players.price, outPlayer.price + budget)
      ))
      .orderBy(desc(players.totalPoints))
      .limit(50);
    
    for (const inPlayer of replacements) {
      if (currentSquad.includes(inPlayer.id)) continue;
      
      const inXp = xpMap.get(inPlayer.id) || 0;
      const xpGain = inXp - outXp;
      
      if (xpGain > 0) {
        suggestions.push({
          out: outPlayer,
          in: inPlayer,
          xpGain,
          costChange: inPlayer.price - outPlayer.price,
        });
      }
    }
  }
  
  // Sort by XP gain and return top suggestions
  suggestions.sort((a, b) => b.xpGain - a.xpGain);
  
  const response: ApiResponse<typeof suggestions> = {
    success: true,
    data: suggestions.slice(0, maxTransfers * 5),
  };
  
  return c.json(response);
});

// Optimize transfers for a GW range
plannerRoutes.post('/optimize', requireAuth, requireTier('plus'), async (c) => {
  const body = await c.req.json();
  const { currentSquad, bank, startGw, endGw, freeTransfers, chips } = z.object({
    currentSquad: z.array(z.object({
      playerId: z.number(),
      purchasePrice: z.number(),
    })),
    bank: z.number(),
    startGw: z.number().min(1).max(38),
    endGw: z.number().min(1).max(38),
    freeTransfers: z.number().min(0).max(5),
    chips: z.object({
      wildcard: z.boolean(),
      freehit: z.boolean(),
      benchboost: z.boolean(),
      triplecaptain: z.boolean(),
    }),
  }).parse(body);
  
  const db = getDatabase();
  
  // Get expected points for the range
  const xpData = await db.select()
    .from(expectedPoints)
    .where(and(
      gte(expectedPoints.gw, startGw),
      lte(expectedPoints.gw, endGw)
    ));
  
  // Group by GW and player
  const xpByGw = new Map<number, Map<number, number>>();
  for (const xp of xpData) {
    if (!xpByGw.has(xp.gw)) {
      xpByGw.set(xp.gw, new Map());
    }
    xpByGw.get(xp.gw)!.set(xp.playerId, xp.xpTotal);
  }
  
  // Get all players
  const allPlayers = await db.select()
    .from(players);
  
  const playerMap = new Map(allPlayers.map(p => [p.id, p]));
  
  // Greedy optimization algorithm
  const optimizedPlan: TransferPlan = {
    moves: [],
    chips: [],
    projectedPoints: 0,
    projectedBank: bank,
  };
  
  let currentBank = bank;
  let currentFT = freeTransfers;
  const squadIds = new Set(currentSquad.map(p => p.playerId));
  const squadPrices = new Map(currentSquad.map(p => [p.playerId, p.purchasePrice]));
  
  for (let gw = startGw; gw <= endGw; gw++) {
    const gwXp = xpByGw.get(gw) || new Map();
    
    // Calculate current squad XP
    let squadXp = 0;
    for (const playerId of squadIds) {
      squadXp += gwXp.get(playerId) || 0;
    }
    
    // Find best transfer if we have free transfers
    if (currentFT > 0) {
      let bestMove: { out: number; in: number; xpGain: number; costChange: number } | null = null;
      
      for (const outId of squadIds) {
        const outPlayer = playerMap.get(outId);
        if (!outPlayer) continue;
        
        const outXp = gwXp.get(outId) || 0;
        const sellPrice = squadPrices.get(outId) || outPlayer.price;
        
        for (const inPlayer of allPlayers) {
          if (squadIds.has(inPlayer.id)) continue;
          if (inPlayer.position !== outPlayer.position) continue;
          if (inPlayer.price > sellPrice + currentBank) continue;
          
          const inXp = gwXp.get(inPlayer.id) || 0;
          const xpGain = inXp - outXp;
          
          if (xpGain > (bestMove?.xpGain || 0)) {
            bestMove = {
              out: outId,
              in: inPlayer.id,
              xpGain,
              costChange: inPlayer.price - sellPrice,
            };
          }
        }
      }
      
      if (bestMove && bestMove.xpGain > 2) {
        optimizedPlan.moves.push({
          gw,
          playerOutId: bestMove.out,
          playerInId: bestMove.in,
          costChange: bestMove.costChange,
          xpChange: bestMove.xpGain,
          isFreeTransfer: true,
        });
        
        squadIds.delete(bestMove.out);
        squadIds.add(bestMove.in);
        squadPrices.set(bestMove.in, playerMap.get(bestMove.in)?.price || 0);
        currentBank -= bestMove.costChange;
        currentFT--;
        squadXp += bestMove.xpGain;
      }
    }
    
    optimizedPlan.projectedPoints += squadXp;
    
    // Accumulate free transfers (max 2)
    currentFT = Math.min(currentFT + 1, 2);
  }
  
  optimizedPlan.projectedBank = currentBank;
  
  const response: ApiResponse<TransferPlan> = {
    success: true,
    data: optimizedPlan,
  };
  
  return c.json(response);
});

// Get chip recommendations
plannerRoutes.get('/chip-suggestions', requireAuth, async (c) => {
  const startGw = parseInt(c.req.query('start') || '1', 10);
  const endGw = parseInt(c.req.query('end') || '38', 10);
  
  const db = getDatabase();
  
  // Get fixture data
  const fixtureData = await db.select()
    .from(fixtures)
    .where(and(
      gte(fixtures.event, startGw),
      lte(fixtures.event, endGw)
    ));
  
  // Get team strengths
  const teamData = await db.select()
    .from(teams);
  
  const teamStrength = new Map(teamData.map(t => [
    t.id,
    {
      attack: (t.strengthAttackHome + t.strengthAttackAway) / 2,
      defence: (t.strengthDefenceHome + t.strengthDefenceAway) / 2,
    },
  ]));
  
  // Analyze each GW for chip potential
  const gwScores: Array<{
    gw: number;
    fixtureQuality: number;
    bbPotential: number;
    tcPotential: number;
    fhPotential: number;
    wcPotential: number;
    reasoning: string[];
  }> = [];
  
  for (let gw = startGw; gw <= endGw; gw++) {
    const gwFixtures = fixtureData.filter(f => f.event === gw);
    
    // Calculate fixture quality score
    let totalQuality = 0;
    const reasoning: string[] = [];
    
    for (const fixture of gwFixtures) {
      const homeStrength = teamStrength.get(fixture.teamH);
      const awayStrength = teamStrength.get(fixture.teamA);
      
      if (homeStrength && awayStrength) {
        // Higher score for mismatches (good attacking teams vs weak defence)
        const homeAttackVsAwayDef = homeStrength.attack - awayStrength.defence;
        const awayAttackVsHomeDef = awayStrength.attack - homeStrength.defence;
        totalQuality += Math.max(homeAttackVsAwayDef, awayAttackVsHomeDef);
      }
    }
    
    const avgQuality = gwFixtures.length > 0 ? totalQuality / gwFixtures.length : 0;
    
    // BB good when bench has good fixtures
    const bbPotential = avgQuality * 0.8;
    
    // TC good when top captaincy options have great fixtures
    const tcPotential = avgQuality * 1.2;
    
    // FH good for blank/double GWs or fixture swings
    const fhPotential = gwFixtures.length < 10 ? 80 : gwFixtures.length > 10 ? 70 : 30;
    
    // WC good before fixture swings
    const wcPotential = gw % 10 === 0 ? 60 : 30;
    
    if (avgQuality > 50) {
      reasoning.push(`High fixture quality (${avgQuality.toFixed(1)})`);
    }
    if (gwFixtures.length > 10) {
      reasoning.push(`Double gameweek with ${gwFixtures.length} fixtures`);
    }
    if (gwFixtures.length < 10) {
      reasoning.push(`Blank gameweek with only ${gwFixtures.length} fixtures`);
    }
    
    gwScores.push({
      gw,
      fixtureQuality: avgQuality,
      bbPotential,
      tcPotential,
      fhPotential,
      wcPotential,
      reasoning,
    });
  }
  
  // Sort by each chip's potential
  const bbBest = [...gwScores].sort((a, b) => b.bbPotential - a.bbPotential).slice(0, 3);
  const tcBest = [...gwScores].sort((a, b) => b.tcPotential - a.tcPotential).slice(0, 3);
  const fhBest = [...gwScores].sort((a, b) => b.fhPotential - a.fhPotential).slice(0, 3);
  const wcBest = [...gwScores].sort((a, b) => b.wcPotential - a.wcPotential).slice(0, 3);
  
  const response: ApiResponse<{
    allGws: typeof gwScores;
    recommendations: {
      benchBoost: typeof bbBest;
      tripleCaptain: typeof tcBest;
      freeHit: typeof fhBest;
      wildcard: typeof wcBest;
    };
  }> = {
    success: true,
    data: {
      allGws: gwScores,
      recommendations: {
        benchBoost: bbBest,
        tripleCaptain: tcBest,
        freeHit: fhBest,
        wildcard: wcBest,
      },
    },
  };
  
  return c.json(response);
});
