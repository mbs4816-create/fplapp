import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

export * from './schema';

// Database connection singleton
let db: ReturnType<typeof createDatabase> | null = null;

function createDatabase() {
  const connectionString = process.env.DATABASE_URL;
  
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set');
  }
  
  const client = postgres(connectionString, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  });
  
  return drizzle(client, { schema });
}

export function getDatabase() {
  if (!db) {
    db = createDatabase();
  }
  return db;
}

export type Database = ReturnType<typeof getDatabase>;

// Export schema types
export type Team = typeof schema.teams.$inferSelect;
export type NewTeam = typeof schema.teams.$inferInsert;
export type Player = typeof schema.players.$inferSelect;
export type NewPlayer = typeof schema.players.$inferInsert;
export type Fixture = typeof schema.fixtures.$inferSelect;
export type NewFixture = typeof schema.fixtures.$inferInsert;
export type Gameweek = typeof schema.gameweeks.$inferSelect;
export type NewGameweek = typeof schema.gameweeks.$inferInsert;
export type PlayerHistory = typeof schema.playerHistory.$inferSelect;
export type NewPlayerHistory = typeof schema.playerHistory.$inferInsert;
export type XGStats = typeof schema.xgStats.$inferSelect;
export type NewXGStats = typeof schema.xgStats.$inferInsert;
export type User = typeof schema.users.$inferSelect;
export type NewUser = typeof schema.users.$inferInsert;
export type UserPlan = typeof schema.userPlans.$inferSelect;
export type NewUserPlan = typeof schema.userPlans.$inferInsert;
export type UserSquad = typeof schema.userSquads.$inferSelect;
export type NewUserSquad = typeof schema.userSquads.$inferInsert;
export type ExpectedPoints = typeof schema.expectedPoints.$inferSelect;
export type NewExpectedPoints = typeof schema.expectedPoints.$inferInsert;
export type RiskModel = typeof schema.riskModels.$inferSelect;
export type NewRiskModel = typeof schema.riskModels.$inferInsert;
export type TemplateSnapshot = typeof schema.templateSnapshots.$inferSelect;
export type NewTemplateSnapshot = typeof schema.templateSnapshots.$inferInsert;
export type MatchOdds = typeof schema.matchOdds.$inferSelect;
export type NewMatchOdds = typeof schema.matchOdds.$inferInsert;
export type AnytimeScorerOdds = typeof schema.anytimeScorerOdds.$inferSelect;
export type NewAnytimeScorerOdds = typeof schema.anytimeScorerOdds.$inferInsert;
export type NewsItem = typeof schema.newsItems.$inferSelect;
export type NewNewsItem = typeof schema.newsItems.$inferInsert;
export type SimulationResult = typeof schema.simulationResults.$inferSelect;
export type NewSimulationResult = typeof schema.simulationResults.$inferInsert;
export type PriceChangeAlert = typeof schema.priceChangeAlerts.$inferSelect;
export type NewPriceChangeAlert = typeof schema.priceChangeAlerts.$inferInsert;
export type JobHistory = typeof schema.jobHistory.$inferSelect;
export type NewJobHistory = typeof schema.jobHistory.$inferInsert;
export type PlayerNameMapping = typeof schema.playerNameMapping.$inferSelect;
export type NewPlayerNameMapping = typeof schema.playerNameMapping.$inferInsert;
