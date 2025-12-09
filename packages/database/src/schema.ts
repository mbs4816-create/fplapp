import {
  pgTable,
  serial,
  integer,
  varchar,
  text,
  boolean,
  timestamp,
  real,
  json,
  index,
  uniqueIndex,
  pgEnum,
} from 'drizzle-orm/pg-core';

// ============================================
// Enums
// ============================================

export const positionEnum = pgEnum('position', ['GKP', 'DEF', 'MID', 'FWD']);
export const playerStatusEnum = pgEnum('player_status', ['a', 'd', 'i', 's', 'u', 'n']);
export const subscriptionTierEnum = pgEnum('subscription_tier', ['free', 'plus', 'elite']);
export const chipTypeEnum = pgEnum('chip_type', ['wildcard', 'freehit', 'benchboost', 'triplecaptain']);
export const rankBracketEnum = pgEnum('rank_bracket', ['top100', 'top1k', 'top10k', 'top100k', 'overall']);
export const newsClassificationEnum = pgEnum('news_classification', ['injury', 'rotation', 'quote', 'transfer', 'irrelevant']);
export const xgSourceEnum = pgEnum('xg_source', ['understat', 'fbref']);

// ============================================
// Core Tables
// ============================================

export const teams = pgTable('teams', {
  id: serial('id').primaryKey(),
  fplId: integer('fpl_id').notNull().unique(),
  name: varchar('name', { length: 100 }).notNull(),
  shortName: varchar('short_name', { length: 10 }).notNull(),
  code: integer('code').notNull(),
  strengthAttackHome: integer('strength_attack_home').notNull().default(0),
  strengthAttackAway: integer('strength_attack_away').notNull().default(0),
  strengthDefenceHome: integer('strength_defence_home').notNull().default(0),
  strengthDefenceAway: integer('strength_defence_away').notNull().default(0),
  strengthOverallHome: integer('strength_overall_home').notNull().default(0),
  strengthOverallAway: integer('strength_overall_away').notNull().default(0),
  xGFor: real('xg_for'),
  xGAgainst: real('xg_against'),
  xGForPer90: real('xg_for_per90'),
  xGAgainstPer90: real('xg_against_per90'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  fplIdIdx: uniqueIndex('teams_fpl_id_idx').on(table.fplId),
}));

export const players = pgTable('players', {
  id: serial('id').primaryKey(),
  fplId: integer('fpl_id').notNull().unique(),
  name: varchar('name', { length: 200 }).notNull(),
  webName: varchar('web_name', { length: 100 }).notNull(),
  teamId: integer('team_id').references(() => teams.id).notNull(),
  position: positionEnum('position').notNull(),
  price: real('price').notNull(),
  ownership: real('ownership').notNull().default(0),
  status: playerStatusEnum('status').notNull().default('a'),
  news: text('news'),
  photo: varchar('photo', { length: 200 }),
  nowCost: integer('now_cost').notNull(),
  chanceOfPlayingNextRound: integer('chance_of_playing_next_round'),
  chanceOfPlayingThisRound: integer('chance_of_playing_this_round'),
  selectedByPercent: real('selected_by_percent').notNull().default(0),
  form: real('form').notNull().default(0),
  pointsPerGame: real('points_per_game').notNull().default(0),
  totalPoints: integer('total_points').notNull().default(0),
  minutes: integer('minutes').notNull().default(0),
  goalsScored: integer('goals_scored').notNull().default(0),
  assists: integer('assists').notNull().default(0),
  cleanSheets: integer('clean_sheets').notNull().default(0),
  goalsConceded: integer('goals_conceded').notNull().default(0),
  ownGoals: integer('own_goals').notNull().default(0),
  penaltiesSaved: integer('penalties_saved').notNull().default(0),
  penaltiesMissed: integer('penalties_missed').notNull().default(0),
  yellowCards: integer('yellow_cards').notNull().default(0),
  redCards: integer('red_cards').notNull().default(0),
  saves: integer('saves').notNull().default(0),
  bonus: integer('bonus').notNull().default(0),
  bps: integer('bps').notNull().default(0),
  influence: real('influence').notNull().default(0),
  creativity: real('creativity').notNull().default(0),
  threat: real('threat').notNull().default(0),
  ictIndex: real('ict_index').notNull().default(0),
  expectedGoals: real('expected_goals').notNull().default(0),
  expectedAssists: real('expected_assists').notNull().default(0),
  expectedGoalInvolvements: real('expected_goal_involvements').notNull().default(0),
  expectedGoalsConceded: real('expected_goals_conceded').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  fplIdIdx: uniqueIndex('players_fpl_id_idx').on(table.fplId),
  teamIdIdx: index('players_team_id_idx').on(table.teamId),
  positionIdx: index('players_position_idx').on(table.position),
  ownershipIdx: index('players_ownership_idx').on(table.ownership),
}));

