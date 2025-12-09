"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.playerNameMapping = exports.jobHistory = exports.priceChangeAlerts = exports.simulationResults = exports.newsItems = exports.anytimeScorerOdds = exports.matchOdds = exports.templateSnapshots = exports.riskModels = exports.expectedPoints = exports.userSquads = exports.userPlans = exports.users = exports.xgStats = exports.playerHistory = exports.gameweeks = exports.fixtures = exports.players = exports.teams = exports.xgSourceEnum = exports.newsClassificationEnum = exports.rankBracketEnum = exports.chipTypeEnum = exports.subscriptionTierEnum = exports.playerStatusEnum = exports.positionEnum = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
// ============================================
// Enums
// ============================================
exports.positionEnum = (0, pg_core_1.pgEnum)('position', ['GKP', 'DEF', 'MID', 'FWD']);
exports.playerStatusEnum = (0, pg_core_1.pgEnum)('player_status', ['a', 'd', 'i', 's', 'u', 'n']);
exports.subscriptionTierEnum = (0, pg_core_1.pgEnum)('subscription_tier', ['free', 'plus', 'elite']);
exports.chipTypeEnum = (0, pg_core_1.pgEnum)('chip_type', ['wildcard', 'freehit', 'benchboost', 'triplecaptain']);
exports.rankBracketEnum = (0, pg_core_1.pgEnum)('rank_bracket', ['top100', 'top1k', 'top10k', 'top100k', 'overall']);
exports.newsClassificationEnum = (0, pg_core_1.pgEnum)('news_classification', ['injury', 'rotation', 'quote', 'transfer', 'irrelevant']);
exports.xgSourceEnum = (0, pg_core_1.pgEnum)('xg_source', ['understat', 'fbref']);
// ============================================
// Core Tables
// ============================================
exports.teams = (0, pg_core_1.pgTable)('teams', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    fplId: (0, pg_core_1.integer)('fpl_id').notNull().unique(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    shortName: (0, pg_core_1.varchar)('short_name', { length: 10 }).notNull(),
    code: (0, pg_core_1.integer)('code').notNull(),
    strengthAttackHome: (0, pg_core_1.integer)('strength_attack_home').notNull().default(0),
    strengthAttackAway: (0, pg_core_1.integer)('strength_attack_away').notNull().default(0),
    strengthDefenceHome: (0, pg_core_1.integer)('strength_defence_home').notNull().default(0),
    strengthDefenceAway: (0, pg_core_1.integer)('strength_defence_away').notNull().default(0),
    strengthOverallHome: (0, pg_core_1.integer)('strength_overall_home').notNull().default(0),
    strengthOverallAway: (0, pg_core_1.integer)('strength_overall_away').notNull().default(0),
    xGFor: (0, pg_core_1.real)('xg_for'),
    xGAgainst: (0, pg_core_1.real)('xg_against'),
    xGForPer90: (0, pg_core_1.real)('xg_for_per90'),
    xGAgainstPer90: (0, pg_core_1.real)('xg_against_per90'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => ({
    fplIdIdx: (0, pg_core_1.uniqueIndex)('teams_fpl_id_idx').on(table.fplId),
}));
exports.players = (0, pg_core_1.pgTable)('players', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    fplId: (0, pg_core_1.integer)('fpl_id').notNull().unique(),
    name: (0, pg_core_1.varchar)('name', { length: 200 }).notNull(),
    webName: (0, pg_core_1.varchar)('web_name', { length: 100 }).notNull(),
    teamId: (0, pg_core_1.integer)('team_id').references(() => exports.teams.id).notNull(),
    position: (0, exports.positionEnum)('position').notNull(),
    price: (0, pg_core_1.real)('price').notNull(),
    ownership: (0, pg_core_1.real)('ownership').notNull().default(0),
    status: (0, exports.playerStatusEnum)('status').notNull().default('a'),
    news: (0, pg_core_1.text)('news'),
    photo: (0, pg_core_1.varchar)('photo', { length: 200 }),
    nowCost: (0, pg_core_1.integer)('now_cost').notNull(),
    chanceOfPlayingNextRound: (0, pg_core_1.integer)('chance_of_playing_next_round'),
    chanceOfPlayingThisRound: (0, pg_core_1.integer)('chance_of_playing_this_round'),
    selectedByPercent: (0, pg_core_1.real)('selected_by_percent').notNull().default(0),
    form: (0, pg_core_1.real)('form').notNull().default(0),
    pointsPerGame: (0, pg_core_1.real)('points_per_game').notNull().default(0),
    totalPoints: (0, pg_core_1.integer)('total_points').notNull().default(0),
    minutes: (0, pg_core_1.integer)('minutes').notNull().default(0),
    goalsScored: (0, pg_core_1.integer)('goals_scored').notNull().default(0),
    assists: (0, pg_core_1.integer)('assists').notNull().default(0),
    cleanSheets: (0, pg_core_1.integer)('clean_sheets').notNull().default(0),
    goalsConceded: (0, pg_core_1.integer)('goals_conceded').notNull().default(0),
    ownGoals: (0, pg_core_1.integer)('own_goals').notNull().default(0),
    penaltiesSaved: (0, pg_core_1.integer)('penalties_saved').notNull().default(0),
    penaltiesMissed: (0, pg_core_1.integer)('penalties_missed').notNull().default(0),
    yellowCards: (0, pg_core_1.integer)('yellow_cards').notNull().default(0),
    redCards: (0, pg_core_1.integer)('red_cards').notNull().default(0),
    saves: (0, pg_core_1.integer)('saves').notNull().default(0),
    bonus: (0, pg_core_1.integer)('bonus').notNull().default(0),
    bps: (0, pg_core_1.integer)('bps').notNull().default(0),
    influence: (0, pg_core_1.real)('influence').notNull().default(0),
    creativity: (0, pg_core_1.real)('creativity').notNull().default(0),
    threat: (0, pg_core_1.real)('threat').notNull().default(0),
    ictIndex: (0, pg_core_1.real)('ict_index').notNull().default(0),
    expectedGoals: (0, pg_core_1.real)('expected_goals').notNull().default(0),
    expectedAssists: (0, pg_core_1.real)('expected_assists').notNull().default(0),
    expectedGoalInvolvements: (0, pg_core_1.real)('expected_goal_involvements').notNull().default(0),
    expectedGoalsConceded: (0, pg_core_1.real)('expected_goals_conceded').notNull().default(0),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => ({
    fplIdIdx: (0, pg_core_1.uniqueIndex)('players_fpl_id_idx').on(table.fplId),
    teamIdIdx: (0, pg_core_1.index)('players_team_id_idx').on(table.teamId),
    positionIdx: (0, pg_core_1.index)('players_position_idx').on(table.position),
    ownershipIdx: (0, pg_core_1.index)('players_ownership_idx').on(table.ownership),
}));
exports.fixtures = (0, pg_core_1.pgTable)('fixtures', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    fplId: (0, pg_core_1.integer)('fpl_id').notNull().unique(),
    event: (0, pg_core_1.integer)('event'),
    teamH: (0, pg_core_1.integer)('team_h').references(() => exports.teams.id).notNull(),
    teamA: (0, pg_core_1.integer)('team_a').references(() => exports.teams.id).notNull(),
    teamHScore: (0, pg_core_1.integer)('team_h_score'),
    teamAScore: (0, pg_core_1.integer)('team_a_score'),
    difficultyH: (0, pg_core_1.integer)('difficulty_h').notNull(),
    difficultyA: (0, pg_core_1.integer)('difficulty_a').notNull(),
    kickoffTime: (0, pg_core_1.timestamp)('kickoff_time'),
    finished: (0, pg_core_1.boolean)('finished').notNull().default(false),
    finishedProvisional: (0, pg_core_1.boolean)('finished_provisional').notNull().default(false),
    started: (0, pg_core_1.boolean)('started').notNull().default(false),
    minutes: (0, pg_core_1.integer)('minutes').notNull().default(0),
    provisionalStartTime: (0, pg_core_1.boolean)('provisional_start_time').notNull().default(false),
    stats: (0, pg_core_1.json)('stats').$type(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => ({
    fplIdIdx: (0, pg_core_1.uniqueIndex)('fixtures_fpl_id_idx').on(table.fplId),
    eventIdx: (0, pg_core_1.index)('fixtures_event_idx').on(table.event),
    teamHIdx: (0, pg_core_1.index)('fixtures_team_h_idx').on(table.teamH),
    teamAIdx: (0, pg_core_1.index)('fixtures_team_a_idx').on(table.teamA),
    kickoffTimeIdx: (0, pg_core_1.index)('fixtures_kickoff_time_idx').on(table.kickoffTime),
}));
exports.gameweeks = (0, pg_core_1.pgTable)('gameweeks', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    fplId: (0, pg_core_1.integer)('fpl_id').notNull().unique(),
    name: (0, pg_core_1.varchar)('name', { length: 50 }).notNull(),
    deadlineTime: (0, pg_core_1.timestamp)('deadline_time').notNull(),
    averageEntryScore: (0, pg_core_1.integer)('average_entry_score'),
    finished: (0, pg_core_1.boolean)('finished').notNull().default(false),
    dataChecked: (0, pg_core_1.boolean)('data_checked').notNull().default(false),
    highestScore: (0, pg_core_1.integer)('highest_score'),
    isPrevious: (0, pg_core_1.boolean)('is_previous').notNull().default(false),
    isCurrent: (0, pg_core_1.boolean)('is_current').notNull().default(false),
    isNext: (0, pg_core_1.boolean)('is_next').notNull().default(false),
    mostSelected: (0, pg_core_1.integer)('most_selected'),
    mostTransferredIn: (0, pg_core_1.integer)('most_transferred_in'),
    topElement: (0, pg_core_1.integer)('top_element'),
    topElementPoints: (0, pg_core_1.integer)('top_element_points'),
    transfersMade: (0, pg_core_1.integer)('transfers_made'),
    mostCaptained: (0, pg_core_1.integer)('most_captained'),
    mostViceCaptained: (0, pg_core_1.integer)('most_vice_captained'),
    chipPlays: (0, pg_core_1.json)('chip_plays').$type(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => ({
    fplIdIdx: (0, pg_core_1.uniqueIndex)('gameweeks_fpl_id_idx').on(table.fplId),
    currentIdx: (0, pg_core_1.index)('gameweeks_current_idx').on(table.isCurrent),
}));
// ============================================
// Player History & Stats
// ============================================
exports.playerHistory = (0, pg_core_1.pgTable)('player_history', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    playerId: (0, pg_core_1.integer)('player_id').references(() => exports.players.id).notNull(),
    gw: (0, pg_core_1.integer)('gw').notNull(),
    opponentTeam: (0, pg_core_1.integer)('opponent_team').references(() => exports.teams.id).notNull(),
    wasHome: (0, pg_core_1.boolean)('was_home').notNull(),
    minutes: (0, pg_core_1.integer)('minutes').notNull().default(0),
    goalsScored: (0, pg_core_1.integer)('goals_scored').notNull().default(0),
    assists: (0, pg_core_1.integer)('assists').notNull().default(0),
    cleanSheets: (0, pg_core_1.integer)('clean_sheets').notNull().default(0),
    goalsConceded: (0, pg_core_1.integer)('goals_conceded').notNull().default(0),
    bps: (0, pg_core_1.integer)('bps').notNull().default(0),
    bonus: (0, pg_core_1.integer)('bonus').notNull().default(0),
    totalPoints: (0, pg_core_1.integer)('total_points').notNull().default(0),
    value: (0, pg_core_1.integer)('value').notNull(),
    selected: (0, pg_core_1.integer)('selected').notNull().default(0),
    transfersIn: (0, pg_core_1.integer)('transfers_in').notNull().default(0),
    transfersOut: (0, pg_core_1.integer)('transfers_out').notNull().default(0),
    xG: (0, pg_core_1.real)('xg'),
    xA: (0, pg_core_1.real)('xa'),
    npxG: (0, pg_core_1.real)('npxg'),
    npxGChain: (0, pg_core_1.real)('npxg_chain'),
    shots: (0, pg_core_1.integer)('shots'),
    keyPasses: (0, pg_core_1.integer)('key_passes'),
    influence: (0, pg_core_1.real)('influence'),
    creativity: (0, pg_core_1.real)('creativity'),
    threat: (0, pg_core_1.real)('threat'),
    ictIndex: (0, pg_core_1.real)('ict_index'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
}, (table) => ({
    playerGwIdx: (0, pg_core_1.uniqueIndex)('player_history_player_gw_idx').on(table.playerId, table.gw),
    gwIdx: (0, pg_core_1.index)('player_history_gw_idx').on(table.gw),
}));
exports.xgStats = (0, pg_core_1.pgTable)('xg_stats', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    playerId: (0, pg_core_1.integer)('player_id').references(() => exports.players.id).notNull(),
    season: (0, pg_core_1.varchar)('season', { length: 10 }).notNull(),
    xGPer90: (0, pg_core_1.real)('xg_per90').notNull().default(0),
    xAPer90: (0, pg_core_1.real)('xa_per90').notNull().default(0),
    npxGPer90: (0, pg_core_1.real)('npxg_per90').notNull().default(0),
    shotsPer90: (0, pg_core_1.real)('shots_per90').notNull().default(0),
    keyPassesPer90: (0, pg_core_1.real)('key_passes_per90').notNull().default(0),
    xGChainPer90: (0, pg_core_1.real)('xg_chain_per90'),
    xGBuildup: (0, pg_core_1.real)('xg_buildup'),
    ratingForm: (0, pg_core_1.real)('rating_form'),
    teamAttackStrength: (0, pg_core_1.real)('team_attack_strength'),
    teamDefenceStrength: (0, pg_core_1.real)('team_defence_strength'),
    source: (0, exports.xgSourceEnum)('source').notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => ({
    playerSeasonIdx: (0, pg_core_1.uniqueIndex)('xg_stats_player_season_source_idx').on(table.playerId, table.season, table.source),
}));
// ============================================
// User Tables
// ============================================
exports.users = (0, pg_core_1.pgTable)('users', {
    id: (0, pg_core_1.varchar)('id', { length: 36 }).primaryKey(),
    email: (0, pg_core_1.varchar)('email', { length: 255 }).notNull().unique(),
    hashedPassword: (0, pg_core_1.varchar)('hashed_password', { length: 255 }).notNull(),
    fplTeamId: (0, pg_core_1.integer)('fpl_team_id'),
    subscriptionTier: (0, exports.subscriptionTierEnum)('subscription_tier').notNull().default('free'),
    stripeCustomerId: (0, pg_core_1.varchar)('stripe_customer_id', { length: 255 }),
    stripeSubscriptionId: (0, pg_core_1.varchar)('stripe_subscription_id', { length: 255 }),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => ({
    emailIdx: (0, pg_core_1.uniqueIndex)('users_email_idx').on(table.email),
    stripeCustomerIdx: (0, pg_core_1.index)('users_stripe_customer_idx').on(table.stripeCustomerId),
}));
exports.userPlans = (0, pg_core_1.pgTable)('user_plans', {
    id: (0, pg_core_1.varchar)('id', { length: 36 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 36 }).references(() => exports.users.id).notNull(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    startGw: (0, pg_core_1.integer)('start_gw').notNull(),
    endGw: (0, pg_core_1.integer)('end_gw').notNull(),
    planJson: (0, pg_core_1.json)('plan_json').$type().notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => ({
    userIdIdx: (0, pg_core_1.index)('user_plans_user_id_idx').on(table.userId),
}));
exports.userSquads = (0, pg_core_1.pgTable)('user_squads', {
    id: (0, pg_core_1.varchar)('id', { length: 36 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 36 }).references(() => exports.users.id).notNull(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    gw: (0, pg_core_1.integer)('gw').notNull(),
    formation: (0, pg_core_1.varchar)('formation', { length: 10 }).notNull(),
    captain: (0, pg_core_1.integer)('captain').notNull(),
    viceCaptain: (0, pg_core_1.integer)('vice_captain').notNull(),
    bank: (0, pg_core_1.real)('bank').notNull().default(0),
    freeTransfers: (0, pg_core_1.integer)('free_transfers').notNull().default(1),
    wildcard1Used: (0, pg_core_1.boolean)('wildcard1_used').notNull().default(false),
    wildcard2Used: (0, pg_core_1.boolean)('wildcard2_used').notNull().default(false),
    freehitUsed: (0, pg_core_1.boolean)('freehit_used').notNull().default(false),
    benchboostUsed: (0, pg_core_1.boolean)('benchboost_used').notNull().default(false),
    triplecaptainUsed: (0, pg_core_1.boolean)('triplecaptain_used').notNull().default(false),
    players: (0, pg_core_1.json)('players').$type().notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => ({
    userIdIdx: (0, pg_core_1.index)('user_squads_user_id_idx').on(table.userId),
}));
// ============================================
// Expected Points & Risk Models
// ============================================
exports.expectedPoints = (0, pg_core_1.pgTable)('expected_points', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    playerId: (0, pg_core_1.integer)('player_id').references(() => exports.players.id).notNull(),
    gw: (0, pg_core_1.integer)('gw').notNull(),
    xpBase: (0, pg_core_1.real)('xp_base').notNull().default(0),
    xpGoal: (0, pg_core_1.real)('xp_goal').notNull().default(0),
    xpAssist: (0, pg_core_1.real)('xp_assist').notNull().default(0),
    xpClean: (0, pg_core_1.real)('xp_clean').notNull().default(0),
    xpBonus: (0, pg_core_1.real)('xp_bonus').notNull().default(0),
    xpTotal: (0, pg_core_1.real)('xp_total').notNull().default(0),
    xMinutes: (0, pg_core_1.real)('x_minutes').notNull().default(0),
    pMinutes60Plus: (0, pg_core_1.real)('p_minutes_60_plus').notNull().default(0),
    pMinutes1to59: (0, pg_core_1.real)('p_minutes_1_to_59').notNull().default(0),
    pMinutes0: (0, pg_core_1.real)('p_minutes_0').notNull().default(0),
    modelVersion: (0, pg_core_1.varchar)('model_version', { length: 20 }).notNull(),
    calculatedAt: (0, pg_core_1.timestamp)('calculated_at').defaultNow().notNull(),
}, (table) => ({
    playerGwIdx: (0, pg_core_1.uniqueIndex)('expected_points_player_gw_idx').on(table.playerId, table.gw, table.modelVersion),
    gwIdx: (0, pg_core_1.index)('expected_points_gw_idx').on(table.gw),
    xpTotalIdx: (0, pg_core_1.index)('expected_points_xp_total_idx').on(table.xpTotal),
}));
exports.riskModels = (0, pg_core_1.pgTable)('risk_models', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    playerId: (0, pg_core_1.integer)('player_id').references(() => exports.players.id).notNull().unique(),
    rotationRisk: (0, pg_core_1.real)('rotation_risk').notNull().default(0),
    injuryRisk: (0, pg_core_1.real)('injury_risk').notNull().default(0),
    yellowCardRisk: (0, pg_core_1.real)('yellow_card_risk').notNull().default(0),
    fatigueScore: (0, pg_core_1.real)('fatigue_score').notNull().default(0),
    confidenceScore: (0, pg_core_1.real)('confidence_score').notNull().default(0),
    factors: (0, pg_core_1.json)('factors').$type().notNull().default([]),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow().notNull(),
}, (table) => ({
    playerIdIdx: (0, pg_core_1.uniqueIndex)('risk_models_player_id_idx').on(table.playerId),
}));
// ============================================
// Template Analysis
// ============================================
exports.templateSnapshots = (0, pg_core_1.pgTable)('template_snapshots', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    rankBracket: (0, exports.rankBracketEnum)('rank_bracket').notNull(),
    playerId: (0, pg_core_1.integer)('player_id').references(() => exports.players.id).notNull(),
    ownership: (0, pg_core_1.real)('ownership').notNull().default(0),
    captaincyRate: (0, pg_core_1.real)('captaincy_rate').notNull().default(0),
    effectiveOwnership: (0, pg_core_1.real)('effective_ownership').notNull().default(0),
    benchRate: (0, pg_core_1.real)('bench_rate').notNull().default(0),
    gw: (0, pg_core_1.integer)('gw').notNull(),
    timestamp: (0, pg_core_1.timestamp)('timestamp').defaultNow().notNull(),
}, (table) => ({
    bracketGwIdx: (0, pg_core_1.index)('template_snapshots_bracket_gw_idx').on(table.rankBracket, table.gw),
    playerIdx: (0, pg_core_1.index)('template_snapshots_player_idx').on(table.playerId),
    timestampIdx: (0, pg_core_1.index)('template_snapshots_timestamp_idx').on(table.timestamp),
}));
// ============================================
// Betting Odds
// ============================================
exports.matchOdds = (0, pg_core_1.pgTable)('match_odds', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    fixtureId: (0, pg_core_1.integer)('fixture_id').references(() => exports.fixtures.id).notNull(),
    homeWinOdds: (0, pg_core_1.real)('home_win_odds').notNull(),
    drawOdds: (0, pg_core_1.real)('draw_odds').notNull(),
    awayWinOdds: (0, pg_core_1.real)('away_win_odds').notNull(),
    homeWinProb: (0, pg_core_1.real)('home_win_prob').notNull(),
    drawProb: (0, pg_core_1.real)('draw_prob').notNull(),
    awayWinProb: (0, pg_core_1.real)('away_win_prob').notNull(),
    over25Odds: (0, pg_core_1.real)('over_25_odds'),
    under25Odds: (0, pg_core_1.real)('under_25_odds'),
    bttsYesOdds: (0, pg_core_1.real)('btts_yes_odds'),
    bttsNoOdds: (0, pg_core_1.real)('btts_no_odds'),
    homeCleanSheetProb: (0, pg_core_1.real)('home_clean_sheet_prob'),
    awayCleanSheetProb: (0, pg_core_1.real)('away_clean_sheet_prob'),
    impliedHomeGoals: (0, pg_core_1.real)('implied_home_goals'),
    impliedAwayGoals: (0, pg_core_1.real)('implied_away_goals'),
    source: (0, pg_core_1.varchar)('source', { length: 100 }).notNull(),
    scrapedAt: (0, pg_core_1.timestamp)('scraped_at').defaultNow().notNull(),
}, (table) => ({
    fixtureIdx: (0, pg_core_1.index)('match_odds_fixture_idx').on(table.fixtureId),
}));
exports.anytimeScorerOdds = (0, pg_core_1.pgTable)('anytime_scorer_odds', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    fixtureId: (0, pg_core_1.integer)('fixture_id').references(() => exports.fixtures.id).notNull(),
    playerId: (0, pg_core_1.integer)('player_id').references(() => exports.players.id).notNull(),
    odds: (0, pg_core_1.real)('odds').notNull(),
    impliedProb: (0, pg_core_1.real)('implied_prob').notNull(),
    scrapedAt: (0, pg_core_1.timestamp)('scraped_at').defaultNow().notNull(),
}, (table) => ({
    fixturePlayerIdx: (0, pg_core_1.index)('anytime_scorer_odds_fixture_player_idx').on(table.fixtureId, table.playerId),
}));
// ============================================
// News & Sentiment
// ============================================
exports.newsItems = (0, pg_core_1.pgTable)('news_items', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    playerId: (0, pg_core_1.integer)('player_id').references(() => exports.players.id),
    teamId: (0, pg_core_1.integer)('team_id').references(() => exports.teams.id),
    title: (0, pg_core_1.varchar)('title', { length: 500 }).notNull(),
    content: (0, pg_core_1.text)('content').notNull(),
    source: (0, pg_core_1.varchar)('source', { length: 100 }).notNull(),
    url: (0, pg_core_1.varchar)('url', { length: 500 }).notNull(),
    publishedAt: (0, pg_core_1.timestamp)('published_at').notNull(),
    classification: (0, exports.newsClassificationEnum)('classification').notNull(),
    sentiment: (0, pg_core_1.real)('sentiment').notNull().default(0),
    entities: (0, pg_core_1.json)('entities').$type().notNull().default([]),
    scrapedAt: (0, pg_core_1.timestamp)('scraped_at').defaultNow().notNull(),
}, (table) => ({
    playerIdx: (0, pg_core_1.index)('news_items_player_idx').on(table.playerId),
    teamIdx: (0, pg_core_1.index)('news_items_team_idx').on(table.teamId),
    classificationIdx: (0, pg_core_1.index)('news_items_classification_idx').on(table.classification),
    publishedAtIdx: (0, pg_core_1.index)('news_items_published_at_idx').on(table.publishedAt),
}));
// ============================================
// Simulation Results
// ============================================
exports.simulationResults = (0, pg_core_1.pgTable)('simulation_results', {
    id: (0, pg_core_1.varchar)('id', { length: 36 }).primaryKey(),
    userId: (0, pg_core_1.varchar)('user_id', { length: 36 }).references(() => exports.users.id).notNull(),
    squadId: (0, pg_core_1.varchar)('squad_id', { length: 36 }).references(() => exports.userSquads.id),
    config: (0, pg_core_1.json)('config').$type().notNull(),
    results: (0, pg_core_1.json)('results').$type().notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
}, (table) => ({
    userIdIdx: (0, pg_core_1.index)('simulation_results_user_id_idx').on(table.userId),
}));
// ============================================
// Price Change Tracking
// ============================================
exports.priceChangeAlerts = (0, pg_core_1.pgTable)('price_change_alerts', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    playerId: (0, pg_core_1.integer)('player_id').references(() => exports.players.id).notNull(),
    currentPrice: (0, pg_core_1.real)('current_price').notNull(),
    projectedPrice: (0, pg_core_1.real)('projected_price').notNull(),
    changeDirection: (0, pg_core_1.varchar)('change_direction', { length: 10 }).notNull(),
    changeAmount: (0, pg_core_1.real)('change_amount').notNull(),
    probability: (0, pg_core_1.real)('probability').notNull(),
    targetPercentage: (0, pg_core_1.real)('target_percentage').notNull(),
    currentPercentage: (0, pg_core_1.real)('current_percentage').notNull(),
    resolved: (0, pg_core_1.boolean)('resolved').notNull().default(false),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
}, (table) => ({
    playerIdx: (0, pg_core_1.index)('price_change_alerts_player_idx').on(table.playerId),
    resolvedIdx: (0, pg_core_1.index)('price_change_alerts_resolved_idx').on(table.resolved),
}));
// ============================================
// Job Queue (for tracking)
// ============================================
exports.jobHistory = (0, pg_core_1.pgTable)('job_history', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    jobType: (0, pg_core_1.varchar)('job_type', { length: 100 }).notNull(),
    status: (0, pg_core_1.varchar)('status', { length: 20 }).notNull(),
    payload: (0, pg_core_1.json)('payload'),
    result: (0, pg_core_1.json)('result'),
    error: (0, pg_core_1.text)('error'),
    duration: (0, pg_core_1.integer)('duration'),
    startedAt: (0, pg_core_1.timestamp)('started_at').notNull(),
    completedAt: (0, pg_core_1.timestamp)('completed_at'),
}, (table) => ({
    jobTypeIdx: (0, pg_core_1.index)('job_history_job_type_idx').on(table.jobType),
    statusIdx: (0, pg_core_1.index)('job_history_status_idx').on(table.status),
    startedAtIdx: (0, pg_core_1.index)('job_history_started_at_idx').on(table.startedAt),
}));
// ============================================
// Player Name Mapping (for external sources)
// ============================================
exports.playerNameMapping = (0, pg_core_1.pgTable)('player_name_mapping', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    playerId: (0, pg_core_1.integer)('player_id').references(() => exports.players.id).notNull(),
    source: (0, pg_core_1.varchar)('source', { length: 50 }).notNull(),
    externalName: (0, pg_core_1.varchar)('external_name', { length: 200 }).notNull(),
    externalId: (0, pg_core_1.varchar)('external_id', { length: 50 }),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
}, (table) => ({
    playerSourceIdx: (0, pg_core_1.uniqueIndex)('player_name_mapping_player_source_idx').on(table.playerId, table.source),
    externalNameIdx: (0, pg_core_1.index)('player_name_mapping_external_name_idx').on(table.externalName),
}));
//# sourceMappingURL=schema.js.map