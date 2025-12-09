import 'dotenv/config';
import { Worker, Queue, QueueScheduler } from 'bullmq';
import IORedis from 'ioredis';
import * as cron from 'node-cron';

// Scrapers
import { runFPLBootstrap, runFPLLive, runFPLPlayerHistory, runFPLFixtures } from './scrapers/fpl';
import { runUnderstatScraper, runFBRefScraper } from './scrapers/xg';
import { runOddsScraper } from './scrapers/odds';
import { runNewsScraper } from './scrapers/news';

// ML Models
import { runExpectedMinutesModel } from './models/expected-minutes';
import { runExpectedPointsModel } from './models/expected-points';
import { runBPSModel } from './models/bps';

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

// Define queues
const fplQueue = new Queue('fpl', { connection });
const xgQueue = new Queue('xg', { connection });
const oddsQueue = new Queue('odds', { connection });
const newsQueue = new Queue('news', { connection });
const mlQueue = new Queue('ml', { connection });

// FPL Worker
const fplWorker = new Worker(
  'fpl',
  async (job) => {
    console.log(`Processing FPL job: ${job.name}`);
    
    switch (job.name) {
      case 'bootstrap':
        await runFPLBootstrap();
        break;
      case 'live':
        await runFPLLive(job.data.gameweek);
        break;
      case 'player-history':
        await runFPLPlayerHistory(job.data.playerId);
        break;
      case 'fixtures':
        await runFPLFixtures();
        break;
      default:
        console.log(`Unknown FPL job: ${job.name}`);
    }
  },
  { connection, concurrency: 5 }
);

// xG Worker
const xgWorker = new Worker(
  'xg',
  async (job) => {
    console.log(`Processing xG job: ${job.name}`);
    
    switch (job.name) {
      case 'understat':
        await runUnderstatScraper(job.data.season);
        break;
      case 'fbref':
        await runFBRefScraper(job.data.season);
        break;
      default:
        console.log(`Unknown xG job: ${job.name}`);
    }
  },
  { connection, concurrency: 2 }
);

// Odds Worker
const oddsWorker = new Worker(
  'odds',
  async (job) => {
    console.log(`Processing odds job: ${job.name}`);
    
    switch (job.name) {
      case 'match':
        await runOddsScraper('match');
        break;
      case 'scorer':
        await runOddsScraper('scorer');
        break;
      default:
        console.log(`Unknown odds job: ${job.name}`);
    }
  },
  { connection, concurrency: 2 }
);

// News Worker
const newsWorker = new Worker(
  'news',
  async (job) => {
    console.log(`Processing news job: ${job.name}`);
    await runNewsScraper(job.data.sources);
  },
  { connection, concurrency: 3 }
);

// ML Worker
const mlWorker = new Worker(
  'ml',
  async (job) => {
    console.log(`Processing ML job: ${job.name}`);
    
    switch (job.name) {
      case 'expected-minutes':
        await runExpectedMinutesModel(job.data.gameweek);
        break;
      case 'expected-points':
        await runExpectedPointsModel(job.data.gameweek);
        break;
      case 'bps':
        await runBPSModel(job.data.gameweek);
        break;
      default:
        console.log(`Unknown ML job: ${job.name}`);
    }
  },
  { connection, concurrency: 1 }
);

// Error handling
[fplWorker, xgWorker, oddsWorker, newsWorker, mlWorker].forEach((worker) => {
  worker.on('failed', (job, err) => {
    console.error(`Job ${job?.name} failed:`, err);
  });
  
  worker.on('completed', (job) => {
    console.log(`Job ${job.name} completed`);
  });
});

// Schedule jobs with cron
function setupCronJobs() {
  // FPL Bootstrap - every 30 minutes
  cron.schedule('*/30 * * * *', () => {
    fplQueue.add('bootstrap', {});
  });
  
  // FPL Fixtures - every 6 hours
  cron.schedule('0 */6 * * *', () => {
    fplQueue.add('fixtures', {});
  });
  
  // xG data - daily at 3 AM
  cron.schedule('0 3 * * *', () => {
    xgQueue.add('understat', { season: '2024' });
    xgQueue.add('fbref', { season: '2024-2025' });
  });
  
  // Odds - every 2 hours
  cron.schedule('0 */2 * * *', () => {
    oddsQueue.add('match', {});
    oddsQueue.add('scorer', {});
  });
  
  // News - every hour
  cron.schedule('0 * * * *', () => {
    newsQueue.add('scrape', { sources: ['bbc', 'skysports', 'guardian', 'athletic'] });
  });
  
  // ML models - every 4 hours
  cron.schedule('0 */4 * * *', async () => {
    // Get current gameweek from DB or API
    const currentGW = 1; // TODO: Get dynamically
    mlQueue.add('expected-minutes', { gameweek: currentGW });
    mlQueue.add('expected-points', { gameweek: currentGW });
    mlQueue.add('bps', { gameweek: currentGW });
  });
  
  console.log('Cron jobs scheduled');
}

// Graceful shutdown
async function shutdown() {
  console.log('Shutting down workers...');
  
  await Promise.all([
    fplWorker.close(),
    xgWorker.close(),
    oddsWorker.close(),
    newsWorker.close(),
    mlWorker.close(),
  ]);
  
  await connection.quit();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Main entry point
async function main() {
  console.log('Starting FPL workers...');
  
  // Run initial bootstrap
  await fplQueue.add('bootstrap', {}, { priority: 1 });
  await fplQueue.add('fixtures', {}, { priority: 2 });
  
  // Setup cron
  setupCronJobs();
  
  console.log('Workers running. Press Ctrl+C to stop.');
}

main().catch(console.error);

// Export for testing
export { fplQueue, xgQueue, oddsQueue, newsQueue, mlQueue };