export const fixtures = pgTable('fixtures', {
  id: serial('id').primaryKey(),
  fplId: integer('fpl_id').notNull().unique(),
  event: integer('event'),
  teamH: integer('team_h').references(() => teams.id).notNull(),
  teamA: integer('team_a').references(() => teams.id).notNull(),
  teamHScore: integer('team_h_score'),
  teamAScore: integer('team_a_score'),
  difficultyH: integer('difficulty_h').notNull(),
  difficultyA: integer('difficulty_a').notNull(),
  kickoffTime: timestamp('kickoff_time'),
  finished: boolean('finished').notNull().default(false),
  finishedProvisional: boolean('finished_provisional').notNull().default(false),
  started: boolean('started').notNull().default(false),
  minutes: integer('minutes').notNull().default(0),
  provisionalStartTime: boolean('provisional_start_time').notNull().default(false),
  stats: json('stats').$type<{
    identifier: string;
    a: { value: number; element: number }[];
    h: { value: number; element: number }[];
  }[]>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  fplIdIdx: uniqueIndex('fixtures_fpl_id_idx').on(table.fplId),
  eventIdx: index('fixtures_event_idx').on(table.event),
  teamHIdx: index('fixtures_team_h_idx').on(table.teamH),
  teamAIdx: index('fixtures_team_a_idx').on(table.teamA),
  kickoffTimeIdx: index('fixtures_kickoff_time_idx').on(table.kickoffTime),
}));

export const gameweeks = pgTable('gameweeks', {
  id: serial('id').primaryKey(),
  fplId: integer('fpl_id').notNull().unique(),
  name: varchar('name', { length: 50 }).notNull(),
  deadlineTime: timestamp('deadline_time').notNull(),
  averageEntryScore: integer('average_entry_score'),
  finished: boolean('finished').notNull().default(false),
  dataChecked: boolean('data_checked').notNull().default(false),
  highestScore: integer('highest_score'),
  isPrevious: boolean('is_previous').notNull().default(false),
  isCurrent: boolean('is_current').notNull().default(false),
  isNext: boolean('is_next').notNull().default(false),
  mostSelected: integer('most_selected'),
  mostTransferredIn: integer('most_transferred_in'),
  topElement: integer('top_element'),
  topElementPoints: integer('top_element_points'),
  transfersMade: integer('transfers_made'),
  mostCaptained: integer('most_captained'),
  mostViceCaptained: integer('most_vice_captained'),
  chipPlays: json('chip_plays').$type<{ chip_name: string; num_played: number }[]>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  fplIdIdx: uniqueIndex('gameweeks_fpl_id_idx').on(table.fplId),
  currentIdx: index('gameweeks_current_idx').on(table.isCurrent),
}));

// ============================================
// Player History & Stats
// ============================================

export const playerHistory = pgTable('player_history', {
  id: serial('id').primaryKey(),
  playerId: integer('player_id').references(() => players.id).notNull(),
  gw: integer('gw').notNull(),
  opponentTeam: integer('opponent_team').references(() => teams.id).notNull(),
  wasHome: boolean('was_home').notNull(),
  minutes: integer('minutes').notNull().default(0),
  goalsScored: integer('goals_scored').notNull().default(0),
  assists: integer('assists').notNull().default(0),
  cleanSheets: integer('clean_sheets').notNull().default(0),
  goalsConceded: integer('goals_conceded').notNull().default(0),
  bps: integer('bps').notNull().default(0),
  bonus: integer('bonus').notNull().default(0),
  totalPoints: integer('total_points').notNull().default(0),
  value: integer('value').notNull(),
  selected: integer('selected').notNull().default(0),
  transfersIn: integer('transfers_in').notNull().default(0),
  transfersOut: integer('transfers_out').notNull().default(0),
  xG: real('xg'),
  xA: real('xa'),
  npxG: real('npxg'),
  npxGChain: real('npxg_chain'),
  shots: integer('shots'),
  keyPasses: integer('key_passes'),
  influence: real('influence'),
  creativity: real('creativity'),
  threat: real('threat'),
  ictIndex: real('ict_index'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  playerGwIdx: uniqueIndex('player_history_player_gw_idx').on(table.playerId, table.gw),
  gwIdx: index('player_history_gw_idx').on(table.gw),
}));

