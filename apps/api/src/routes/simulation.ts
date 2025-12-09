import { Hono } from 'hono';
import { z } from 'zod';
import { v4 as uuid } from 'uuid';
import { getDatabase, simulationResults, expectedPoints, players, userSquads } from '@fplapp/database';
import { eq, and, gte, lte, inArray } from 'drizzle-orm';
import { requireAuth, requireTier } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';
import type { ApiResponse, SimulationConfig, SimulationOutcome } from '@fplapp/types';

export const simulationRoutes = new Hono();

const simulationConfigSchema = z.object({
  squadId: z.string().optional(),
  squadPlayerIds: z.array(z.number()).length(15).optional(),
  captain: z.number(),
  viceCaptain: z.number(),
  startGw: z.number().min(1).max(38),
  endGw: z.number().min(1).max(38),
  iterations: z.number().min(100).max(100000).default(1000),
  includeChips: z.boolean().default(false),
  includeTransfers: z.boolean().default(false),
  uncertaintyLevel: z.enum(['low', 'medium', 'high']).default('medium'),
});

// Run Monte Carlo simulation
simulationRoutes.post('/season', requireAuth, requireTier('elite'), async (c) => {
  const { userId } = c.get('user');
  const body = await c.req.json();
  const config = simulationConfigSchema.parse(body);
  
  const db = getDatabase();
  
  // Get squad players
  let playerIds: number[];
  
  if (config.squadId) {
    const squad = await db.query.userSquads.findFirst({
      where: eq(userSquads.id, config.squadId),
    });
    
    if (!squad) {
      throw new AppError(404, 'SQUAD_NOT_FOUND', 'Squad not found');
    }
    
    if (squad.userId !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this squad');
    }
    
    playerIds = squad.players.map(p => p.playerId);
  } else if (config.squadPlayerIds) {
    playerIds = config.squadPlayerIds;
  } else {
    throw new AppError(400, 'INVALID_REQUEST', 'Must provide squadId or squadPlayerIds');
  }
  
  // Get expected points for all players in the range
  const xpData = await db.select()
    .from(expectedPoints)
    .where(and(
      inArray(expectedPoints.playerId, playerIds),
      gte(expectedPoints.gw, config.startGw),
      lte(expectedPoints.gw, config.endGw)
    ));
  
  // Get player data
  const playerData = await db.select()
    .from(players)
    .where(inArray(players.id, playerIds));
  
  const playerMap = new Map(playerData.map(p => [p.id, p]));
  
  // Group XP by player and GW
  const xpByPlayerGw = new Map<string, typeof xpData[0]>();
  for (const xp of xpData) {
    xpByPlayerGw.set(`${xp.playerId}-${xp.gw}`, xp);
  }
  
  // Uncertainty multipliers
  const uncertaintyMultiplier = {
    low: 0.15,
    medium: 0.25,
    high: 0.4,
  }[config.uncertaintyLevel];
  
  // Run Monte Carlo simulation
  const iterationResults: number[] = [];
  const weeklyResults: Map<number, number[]> = new Map();
  
  for (let gw = config.startGw; gw <= config.endGw; gw++) {
    weeklyResults.set(gw, []);
  }
  
  for (let i = 0; i < config.iterations; i++) {
    let totalPoints = 0;
    
    for (let gw = config.startGw; gw <= config.endGw; gw++) {
      let gwPoints = 0;
      
      for (const playerId of playerIds) {
        const xp = xpByPlayerGw.get(`${playerId}-${gw}`);
        const baseXp = xp?.xpTotal || 2; // Default 2 points if no XP data
        
        // Add randomness based on uncertainty level
        const variance = baseXp * uncertaintyMultiplier;
        const randomFactor = 1 + (Math.random() - 0.5) * 2 * variance / baseXp;
        let simulatedPoints = Math.max(0, baseXp * randomFactor);
        
        // Simulate minutes probability
        if (xp) {
          const minutesRoll = Math.random();
          if (minutesRoll < xp.pMinutes0) {
            simulatedPoints = 0;
          } else if (minutesRoll < xp.pMinutes0 + xp.pMinutes1to59) {
            simulatedPoints *= 0.5; // Reduced points for <60 mins
          }
        }
        
        // Captain multiplier
        if (playerId === config.captain) {
          simulatedPoints *= 2;
        }
        
        gwPoints += simulatedPoints;
      }
      
      weeklyResults.get(gw)!.push(gwPoints);
      totalPoints += gwPoints;
    }
    
    iterationResults.push(totalPoints);
  }
  
  // Calculate statistics
  iterationResults.sort((a, b) => a - b);
  
  const mean = iterationResults.reduce((a, b) => a + b, 0) / config.iterations;
  const median = iterationResults[Math.floor(config.iterations / 2)];
  const stdDev = Math.sqrt(
    iterationResults.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / config.iterations
  );
  
  const percentile5 = iterationResults[Math.floor(config.iterations * 0.05)];
  const percentile25 = iterationResults[Math.floor(config.iterations * 0.25)];
  const percentile75 = iterationResults[Math.floor(config.iterations * 0.75)];
  const percentile95 = iterationResults[Math.floor(config.iterations * 0.95)];
  
  // Build points distribution (histogram)
  const bucketSize = Math.ceil((iterationResults[iterationResults.length - 1] - iterationResults[0]) / 50);
  const distribution: { points: number; frequency: number }[] = [];
  
  let currentBucket = Math.floor(iterationResults[0] / bucketSize) * bucketSize;
  let count = 0;
  
  for (const points of iterationResults) {
    if (points >= currentBucket + bucketSize) {
      if (count > 0) {
        distribution.push({ points: currentBucket, frequency: count / config.iterations });
      }
      currentBucket = Math.floor(points / bucketSize) * bucketSize;
      count = 1;
    } else {
      count++;
    }
  }
  if (count > 0) {
    distribution.push({ points: currentBucket, frequency: count / config.iterations });
  }
  
  // Calculate weekly breakdown
  const weeklyBreakdown: SimulationOutcome['weeklyBreakdown'] = [];
  
  for (let gw = config.startGw; gw <= config.endGw; gw++) {
    const gwResults = weeklyResults.get(gw)!;
    gwResults.sort((a, b) => a - b);
    
    const gwMean = gwResults.reduce((a, b) => a + b, 0) / config.iterations;
    const gwMedian = gwResults[Math.floor(config.iterations / 2)];
    const gwStdDev = Math.sqrt(
      gwResults.reduce((sum, val) => sum + Math.pow(val - gwMean, 2), 0) / config.iterations
    );
    
    weeklyBreakdown.push({
      gw,
      meanPoints: gwMean,
      medianPoints: gwMedian,
      stdDev: gwStdDev,
      percentile5: gwResults[Math.floor(config.iterations * 0.05)],
      percentile95: gwResults[Math.floor(config.iterations * 0.95)],
    });
  }
  
  // Risk-adjusted score (Sharpe-like ratio)
  const riskAdjustedScore = stdDev > 0 ? (mean - percentile5) / stdDev : mean;
  
  const outcome: SimulationOutcome = {
    meanPoints: mean,
    medianPoints: median,
    stdDev,
    percentile5,
    percentile25,
    percentile75,
    percentile95,
    minPoints: iterationResults[0],
    maxPoints: iterationResults[iterationResults.length - 1],
    riskAdjustedScore,
    pointsDistribution: distribution,
    weeklyBreakdown,
  };
  
  // Save simulation result
  const resultId = uuid();
  await db.insert(simulationResults).values({
    id: resultId,
    userId,
    squadId: config.squadId || null,
    config: {
      iterations: config.iterations,
      startGw: config.startGw,
      endGw: config.endGw,
      includeChips: config.includeChips,
      includeTransfers: config.includeTransfers,
      uncertaintyLevel: config.uncertaintyLevel,
    },
    results: outcome,
  });
  
  const response: ApiResponse<{
    id: string;
    results: SimulationOutcome;
  }> = {
    success: true,
    data: {
      id: resultId,
      results: outcome,
    },
  };
  
  return c.json(response);
});

