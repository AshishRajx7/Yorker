import { create } from 'zustand';
import { getCompetitiveQuestions, getDailyQuestions, getTodayKey } from '../data/questions';
import { gameEvents } from '../game/eventBus';
import { validateAnswer } from '../services/answerValidation';
import { soundEngine } from '../services/audio';
import { classifyAnswerRarity } from '../services/rarityClassifier';
import {
  MODE_RULES,
  broadcastCopyForOutcome,
  computeMatchSummary,
  outcomeForRuns,
  runsForRarity,
  selectShotForOutcome,
  symbolForOutcome,
} from '../services/scoring';
import type {
  BallDisplaySymbol,
  BallRecord,
  DeliveryResultView,
  GameMode,
  GameSettings,
  MatchPhase,
  MatchSummary,
  PhaserDeliveryPayload,
} from '../types/game';
import type { CricketQuestion } from '../types/question';

export interface FeedbackBanner {
  kind: 'wrong' | 'ambiguous' | 'correct' | 'dot' | 'wicket';
  title: string;
  detail: string;
  runs?: number;
}

export interface UnknownCheckState {
  questionId: string;
  originalAnswer: string;
  checking: boolean;
}

interface PendingDelivery {
  ballRecord: BallRecord;
  feedback: FeedbackBanner;
}

interface GameStoreState {
  matchId: number;
  mode: GameMode;
  phase: MatchPhase;
  questions: CricketQuestion[];
  currentBallIndex: number; // 0..5
  secondsLeft: number;
  totalRuns: number;
  wickets: number;
  balls: BallRecord[];
  wrongAttemptsOnBall: number;
  unknownAttemptsOnBall: number;
  feedback: FeedbackBanner | null;
  unknownCheck: UnknownCheckState | null;
  pendingDelivery: PendingDelivery | null;
  deliveryResult: DeliveryResultView | null;
  lastSummary: MatchSummary | null;
  settings: GameSettings;
  settingsOpen: boolean;

  startMatch: (mode: GameMode) => void;
  replayMatch: () => void;
  resetMatch: () => void;
  tickSecond: () => void;
  submitAnswer: (rawInput: string) => void;
  acceptCompetitiveDotFromUnknown: () => void;
  expireTimer: () => void;
  completeDeliveryAnimation: (ballNumber: number, matchId: number) => void;
  advanceFromResult: () => void;
  toggleSound: () => void;
  toggleReducedMotion: () => void;
  setSettingsOpen: (open: boolean) => void;
}

const SETTINGS_STORAGE_KEY = 'yorker:settings:v1';

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      const settings: GameSettings = {
        soundEnabled: parsed.soundEnabled ?? true,
        reducedMotion: parsed.reducedMotion ?? false,
      };
      soundEngine.setEnabled(settings.soundEnabled);
      return settings;
    }
  } catch {
    // ignore storage errors
  }
  return { soundEnabled: true, reducedMotion: false };
}

function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

let animationFallbackTimer: ReturnType<typeof setTimeout> | null = null;
let unknownRevealTimer: ReturnType<typeof setTimeout> | null = null;

function clearAnimationFallback(): void {
  if (animationFallbackTimer !== null) {
    clearTimeout(animationFallbackTimer);
    animationFallbackTimer = null;
  }
}

function clearUnknownRevealTimer(): void {
  if (unknownRevealTimer !== null) {
    clearTimeout(unknownRevealTimer);
    unknownRevealTimer = null;
  }
}