export const xgStats = pgTable('xg_stats', {
  id: serial('id').primaryKey(),
  playerId: integer('player_id').references(() => players.id).notNull(),
  season: varchar('season', { length: 10 }).notNull(),
  xGPer90: real('xg_per90').notNull().default(0),
  xAPer90: real('xa_per90').notNull().default(0),
  npxGPer90: real('npxg_per90').notNull().default(0),
  shotsPer90: real('shots_per90').notNull().default(0),
  keyPassesPer90: real('key_passes_per90').notNull().default(0),
  xGChainPer90: real('xg_chain_per90'),
  xGBuildup: real('xg_buildup'),
  ratingForm: real('rating_form'),
  teamAttackStrength: real('team_attack_strength'),
  teamDefenceStrength: real('team_defence_strength'),
  source: xgSourceEnum('source').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  playerSeasonIdx: uniqueIndex('xg_stats_player_season_source_idx').on(table.playerId, table.season, table.source),
}));

// ============================================
// User Tables
// ============================================

export const users = pgTable('users', {
  id: varchar('id', { length: 36 }).primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  hashedPassword: varchar('hashed_password', { length: 255 }).notNull(),
  fplTeamId: integer('fpl_team_id'),
  subscriptionTier: subscriptionTierEnum('subscription_tier').notNull().default('free'),
  stripeCustomerId: varchar('stripe_customer_id', { length: 255 }),
  stripeSubscriptionId: varchar('stripe_subscription_id', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  emailIdx: uniqueIndex('users_email_idx').on(table.email),
  stripeCustomerIdx: index('users_stripe_customer_idx').on(table.stripeCustomerId),
}));

export const userPlans = pgTable('user_plans', {
  id: varchar('id', { length: 36 }).primaryKey(),
  userId: varchar('user_id', { length: 36 }).references(() => users.id).notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  startGw: integer('start_gw').notNull(),
  endGw: integer('end_gw').notNull(),
  planJson: json('plan_json').$type<{
    moves: {
      gw: number;
      playerOutId: number;
      playerInId: number;
      costChange: number;
      xpChange: number;
      isFreeTransfer: boolean;
    }[];
    chips: {
      gw: number;
      chip: 'wildcard' | 'freehit' | 'benchboost' | 'triplecaptain';
      expectedBoost: number;
    }[];
    projectedPoints: number;
    projectedBank: number;
  }>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('user_plans_user_id_idx').on(table.userId),
}));

export const userSquads = pgTable('user_squads', {
  id: varchar('id', { length: 36 }).primaryKey(),
  userId: varchar('user_id', { length: 36 }).references(() => users.id).notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  gw: integer('gw').notNull(),
  formation: varchar('formation', { length: 10 }).notNull(),
  captain: integer('captain').notNull(),
  viceCaptain: integer('vice_captain').notNull(),
  bank: real('bank').notNull().default(0),
  freeTransfers: integer('free_transfers').notNull().default(1),
  wildcard1Used: boolean('wildcard1_used').notNull().default(false),
  wildcard2Used: boolean('wildcard2_used').notNull().default(false),
  freehitUsed: boolean('freehit_used').notNull().default(false),
  benchboostUsed: boolean('benchboost_used').notNull().default(false),
  triplecaptainUsed: boolean('triplecaptain_used').notNull().default(false),
  players: json('players').$type<{
    playerId: number;
    position: 'GKP' | 'DEF' | 'MID' | 'FWD';
    isBenched: boolean;
    benchOrder: number | null;
    purchasePrice: number;
  }[]>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('user_squads_user_id_idx').on(table.userId),
}));

// ============================================
// Expected Points & Risk Models
// ============================================

