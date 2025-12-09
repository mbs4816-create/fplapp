import { Hono } from 'hono';
import { z } from 'zod';
import { getDatabase, templateSnapshots, players, teams } from '@fplapp/database';
import { eq, and, desc, inArray, sql } from 'drizzle-orm';
import { optionalAuth, requireAuth, requireTier } from '../middleware/auth';
import type { ApiResponse, RankBracket } from '@fplapp/types';

export const templateRoutes = new Hono();

// Get top 10k template
templateRoutes.get('/top10k', optionalAuth, async (c) => {
  const gw = parseInt(c.req.query('gw') || '0', 10);
  const db = getDatabase();
  
  // Get latest template snapshot
  let whereClause = eq(templateSnapshots.rankBracket, 'top10k');
  if (gw > 0) {
    whereClause = and(whereClause, eq(templateSnapshots.gw, gw)) as any;
  }
  
  const snapshots = await db.select()
    .from(templateSnapshots)
    .where(whereClause)
    .orderBy(desc(templateSnapshots.ownership))
    .limit(100);
  
  // Get player details
  const playerIds = snapshots.map(s => s.playerId);
  const playerData = await db.select()
    .from(players)
    .where(inArray(players.id, playerIds));
  
  const playerMap = new Map(playerData.map(p => [p.id, p]));
  
  // Get team names
  const teamData = await db.select({
    id: teams.id,
    shortName: teams.shortName,
  }).from(teams);
  
  const teamMap = new Map(teamData.map(t => [t.id, t.shortName]));
  
  const templatePlayers = snapshots.map(s => {
    const player = playerMap.get(s.playerId);
    return {
      ...s,
      playerName: player?.webName || 'Unknown',
      position: player?.position || 'UNK',
      teamId: player?.teamId,
      teamName: player?.teamId ? teamMap.get(player.teamId) : 'UNK',
      price: player?.price || 0,
      totalPoints: player?.totalPoints || 0,
    };
  });
  
  // Group by position
  const byPosition = {
    GKP: templatePlayers.filter(p => p.position === 'GKP').slice(0, 5),
    DEF: templatePlayers.filter(p => p.position === 'DEF').slice(0, 10),
    MID: templatePlayers.filter(p => p.position === 'MID').slice(0, 10),
    FWD: templatePlayers.filter(p => p.position === 'FWD').slice(0, 5),
  };
  
  const response: ApiResponse<{
    all: typeof templatePlayers;
    byPosition: typeof byPosition;
    templateXI: typeof templatePlayers;
  }> = {
    success: true,
    data: {
      all: templatePlayers,
      byPosition,
      templateXI: templatePlayers.slice(0, 15), // Top 15 most owned
    },
  };
  
  return c.json(response);
});

// Get template by rank bracket
templateRoutes.get('/:bracket', optionalAuth, async (c) => {
  const bracket = c.req.param('bracket') as RankBracket;
  const gw = parseInt(c.req.query('gw') || '0', 10);
  
  if (!['top100', 'top1k', 'top10k', 'top100k', 'overall'].includes(bracket)) {
    return c.json({ success: false, error: { code: 'INVALID_BRACKET', message: 'Invalid rank bracket' } }, 400);
  }
  
  const db = getDatabase();
  
  let whereClause = eq(templateSnapshots.rankBracket, bracket);
  if (gw > 0) {
    whereClause = and(whereClause, eq(templateSnapshots.gw, gw)) as any;
  }
  
  const snapshots = await db.select()
    .from(templateSnapshots)
    .where(whereClause)
    .orderBy(desc(templateSnapshots.ownership))
    .limit(100);
  
  const playerIds = snapshots.map(s => s.playerId);
  const playerData = await db.select()
    .from(players)
    .where(inArray(players.id, playerIds));
  
  const playerMap = new Map(playerData.map(p => [p.id, p]));
  
  const templatePlayers = snapshots.map(s => ({
    ...s,
    player: playerMap.get(s.playerId),
  }));
  
  const response: ApiResponse<typeof templatePlayers> = {
    success: true,
    data: templatePlayers,
  };
  
  return c.json(response);
});

