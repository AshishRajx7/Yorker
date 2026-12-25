import type {
  BallDisplaySymbol,
  BallOutcomeType,
  BallRecord,
  GameMode,
  MatchSummary,
  ModeRules,
  ShotType,
} from '../types/game';
import type { CricketQuestion, RarityTier } from '../types/question';

export const RARITY_RUNS: Record<RarityTier, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  very_rare: 4,
  legendary: 6,
};

export const RARITY_LABELS: Record<RarityTier, string> = {
  common: 'COMMON',
  uncommon: 'UNCOMMON',
  rare: 'RARE',
  very_rare: 'VERY RARE',
  legendary: 'LEGENDARY',
};

export const RARITY_ARCADE_TITLES: Record<RarityTier, string> = {
  common: 'QUICK SINGLE',
  uncommon: 'CLASSY PLACEMENT',
  rare: 'BRILLIANT FIND',
  very_rare: 'SCREAMER',
  legendary: 'TOP BINZ!',
};

export const RARITY_COLORS: Record<RarityTier, string> = {
  common: '#38bdf8',
  uncommon: '#34d399',
  rare: '#a78bfa',
  very_rare: '#fbbf24',
  legendary: '#f43f5e',
};

export const SHOT_LABELS: Record<ShotType, string> = {
  cover_drive: 'Cover Drive',
  straight_drive: 'Straight Drive',
  pull_shot: 'Pull Shot',
  cut_shot: 'Cut Shot',
  sweep: 'Sweep Shot',
  lofted_drive: 'Lofted Drive',
  helicopter_shot: 'Helicopter Shot',
  defend: 'Forward Defence',
  yorker_miss: 'Clean Bowled (Yorker)',
};

export const MODE_RULES: Record<GameMode, ModeRules> = {
  daily: {
    id: 'daily',
    name: 'Daily Challenge',
    subtitle: '6 balls · Unlimited retries on each ball · All 6 balls played',
    totalBalls: 6,
    secondsPerBall: 25,
    allowRetries: true,
    maxWickets: null,
  },
  competitive: {
    id: 'competitive',
    name: 'Competitive Super Over',
    subtitle: '6 balls max · Wrong answer = dot ball · 2 wickets = all out',
    totalBalls: 6,
    secondsPerBall: 25,
    allowRetries: false,
    maxWickets: 2,
  },
};

const RARITY_RANK: Record<RarityTier, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  very_rare: 4,
  legendary: 5,
};

export function runsForRarity(rarity: RarityTier): number {
  return RARITY_RUNS[rarity];
}

export function outcomeForRuns(runs: number): BallOutcomeType {
  switch (runs) {
    case 1:
      return 'runs_1';
    case 2:
      return 'runs_2';
    case 3:
      return 'runs_3';
    case 4:
      return 'runs_4';
    case 6:
      return 'runs_6';
    default:
      return 'dot';
  }
}

export function selectShotForOutcome(
  outcome: BallOutcomeType,
  ballNumber: number,
): ShotType {
  switch (outcome) {
    case 'runs_1':
      return ballNumber % 2 === 0 ? 'straight_drive' : 'cut_shot';
    case 'runs_2':
      return ballNumber % 2 === 0 ? 'sweep' : 'pull_shot';
    case 'runs_3':
      return ballNumber % 2 === 0 ? 'cover_drive' : 'pull_shot';
    case 'runs_4':
      return 'cover_drive';
    case 'runs_6':
      return ballNumber % 2 === 0 ? 'helicopter_shot' : 'lofted_drive';
    case 'wicket':
      return 'yorker_miss';
    case 'dot':
    default:
      return 'defend';
  }
}

export function symbolForOutcome(outcome: BallOutcomeType): BallDisplaySymbol {
  switch (outcome) {
    case 'runs_1':
      return '1';
    case 'runs_2':
      return '2';
    case 'runs_3':
      return '3';
    case 'runs_4':
      return '4';
    case 'runs_6':
      return '6';
    case 'wicket':
      return 'W';
    case 'dot':
    default:
      return '0';
  }
}