export const expectedPoints = pgTable('expected_points', {
  id: serial('id').primaryKey(),
  playerId: integer('player_id').references(() => players.id).notNull(),
  gw: integer('gw').notNull(),
  xpBase: real('xp_base').notNull().default(0),
  xpGoal: real('xp_goal').notNull().default(0),
  xpAssist: real('xp_assist').notNull().default(0),
  xpClean: real('xp_clean').notNull().default(0),
  xpBonus: real('xp_bonus').notNull().default(0),
  xpTotal: real('xp_total').notNull().default(0),
  xMinutes: real('x_minutes').notNull().default(0),
  pMinutes60Plus: real('p_minutes_60_plus').notNull().default(0),
  pMinutes1to59: real('p_minutes_1_to_59').notNull().default(0),
  pMinutes0: real('p_minutes_0').notNull().default(0),
  modelVersion: varchar('model_version', { length: 20 }).notNull(),
  calculatedAt: timestamp('calculated_at').defaultNow().notNull(),
}, (table) => ({
  playerGwIdx: uniqueIndex('expected_points_player_gw_idx').on(table.playerId, table.gw, table.modelVersion),
  gwIdx: index('expected_points_gw_idx').on(table.gw),
  xpTotalIdx: index('expected_points_xp_total_idx').on(table.xpTotal),
}));

export const riskModels = pgTable('risk_models', {
  id: serial('id').primaryKey(),
  playerId: integer('player_id').references(() => players.id).notNull().unique(),
  rotationRisk: real('rotation_risk').notNull().default(0),
  injuryRisk: real('injury_risk').notNull().default(0),
  yellowCardRisk: real('yellow_card_risk').notNull().default(0),
  fatigueScore: real('fatigue_score').notNull().default(0),
  confidenceScore: real('confidence_score').notNull().default(0),
  factors: json('factors').$type<{
    type: 'injury' | 'rotation' | 'suspension' | 'competition' | 'fatigue';
    description: string;
    impact: number;
    source: string;
  }[]>().notNull().default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  playerIdIdx: uniqueIndex('risk_models_player_id_idx').on(table.playerId),
}));

// ============================================
// Template Analysis
// ============================================

export const templateSnapshots = pgTable('template_snapshots', {
  id: serial('id').primaryKey(),
  rankBracket: rankBracketEnum('rank_bracket').notNull(),
  playerId: integer('player_id').references(() => players.id).notNull(),
  ownership: real('ownership').notNull().default(0),
  captaincyRate: real('captaincy_rate').notNull().default(0),
  effectiveOwnership: real('effective_ownership').notNull().default(0),
  benchRate: real('bench_rate').notNull().default(0),
  gw: integer('gw').notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
}, (table) => ({
  bracketGwIdx: index('template_snapshots_bracket_gw_idx').on(table.rankBracket, table.gw),
  playerIdx: index('template_snapshots_player_idx').on(table.playerId),
  timestampIdx: index('template_snapshots_timestamp_idx').on(table.timestamp),
}));

// ============================================
// Betting Odds
// ============================================

export const matchOdds = pgTable('match_odds', {
  id: serial('id').primaryKey(),
  fixtureId: integer('fixture_id').references(() => fixtures.id).notNull(),
  homeWinOdds: real('home_win_odds').notNull(),
  drawOdds: real('draw_odds').notNull(),
  awayWinOdds: real('away_win_odds').notNull(),
  homeWinProb: real('home_win_prob').notNull(),
  drawProb: real('draw_prob').notNull(),
  awayWinProb: real('away_win_prob').notNull(),
  over25Odds: real('over_25_odds'),
  under25Odds: real('under_25_odds'),
  bttsYesOdds: real('btts_yes_odds'),
  bttsNoOdds: real('btts_no_odds'),
  homeCleanSheetProb: real('home_clean_sheet_prob'),
  awayCleanSheetProb: real('away_clean_sheet_prob'),
  impliedHomeGoals: real('implied_home_goals'),
  impliedAwayGoals: real('implied_away_goals'),
  source: varchar('source', { length: 100 }).notNull(),
  scrapedAt: timestamp('scraped_at').defaultNow().notNull(),
}, (table) => ({
  fixtureIdx: index('match_odds_fixture_idx').on(table.fixtureId),
}));

export const anytimeScorerOdds = pgTable('anytime_scorer_odds', {
  id: serial('id').primaryKey(),
  fixtureId: integer('fixture_id').references(() => fixtures.id).notNull(),
  playerId: integer('player_id').references(() => players.id).notNull(),
  odds: real('odds').notNull(),
  impliedProb: real('implied_prob').notNull(),
  scrapedAt: timestamp('scraped_at').defaultNow().notNull(),
}, (table) => ({
  fixturePlayerIdx: index('anytime_scorer_odds_fixture_player_idx').on(table.fixtureId, table.playerId),
}));

// ============================================
// News & Sentiment
// ============================================

