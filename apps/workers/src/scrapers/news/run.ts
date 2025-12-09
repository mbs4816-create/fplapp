/**
 * CLI runner for news scrapers
 * Usage: npm run scrape:news -- [sources]
 */
import 'dotenv/config';
import { runNewsScraper } from './index';

async function main() {
  const sources = process.argv.slice(2);
  
  if (sources.length === 0) {
    sources.push('bbc', 'skysports', 'guardian');
  }
  
  console.log(`Running news scraper for: ${sources.join(', ')}`);
  
  await runNewsScraper(sources);
  
  console.log('News scraper completed successfully');
  process.exit(0);
}

main().catch((error) => {
  console.error('News scraper failed:', error);
  process.exit(1);
});
