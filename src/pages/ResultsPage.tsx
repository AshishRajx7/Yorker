import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, CheckCircle, Home, RotateCcw, Swords, XCircle } from 'lucide-react';
import {
  MODE_RULES,
  RARITY_ARCADE_TITLES,
  RARITY_COLORS,
  RARITY_LABELS,
  SHOT_LABELS,
  formatOvers,
  formatScore,
} from '../services/scoring';
import { soundEngine } from '../services/audio';
import { useGameStore } from '../store/useGameStore';

export function ResultsPage() {
  const navigate = useNavigate();
  const lastSummary = useGameStore((s) => s.lastSummary);
  const replayMatch = useGameStore((s) => s.replayMatch);
  const resetMatch = useGameStore((s) => s.resetMatch);
  const leavingRef = useRef(false);

  useEffect(() => {
    if (!lastSummary && !leavingRef.current) {
      navigate('/modes', { replace: true });
    }
  }, [lastSummary, navigate]);

  if (!lastSummary) {
    return null;
  }

  const rules = MODE_RULES[lastSummary.mode];
  const bestBall = lastSummary.highestScoringBall;

  const handleReplay = () => {
    leavingRef.current = true;
    soundEngine.playClick();
    replayMatch();
    navigate('/play');
  };

  const handleHome = () => {
    leavingRef.current = true;
    soundEngine.playClick();
    resetMatch();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Match Scorecard Header */}
      <section className="pixel-panel border-amber-400/70 bg-gradient-to-br from-slate-950 via-[#0e1726] to-slate-950 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <span className="inline-block border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
              {rules.name} &middot; Official Scorecard
            </span>
            <h1 className="mt-2 font-pixel text-lg text-white sm:text-2xl">
              INNINGS SUMMARY
            </h1>
          </div>

          <div className="text-left sm:text-right">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Final Score
            </div>
            <div
              data-testid="results-final-score"
              className="font-mono-num text-4xl font-extrabold leading-none text-amber-400 sm:text-5xl"
            >
              {formatScore(lastSummary.totalRuns, lastSummary.wickets)}
            </div>
            <div className="mt-1 font-mono-num text-xs font-semibold text-slate-300">
              Overs: {formatOvers(lastSummary.ballsPlayed)} &middot; {lastSummary.ballsPlayed}/{rules.totalBalls} balls
            </div>
          </div>
        </div>

        {/* Stat Tiles */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="border border-slate-800 bg-slate-900/75 p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Runs
            </div>
            <div
              data-testid="results-total-runs"
              className="mt-1 font-mono-num text-2xl font-extrabold text-white"
            >
              {lastSummary.totalRuns}
            </div>
          </div>

          <div className="border border-slate-800 bg-slate-900/75 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              <CheckCircle className="h-3.5 w-3.5" />
              <span>Correct</span>
            </div>
            <div
              data-testid="results-correct-count"
              className="mt-1 font-mono-num text-2xl font-extrabold text-emerald-300"
            >
              {lastSummary.correctCount}
            </div>
          </div>

          <div className="border border-slate-800 bg-slate-900/75 p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Dot Balls
            </div>
            <div
              data-testid="results-dot-count"
              className="mt-1 font-mono-num text-2xl font-extrabold text-slate-300"
            >
              {lastSummary.dotCount}
            </div>
          </div>

          <div className="border border-slate-800 bg-slate-900/75 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-400">
              <XCircle className="h-3.5 w-3.5" />
              <span>Wickets</span>
            </div>
            <div
              data-testid="results-wicket-count"
              className="mt-1 font-mono-num text-2xl font-extrabold text-rose-300"
            >
              {lastSummary.wicketCount}
            </div>
          </div>

          <div className="border border-slate-800 bg-slate-900/75 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Award className="h-3.5 w-3.5" />
              <span>Best Shot</span>
            </div>
            <div
              data-testid="results-best-shot"
              className="mt-1 truncate text-sm font-extrabold text-amber-300"
            >
              {bestBall
                ? `+${bestBall.runs} (${bestBall.canonicalAnswer})`
                : 'None'}
            </div>
          </div>

          <div className="border border-slate-800 bg-slate-900/75 p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Top Rarity
            </div>
            <div
              data-testid="results-top-rarity"
              className="mt-1 truncate text-sm font-extrabold"
              style={{
                color: lastSummary.highestRarity
                  ? RARITY_COLORS[lastSummary.highestRarity]
                  : '#94a3b8',
              }}
            >
              {lastSummary.highestRarity
                ? `${RARITY_ARCADE_TITLES[lastSummary.highestRarity]}`
                : 'None'}
            </div>
          </div>
        </div>
      </section>

      {/* Ball-by-Ball Scorecard Table */}
      <section className="pixel-panel mt-6 border-slate-700 bg-slate-950/95 p-5">
        <h2 className="mb-4 font-pixel text-xs uppercase tracking-wider text-slate-200">
          Ball-by-Ball Ledger
        </h2>

        <div className="space-y-2.5">
          {lastSummary.balls.map((ball) => (
            <div
              key={ball.ballNumber}
              className="flex flex-col justify-between gap-3 border border-slate-800 bg-slate-900/70 p-3.5 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <span
                  className={`font-mono-num flex h-9 w-9 shrink-0 items-center justify-center border-2 text-sm font-extrabold ${
                    ball.isWicket
                      ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                      : ball.runs >= 4
                        ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                        : ball.runs > 0
                          ? 'border-emerald-400 bg-emerald-400/20 text-emerald-300'
                          : 'border-slate-600 bg-slate-800 text-slate-400'
                  }`}
                >
                  {ball.symbol}
                </span>

                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Ball {ball.ballNumber} &middot; {ball.timeUsedSeconds}s
                  </div>
                  <div className="text-sm font-semibold text-white">
                    {ball.prompt}
                  </div>
                  <div className="mt-1 text-xs text-slate-300">
                    {ball.reason === 'correct' ? (
                      <>
                        Your shot:{' '}
                        <span className="font-bold text-emerald-300">
                          {ball.canonicalAnswer}
                        </span>{' '}
                        <span className="text-slate-400">
                          &middot; {SHOT_LABELS[ball.shotType]}
                        </span>
                      </>
                    ) : (
                      <>
                        {ball.reason === 'timeout_yorker'
                          ? 'Bowled by Yorker — time expired.'
                          : `Dot ball (${ball.submittedAnswer || 'no entry'}).`}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                {ball.rarity ? (
                  <span
                    className="border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                    style={{
                      color: RARITY_COLORS[ball.rarity],
                      borderColor: `${RARITY_COLORS[ball.rarity]}66`,
                      backgroundColor: `${RARITY_COLORS[ball.rarity]}18`,
                    }}
                  >
                    {RARITY_LABELS[ball.rarity]}
                  </span>
                ) : (
                  <span className="border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    {ball.isWicket ? 'WICKET' : 'DOT'}
                  </span>
                )}
                <span className="font-mono-num text-sm font-extrabold text-slate-200">
                  {ball.runs} {ball.runs === 1 ? 'run' : 'runs'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Action Footer */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleReplay}
          data-testid="results-replay-btn"
          className="pixel-btn flex items-center gap-2 bg-amber-400 px-6 py-3 text-xs text-slate-950 hover:bg-amber-300"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Play Again</span>
        </button>

        <Link
          to="/modes"
          onClick={() => soundEngine.playClick()}
          className="pixel-btn flex items-center gap-2 border-slate-600 bg-slate-800 px-5 py-3 text-xs text-white hover:bg-slate-700"
        >
          <Swords className="h-4 w-4 text-emerald-400" />
          <span>Switch Mode</span>
        </Link>

        <button
          type="button"
          onClick={handleHome}
          data-testid="results-home-btn"
          className="pixel-btn flex items-center gap-2 border-slate-600 bg-slate-900 px-5 py-3 text-xs text-slate-200 hover:bg-slate-800"
        >
          <Home className="h-4 w-4" />
          <span>Back to Home</span>
        </button>
      </div>
    </div>
  );
}