function scheduleAnimationFallback(
  ballNumber: number,
  matchId: number,
  completeFn: (b: number, m: number) => void,
): void {
  clearAnimationFallback();
  animationFallbackTimer = setTimeout(() => {
    completeFn(ballNumber, matchId);
  }, 10500);
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  matchId: 0,
  mode: 'daily',
  phase: 'READY',
  questions: [],
  currentBallIndex: 0,
  secondsLeft: MODE_RULES.daily.secondsPerBall,
  totalRuns: 0,
  wickets: 0,
  balls: [],
  wrongAttemptsOnBall: 0,
  unknownAttemptsOnBall: 0,
  feedback: null,
  unknownCheck: null,
  pendingDelivery: null,
  deliveryResult: null,
  lastSummary: null,
  settings: loadSettings(),
  settingsOpen: false,

  startMatch: (mode) => {
    clearAnimationFallback();
    clearUnknownRevealTimer();
    const rules = MODE_RULES[mode];
    const dateKey = getTodayKey();
    const questions =
      mode === 'daily'
        ? getDailyQuestions(dateKey)
        : getCompetitiveQuestions(dateKey);
    const nextMatchId = get().matchId + 1;

    set({
      matchId: nextMatchId,
      mode,
      phase: 'QUESTION_ACTIVE',
      questions,
      currentBallIndex: 0,
      secondsLeft: rules.secondsPerBall,
      totalRuns: 0,
      wickets: 0,
      balls: [],
      wrongAttemptsOnBall: 0,
      unknownAttemptsOnBall: 0,
      feedback: null,
      unknownCheck: null,
      pendingDelivery: null,
      deliveryResult: null,
      lastSummary: null,
    });

    gameEvents.emit('reset-stadium', {
      mode,
      totalRuns: 0,
      wickets: 0,
      ballNumber: 1,
      ballHistory: [],
    });
  },

  replayMatch: () => {
    const { mode, startMatch } = get();
    startMatch(mode);
  },

  resetMatch: () => {
    clearAnimationFallback();
    clearUnknownRevealTimer();
    const nextMatchId = get().matchId + 1;
    set({
      matchId: nextMatchId,
      phase: 'READY',
      questions: [],
      currentBallIndex: 0,
      secondsLeft: MODE_RULES[get().mode].secondsPerBall,
      totalRuns: 0,
      wickets: 0,
      balls: [],
      wrongAttemptsOnBall: 0,
      unknownAttemptsOnBall: 0,
      feedback: null,
      unknownCheck: null,
      pendingDelivery: null,
      deliveryResult: null,
    });
  },

  tickSecond: () => {
    const state = get();
    if (state.phase !== 'QUESTION_ACTIVE') return;
    if (state.secondsLeft <= 1) {
      state.expireTimer();
      return;
    }
    const next = state.secondsLeft - 1;
    if (next <= 5) {
      soundEngine.playTick(next);
    }
    set({ secondsLeft: next });
  },

  submitAnswer: (rawInput) => {
    const state = get();
    if (state.phase !== 'QUESTION_ACTIVE') return;
    const question = state.questions[state.currentBallIndex];
    if (!question) return;

    const trimmed = rawInput.trim();
    if (!trimmed) return;

    const rules = MODE_RULES[state.mode];

    // Prevent unlimited unknown submissions from bypassing Competitive single-chance rule
    if (!rules.allowRetries && state.unknownAttemptsOnBall >= 1) {
      return;
    }

    // 1. Validate answer
    const validation = validateAnswer(question, trimmed);
    const ballNumber = state.currentBallIndex + 1;
    const timeUsedSeconds = Math.max(0, rules.secondsPerBall - state.secondsLeft);

    if (validation.status === 'KNOWN_VALID' && validation.entity) {
      clearUnknownRevealTimer();

      // 2. Classify editorial rarity in question context
      const classification = classifyAnswerRarity(validation.entity, question);

      // 3. Score runs from classified rarity
      const runs = runsForRarity(classification.rarity);
      const outcome = outcomeForRuns(runs);
      const shotType = selectShotForOutcome(outcome, ballNumber);
      const symbol = symbolForOutcome(outcome);
      const copy = broadcastCopyForOutcome(outcome, shotType, classification.rarity);

      soundEngine.playBatShot(runs);

      const record: BallRecord = {
        ballNumber,
        questionId: question.id,
        prompt: question.prompt,
        outcome,
        shotType,
        symbol,
        runs,
        isWicket: false,
        submittedAnswer: trimmed,
        canonicalAnswer: validation.entity.canonicalName,
        rarity: classification.rarity,
        timeUsedSeconds,
        reason: 'correct',
      };

      const feedback: FeedbackBanner = {
        kind: 'correct',
        title: `ANSWER CONFIRMED! · ${copy.announcement}`,
        detail: `${validation.entity.canonicalName} · ${copy.runsText}`,
        runs,
      };

      set({
        phase: 'DELIVERY_ANIMATION',
        unknownCheck: null,
        pendingDelivery: { ballRecord: record, feedback },
        feedback,
      });

      const payload: PhaserDeliveryPayload = {
        ballNumber,
        outcome,
        shotType,
        runs,
        label: copy.announcement,
        sublabel: `${validation.entity.canonicalName.toUpperCase()} · ${copy.arcadeTitle ?? ''}`.trim(),
        rarity: classification.rarity,
        totalRuns: state.totalRuns,
        wickets: state.wickets,
        mode: state.mode,
        ballHistory: state.balls.map((b) => b.symbol),
      };
      scheduleAnimationFallback(ballNumber, state.matchId, get().completeDeliveryAnimation);
      gameEvents.emit('play-delivery', payload);
      return;
    }

    if (validation.status === 'AMBIGUOUS') {
      soundEngine.playWrong();
      set({
        unknownCheck: null,
        feedback: {
          kind: 'ambiguous',
          title: 'CLARIFY ANSWER',
          detail: "PLEASE ENTER THE PLAYER'S FULL NAME.",
        },
      });
      return;
    }

    // Unknown -> honest inconclusive verification state (never grants runs, never exposes DB details)
    if (validation.status === 'UNKNOWN') {
      clearUnknownRevealTimer();
      const matchSnapshot = state.matchId;
      const ballSnapshot = state.currentBallIndex;

      set({
        feedback: null,
        unknownAttemptsOnBall: state.unknownAttemptsOnBall + 1,
        unknownCheck: {
          questionId: question.id,
          originalAnswer: trimmed,
          checking: true,
        },
      });

      unknownRevealTimer = setTimeout(() => {
        const cur = get();
        if (
          cur.matchId !== matchSnapshot ||
          cur.currentBallIndex !== ballSnapshot ||
          cur.phase !== 'QUESTION_ACTIVE' ||
          !cur.unknownCheck
        ) {
          return;
        }
        set({
          unknownCheck: {
            ...cur.unknownCheck,
            checking: false,
          },
        });
      }, 240);
      return;
    }

    // Known invalid answer
    clearUnknownRevealTimer();
    soundEngine.playWrong();

    if (rules.allowRetries) {
      set({
        unknownCheck: null,
        wrongAttemptsOnBall: state.wrongAttemptsOnBall + 1,
        feedback: {
          kind: 'wrong',
          title: "THAT'S NOT QUITE RIGHT!",
          detail: `"${trimmed}" does not match this delivery. Keep batting while time remains.`,
        },
      });
      return;
    }

    // Competitive Challenge: confirmed wrong answer -> Dot Ball
    soundEngine.playDotBall();
    const record: BallRecord = {
      ballNumber,
      questionId: question.id,
      prompt: question.prompt,
      outcome: 'dot',
      shotType: 'defend',
      symbol: '0',
      runs: 0,
      isWicket: false,
      submittedAnswer: trimmed,
      canonicalAnswer: null,
      rarity: null,
      timeUsedSeconds,
      reason: 'wrong_dot',
    };

    const copy = broadcastCopyForOutcome('dot', 'defend', null);
    const feedback: FeedbackBanner = {
      kind: 'dot',
      title: `THAT'S NOT QUITE RIGHT! · ${copy.announcement}`,
      detail: `"${trimmed}" does not qualify for this delivery — dot ball.`,
      runs: 0,
    };

    set({
      phase: 'DELIVERY_ANIMATION',
      unknownCheck: null,
      pendingDelivery: { ballRecord: record, feedback },
      feedback,
    });

    const payload: PhaserDeliveryPayload = {
      ballNumber,
      outcome: 'dot',
      shotType: 'defend',
      runs: 0,
      label: copy.announcement,
      sublabel: "THAT'S NOT QUITE RIGHT!",
      rarity: null,
      totalRuns: state.totalRuns,
      wickets: state.wickets,
      mode: state.mode,
      ballHistory: state.balls.map((b) => b.symbol),
    };
    scheduleAnimationFallback(ballNumber, state.matchId, get().completeDeliveryAnimation);
    gameEvents.emit('play-delivery', payload);
  },

  acceptCompetitiveDotFromUnknown: () => {
    const state = get();
    if (state.phase !== 'QUESTION_ACTIVE' || !state.unknownCheck) return;
    const question = state.questions[state.currentBallIndex];
    if (!question) return;

    clearUnknownRevealTimer();
    const rules = MODE_RULES[state.mode];
    const ballNumber = state.currentBallIndex + 1;
    const timeUsedSeconds = Math.max(0, rules.secondsPerBall - state.secondsLeft);
    const copy = broadcastCopyForOutcome('dot', 'defend', null);

    soundEngine.playDotBall();

    const record: BallRecord = {
      ballNumber,
      questionId: question.id,
      prompt: question.prompt,
      outcome: 'dot',
      shotType: 'defend',
      symbol: '0',
      runs: 0,
      isWicket: false,
      submittedAnswer: state.unknownCheck.originalAnswer,
      canonicalAnswer: null,
      rarity: null,
      timeUsedSeconds,
      reason: 'wrong_dot',
    };

    const feedback: FeedbackBanner = {
      kind: 'dot',
      title: copy.announcement,
      detail: `Unconfirmed answer ("${state.unknownCheck.originalAnswer}") played as dot ball.`,
      runs: 0,
    };

    set({
      phase: 'DELIVERY_ANIMATION',
      unknownCheck: null,
      pendingDelivery: { ballRecord: record, feedback },
      feedback,
    });

    const payload: PhaserDeliveryPayload = {
      ballNumber,
      outcome: 'dot',
      shotType: 'defend',
      runs: 0,
      label: copy.announcement,
      sublabel: 'INCONCLUSIVE · DOT BALL',
      rarity: null,
      totalRuns: state.totalRuns,
      wickets: state.wickets,
      mode: state.mode,
      ballHistory: state.balls.map((b) => b.symbol),
    };
    scheduleAnimationFallback(ballNumber, state.matchId, get().completeDeliveryAnimation);
    gameEvents.emit('play-delivery', payload);
  },

  expireTimer: () => {
    const state = get();
    if (state.phase !== 'QUESTION_ACTIVE') return;
    const question = state.questions[state.currentBallIndex];
    if (!question) return;

    clearUnknownRevealTimer();
    const rules = MODE_RULES[state.mode];
    const ballNumber = state.currentBallIndex + 1;
    const copy = broadcastCopyForOutcome('wicket', 'yorker_miss', null);

    soundEngine.playYorkerWicket();

    const record: BallRecord = {
      ballNumber,
      questionId: question.id,
      prompt: question.prompt,
      outcome: 'wicket',
      shotType: 'yorker_miss',
      symbol: 'W',
      runs: 0,
      isWicket: true,
      submittedAnswer: null,
      canonicalAnswer: null,
      rarity: null,
      timeUsedSeconds: rules.secondsPerBall,
      reason: 'timeout_yorker',
    };

    const feedback: FeedbackBanner = {
      kind: 'wicket',
      title: copy.announcement,
      detail: copy.subtitle,
      runs: 0,
    };

    set({
      phase: 'DELIVERY_ANIMATION',
      secondsLeft: 0,
      unknownCheck: null,
      pendingDelivery: { ballRecord: record, feedback },
      feedback,
    });

    const payload: PhaserDeliveryPayload = {
      ballNumber,
      outcome: 'wicket',
      shotType: 'yorker_miss',
      runs: 0,
      label: copy.announcement,
      sublabel: copy.arcadeTitle ?? 'THE YORKER!',
      rarity: null,
      totalRuns: state.totalRuns,
      wickets: state.wickets,
      mode: state.mode,
      ballHistory: state.balls.map((b) => b.symbol),
    };
    scheduleAnimationFallback(ballNumber, state.matchId, get().completeDeliveryAnimation);
    gameEvents.emit('play-delivery', payload);
  },

  completeDeliveryAnimation: (ballNumber, matchId) => {
    const state = get();
    if (state.matchId !== matchId) return;
    if (state.phase !== 'DELIVERY_ANIMATION') return;
    if (!state.pendingDelivery || state.pendingDelivery.ballRecord.ballNumber !== ballNumber) {
      return;
    }

    clearAnimationFallback();

    const { ballRecord } = state.pendingDelivery;
    const nextBalls = [...state.balls, ballRecord];
    const nextTotalRuns = state.totalRuns + ballRecord.runs;
    const nextWickets = state.wickets + (ballRecord.isWicket ? 1 : 0);

    const rules = MODE_RULES[state.mode];
    const endedByWickets = rules.maxWickets !== null && nextWickets >= rules.maxWickets;
    const overFinished = nextBalls.length >= rules.totalBalls;
    const isInningsEnding = endedByWickets || overFinished;

    const copy = broadcastCopyForOutcome(
      ballRecord.outcome,
      ballRecord.shotType,
      ballRecord.rarity,
    );

    const ctaLabel = endedByWickets && !overFinished
      ? 'VIEW MATCH RESULT →'
      : overFinished
        ? 'VIEW FINAL SCORECARD →'
        : 'NEXT BALL →';

    const deliveryResult: DeliveryResultView = {
      ballRecord,
      announcement: copy.announcement,
      arcadeTitle: copy.arcadeTitle,
      subtitle:
        ballRecord.reason === 'wrong_dot'
          ? `Not confirmed ("${ballRecord.submittedAnswer}") — dot ball.`
          : copy.subtitle,
      runsText: copy.runsText,
      accentHex: copy.accentHex,
      isInningsEnding,
      endedByWickets,
      ctaLabel,
    };

    const history: BallDisplaySymbol[] = nextBalls.map((b) => b.symbol);

    set({
      phase: 'RESULT_DISPLAY',
      totalRuns: nextTotalRuns,
      wickets: nextWickets,
      balls: nextBalls,
      pendingDelivery: null,
      deliveryResult,
    });

    gameEvents.emit('sync-stadium', {
      mode: state.mode,
      totalRuns: nextTotalRuns,
      wickets: nextWickets,
      ballNumber,
      ballHistory: history,
    });
  },

  advanceFromResult: () => {
    const state = get();
    if (state.phase !== 'RESULT_DISPLAY' || !state.deliveryResult) return;

    if (state.deliveryResult.isInningsEnding) {
      const summary = computeMatchSummary(state.mode, state.balls, state.questions);
      set({
        phase: 'GAME_COMPLETE',
        deliveryResult: null,
        lastSummary: summary,
      });
      return;
    }

    const rules = MODE_RULES[state.mode];
    const nextIndex = state.currentBallIndex + 1;
    set({
      phase: 'QUESTION_ACTIVE',
      currentBallIndex: nextIndex,
      secondsLeft: rules.secondsPerBall,
      wrongAttemptsOnBall: 0,
      unknownAttemptsOnBall: 0,
      feedback: null,
      unknownCheck: null,
      deliveryResult: null,
    });

    gameEvents.emit('return-closeup', {
      mode: state.mode,
      totalRuns: state.totalRuns,
      wickets: state.wickets,
      ballNumber: nextIndex + 1,
      ballHistory: state.balls.map((b) => b.symbol),
    });
  },

  toggleSound: () => {
    const next: GameSettings = {
      ...get().settings,
      soundEnabled: !get().settings.soundEnabled,
    };
    soundEngine.setEnabled(next.soundEnabled);
    saveSettings(next);
    set({ settings: next });
  },

  toggleReducedMotion: () => {
    const next: GameSettings = {
      ...get().settings,
      reducedMotion: !get().settings.reducedMotion,
    };
    saveSettings(next);
    set({ settings: next });
    gameEvents.emit('set-reduced-motion', { reducedMotion: next.reducedMotion });
  },

  setSettingsOpen: (open) => set({ settingsOpen: open }),
}));
