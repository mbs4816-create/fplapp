/**
 * CLI runner for odds scrapers
 * Usage: npm run scrape:odds -- [command]
 */
import 'dotenv/config';
import { runOddsScraper } from './index';

async function main() {
  const command = process.argv[2] || 'all';
  
  console.log(`Running odds scraper: ${command}`);
  
  switch (command) {
    case 'match':
      await runOddsScraper('match');
      break;
      
    case 'scorer':
      await runOddsScraper('scorer');
      break;
      
    case 'all':
      console.log('Running all odds scrapers...');
      await runOddsScraper('match');
      await runOddsScraper('scorer');
      break;
      
    default:
      console.error(`Unknown command: ${command}`);
      console.log('Available commands: match, scorer, all');
      process.exit(1);
  }
  
  console.log('Odds scraper completed successfully');
  process.exit(0);
}

main().catch((error) => {
  console.error('Odds scraper failed:', error);
  process.exit(1);
});
