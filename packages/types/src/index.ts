// ============================================
// FPL App Type Definitions
// ============================================

// ============================================
// Core Domain Types
// ============================================

export interface Player {
  id: number;
  fplId: number;
  name: string;
  webName: string;
  teamId: number;
  position: Position;
  price: number;
  ownership: number;
  status: PlayerStatus;
  news: string | null;
  photo: string | null;
  nowCost: number;
  chanceOfPlayingNextRound: number | null;
  chanceOfPlayingThisRound: number | null;
  selectedByPercent: number;
  form: number;
  pointsPerGame: number;
  totalPoints: number;
  minutes: number;
  goalsScored: number;
  assists: number;
  cleanSheets: number;
  goalsConceded: number;
  ownGoals: number;
  penaltiesSaved: number;
  penaltiesMissed: number;
  yellowCards: number;
  redCards: number;
  saves: number;
  bonus: number;
  bps: number;
  influence: number;
  creativity: number;
  threat: number;
  ictIndex: number;
  createdAt: Date;
  updatedAt: Date;
}

export type Position = 'GKP' | 'DEF' | 'MID' | 'FWD';
export type PlayerStatus = 'a' | 'd' | 'i' | 's' | 'u' | 'n';

export interface Team {
  id: number;
  fplId: number;
  name: string;
  shortName: string;
  code: number;
  strengthAttackHome: number;
  strengthAttackAway: number;
  strengthDefenceHome: number;
  strengthDefenceAway: number;
  strengthOverallHome: number;
  strengthOverallAway: number;
  xGFor: number | null;
  xGAgainst: number | null;
  xGForPer90: number | null;
  xGAgainstPer90: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Fixture {
  id: number;
  fplId: number;
  event: number | null;
  teamH: number;
  teamA: number;
  teamHScore: number | null;
  teamAScore: number | null;
  difficultyH: number;
  difficultyA: number;
  kickoffTime: Date;
  finished: boolean;
  finishedProvisional: boolean;
  started: boolean;
  minutes: number;
  provisionalStartTime: boolean;
  stats: FixtureStats[];
  createdAt: Date;
  updatedAt: Date;
}

export interface FixtureStats {
  identifier: string;
  a: { value: number; element: number }[];
  h: { value: number; element: number }[];
}

export interface PlayerHistory {
  id: number;
  playerId: number;
  gw: number;
  opponentTeam: number;
  wasHome: boolean;
  minutes: number;
  goalsScored: number;
  assists: number;
  cleanSheets: number;
  goalsConceded: number;
  bps: number;
  bonus: number;
  totalPoints: number;
  value: number;
  selected: number;
  transfers_in: number;
  transfers_out: number;
  xG: number | null;
  xA: number | null;
  npxG: number | null;
  npxGChain: number | null;
  shots: number | null;
  keyPasses: number | null;
  createdAt: Date;
}

// ============================================
// Advanced Stats Types (xG)
// ============================================

export interface XGStats {
  id: number;
  playerId: number;
  season: string;
  xGPer90: number;
  xAPer90: number;
  npxGPer90: number;
  shotsPer90: number;
  keyPassesPer90: number;
  xGChainPer90: number | null;
  xGBuildup: number | null;
  ratingForm: number | null;
  teamAttackStrength: number | null;
  teamDefenceStrength: number | null;
  source: 'understat' | 'fbref';
  updatedAt: Date;
}

export interface UnderstatPlayer {
  id: number;
  playerName: string;
  games: number;
  time: number;
  goals: number;
  xG: number;
  assists: number;
  xA: number;
  shots: number;
  keyPasses: number;
  yellowCards: number;
  redCards: number;
  position: string;
  teamTitle: string;
  npg: number;
  npxG: number;
  xGChain: number;
  xGBuildup: number;
}

export interface FBRefStats {
  playerId: number;
  shotsPer90: number;
  xGPer90: number;
  npxGPer90: number;
  xAPer90: number;
  keyPassesPer90: number;
  shotCreatingActions: number;
  goalCreatingActions: number;
  passCompletionPct: number;
  progressivePasses: number;
  progressiveCarries: number;
  tackles: number;
  interceptions: number;
  blocks: number;
}

// ============================================
// User & Authentication Types
// ============================================

export interface User {
  id: string;
  email: string;
  hashedPassword: string;
  fplTeamId: number | null;
  subscriptionTier: SubscriptionTier;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type SubscriptionTier = 'free' | 'plus' | 'elite';

export interface UserPlan {
  id: string;
  userId: string;
  name: string;
  startGw: number;
  endGw: number;
  planJson: TransferPlan;
  createdAt: Date;
  updatedAt: Date;
}

export interface TransferPlan {
  moves: TransferMove[];
  chips: ChipUsage[];
  projectedPoints: number;
  projectedBank: number;
}

export interface TransferMove {
  gw: number;
  playerOutId: number;
  playerInId: number;
  costChange: number;
  xpChange: number;
  isFreeTransfer: boolean;
}

export interface ChipUsage {
  gw: number;
  chip: ChipType;
  expectedBoost: number;
}

export type ChipType = 'wildcard' | 'freehit' | 'benchboost' | 'triplecaptain';

// ============================================
// Expected Points & Forecasting Types
// ============================================

export interface ExpectedPoints {
  id: number;
  playerId: number;
  gw: number;
  xpBase: number;
  xpGoal: number;
  xpAssist: number;
  xpClean: number;
  xpBonus: number;
  xpTotal: number;
  xMinutes: number;
  pMinutes60Plus: number;
  pMinutes1to59: number;
  pMinutes0: number;
  modelVersion: string;
  calculatedAt: Date;
}

export interface RiskModel {
  id: number;
  playerId: number;
  rotationRisk: number;
  injuryRisk: number;
  yellowCardRisk: number;
  fatigueScore: number;
  confidenceScore: number;
  factors: RiskFactor[];
  updatedAt: Date;
}

export interface RiskFactor {
  type: 'injury' | 'rotation' | 'suspension' | 'competition' | 'fatigue';
  description: string;
  impact: number;
  source: string;
}

// ============================================
// Monte Carlo Simulation Types
// ============================================

export interface SimulationConfig {
  iterations: number;
  startGw: number;
  endGw: number;
  includeChips: boolean;
  includeTransfers: boolean;
  uncertaintyLevel: 'low' | 'medium' | 'high';
}

export interface SimulationResult {
  id: string;
  userId: string;
  config: SimulationConfig;
  squadId: string;
  results: SimulationOutcome;
  createdAt: Date;
}

export interface SimulationOutcome {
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
  weeklyBreakdown: WeeklySimResult[];
}

export interface WeeklySimResult {
  gw: number;
  meanPoints: number;
  medianPoints: number;
  stdDev: number;
  percentile5: number;
  percentile95: number;
}

// ============================================
// Template Analysis Types
// ============================================

export interface TemplateSnapshot {
  id: number;
  rankBracket: RankBracket;
  playerId: number;
  ownership: number;
  captaincyRate: number;
  effectiveOwnership: number;
  benchRate: number;
  timestamp: Date;
}

export type RankBracket = 'top100' | 'top1k' | 'top10k' | 'top100k' | 'overall';

export interface TemplateTeam {
  gw: number;
  rankBracket: RankBracket;
  players: TemplatePlayer[];
  totalOwnership: number;
  templateScore: number;
  timestamp: Date;
}

export interface TemplatePlayer {
  playerId: number;
  playerName: string;
  position: Position;
  teamId: number;
  ownership: number;
  captaincyRate: number;
  effectiveOwnership: number;
  isDifferential: boolean;
}

// ============================================
// Betting Odds Types
// ============================================

export interface MatchOdds {
  id: number;
  fixtureId: number;
  homeWinOdds: number;
  drawOdds: number;
  awayWinOdds: number;
  homeWinProb: number;
  drawProb: number;
  awayWinProb: number;
  over25Odds: number;
  under25Odds: number;
  bttsYesOdds: number;
  bttsNoOdds: number;
  homeCleanSheetProb: number;
  awayCleanSheetProb: number;
  impliedHomeGoals: number;
  impliedAwayGoals: number;
  source: string;
  scrapedAt: Date;
}

export interface AnytimeScorerOdds {
  id: number;
  fixtureId: number;
  playerId: number;
  odds: number;
  impliedProb: number;
  scrapedAt: Date;
}

// ============================================
// News & Sentiment Types
// ============================================

export interface NewsItem {
  id: number;
  playerId: number | null;
  teamId: number | null;
  title: string;
  content: string;
  source: string;
  url: string;
  publishedAt: Date;
  classification: NewsClassification;
  sentiment: number;
  entities: NewsEntity[];
  scrapedAt: Date;
}

export type NewsClassification = 'injury' | 'rotation' | 'quote' | 'transfer' | 'irrelevant';

export interface NewsEntity {
  type: 'player' | 'team' | 'bodypart' | 'duration' | 'competition';
  value: string;
  confidence: number;
}

// ============================================
// Squad Builder Types
// ============================================

export interface Squad {
  id: string;
  userId: string;
  name: string;
  players: SquadPlayer[];
  formation: Formation;
  captain: number;
  viceCaptain: number;
  bank: number;
  freeTransfers: number;
  chips: ChipStatus;
  gw: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SquadPlayer {
  playerId: number;
  position: Position;
  isBenched: boolean;
  benchOrder: number | null;
  purchasePrice: number;
}

export type Formation = '343' | '352' | '433' | '442' | '451' | '532' | '541' | '523';

export interface ChipStatus {
  wildcard1Used: boolean;
  wildcard2Used: boolean;
  freehitUsed: boolean;
  benchboostUsed: boolean;
  triplecaptainUsed: boolean;
}

// ============================================
// API Response Types
// ============================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: ApiMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiMeta {
  page?: number;
  perPage?: number;
  total?: number;
  totalPages?: number;
  lastUpdated?: Date;
}

// ============================================
// FPL API Raw Response Types
// ============================================

export interface FPLBootstrapStatic {
  events: FPLEvent[];
  game_settings: FPLGameSettings;
  phases: FPLPhase[];
  teams: FPLTeam[];
  total_players: number;
  elements: FPLElement[];
  element_stats: FPLElementStat[];
  element_types: FPLElementType[];
}

export interface FPLEvent {
  id: number;
  name: string;
  deadline_time: string;
  average_entry_score: number;
  finished: boolean;
  data_checked: boolean;
  highest_scoring_entry: number | null;
  deadline_time_epoch: number;
  deadline_time_game_offset: number;
  highest_score: number | null;
  is_previous: boolean;
  is_current: boolean;
  is_next: boolean;
  cup_leagues_created: boolean;
  h2h_ko_matches_created: boolean;
  chip_plays: { chip_name: string; num_played: number }[];
  most_selected: number | null;
  most_transferred_in: number | null;
  top_element: number | null;
  top_element_info: { id: number; points: number } | null;
  transfers_made: number;
  most_captained: number | null;
  most_vice_captained: number | null;
}

export interface FPLGameSettings {
  league_join_private_max: number;
  league_join_public_max: number;
  league_max_size_public_classic: number;
  league_max_size_public_h2h: number;
  league_max_size_private_h2h: number;
  league_max_ko_rounds_private_h2h: number;
  league_prefix_public: string;
  league_points_h2h_win: number;
  league_points_h2h_lose: number;
  league_points_h2h_draw: number;
  league_ko_first_instead_of_random: boolean;
  cup_start_event_id: number | null;
  cup_stop_event_id: number | null;
  cup_qualifying_method: string | null;
  cup_type: string | null;
  squad_squadplay: number;
  squad_squadsize: number;
  squad_team_limit: number;
  squad_total_spend: number;
  ui_currency_multiplier: number;
  ui_use_special_shirts: boolean;
  ui_special_shirt_exclusions: number[];
  stats_form_days: number;
  sys_vice_captain_enabled: boolean;
  transfers_cap: number;
  transfers_sell_on_fee: number;
  league_h2h_tiebreak_stats: string[];
  timezone: string;
}

export interface FPLPhase {
  id: number;
  name: string;
  start_event: number;
  stop_event: number;
}

export interface FPLTeam {
  code: number;
  draw: number;
  form: string | null;
  id: number;
  loss: number;
  name: string;
  played: number;
  points: number;
  position: number;
  short_name: string;
  strength: number;
  team_division: null;
  unavailable: boolean;
  win: number;
  strength_overall_home: number;
  strength_overall_away: number;
  strength_attack_home: number;
  strength_attack_away: number;
  strength_defence_home: number;
  strength_defence_away: number;
  pulse_id: number;
}

export interface FPLElement {
  chance_of_playing_next_round: number | null;
  chance_of_playing_this_round: number | null;
  code: number;
  cost_change_event: number;
  cost_change_event_fall: number;
  cost_change_start: number;
  cost_change_start_fall: number;
  dreamteam_count: number;
  element_type: number;
  ep_next: string | null;
  ep_this: string | null;
  event_points: number;
  first_name: string;
  form: string;
  id: number;
  in_dreamteam: boolean;
  news: string;
  news_added: string | null;
  now_cost: number;
  photo: string;
  points_per_game: string;
  second_name: string;
  selected_by_percent: string;
  special: boolean;
  squad_number: number | null;
  status: string;
  team: number;
  team_code: number;
  total_points: number;
  transfers_in: number;
  transfers_in_event: number;
  transfers_out: number;
  transfers_out_event: number;
  value_form: string;
  value_season: string;
  web_name: string;
  minutes: number;
  goals_scored: number;
  assists: number;
  clean_sheets: number;
  goals_conceded: number;
  own_goals: number;
  penalties_saved: number;
  penalties_missed: number;
  yellow_cards: number;
  red_cards: number;
  saves: number;
  bonus: number;
  bps: number;
  influence: string;
  creativity: string;
  threat: string;
  ict_index: string;
  starts: number;
  expected_goals: string;
  expected_assists: string;
  expected_goal_involvements: string;
  expected_goals_conceded: string;
  influence_rank: number;
  influence_rank_type: number;
  creativity_rank: number;
  creativity_rank_type: number;
  threat_rank: number;
  threat_rank_type: number;
  ict_index_rank: number;
  ict_index_rank_type: number;
  corners_and_indirect_freekicks_order: number | null;
  corners_and_indirect_freekicks_text: string;
  direct_freekicks_order: number | null;
  direct_freekicks_text: string;
  penalties_order: number | null;
  penalties_text: string;
  expected_goals_per_90: number;
  saves_per_90: number;
  expected_assists_per_90: number;
  expected_goal_involvements_per_90: number;
  expected_goals_conceded_per_90: number;
  goals_conceded_per_90: number;
  now_cost_rank: number;
  now_cost_rank_type: number;
  form_rank: number;
  form_rank_type: number;
  points_per_game_rank: number;
  points_per_game_rank_type: number;
  selected_rank: number;
  selected_rank_type: number;
  starts_per_90: number;
  clean_sheets_per_90: number;
}

export interface FPLElementStat {
  label: string;
  name: string;
}

export interface FPLElementType {
  id: number;
  plural_name: string;
  plural_name_short: string;
  singular_name: string;
  singular_name_short: string;
  squad_select: number;
  squad_min_play: number;
  squad_max_play: number;
  ui_shirt_specific: boolean;
  sub_positions_locked: number[];
  element_count: number;
}

export interface FPLFixture {
  code: number;
  event: number | null;
  finished: boolean;
  finished_provisional: boolean;
  id: number;
  kickoff_time: string | null;
  minutes: number;
  provisional_start_time: boolean;
  started: boolean;
  team_a: number;
  team_a_score: number | null;
  team_h: number;
  team_h_score: number | null;
  stats: {
    identifier: string;
    a: { value: number; element: number }[];
    h: { value: number; element: number }[];
  }[];
  team_h_difficulty: number;
  team_a_difficulty: number;
  pulse_id: number;
}

export interface FPLLiveEvent {
  elements: FPLLiveElement[];
}

export interface FPLLiveElement {
  id: number;
  stats: {
    minutes: number;
    goals_scored: number;
    assists: number;
    clean_sheets: number;
    goals_conceded: number;
    own_goals: number;
    penalties_saved: number;
    penalties_missed: number;
    yellow_cards: number;
    red_cards: number;
    saves: number;
    bonus: number;
    bps: number;
    influence: string;
    creativity: string;
    threat: string;
    ict_index: string;
    starts: number;
    expected_goals: string;
    expected_assists: string;
    expected_goal_involvements: string;
    expected_goals_conceded: string;
    total_points: number;
    in_dreamteam: boolean;
  };
  explain: {
    fixture: number;
    stats: { identifier: string; points: number; value: number }[];
  }[];
}

export interface FPLElementSummary {
  fixtures: FPLElementFixture[];
  history: FPLElementHistory[];
  history_past: FPLElementHistoryPast[];
}

export interface FPLElementFixture {
  id: number;
  code: number;
  team_h: number;
  team_h_score: number | null;
  team_a: number;
  team_a_score: number | null;
  event: number | null;
  finished: boolean;
  minutes: number;
  provisional_start_time: boolean;
  kickoff_time: string | null;
  event_name: string;
  is_home: boolean;
  difficulty: number;
}

export interface FPLElementHistory {
  element: number;
  fixture: number;
  opponent_team: number;
  total_points: number;
  was_home: boolean;
  kickoff_time: string;
  team_h_score: number;
  team_a_score: number;
  round: number;
  minutes: number;
  goals_scored: number;
  assists: number;
  clean_sheets: number;
  goals_conceded: number;
  own_goals: number;
  penalties_saved: number;
  penalties_missed: number;
  yellow_cards: number;
  red_cards: number;
  saves: number;
  bonus: number;
  bps: number;
  influence: string;
  creativity: string;
  threat: string;
  ict_index: string;
  starts: number;
  expected_goals: string;
  expected_assists: string;
  expected_goal_involvements: string;
  expected_goals_conceded: string;
  value: number;
  transfers_balance: number;
  selected: number;
  transfers_in: number;
  transfers_out: number;
}

export interface FPLElementHistoryPast {
  season_name: string;
  element_code: number;
  start_cost: number;
  end_cost: number;
  total_points: number;
  minutes: number;
  goals_scored: number;
  assists: number;
  clean_sheets: number;
  goals_conceded: number;
  own_goals: number;
  penalties_saved: number;
  penalties_missed: number;
  yellow_cards: number;
  red_cards: number;
  saves: number;
  bonus: number;
  bps: number;
  influence: string;
  creativity: string;
  threat: string;
  ict_index: string;
  starts: number;
  expected_goals: string;
  expected_assists: string;
  expected_goal_involvements: string;
  expected_goals_conceded: string;
}

export interface FPLEntry {
  id: number;
  joined_time: string;
  started_event: number;
  favourite_team: number | null;
  player_first_name: string;
  player_last_name: string;
  player_region_id: number;
  player_region_name: string;
  player_region_iso_code_short: string;
  player_region_iso_code_long: string;
  summary_overall_points: number;
  summary_overall_rank: number;
  summary_event_points: number;
  summary_event_rank: number;
  current_event: number;
  leagues: FPLEntryLeagues;
  name: string;
  name_change_blocked: boolean;
  kit: string | null;
  last_deadline_bank: number;
  last_deadline_value: number;
  last_deadline_total_transfers: number;
}

export interface FPLEntryLeagues {
  classic: FPLLeagueSummary[];
  h2h: FPLLeagueSummary[];
  cup: FPLCupStatus;
  cup_matches: unknown[];
}

export interface FPLLeagueSummary {
  id: number;
  name: string;
  short_name: string | null;
  created: string;
  closed: boolean;
  rank: number | null;
  max_entries: number | null;
  league_type: string;
  scoring: string;
  admin_entry: number | null;
  start_event: number;
  entry_can_leave: boolean;
  entry_can_admin: boolean;
  entry_can_invite: boolean;
  has_cup: boolean;
  cup_league: number | null;
  cup_qualified: boolean | null;
  entry_rank: number;
  entry_last_rank: number;
}

export interface FPLCupStatus {
  matches: unknown[];
  status: { qualification_event: number | null; qualification_numbers: number | null; qualification_rank: number | null; qualification_state: string | null };
  cup_league: number | null;
}

export interface FPLEntryPicks {
  active_chip: string | null;
  automatic_subs: FPLAutomaticSub[];
  entry_history: FPLEntryHistory;
  picks: FPLPick[];
}

export interface FPLAutomaticSub {
  entry: number;
  element_in: number;
  element_out: number;
  event: number;
}

export interface FPLEntryHistory {
  event: number;
  points: number;
  total_points: number;
  rank: number;
  rank_sort: number;
  overall_rank: number;
  bank: number;
  value: number;
  event_transfers: number;
  event_transfers_cost: number;
  points_on_bench: number;
}

export interface FPLPick {
  element: number;
  position: number;
  multiplier: number;
  is_captain: boolean;
  is_vice_captain: boolean;
}

export interface FPLLeagueClassicStandings {
  new_entries: FPLLeagueNewEntry;
  last_updated_data: string;
  league: FPLLeagueInfo;
  standings: FPLStandingsPage;
}

export interface FPLLeagueNewEntry {
  has_next: boolean;
  page: number;
  results: FPLNewEntryResult[];
}

export interface FPLNewEntryResult {
  entry: number;
  entry_name: string;
  joined_time: string;
  player_first_name: string;
  player_last_name: string;
}

export interface FPLLeagueInfo {
  id: number;
  name: string;
  created: string;
  closed: boolean;
  max_entries: number | null;
  league_type: string;
  scoring: string;
  admin_entry: number | null;
  start_event: number;
  code_privacy: string;
  has_cup: boolean;
  cup_league: number | null;
  rank: number | null;
}

export interface FPLStandingsPage {
  has_next: boolean;
  page: number;
  results: FPLStandingResult[];
}

export interface FPLStandingResult {
  id: number;
  event_total: number;
  player_name: string;
  rank: number;
  last_rank: number;
  rank_sort: number;
  total: number;
  entry: number;
  entry_name: string;
}

// ============================================
// Worker Queue Types
// ============================================

export type JobType =
  | 'ingest:bootstrap'
  | 'ingest:fixtures'
  | 'ingest:live'
  | 'ingest:player-history'
  | 'ingest:understat'
  | 'ingest:fbref'
  | 'ingest:odds'
  | 'ingest:news'
  | 'ingest:template'
  | 'calculate:expected-points'
  | 'calculate:risk-models'
  | 'calculate:price-changes'
  | 'simulate:season'
  | 'optimize:transfers';

export interface JobPayload {
  type: JobType;
  data: Record<string, unknown>;
  priority?: number;
  attempts?: number;
  delay?: number;
}

export interface JobResult {
  success: boolean;
  data?: unknown;
  error?: string;
  duration: number;
}

// ============================================
// Price Change Types
// ============================================

export interface PriceChangeAlert {
  id: number;
  playerId: number;
  playerName: string;
  currentPrice: number;
  projectedPrice: number;
  changeDirection: 'rise' | 'fall';
  changeAmount: number;
  probability: number;
  targetPercentage: number;
  currentPercentage: number;
  createdAt: Date;
}

// ============================================
// Live Rank Simulation Types
// ============================================

export interface LiveRankSimulation {
  currentRank: number;
  projectedRank: number;
  volatilityIndex: number;
  scenarioTree: ScenarioNode[];
  livePoints: number;
  projectedPoints: number;
  effectiveOwnershipImpact: number;
}

export interface ScenarioNode {
  description: string;
  probability: number;
  pointsImpact: number;
  rankImpact: number;
  children?: ScenarioNode[];
}

// ============================================
// Chip Optimization Types
// ============================================

export interface ChipOptimizationResult {
  chip: ChipType;
  gw: number;
  expectedBoost: number;
  optimalSquad: SquadPlayer[];
  captain: number;
  reasoning: string[];
  alternativeGws: { gw: number; expectedBoost: number }[];
}

export interface WildcardOptimization extends ChipOptimizationResult {
  multiGwProjection: { gw: number; xp: number }[];
  uncertaintyPenalty: number;
}

// ============================================
// Report Types
// ============================================

export interface WeeklyReport {
  id: string;
  userId: string;
  gw: number;
  squadAnalysis: SquadAnalysis;
  transferRecommendations: TransferRecommendation[];
  captaincyPicks: CaptaincyPick[];
  differentials: DifferentialPick[];
  fixtureAnalysis: FixtureAnalysis[];
  generatedAt: Date;
  pdfUrl?: string;
}

export interface SquadAnalysis {
  totalXp: number;
  strengthsByPosition: Record<Position, number>;
  weaknesses: string[];
  templateAlignment: number;
  differentialScore: number;
}

export interface TransferRecommendation {
  playerOut: { id: number; name: string; xp: number };
  playerIn: { id: number; name: string; xp: number };
  xpGain: number;
  reasoning: string;
  priority: 'high' | 'medium' | 'low';
}

export interface CaptaincyPick {
  playerId: number;
  playerName: string;
  xp: number;
  effectiveOwnership: number;
  upside: number;
  reasoning: string;
}

export interface DifferentialPick {
  playerId: number;
  playerName: string;
  ownership: number;
  xp: number;
  xpVsTemplate: number;
  reasoning: string;
}

export interface FixtureAnalysis {
  teamId: number;
  teamName: string;
  gw: number;
  opponent: string;
  isHome: boolean;
  attackRating: number;
  defenceRating: number;
  cleanSheetProb: number;
  expectedGoals: number;
}