// Get simulation result
simulationRoutes.get('/:id', requireAuth, async (c) => {
  const { userId } = c.get('user');
  const resultId = c.req.param('id');
  
  const db = getDatabase();
  
  const result = await db.query.simulationResults.findFirst({
    where: eq(simulationResults.id, resultId),
  });
  
  if (!result) {
    throw new AppError(404, 'SIMULATION_NOT_FOUND', 'Simulation result not found');
  }
  
  if (result.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this simulation');
  }
  
  const response: ApiResponse<typeof result> = {
    success: true,
    data: result,
  };
  
  return c.json(response);
});

// Quick single-GW simulation (available to all tiers)
simulationRoutes.post('/quick', requireAuth, async (c) => {
  const body = await c.req.json();
  const { playerIds, captain, gw } = z.object({
    playerIds: z.array(z.number()),
    captain: z.number(),
    gw: z.number().min(1).max(38),
  }).parse(body);
  
  const db = getDatabase();
  
  // Get expected points
  const xpData = await db.select()
    .from(expectedPoints)
    .where(and(
      inArray(expectedPoints.playerId, playerIds),
      eq(expectedPoints.gw, gw)
    ));
  
  const xpMap = new Map(xpData.map(x => [x.playerId, x]));
  
  // Simple calculation without full Monte Carlo
  let totalXp = 0;
  let bestCase = 0;
  let worstCase = 0;
  
  for (const playerId of playerIds) {
    const xp = xpMap.get(playerId);
    const baseXp = xp?.xpTotal || 2;
    
    let multiplier = playerId === captain ? 2 : 1;
    totalXp += baseXp * multiplier;
    
    // Best case: all play 90, perform 30% above expectation
    bestCase += baseXp * multiplier * 1.3;
    
    // Worst case: account for minutes risk
    const pNoPlay = xp?.pMinutes0 || 0.1;
    worstCase += baseXp * multiplier * (1 - pNoPlay) * 0.7;
  }
  
  const response: ApiResponse<{
    expectedPoints: number;
    bestCase: number;
    worstCase: number;
    captain: number;
    gw: number;
  }> = {
    success: true,
    data: {
      expectedPoints: totalXp,
      bestCase,
      worstCase,
      captain,
      gw,
    },
  };
  
  return c.json(response);
});
