import { getDatabase, players, playerHistory, fixtures, newsItems } from '@fplapp/database';
import { eq, and, desc, gte, lte } from 'drizzle-orm';

interface MinutesPrediction {
  playerId: number;
  gameweek: number;
  expectedMinutes: number;
  confidence: number;
  factors: {
    baseMinutes: number;
    formFactor: number;
    rotationRisk: number;
    injuryRisk: number;
    competitionFactor: number;
    newsImpact: number;
  };
}

/**
 * Expected Minutes Model
 * 
 * This model predicts how many minutes a player is likely to play
 * based on historical data, rotation patterns, and news.
 */
export async function runExpectedMinutesModel(gameweek: number): Promise<void> {
  console.log(`Running Expected Minutes model for GW${gameweek}...`);
  
  const db = getDatabase();
  const allPlayers = await db.select().from(players);
  
  const predictions: MinutesPrediction[] = [];
  
  for (const player of allPlayers) {
    const prediction = await predictMinutes(db, player, gameweek);
    if (prediction) {
      predictions.push(prediction);
    }
  }
  
  // Store predictions
  await storePredictions(db, predictions);
  
  console.log(`Generated ${predictions.length} minutes predictions`);
}

async function predictMinutes(
  db: ReturnType<typeof getDatabase>,
  player: typeof players.$inferSelect,
  gameweek: number
): Promise<MinutesPrediction | null> {
  // Get player's recent history
  const history = await db.select()
    .from(playerHistory)
    .where(eq(playerHistory.playerId, player.fplId))
    .orderBy(desc(playerHistory.gameweek))
    .limit(10);
  
  if (history.length === 0) {
    // New player or no history - use default based on status
    return {
      playerId: player.id,
      gameweek,
      expectedMinutes: player.status === 'a' ? 70 : 0,
      confidence: 0.3,
      factors: {
        baseMinutes: 70,
        formFactor: 1,
        rotationRisk: 0,
        injuryRisk: player.status === 'a' ? 0 : 1,
        competitionFactor: 1,
        newsImpact: 0,
      },
    };
  }
  
  // Calculate base minutes (average of recent games)
  const baseMinutes = history.reduce((sum, h) => sum + h.minutes, 0) / history.length;
  
  // Form factor - recent vs older performance
  const recentMinutes = history.slice(0, 3).reduce((sum, h) => sum + h.minutes, 0) / Math.min(3, history.length);
  const olderMinutes = history.slice(3).reduce((sum, h) => sum + h.minutes, 0) / Math.max(1, history.length - 3);
  const formFactor = olderMinutes > 0 ? recentMinutes / olderMinutes : 1;
  
  // Rotation risk - variance in minutes played
  const minutesVariance = calculateVariance(history.map(h => h.minutes));
  const rotationRisk = Math.min(1, minutesVariance / 900); // Normalize to 0-1
  
  // Injury risk from FPL status
  let injuryRisk = 0;
  switch (player.status) {
    case 'a': injuryRisk = 0; break;
    case 'd': injuryRisk = 0.5; break; // Doubtful
    case 'i': injuryRisk = 0.9; break; // Injured
    case 's': injuryRisk = 1; break; // Suspended
    case 'u': injuryRisk = 0.7; break; // Unavailable
    default: injuryRisk = 0.3;
  }
  
  // Use chance of playing if available
  if (player.chanceOfPlayingNextRound !== null) {
    injuryRisk = 1 - (player.chanceOfPlayingNextRound / 100);
  }
  
  // Competition factor - check for upcoming cups/european games
  // This would require fixture data for other competitions
  const competitionFactor = 1.0; // Simplified - would check for congestion
  
  // News impact - check recent news for this player
  const newsImpact = await calculateNewsImpact(db, player.id);
  
  // Calculate expected minutes
  let expectedMinutes = baseMinutes;
  
  // Apply factors
  expectedMinutes *= Math.max(0.5, Math.min(1.5, formFactor)); // Form adjustment
  expectedMinutes *= (1 - rotationRisk * 0.3); // Rotation risk
  expectedMinutes *= (1 - injuryRisk); // Injury risk
  expectedMinutes *= competitionFactor; // Competition factor
  expectedMinutes += newsImpact * 10; // News adjustment
  
  // Clamp to valid range
  expectedMinutes = Math.max(0, Math.min(90, expectedMinutes));
  
  // Calculate confidence based on data quality
  const dataPoints = history.length;
  const recency = history[0] ? (gameweek - history[0].gameweek) : 10;
  const confidence = Math.min(0.95, 
    (dataPoints / 10) * 0.4 + // Data volume
    (1 - recency / 10) * 0.3 + // Recency
    (1 - minutesVariance / 2000) * 0.3 // Consistency
  );
  
  return {
    playerId: player.id,
    gameweek,
    expectedMinutes: Math.round(expectedMinutes * 10) / 10,
    confidence: Math.round(confidence * 100) / 100,
    factors: {
      baseMinutes: Math.round(baseMinutes),
      formFactor: Math.round(formFactor * 100) / 100,
      rotationRisk: Math.round(rotationRisk * 100) / 100,
      injuryRisk: Math.round(injuryRisk * 100) / 100,
      competitionFactor,
      newsImpact: Math.round(newsImpact * 100) / 100,
    },
  };
}

