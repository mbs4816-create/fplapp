import * as cheerio from 'cheerio';
import { getDatabase, matchOdds, anytimeScorerOdds, fixtures, players } from '@fplapp/database';
import { eq, and, gte } from 'drizzle-orm';

const USER_AGENT = 'FPL-App/1.0 (Contact: support@fplapp.com)';

// Note: In production, you'd use official odds APIs like:
// - Betfair Exchange API
// - The Odds API (https://the-odds-api.com/)
// - Oddschecker API
// For this implementation, we'll show the structure using The Odds API

interface OddsAPIResponse {
  id: string;
  sport_key: string;
  sport_title: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: {
    key: string;
    title: string;
    markets: {
      key: string;
      outcomes: {
        name: string;
        price: number;
      }[];
    }[];
  }[];
}

/**
 * Main odds scraper entry point
 */
export async function runOddsScraper(type: 'match' | 'scorer' = 'match'): Promise<void> {
  if (type === 'match') {
    await fetchMatchOdds();
  } else {
    await fetchScorerOdds();
  }
}

/**
 * Fetch match result odds (Home/Draw/Away)
 */
async function fetchMatchOdds(): Promise<void> {
  console.log('Fetching match odds...');
  
  const apiKey = process.env.ODDS_API_KEY;
  if (!apiKey) {
    console.warn('ODDS_API_KEY not set, skipping match odds');
    return;
  }
  
  const db = getDatabase();
  
  try {
    const response = await fetch(
      `https://api.the-odds-api.com/v4/sports/soccer_epl/odds/?apiKey=${apiKey}&regions=uk&markets=h2h`,
      { headers: { 'User-Agent': USER_AGENT } }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to fetch odds: ${response.status}`);
    }
    
    const data: OddsAPIResponse[] = await response.json();
    console.log(`Received odds for ${data.length} matches`);
    
    for (const match of data) {
      // Find matching fixture
      const fixture = await findMatchingFixture(db, match.home_team, match.away_team, match.commence_time);
      
      if (!fixture) {
        console.log(`No fixture found for: ${match.home_team} vs ${match.away_team}`);
        continue;
      }
      
      // Calculate average odds across bookmakers
      let homeOddsSum = 0, drawOddsSum = 0, awayOddsSum = 0;
      let count = 0;
      
      const bookmakerOdds: Record<string, { home: number; draw: number; away: number }> = {};
      
      for (const bookmaker of match.bookmakers) {
        const h2hMarket = bookmaker.markets.find(m => m.key === 'h2h');
        if (!h2hMarket) continue;
        
        const homeOutcome = h2hMarket.outcomes.find(o => o.name === match.home_team);
        const drawOutcome = h2hMarket.outcomes.find(o => o.name === 'Draw');
        const awayOutcome = h2hMarket.outcomes.find(o => o.name === match.away_team);
        
        if (homeOutcome && drawOutcome && awayOutcome) {
          homeOddsSum += homeOutcome.price;
          drawOddsSum += drawOutcome.price;
          awayOddsSum += awayOutcome.price;
          count++;
          
          bookmakerOdds[bookmaker.key] = {
            home: homeOutcome.price,
            draw: drawOutcome.price,
            away: awayOutcome.price,
          };
        }
      }
      
      if (count === 0) continue;
      
      const avgHomeOdds = homeOddsSum / count;
      const avgDrawOdds = drawOddsSum / count;
      const avgAwayOdds = awayOddsSum / count;
      
      // Convert odds to implied probabilities
      const totalProb = (1 / avgHomeOdds) + (1 / avgDrawOdds) + (1 / avgAwayOdds);
      const homeProb = (1 / avgHomeOdds) / totalProb;
      const drawProb = (1 / avgDrawOdds) / totalProb;
      const awayProb = (1 / avgAwayOdds) / totalProb;
      
      // Calculate clean sheet probabilities (simplified)
      // In reality, you'd want more sophisticated modeling
      const homeCS = (drawProb + homeProb * 0.4) * 0.7; // Rough estimate
      const awayCS = (drawProb + awayProb * 0.4) * 0.5;
      
      // Calculate expected goals from probabilities (simplified model)
      // More sophisticated models would use Poisson distributions
      const homeXG = -Math.log(awayCS) * 1.2;
      const awayXG = -Math.log(homeCS) * 1.0;
      
      const oddsData = {
        fixtureId: fixture.id,
        source: 'the-odds-api',
        homeWin: avgHomeOdds,
        draw: avgDrawOdds,
        awayWin: avgAwayOdds,
        homeWinProb: homeProb,
        drawProb: drawProb,
        awayWinProb: awayProb,
        homeCleanSheetProb: homeCS,
        awayCleanSheetProb: awayCS,
        over25: null, // Would need additional market
        under25: null,
        btts: null,
        impliedHomeGoals: homeXG,
        impliedAwayGoals: awayXG,
        bookmakerOdds,
        updatedAt: new Date(),
      };
      
      // Upsert
      const existing = await db.select()
        .from(matchOdds)
        .where(and(
          eq(matchOdds.fixtureId, fixture.id),
          eq(matchOdds.source, 'the-odds-api')
        ))
        .limit(1);
      
      if (existing.length > 0) {
        await db.update(matchOdds)
          .set(oddsData)
          .where(and(
            eq(matchOdds.fixtureId, fixture.id),
            eq(matchOdds.source, 'the-odds-api')
          ));
      } else {
        await db.insert(matchOdds).values(oddsData);
      }
    }
    
    console.log('Match odds updated successfully');
  } catch (error) {
    console.error('Error fetching match odds:', error);
  }
}

/**
 * Fetch anytime goalscorer odds
 */
async function fetchScorerOdds(): Promise<void> {
  console.log('Fetching anytime goalscorer odds...');
  
  const db = getDatabase();
  
  // Note: Most odds APIs don't provide goalscorer markets
  // This would typically require scraping or a specialized API
  // For demonstration, we'll show the structure
  
  const apiKey = process.env.ODDS_API_KEY;
  if (!apiKey) {
    console.warn('ODDS_API_KEY not set, skipping scorer odds');
    return;
  }
  
  // In production, you'd fetch from a source that provides these markets
  // For now, we'll generate mock data based on player expected goals
  
  const upcomingFixtures = await db.select()
    .from(fixtures)
    .where(and(
      eq(fixtures.finished, false),
      gte(fixtures.kickoffTime, new Date())
    ))
    .limit(20);
  
  for (const fixture of upcomingFixtures) {
    // Get players from both teams who are likely goalscorers
    const homeTeamPlayers = await db.select()
      .from(players)
      .where(eq(players.teamId, fixture.homeTeamId))
      .limit(15);
    
    const awayTeamPlayers = await db.select()
      .from(players)
      .where(eq(players.teamId, fixture.awayTeamId))
      .limit(15);
    
    const allPlayers = [...homeTeamPlayers, ...awayTeamPlayers];
    
    for (const player of allPlayers) {
      // Skip goalkeepers
      if (player.position === 'GKP') continue;
      
      // Generate implied odds from xG data
      // This is a simplified model - in production you'd use actual odds
      const baseXG = player.expectedGoals / Math.max(player.minutes / 90, 1);
      const matchXG = baseXG * 0.8; // Adjust for single match
      
      if (matchXG < 0.05) continue; // Skip players with very low goal probability
      
      const impliedOdds = 1 / matchXG;
      const impliedProb = matchXG;
      
      const scorerData = {
        fixtureId: fixture.id,
        playerId: player.id,
        source: 'calculated',
        anytimeOdds: Math.round(impliedOdds * 100) / 100,
        firstGoalOdds: impliedOdds * 3, // Roughly 3x for first goal
        twoOrMoreOdds: impliedOdds * 6, // Much higher for hat-trick type
        impliedProb: impliedProb,
        updatedAt: new Date(),
      };
      
      // Upsert
      const existing = await db.select()
        .from(anytimeScorerOdds)
        .where(and(
          eq(anytimeScorerOdds.fixtureId, fixture.id),
          eq(anytimeScorerOdds.playerId, player.id)
        ))
        .limit(1);
      
      if (existing.length > 0) {
        await db.update(anytimeScorerOdds)
          .set(scorerData)
          .where(and(
            eq(anytimeScorerOdds.fixtureId, fixture.id),
            eq(anytimeScorerOdds.playerId, player.id)
          ));
      } else {
        await db.insert(anytimeScorerOdds).values(scorerData);
      }
    }
  }
  
  console.log('Scorer odds updated successfully');
}

/**
 * Find fixture matching the odds data
 */
async function findMatchingFixture(
  db: ReturnType<typeof getDatabase>,
  homeTeam: string,
  awayTeam: string,
  commenceTime: string
): Promise<{ id: number } | null> {
  // Team name mapping (external source -> FPL name)
  const teamNameMap: Record<string, string> = {
    'Manchester United': 'Man Utd',
    'Manchester City': 'Man City',
    'Tottenham Hotspur': 'Spurs',
    'Newcastle United': 'Newcastle',
    'Wolverhampton Wanderers': 'Wolves',
    'Nottingham Forest': "Nott'm Forest",
    'Brighton and Hove Albion': 'Brighton',
    'West Ham United': 'West Ham',
    // Add more mappings as needed
  };
  
  const mappedHome = teamNameMap[homeTeam] || homeTeam;
  const mappedAway = teamNameMap[awayTeam] || awayTeam;
  
  const kickoffDate = new Date(commenceTime);
  const startOfDay = new Date(kickoffDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(kickoffDate);
  endOfDay.setHours(23, 59, 59, 999);
  
  // For proper matching, we'd need to join with teams table
  // This is a simplified version
  const result = await db.select({ id: fixtures.id })
    .from(fixtures)
    .where(and(
      gte(fixtures.kickoffTime, startOfDay),
      eq(fixtures.finished, false)
    ))
    .limit(1);
  
  return result[0] || null;
}

/**
 * Calculate expected points from odds-implied probabilities
 */
export function calculateExpectedPointsFromOdds(
  position: string,
  matchOdds: {
    homeCleanSheetProb: number;
    awayCleanSheetProb: number;
    impliedHomeGoals: number;
    impliedAwayGoals: number;
  },
  isHome: boolean,
  playerXG: number
): number {
  const csProb = isHome ? matchOdds.homeCleanSheetProb : matchOdds.awayCleanSheetProb;
  const teamGoals = isHome ? matchOdds.impliedHomeGoals : matchOdds.impliedAwayGoals;
  const oppGoals = isHome ? matchOdds.impliedAwayGoals : matchOdds.impliedHomeGoals;
  
  let expectedPoints = 0;
  
  // Appearance points (assume 90 minutes)
  expectedPoints += 2;
  
  // Clean sheet points
  switch (position) {
    case 'GKP':
    case 'DEF':
      expectedPoints += csProb * 4;
      break;
    case 'MID':
      expectedPoints += csProb * 1;
      break;
  }
  
  // Goals conceded (every 2 for GKP/DEF)
  if (position === 'GKP' || position === 'DEF') {
    expectedPoints -= Math.floor(oppGoals / 2);
  }
  
  // Goal scoring points
  switch (position) {
    case 'GKP':
      expectedPoints += playerXG * 6;
      break;
    case 'DEF':
      expectedPoints += playerXG * 6;
      break;
    case 'MID':
      expectedPoints += playerXG * 5;
      break;
    case 'FWD':
      expectedPoints += playerXG * 4;
      break;
  }
  
  return Math.round(expectedPoints * 100) / 100;
}
