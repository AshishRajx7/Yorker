import type { CricketQuestion, RarityTier } from './question';

export type GameMode = 'daily' | 'competitive';

export type BallOutcomeType =
  | 'runs_1'
  | 'runs_2'
  | 'runs_3'
  | 'runs_4'
  | 'runs_6'
  | 'dot'
  | 'wicket';

export type ShotType =
  | 'cover_drive'
  | 'straight_drive'
  | 'pull_shot'
  | 'cut_shot'
  | 'sweep'
  | 'lofted_drive'
  | 'helicopter_shot'
  | 'defend'
  | 'yorker_miss';

export type MatchPhase =
  | 'READY'
  | 'QUESTION_ACTIVE'
  | 'ANSWER_SUBMITTED'
  | 'DELIVERY_ANIMATION'
  | 'RESULT_DISPLAY'
  | 'GAME_COMPLETE';

export type BallDisplaySymbol = '0' | '1' | '2' | '3' | '4' | '6' | 'W';

export interface BallRecord {
  ballNumber: number; // 1..6
  questionId: string;
  prompt: string;
  outcome: BallOutcomeType;
  shotType: ShotType;
  symbol: BallDisplaySymbol;
  runs: number;
  isWicket: boolean;
  submittedAnswer: string | null;
  canonicalAnswer: string | null;
  rarity: RarityTier | null;
  timeUsedSeconds: number;
  reason: 'correct' | 'wrong_dot' | 'timeout_yorker';
}

export interface DeliveryResultView {
  ballRecord: BallRecord;
  announcement: string;
  arcadeTitle: string | null;
  subtitle: string;
  runsText: string;
  accentHex: string;
  isInningsEnding: boolean;
  endedByWickets: boolean;
  ctaLabel: string;
}

export interface ModeRules {
  id: GameMode;
  name: string;
  subtitle: string;
  totalBalls: number;
  secondsPerBall: number;
  allowRetries: boolean;
  maxWickets: number | null; // null = no wicket cap (Daily Challenge)
}

export interface GameSettings {
  soundEnabled: boolean;
  reducedMotion: boolean;
}

export interface PhaserDeliveryPayload {
  ballNumber: number;
  outcome: BallOutcomeType;
  shotType: ShotType;
  runs: number;
  label: string;
  sublabel: string;
  rarity: RarityTier | null;
  totalRuns: number;
  wickets: number;
  mode: GameMode;
  ballHistory: BallDisplaySymbol[];
}

export interface MatchSummary {
  mode: GameMode;
  totalRuns: number;
  wickets: number;
  ballsPlayed: number;
  balls: BallRecord[];
  highestScoringBall: BallRecord | null;
  highestRarity: RarityTier | null;
  correctCount: number;
  dotCount: number;
  wicketCount: number;
  missedCount: number;
  questions: CricketQuestion[];
}