export const newsItems = pgTable('news_items', {
  id: serial('id').primaryKey(),
  playerId: integer('player_id').references(() => players.id),
  teamId: integer('team_id').references(() => teams.id),
  title: varchar('title', { length: 500 }).notNull(),
  content: text('content').notNull(),
  source: varchar('source', { length: 100 }).notNull(),
  url: varchar('url', { length: 500 }).notNull(),
  publishedAt: timestamp('published_at').notNull(),
  classification: newsClassificationEnum('classification').notNull(),
  sentiment: real('sentiment').notNull().default(0),
  entities: json('entities').$type<{
    type: 'player' | 'team' | 'bodypart' | 'duration' | 'competition';
    value: string;
    confidence: number;
  }[]>().notNull().default([]),
  scrapedAt: timestamp('scraped_at').defaultNow().notNull(),
}, (table) => ({
  playerIdx: index('news_items_player_idx').on(table.playerId),
  teamIdx: index('news_items_team_idx').on(table.teamId),
  classificationIdx: index('news_items_classification_idx').on(table.classification),
  publishedAtIdx: index('news_items_published_at_idx').on(table.publishedAt),
}));

// ============================================
// Simulation Results
// ============================================

export const simulationResults = pgTable('simulation_results', {
  id: varchar('id', { length: 36 }).primaryKey(),
  userId: varchar('user_id', { length: 36 }).references(() => users.id).notNull(),
  squadId: varchar('squad_id', { length: 36 }).references(() => userSquads.id),
  config: json('config').$type<{
    iterations: number;
    startGw: number;
    endGw: number;
    includeChips: boolean;
    includeTransfers: boolean;
    uncertaintyLevel: 'low' | 'medium' | 'high';
  }>().notNull(),
  results: json('results').$type<{
    meanPoints: number;
    medianPoints: number;
    stdDev: number;
    percentile5: number;
    percentile25: number;
    percentile75: number;
    percentile95: number;
    minPoints: number;
    maxPoints: number;
    riskAdjustedScore: number;
    pointsDistribution: { points: number; frequency: number }[];
    weeklyBreakdown: {
      gw: number;
      meanPoints: number;
      medianPoints: number;
      stdDev: number;
      percentile5: number;
      percentile95: number;
    }[];
  }>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('simulation_results_user_id_idx').on(table.userId),
}));

// ============================================
// Price Change Tracking
// ============================================

export const priceChangeAlerts = pgTable('price_change_alerts', {
  id: serial('id').primaryKey(),
  playerId: integer('player_id').references(() => players.id).notNull(),
  currentPrice: real('current_price').notNull(),
  projectedPrice: real('projected_price').notNull(),
  changeDirection: varchar('change_direction', { length: 10 }).notNull(),
  changeAmount: real('change_amount').notNull(),
  probability: real('probability').notNull(),
  targetPercentage: real('target_percentage').notNull(),
  currentPercentage: real('current_percentage').notNull(),
  resolved: boolean('resolved').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  playerIdx: index('price_change_alerts_player_idx').on(table.playerId),
  resolvedIdx: index('price_change_alerts_resolved_idx').on(table.resolved),
}));

// ============================================
// Job Queue (for tracking)
// ============================================

export const jobHistory = pgTable('job_history', {
  id: serial('id').primaryKey(),
  jobType: varchar('job_type', { length: 100 }).notNull(),
  status: varchar('status', { length: 20 }).notNull(),
  payload: json('payload'),
  result: json('result'),
  error: text('error'),
  duration: integer('duration'),
  startedAt: timestamp('started_at').notNull(),
  completedAt: timestamp('completed_at'),
}, (table) => ({
  jobTypeIdx: index('job_history_job_type_idx').on(table.jobType),
  statusIdx: index('job_history_status_idx').on(table.status),
  startedAtIdx: index('job_history_started_at_idx').on(table.startedAt),
}));

// ============================================
// Player Name Mapping (for external sources)
// ============================================

export const playerNameMapping = pgTable('player_name_mapping', {
  id: serial('id').primaryKey(),
  playerId: integer('player_id').references(() => players.id).notNull(),
  source: varchar('source', { length: 50 }).notNull(),
  externalName: varchar('external_name', { length: 200 }).notNull(),
  externalId: varchar('external_id', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  playerSourceIdx: uniqueIndex('player_name_mapping_player_source_idx').on(table.playerId, table.source),
  externalNameIdx: index('player_name_mapping_external_name_idx').on(table.externalName),
}));
