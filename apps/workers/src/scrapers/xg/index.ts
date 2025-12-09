import * as cheerio from 'cheerio';
import { getDatabase, xgStats, players, playerNameMapping } from '@fplapp/database';
import { eq, and, ilike, or } from 'drizzle-orm';
import type { XGStats } from '@fplapp/types';

const USER_AGENT = 'FPL-App/1.0 (Contact: support@fplapp.com)';

/**
 * Fetch and parse xG data from Understat
 */
export async function runUnderstatScraper(season: string = '2024'): Promise<void> {
  console.log(`Fetching Understat xG data for ${season}...`);
  
  const db = getDatabase();
  const url = `https://understat.com/league/EPL/${season}`;
  
  // Fetch main page
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch Understat: ${response.status}`);
  }
  
  const html = await response.text();
  
  // Extract JSON data from script tag
  // Understat stores player data in a JavaScript variable
  const playerDataMatch = html.match(/var playersData\s*=\s*JSON\.parse\('(.+?)'\)/);
  
  if (!playerDataMatch) {
    console.error('Could not find player data in Understat page');
    return;
  }
  
  // Decode escaped JSON
  const jsonString = playerDataMatch[1]
    .replace(/\\x/g, '%')
    .replace(/\\'/g, "'");
  
  let playersData: UnderstatPlayer[];
  try {
    playersData = JSON.parse(decodeURIComponent(jsonString));
  } catch (e) {
    console.error('Failed to parse Understat player data:', e);
    return;
  }
  
  console.log(`Found ${playersData.length} players on Understat`);
  
  // Process each player
  for (const player of playersData) {
    // Try to match with FPL player
    const fplPlayer = await matchPlayerToFPL(db, player.player_name, player.team_title);
    
    if (!fplPlayer) {
      console.log(`No FPL match found for: ${player.player_name} (${player.team_title})`);
      continue;
    }
    
    const statsData = {
      playerId: fplPlayer.id,
      source: 'understat' as const,
      season: `${season}-${parseInt(season) + 1}`,
      minutes: parseInt(player.time || '0'),
      expectedGoals: parseFloat(player.xG || '0'),
      expectedAssists: parseFloat(player.xA || '0'),
      expectedGoalInvolvements: parseFloat(player.xG || '0') + parseFloat(player.xA || '0'),
      npxg: parseFloat(player.npxG || '0'),
      npxgPerShot: parseFloat(player.npxG || '0') / Math.max(parseInt(player.shots || '1'), 1),
      shots: parseInt(player.shots || '0'),
      shotsOnTarget: 0, // Not available in list view
      keyPasses: parseInt(player.key_passes || '0'),
      goalCreatingActions: 0, // Would need detailed page
      shotCreatingActions: 0,
      progressivePasses: 0,
      progressiveCarries: 0,
      xgPer90: parseFloat(player.xG || '0') / Math.max(parseInt(player.time || '1') / 90, 1),
      xaPer90: parseFloat(player.xA || '0') / Math.max(parseInt(player.time || '1') / 90, 1),
      updatedAt: new Date(),
    };
    
    // Upsert xG stats
    const existing = await db.select()
      .from(xgStats)
      .where(and(
        eq(xgStats.playerId, fplPlayer.id),
        eq(xgStats.source, 'understat'),
        eq(xgStats.season, statsData.season)
      ))
      .limit(1);
    
    if (existing.length > 0) {
      await db.update(xgStats)
        .set(statsData)
        .where(and(
          eq(xgStats.playerId, fplPlayer.id),
          eq(xgStats.source, 'understat'),
          eq(xgStats.season, statsData.season)
        ));
    } else {
      await db.insert(xgStats).values(statsData);
    }
  }
  
  console.log('Understat xG data updated successfully');
}

/**
 * Fetch detailed xG data from FBRef
 */
export async function runFBRefScraper(season: string = '2024-2025'): Promise<void> {
  console.log(`Fetching FBRef xG data for ${season}...`);
  
  const db = getDatabase();
  
  // FBRef Premier League stats page
  const url = `https://fbref.com/en/comps/9/${season}/stats/${season}-Premier-League-Stats`;
  
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch FBRef: ${response.status}`);
  }
  
  const html = await response.text();
  const $ = cheerio.load(html);
  
  // Parse the standard stats table
  const standardTable = $('table#stats_standard');
  const rows = standardTable.find('tbody tr:not(.thead)');
  
  console.log(`Found ${rows.length} player rows in FBRef table`);
  
  const processedPlayers: string[] = [];
  
  rows.each(async (_, row) => {
    const $row = $(row);
    
    // Skip spacer rows
    if ($row.hasClass('spacer')) return;
    
    const playerName = $row.find('td[data-stat="player"] a').text().trim();
    const teamName = $row.find('td[data-stat="team"] a').text().trim();
    
    if (!playerName || processedPlayers.includes(playerName)) return;
    processedPlayers.push(playerName);
    
    const minutes = parseInt($row.find('td[data-stat="minutes"]').text().replace(',', '') || '0');
    const xG = parseFloat($row.find('td[data-stat="xg"]').text() || '0');
    const npxG = parseFloat($row.find('td[data-stat="npxg"]').text() || '0');
    const xA = parseFloat($row.find('td[data-stat="xg_assist"]').text() || '0');
    const xGPer90 = parseFloat($row.find('td[data-stat="xg_per90"]').text() || '0');
    const xAPer90 = parseFloat($row.find('td[data-stat="xg_assist_per90"]').text() || '0');
    
    // Match to FPL player
    const fplPlayer = await matchPlayerToFPL(db, playerName, teamName);
    
    if (!fplPlayer) {
      console.log(`No FPL match found for: ${playerName} (${teamName})`);
      return;
    }
    
    const statsData = {
      playerId: fplPlayer.id,
      source: 'fbref' as const,
      season: season,
      minutes,
      expectedGoals: xG,
      expectedAssists: xA,
      expectedGoalInvolvements: xG + xA,
      npxg: npxG,
      npxgPerShot: 0, // Would need additional table
      shots: 0,
      shotsOnTarget: 0,
      keyPasses: 0,
      goalCreatingActions: 0,
      shotCreatingActions: 0,
      progressivePasses: 0,
      progressiveCarries: 0,
      xgPer90: xGPer90,
      xaPer90: xAPer90,
      updatedAt: new Date(),
    };
    
    // Upsert
    const existing = await db.select()
      .from(xgStats)
      .where(and(
        eq(xgStats.playerId, fplPlayer.id),
        eq(xgStats.source, 'fbref'),
        eq(xgStats.season, season)
      ))
      .limit(1);
    
    if (existing.length > 0) {
      await db.update(xgStats)
        .set(statsData)
        .where(and(
          eq(xgStats.playerId, fplPlayer.id),
          eq(xgStats.source, 'fbref'),
          eq(xgStats.season, season)
        ));
    } else {
      await db.insert(xgStats).values(statsData);
    }
  });
  
  console.log('FBRef xG data updated successfully');
}

/**
 * Match external player name to FPL database
 */
async function matchPlayerToFPL(
  db: ReturnType<typeof getDatabase>,
  externalName: string,
  teamName: string
): Promise<{ id: number; fplId: number } | null> {
  // First, check manual name mapping
  const mapping = await db.select()
    .from(playerNameMapping)
    .where(eq(playerNameMapping.externalName, externalName))
    .limit(1);
  
  if (mapping.length > 0) {
    return { id: mapping[0].playerId, fplId: mapping[0].playerId };
  }
  
  // Try exact match on web_name
  let matches = await db.select({ id: players.id, fplId: players.fplId })
    .from(players)
    .where(ilike(players.webName, externalName))
    .limit(1);
  
  if (matches.length > 0) {
    return matches[0];
  }
  
  // Try first_name + last_name
  const nameParts = externalName.split(' ');
  if (nameParts.length >= 2) {
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ');
    
    matches = await db.select({ id: players.id, fplId: players.fplId })
      .from(players)
      .where(and(
        ilike(players.firstName, `%${firstName}%`),
        ilike(players.lastName, `%${lastName}%`)
      ))
      .limit(1);
    
    if (matches.length > 0) {
      return matches[0];
    }
  }
  
  // Try last name only
  const lastName = nameParts[nameParts.length - 1];
  matches = await db.select({ id: players.id, fplId: players.fplId })
    .from(players)
    .where(ilike(players.webName, `%${lastName}%`))
    .limit(5);
  
  if (matches.length === 1) {
    return matches[0];
  }
  
  // No match found
  return null;
}

/**
 * Add manual name mapping for players with different names across sources
 */
export async function addNameMapping(
  externalSource: string,
  externalName: string,
  fplPlayerId: number
): Promise<void> {
  const db = getDatabase();
  
  await db.insert(playerNameMapping).values({
    externalSource,
    externalName,
    playerId: fplPlayerId,
  }).onConflictDoUpdate({
    target: [playerNameMapping.externalSource, playerNameMapping.externalName],
    set: { playerId: fplPlayerId },
  });
}

// Types for external data
interface UnderstatPlayer {
  id: string;
  player_name: string;
  team_title: string;
  position: string;
  games: string;
  time: string;
  goals: string;
  xG: string;
  assists: string;
  xA: string;
  shots: string;
  key_passes: string;
  npxG: string;
  npg: string;
}
