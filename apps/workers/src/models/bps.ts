import { getDatabase, players, playerHistory, fixtures, matchOdds } from '@fplapp/database';
import { eq, and, desc, gte } from 'drizzle-orm';

interface BPSPrediction {
  playerId: number;
  gameweek: number;
  expectedBPS: number;
  expectedBonus: number;
  bonusProbabilities: {
    threePoints: number;
    twoPoints: number;
    onePoint: number;
    zeroPoints: number;
  };
  confidence: number;
  factors: {
    historicalBPS: number;
    positionMultiplier: number;
    fixtureRating: number;
    formFactor: number;
    teamStrength: number;
  };
}

// BPS scoring weights by action type
const BPS_WEIGHTS = {
  // Positive actions
  playingUpTo60: 3,
  playing60Plus: 6,
  goal_GKP: 12,
  goal_DEF: 12,
  goal_MID: 18,
  goal_FWD: 24,
  assist: 9,
  cleanSheet_GKP: 12,
  cleanSheet_DEF: 12,
  cleanSheet_MID: 0,
  cleanSheet_FWD: 0,
  save_3: 2, // Per 3 saves
  openPlayCross: 1,
  keyPass: 1,
  successfulTackle: 2,
  successfulDribble: 1,
  clearance: 1,
  shotOnTarget: 2,
  bigChanceCreated: 3,
  passCompletion70: 2,
  passCompletion80: 4,
  passCompletion90: 6,
  winningGoal: 3,
  // Negative actions
  penaltyMiss: -6,
  yellowCard: -3,
  redCard: -9,
  ownGoal: -6,
  goalsConceded_2: -2, // Per 2 conceded (GKP/DEF)
  bigChanceMissed: -3,
  errorLeadingToGoal: -3,
  foul: -1,
  beingDispossessed: -1,
  offside: -1,
};

/**
 * BPS (Bonus Points System) Prediction Model
 * Predicts expected BPS score and likely bonus points for each player
 */
export async function runBPSModel(gameweek: number): Promise<void> {
  console.log(`Running BPS model for GW${gameweek}...`);
  
  const db = getDatabase();
  const allPlayers = await db.select().from(players);
  
  const predictions: BPSPrediction[] = [];
  
  for (const player of allPlayers) {
    const prediction = await predictBPS(db, player, gameweek);
    if (prediction) {
      predictions.push(prediction);
    }
  }
  
  // Group by fixture and calculate bonus probabilities
  await calculateBonusProbabilities(predictions);
  
  // Store predictions
  await storePredictions(db, predictions);
  
  console.log(`Generated ${predictions.length} BPS predictions`);
}