export function broadcastCopyForOutcome(
  outcome: BallOutcomeType,
  shotType: ShotType,
  rarity: RarityTier | null,
): {
  announcement: string;
  arcadeTitle: string | null;
  subtitle: string;
  runsText: string;
  accentHex: string;
} {
  switch (outcome) {
    case 'runs_1':
      return {
        announcement: 'SINGLE!',
        arcadeTitle: rarity ? RARITY_ARCADE_TITLES[rarity] : RARITY_ARCADE_TITLES.common,
        subtitle:
          shotType === 'cut_shot'
            ? 'Quick feet, quick run off a crisp cut into the gap.'
            : 'Quick feet, quick run down the ground.',
        runsText: '+1 RUNS',
        accentHex: RARITY_COLORS.common,
      };
    case 'runs_2':
      return {
        announcement: 'TWO TAKEN!',
        arcadeTitle: rarity ? RARITY_ARCADE_TITLES[rarity] : RARITY_ARCADE_TITLES.uncommon,
        subtitle:
          shotType === 'sweep'
            ? 'Excellent running between the wickets after a neat sweep.'
            : 'Excellent running between the wickets into the outfield.',
        runsText: '+2 RUNS',
        accentHex: RARITY_COLORS.uncommon,
      };
    case 'runs_3':
      return {
        announcement: 'THREE RUNS!',
        arcadeTitle: rarity ? RARITY_ARCADE_TITLES[rarity] : RARITY_ARCADE_TITLES.rare,
        subtitle: 'Brilliant placement into the deep — pushed hard for three!',
        runsText: '+3 RUNS',
        accentHex: RARITY_COLORS.rare,
      };
    case 'runs_4':
      return {
        announcement: 'BOUNDARY!',
        arcadeTitle: rarity ? RARITY_ARCADE_TITLES[rarity] : RARITY_ARCADE_TITLES.very_rare,
        subtitle: 'Perfectly timed cover drive — races past the diving fielder!',
        runsText: '+4 RUNS',
        accentHex: RARITY_COLORS.very_rare,
      };
    case 'runs_6':
      return {
        announcement: 'OUT OF THE PARK!',
        arcadeTitle: rarity ? RARITY_ARCADE_TITLES[rarity] : RARITY_ARCADE_TITLES.legendary,
        subtitle:
          shotType === 'helicopter_shot'
            ? "Helicopter whip! That's gone all the way into the stands!"
            : "That's gone all the way! Cleared the boundary cleanly.",
        runsText: '+6 RUNS',
        accentHex: RARITY_COLORS.legendary,
      };
    case 'wicket':
      return {
        announcement: 'BOWLED!',
        arcadeTitle: 'THE YORKER!',
        subtitle: 'The YORKER has destroyed the stumps!',
        runsText: 'WICKET!',
        accentHex: '#ef4444',
      };
    case 'dot':
    default:
      return {
        announcement: 'DOT BALL!',
        arcadeTitle: null,
        subtitle: 'No runs from that delivery — fielded inside the ring.',
        runsText: '0 RUNS',
        accentHex: '#94a3b8',
      };
  }
}

export function formatScore(runs: number, wickets: number): string {
  return `${runs}/${wickets}`;
}

export function formatOvers(ballsPlayed: number): string {
  if (ballsPlayed >= 6) return '1.0';
  return `0.${ballsPlayed}`;
}

export function computeMatchSummary(
  mode: GameMode,
  balls: BallRecord[],
  questions: CricketQuestion[],
): MatchSummary {
  let totalRuns = 0;
  let wickets = 0;
  let correctCount = 0;
  let dotCount = 0;
  let wicketCount = 0;
  let missedCount = 0;
  let highestScoringBall: BallRecord | null = null;
  let highestRarity: RarityTier | null = null;

  for (const ball of balls) {
    totalRuns += ball.runs;
    if (ball.isWicket) {
      wickets += 1;
      wicketCount += 1;
    } else if (ball.outcome === 'dot') {
      dotCount += 1;
    }

    if (ball.reason === 'correct') {
      correctCount += 1;
      if (!highestScoringBall || ball.runs > highestScoringBall.runs) {
        highestScoringBall = ball;
      }
      if (
        ball.rarity &&
        (!highestRarity || RARITY_RANK[ball.rarity] > RARITY_RANK[highestRarity])
      ) {
        highestRarity = ball.rarity;
      }
    } else {
      missedCount += 1;
    }
  }

  return {
    mode,
    totalRuns,
    wickets,
    ballsPlayed: balls.length,
    balls,
    highestScoringBall,
    highestRarity,
    correctCount,
    dotCount,
    wicketCount,
    missedCount,
    questions,
  };
}
