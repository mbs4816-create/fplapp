/**
 * CLI runner for FPL scrapers
 * Usage: npm run scrape:fpl -- [command]
 */
import 'dotenv/config';
import {
  runFPLBootstrap,
  runFPLFixtures,
  runFPLLive,
  runFPLPlayerHistory,
  runFPLAllPlayerHistories,
} from './index';

async function main() {
  const command = process.argv[2] || 'bootstrap';
  
  console.log(`Running FPL scraper: ${command}`);
  
  switch (command) {
    case 'bootstrap':
      await runFPLBootstrap();
      break;
      
    case 'fixtures':
      await runFPLFixtures();
      break;
      
    case 'live':
      const gameweek = parseInt(process.argv[3] || '1', 10);
      await runFPLLive(gameweek);
      break;
      
    case 'player-history':
      const playerId = parseInt(process.argv[3] || '0', 10);
      if (playerId === 0) {
        console.error('Please provide a player ID: npm run scrape:fpl -- player-history 123');
        process.exit(1);
      }
      await runFPLPlayerHistory(playerId);
      break;
      
    case 'all-histories':
      await runFPLAllPlayerHistories();
      break;
      
    case 'full':
      console.log('Running full FPL data sync...');
      await runFPLBootstrap();
      await runFPLFixtures();
      await runFPLAllPlayerHistories();
      break;
      
    default:
      console.error(`Unknown command: ${command}`);
      console.log('Available commands: bootstrap, fixtures, live, player-history, all-histories, full');
      process.exit(1);
  }
  
  console.log('FPL scraper completed successfully');
  process.exit(0);
}

main().catch((error) => {
  console.error('FPL scraper failed:', error);
  process.exit(1);
});