async function predictBPS(
  db: ReturnType<typeof getDatabase>,
  player: typeof players.$inferSelect,
  gameweek: number
): Promise<BPSPrediction | null> {
  // Get player's recent BPS history
  const history = await db.select()
    .from(playerHistory)
    .where(eq(playerHistory.playerId, player.fplId))
    .orderBy(desc(playerHistory.gameweek))
    .limit(10);
  
  if (history.length === 0) {
    // New player - use position-based defaults
    const defaultBPS = getDefaultBPS(player.position);
    return {
      playerId: player.id,
      gameweek,
      expectedBPS: defaultBPS,
      expectedBonus: 0.5,
      bonusProbabilities: {
        threePoints: 0.1,
        twoPoints: 0.1,
        onePoint: 0.1,
        zeroPoints: 0.7,
      },
      confidence: 0.3,
      factors: {
        historicalBPS: defaultBPS,
        positionMultiplier: 1,
        fixtureRating: 3,
        formFactor: 1,
        teamStrength: 3,
      },
    };
  }
  
  // Calculate historical BPS average
  const historicalBPS = history.reduce((sum, h) => sum + (h.bps || 0), 0) / history.length;
  
  // Recent form (last 3 vs older)
  const recentBPS = history.slice(0, 3).reduce((sum, h) => sum + (h.bps || 0), 0) / Math.min(3, history.length);
  const olderBPS = history.slice(3).length > 0 
    ? history.slice(3).reduce((sum, h) => sum + (h.bps || 0), 0) / history.slice(3).length
    : historicalBPS;
  const formFactor = olderBPS > 0 ? recentBPS / olderBPS : 1;
  
  // Position multiplier (some positions naturally score higher BPS)
  const positionMultiplier = getPositionMultiplier(player.position);
  
  // Get fixture for this GW
  const fixture = await db.select()
    .from(fixtures)
    .where(eq(fixtures.gameweek, gameweek))
    .limit(20);
  
  const playerFixture = fixture.find(f => 
    f.homeTeamId === player.teamId || f.awayTeamId === player.teamId
  );
  
  let fixtureRating = 3; // Default neutral
  let teamStrength = 3;
  
  if (playerFixture) {
    const isHome = playerFixture.homeTeamId === player.teamId;
    fixtureRating = isHome ? playerFixture.awayTeamDifficulty : playerFixture.homeTeamDifficulty;
    
    // Get odds-implied strength if available
    const odds = await db.select()
      .from(matchOdds)
      .where(eq(matchOdds.fixtureId, playerFixture.id))
      .limit(1);
    
    if (odds.length > 0) {
      const winProb = isHome ? odds[0].homeWinProb : odds[0].awayWinProb;
      teamStrength = 1 + (winProb || 0.33) * 4; // Scale 1-5
    }
  }
  
  // Calculate expected BPS
  let expectedBPS = historicalBPS;
  
  // Apply adjustments
  expectedBPS *= Math.max(0.7, Math.min(1.3, formFactor)); // Form adjustment
  expectedBPS *= positionMultiplier; // Position adjustment
  expectedBPS *= (6 - fixtureRating) / 3; // Easier fixture = higher BPS
  expectedBPS *= teamStrength / 3; // Stronger team = higher BPS
  
  // Minutes adjustment
  const expectedMinutes = player.status === 'a' ? 80 : 0;
  expectedBPS *= expectedMinutes / 90;
  
  // Clamp to reasonable range
  expectedBPS = Math.max(0, Math.min(100, expectedBPS));
  
  // Calculate confidence
  const dataPoints = history.length;
  const consistency = 1 - (calculateVariance(history.map(h => h.bps || 0)) / 400);
  const confidence = Math.min(0.95, dataPoints * 0.08 + consistency * 0.3);
  
  return {
    playerId: player.id,
    gameweek,
    expectedBPS: Math.round(expectedBPS * 10) / 10,
    expectedBonus: 0, // Will be calculated later
    bonusProbabilities: {
      threePoints: 0,
      twoPoints: 0,
      onePoint: 0,
      zeroPoints: 1,
    },
    confidence: Math.round(confidence * 100) / 100,
    factors: {
      historicalBPS: Math.round(historicalBPS * 10) / 10,
      positionMultiplier,
      fixtureRating,
      formFactor: Math.round(formFactor * 100) / 100,
      teamStrength: Math.round(teamStrength * 10) / 10,
    },
  };
}

/**
 * Calculate bonus point probabilities based on BPS rankings within each fixture
 */
