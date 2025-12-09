/**
 * CLI runner for xG scrapers
 * Usage: npm run scrape:xg -- [command] [season]
 */
import 'dotenv/config';
import { runUnderstatScraper, runFBRefScraper } from './index';

async function main() {
  const command = process.argv[2] || 'all';
  const season = process.argv[3];
  
  console.log(`Running xG scraper: ${command}`);
  
  switch (command) {
    case 'understat':
      await runUnderstatScraper(season || '2024');
      break;
      
    case 'fbref':
      await runFBRefScraper(season || '2024-2025');
      break;
      
    case 'all':
      console.log('Running all xG scrapers...');
      await runUnderstatScraper(season || '2024');
      await runFBRefScraper(season || '2024-2025');
      break;
      
    default:
      console.error(`Unknown command: ${command}`);
      console.log('Available commands: understat, fbref, all');
      process.exit(1);
  }
  
  console.log('xG scraper completed successfully');
  process.exit(0);
}

main().catch((error) => {
  console.error('xG scraper failed:', error);
  process.exit(1);
});