async function calculateNewsImpact(
  db: ReturnType<typeof getDatabase>,
  playerId: number
): Promise<number> {
  // Get recent news for this player
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  
  const news = await db.select()
    .from(newsItems)
    .where(gte(newsItems.publishedAt, oneWeekAgo))
    .limit(50);
  
  let impact = 0;
  let count = 0;
  
  for (const item of news) {
    const affectedPlayers = item.playersAffected as number[];
    if (affectedPlayers.includes(playerId)) {
      // Weight by reliability and recency
      const daysSincePublished = (Date.now() - item.publishedAt.getTime()) / (1000 * 60 * 60 * 24);
      const recencyWeight = Math.exp(-daysSincePublished / 3); // Decay over 3 days
      
      let sentimentScore = 0;
      switch (item.sentiment) {
        case 'positive': sentimentScore = 1; break;
        case 'negative': sentimentScore = -1; break;
        default: sentimentScore = 0;
      }
      
      // Category-specific impact
      let categoryMultiplier = 1;
      switch (item.category) {
        case 'injury': categoryMultiplier = 2; break;
        case 'suspension': categoryMultiplier = 2; break;
        case 'lineup': categoryMultiplier = 1.5; break;
        case 'transfer': categoryMultiplier = 1; break;
        default: categoryMultiplier = 0.5;
      }
      
      impact += sentimentScore * recencyWeight * item.reliability * categoryMultiplier;
      count++;
    }
  }
  
  // Normalize impact to -1 to 1 range
  return count > 0 ? Math.max(-1, Math.min(1, impact / count)) : 0;
}

function calculateVariance(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
}

async function storePredictions(
  db: ReturnType<typeof getDatabase>,
  predictions: MinutesPrediction[]
): Promise<void> {
  // In production, you'd store these in an expected_minutes table
  // For now, we'll log them
  console.log(`Storing ${predictions.length} predictions...`);
  
  // Top 10 highest expected minutes
  const top10 = predictions
    .filter(p => p.expectedMinutes > 0)
    .sort((a, b) => b.expectedMinutes - a.expectedMinutes)
    .slice(0, 10);
  
  console.log('Top 10 expected minutes:');
  for (const p of top10) {
    console.log(`  Player ${p.playerId}: ${p.expectedMinutes} mins (confidence: ${p.confidence})`);
  }
}

/**
 * Get expected minutes for a specific player
 */
export async function getExpectedMinutes(playerId: number, gameweek: number): Promise<number> {
  const db = getDatabase();
  const player = await db.select().from(players).where(eq(players.id, playerId)).limit(1);
  
  if (player.length === 0) return 0;
  
  const prediction = await predictMinutes(db, player[0], gameweek);
  return prediction?.expectedMinutes || 0;
}

/**
 * Get expected minutes for all players
 */
export async function getAllExpectedMinutes(gameweek: number): Promise<Map<number, number>> {
  const db = getDatabase();
  const allPlayers = await db.select().from(players);
  
  const result = new Map<number, number>();
  
  for (const player of allPlayers) {
    const prediction = await predictMinutes(db, player, gameweek);
    if (prediction) {
      result.set(player.id, prediction.expectedMinutes);
    }
  }
  
  return result;
}