async function calculateBonusProbabilities(predictions: BPSPrediction[]): Promise<void> {
  const db = getDatabase();
  
  // Group players by fixture (team)
  // For simplicity, we'll group by team pairs
  const playersByTeam = new Map<number, BPSPrediction[]>();
  
  for (const pred of predictions) {
    const player = await db.select({ teamId: players.teamId })
      .from(players)
      .where(eq(players.id, pred.playerId))
      .limit(1);
    
    if (player.length > 0) {
      const teamId = player[0].teamId;
      if (!playersByTeam.has(teamId)) {
        playersByTeam.set(teamId, []);
      }
      playersByTeam.get(teamId)!.push(pred);
    }
  }
  
  // For each fixture (team pair), calculate bonus probabilities
  // This is a simplified model - in reality you'd simulate BPS distributions
  
  for (const [teamId, teamPredictions] of playersByTeam) {
    // Sort by expected BPS
    teamPredictions.sort((a, b) => b.expectedBPS - a.expectedBPS);
    
    // Assign probabilities based on rank
    // Top scorer gets 3 bonus, 2nd gets 2, 3rd gets 1
    // With uncertainty based on BPS gaps
    
    for (let i = 0; i < teamPredictions.length; i++) {
      const pred = teamPredictions[i];
      const rank = i + 1;
      
      // Base probabilities from rank
      let p3 = 0, p2 = 0, p1 = 0;
      
      if (rank === 1) {
        p3 = 0.4;
        p2 = 0.25;
        p1 = 0.15;
      } else if (rank === 2) {
        p3 = 0.15;
        p2 = 0.3;
        p1 = 0.2;
      } else if (rank === 3) {
        p3 = 0.05;
        p2 = 0.1;
        p1 = 0.25;
      } else if (rank <= 5) {
        p3 = 0.02;
        p2 = 0.05;
        p1 = 0.1;
      } else {
        p3 = 0.01;
        p2 = 0.02;
        p1 = 0.03;
      }
      
      // Adjust based on BPS gap to next player
      if (i > 0) {
        const gap = teamPredictions[i - 1].expectedBPS - pred.expectedBPS;
        const gapFactor = Math.exp(-gap / 10); // Larger gap = less likely to overtake
        p3 *= gapFactor;
        p2 *= gapFactor;
        p1 *= gapFactor;
      }
      
      // Normalize
      const total = p3 + p2 + p1;
      const p0 = Math.max(0, 1 - total);
      
      pred.bonusProbabilities = {
        threePoints: Math.round(p3 * 100) / 100,
        twoPoints: Math.round(p2 * 100) / 100,
        onePoint: Math.round(p1 * 100) / 100,
        zeroPoints: Math.round(p0 * 100) / 100,
      };
      
      // Expected bonus = weighted average
      pred.expectedBonus = Math.round((p3 * 3 + p2 * 2 + p1 * 1) * 100) / 100;
    }
  }
}

function getDefaultBPS(position: string): number {
  switch (position) {
    case 'GKP': return 18;
    case 'DEF': return 20;
    case 'MID': return 16;
    case 'FWD': return 14;
    default: return 15;
  }
}

function getPositionMultiplier(position: string): number {
  // Defenders tend to score higher BPS on average
  switch (position) {
    case 'GKP': return 1.0;
    case 'DEF': return 1.1;
    case 'MID': return 1.0;
    case 'FWD': return 0.9;
    default: return 1.0;
  }
}

function calculateVariance(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
}

async function storePredictions(
  db: ReturnType<typeof getDatabase>,
  predictions: BPSPrediction[]
): Promise<void> {
  console.log(`Storing ${predictions.length} BPS predictions...`);
  
  // Top 10 expected bonus
  const top10 = predictions
    .filter(p => p.expectedBonus > 0)
    .sort((a, b) => b.expectedBonus - a.expectedBonus)
    .slice(0, 10);
  
  console.log('Top 10 expected bonus points:');
  for (const p of top10) {
    console.log(`  Player ${p.playerId}: ${p.expectedBonus} bonus (BPS: ${p.expectedBPS}, 3pt: ${p.bonusProbabilities.threePoints})`);
  }
}

/**
 * Get expected bonus for a specific player
 */
export async function getExpectedBonus(playerId: number, gameweek: number): Promise<number> {
  const db = getDatabase();
  const player = await db.select().from(players).where(eq(players.id, playerId)).limit(1);
  
  if (player.length === 0) return 0;
  
  const prediction = await predictBPS(db, player[0], gameweek);
  return prediction?.expectedBonus || 0;
}

/**
 * Get BPS prediction details for all players
 */
export async function getAllBPSPredictions(gameweek: number): Promise<BPSPrediction[]> {
  const db = getDatabase();
  const allPlayers = await db.select().from(players);
  
  const predictions: BPSPrediction[] = [];
  
  for (const player of allPlayers) {
    const prediction = await predictBPS(db, player, gameweek);
    if (prediction) {
      predictions.push(prediction);
    }
  }
  
  await calculateBonusProbabilities(predictions);
  
  return predictions;
}
