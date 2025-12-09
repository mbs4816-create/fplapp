import { getDatabase, players, fixtures, matchOdds, xgStats } from '@fplapp/database';
import { eq, and, gte, or } from 'drizzle-orm';
import { calculateExpectedPointsFromOdds } from '../scrapers/odds';

interface PointsPrediction {
  playerId: number;
  gameweek: number;
  expectedPoints: number;
  confidence: number;
  factors: {
    expectedMinutes: number;
    oddsPoints: number;
    xgPoints: number;
    formFactor: number;
    riskAdjustment: number;
  };
}

/**
 * Expected Points Model
 * Combines odds, xG, and minutes to forecast FPL points
 */
export async function runExpectedPointsModel(gameweek: number): Promise<void> {
  console.log(`Running Expected Points model for GW${gameweek}...`);
  
  const db = getDatabase();
  const allPlayers = await db.select().from(players);
  
  const predictions: PointsPrediction[] = [];
  
  for (const player of allPlayers) {
    const prediction = await predictPoints(db, player, gameweek);
    if (prediction) {
      predictions.push(prediction);
    }
  }
  
  // Store predictions
  await storePredictions(db, predictions);
  
  console.log(`Generated ${predictions.length} points predictions`);
}

async function predictPoints(
  db: ReturnType<typeof getDatabase>,
  player: typeof players.$inferSelect,
  gameweek: number
): Promise<PointsPrediction | null> {
  // Get fixture for this player in this GW
  const fixture = await db.select()
    .from(fixtures)
    .where(and(
      eq(fixtures.gameweek, gameweek),
      or(eq(fixtures.homeTeamId, player.teamId), eq(fixtures.awayTeamId, player.teamId))
    ))
    .limit(1);
  
  if (fixture.length === 0) return null;
  const isHome = fixture[0].homeTeamId === player.teamId;
  
  // Get odds for this fixture
  const odds = await db.select()
    .from(matchOdds)
    .where(eq(matchOdds.fixtureId, fixture[0].id))
    .limit(1);
  
  // Get xG for this player
  const xg = await db.select()
    .from(xgStats)
    .where(and(
      eq(xgStats.playerId, player.id),
      eq(xgStats.season, '2024-2025')
    ))
    .limit(1);
  
  // Get expected minutes (simplified)
  const expectedMinutes = player.minutes || 60;
  
  // Calculate odds-implied points
  let oddsPoints = 0;
  if (odds.length > 0) {
    oddsPoints = calculateExpectedPointsFromOdds(
      player.position,
      odds[0],
      isHome,
      xg.length > 0 ? xg[0].expectedGoals : player.expectedGoals
    );
  }
  
  // Calculate xG-based points
  let xgPoints = 0;
  if (xg.length > 0) {
    switch (player.position) {
      case 'GKP':
      case 'DEF':
        xgPoints = xg[0].expectedGoals * 6 + xg[0].expectedAssists * 3;
        break;
      case 'MID':
        xgPoints = xg[0].expectedGoals * 5 + xg[0].expectedAssists * 3;
        break;
      case 'FWD':
        xgPoints = xg[0].expectedGoals * 4 + xg[0].expectedAssists * 3;
        break;
    }
  }
  
  // Form factor - recent points per game
  const formFactor = player.pointsPerGame || 3.5;
  
  // Risk adjustment - based on minutes, status, and news
  let riskAdjustment = 1.0;
  if (player.status !== 'a') riskAdjustment -= 0.2;
  if (expectedMinutes < 60) riskAdjustment -= 0.2;
  
  // Final expected points
  let expectedPoints = (oddsPoints * 0.5 + xgPoints * 0.3 + formFactor * 0.2) * riskAdjustment;
  expectedPoints *= Math.max(0.5, Math.min(1, expectedMinutes / 90));
  
  // Clamp to valid range
  expectedPoints = Math.max(0, Math.round(expectedPoints * 100) / 100);
  
  // Confidence
  const confidence = Math.min(0.95, 0.5 + (expectedMinutes / 180));
  
  return {
    playerId: player.id,
    gameweek,
    expectedPoints,
    confidence,
    factors: {
      expectedMinutes,
      oddsPoints,
      xgPoints,
      formFactor,
      riskAdjustment,
    },
  };
}

async function storePredictions(
  db: ReturnType<typeof getDatabase>,
  predictions: PointsPrediction[]
): Promise<void> {
  // In production, you'd store these in an expected_points table
  // For now, we'll log them
  console.log(`Storing ${predictions.length} predictions...`);
  
  // Top 10 highest expected points
  const top10 = predictions
    .filter(p => p.expectedPoints > 0)
    .sort((a, b) => b.expectedPoints - a.expectedPoints)
    .slice(0, 10);
  
  console.log('Top 10 expected points:');
  for (const p of top10) {
    console.log(`  Player ${p.playerId}: ${p.expectedPoints} pts (confidence: ${p.confidence})`);
  }
}