// Compare user squad to template
templateRoutes.post('/comparison', requireAuth, async (c) => {
  const body = await c.req.json();
  const { squadPlayerIds, bracket = 'top10k' } = z.object({
    squadPlayerIds: z.array(z.number()),
    bracket: z.enum(['top100', 'top1k', 'top10k', 'top100k', 'overall']).default('top10k'),
  }).parse(body);
  
  const db = getDatabase();
  
  // Get template ownership
  const snapshots = await db.select()
    .from(templateSnapshots)
    .where(eq(templateSnapshots.rankBracket, bracket as RankBracket))
    .orderBy(desc(templateSnapshots.ownership));
  
  const ownershipMap = new Map(snapshots.map(s => [s.playerId, s]));
  
  // Get player data
  const allPlayerIds = [...new Set([...squadPlayerIds, ...snapshots.map(s => s.playerId)])];
  const playerData = await db.select()
    .from(players)
    .where(inArray(players.id, allPlayerIds));
  
  const playerMap = new Map(playerData.map(p => [p.id, p]));
  
  // Analyze squad
  const squadAnalysis = squadPlayerIds.map(id => {
    const player = playerMap.get(id);
    const templateData = ownershipMap.get(id);
    
    return {
      playerId: id,
      playerName: player?.webName || 'Unknown',
      position: player?.position,
      ownership: templateData?.ownership || 0,
      captaincyRate: templateData?.captaincyRate || 0,
      effectiveOwnership: templateData?.effectiveOwnership || 0,
      inTemplate: (templateData?.ownership || 0) > 10,
      isDifferential: (templateData?.ownership || 0) < 5,
    };
  });
  
  // Find template players not in squad
  const squadIdSet = new Set(squadPlayerIds);
  const missingFromTemplate = snapshots
    .filter(s => s.ownership > 20 && !squadIdSet.has(s.playerId))
    .map(s => ({
      playerId: s.playerId,
      playerName: playerMap.get(s.playerId)?.webName || 'Unknown',
      position: playerMap.get(s.playerId)?.position,
      ownership: s.ownership,
      captaincyRate: s.captaincyRate,
    }))
    .slice(0, 10);
  
  // Calculate template alignment score
  const totalOwnership = squadAnalysis.reduce((sum, p) => sum + p.ownership, 0);
  const avgOwnership = totalOwnership / squadAnalysis.length;
  const templateAlignment = Math.min(100, avgOwnership * 2);
  
  // Find differentials
  const differentials = squadAnalysis
    .filter(p => p.isDifferential)
    .sort((a, b) => a.ownership - b.ownership);
  
  const response: ApiResponse<{
    squadAnalysis: typeof squadAnalysis;
    missingFromTemplate: typeof missingFromTemplate;
    differentials: typeof differentials;
    templateAlignment: number;
    avgOwnership: number;
  }> = {
    success: true,
    data: {
      squadAnalysis,
      missingFromTemplate,
      differentials,
      templateAlignment,
      avgOwnership,
    },
  };
  
  return c.json(response);
});

// Get captaincy rates
templateRoutes.get('/captaincy/:gw', optionalAuth, async (c) => {
  const gw = parseInt(c.req.param('gw'), 10);
  const bracket = (c.req.query('bracket') || 'top10k') as RankBracket;
  
  const db = getDatabase();
  
  const snapshots = await db.select()
    .from(templateSnapshots)
    .where(and(
      eq(templateSnapshots.rankBracket, bracket),
      eq(templateSnapshots.gw, gw)
    ))
    .orderBy(desc(templateSnapshots.captaincyRate))
    .limit(20);
  
  const playerIds = snapshots.map(s => s.playerId);
  const playerData = await db.select()
    .from(players)
    .where(inArray(players.id, playerIds));
  
  const playerMap = new Map(playerData.map(p => [p.id, p]));
  
  const captaincyData = snapshots.map(s => ({
    playerId: s.playerId,
    playerName: playerMap.get(s.playerId)?.webName || 'Unknown',
    teamId: playerMap.get(s.playerId)?.teamId,
    captaincyRate: s.captaincyRate,
    effectiveOwnership: s.effectiveOwnership,
    ownership: s.ownership,
  }));
  
  const response: ApiResponse<typeof captaincyData> = {
    success: true,
    data: captaincyData,
  };
  
  return c.json(response);
});

// Get ownership trends
templateRoutes.get('/trends/:playerId', requireAuth, requireTier('plus'), async (c) => {
  const playerId = parseInt(c.req.param('playerId'), 10);
  const bracket = (c.req.query('bracket') || 'top10k') as RankBracket;
  
  const db = getDatabase();
  
  const snapshots = await db.select()
    .from(templateSnapshots)
    .where(and(
      eq(templateSnapshots.playerId, playerId),
      eq(templateSnapshots.rankBracket, bracket)
    ))
    .orderBy(templateSnapshots.gw);
  
  const response: ApiResponse<typeof snapshots> = {
    success: true,
    data: snapshots,
  };
  
  return c.json(response);
});
