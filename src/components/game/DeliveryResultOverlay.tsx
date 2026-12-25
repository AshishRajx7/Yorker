import { useEffect } from 'react';
import { Flame, Sparkles, Trophy } from 'lucide-react';
import { MODE_RULES, formatOvers, formatScore } from '../../services/scoring';
import { soundEngine } from '../../services/audio';
import { useGameStore } from '../../store/useGameStore';

export function DeliveryResultOverlay() {
  const phase = useGameStore((s) => s.phase);
  const deliveryResult = useGameStore((s) => s.deliveryResult);
  const mode = useGameStore((s) => s.mode);
  const totalRuns = useGameStore((s) => s.totalRuns);
  const wickets = useGameStore((s) => s.wickets);
  const balls = useGameStore((s) => s.balls);
  const settingsOpen = useGameStore((s) => s.settingsOpen);
  const advanceFromResult = useGameStore((s) => s.advanceFromResult);

  const isVisible = phase === 'RESULT_DISPLAY' && deliveryResult !== null;

  useEffect(() => {
    if (!isVisible || settingsOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'BUTTON') {
        return;
      }
      e.preventDefault();
      soundEngine.playClick();
      advanceFromResult();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isVisible, settingsOpen, advanceFromResult]);

  if (!isVisible || !deliveryResult) {
    return null;
  }

  const rules = MODE_RULES[mode];
  const {
    ballRecord,
    announcement,
    arcadeTitle,
    subtitle,
    runsText,
    accentHex,
    ctaLabel,
  } = deliveryResult;

  return (
    <div
      data-testid="delivery-result-overlay"
      role="region"
      aria-label="Delivery result announcement"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/72 p-4 backdrop-blur-[2px] sm:absolute sm:z-30"
    >
      <div
        className="animate-broadcast-in pixel-panel flex max-h-full w-full max-w-lg flex-col items-center overflow-y-auto px-4 py-3.5 text-center sm:px-6 sm:py-5"
        style={{
          borderColor: accentHex,
          boxShadow: `0 0 28px ${accentHex}33, 0 6px 0 #02060f`,
        }}
      >
        {/* Top Broadcast Tag & Rarity Arcade Title */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase tracking-widest text-slate-300">
            BALL {ballRecord.ballNumber} / {rules.totalBalls}
          </span>

          {arcadeTitle && (
            <span
              data-testid="result-arcade-title"
              className="inline-flex items-center gap-1 border px-2.5 py-0.5 font-pixel text-[10px] uppercase tracking-wider sm:text-xs"
              style={{
                color: accentHex,
                borderColor: `${accentHex}88`,
                backgroundColor: `${accentHex}1f`,
              }}
            >
              {ballRecord.isWicket ? (
                <Flame className="h-3 w-3" />
              ) : (
                <Sparkles className="h-3 w-3" />
              )}
              <span>{arcadeTitle}</span>
            </span>
          )}
        </div>

        {/* Main Cricket Result Headline */}
        <h2
          data-testid="result-announcement"
          className="mt-2 font-pixel text-xl leading-tight tracking-wide sm:mt-3 sm:text-3xl"
          style={{ color: accentHex }}
        >
          {announcement}
        </h2>

        {/* Runs / Wicket Earned Badge */}
        <div
          data-testid="result-runs-text"
          className="mt-1.5 inline-flex items-center gap-1.5 border border-slate-700/90 bg-slate-900/95 px-3 py-1 font-mono-num text-sm font-extrabold text-white sm:mt-2 sm:text-base"
        >
          <Trophy className="h-3.5 w-3.5 text-amber-400" />
          <span>{runsText}</span>
          {ballRecord.canonicalAnswer && (
            <span className="text-xs font-semibold text-slate-300">
              &middot; {ballRecord.canonicalAnswer}
            </span>
          )}
        </div>

        {/* Shot / Delivery Subtitle */}
        <p
          data-testid="result-subtitle"
          className="mt-2 max-w-md text-xs font-medium leading-snug text-slate-200 sm:text-sm"
        >
          {subtitle}
        </p>

        {/* Updated Scoreboard & Ball-by-Ball Progress Strip */}
        <div className="mt-3 flex w-full flex-wrap items-center justify-between gap-2 border-y border-slate-800/90 bg-slate-900/65 px-3 py-2 sm:mt-4">
          <div className="flex items-baseline gap-3 text-left">
            <div>
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Score{' '}
              </span>
              <span
                data-testid="result-board-score"
                className="font-mono-num text-base font-extrabold text-amber-400 sm:text-lg"
              >
                {formatScore(totalRuns, wickets)}
              </span>
            </div>
            <div>
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Over{' '}
              </span>
              <span className="font-mono-num text-xs font-bold text-slate-200 sm:text-sm">
                {formatOvers(balls.length)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {balls.map((b) => (
              <span
                key={b.ballNumber}
                className={`font-mono-num flex h-6 w-6 items-center justify-center border text-[11px] font-extrabold ${
                  b.isWicket
                    ? 'border-rose-500 bg-rose-500/25 text-rose-300'
                    : b.runs >= 4
                      ? 'border-amber-400 bg-amber-400/25 text-amber-300'
                      : b.runs > 0
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                        : 'border-slate-600 bg-slate-800 text-slate-300'
                }`}
              >
                {b.symbol}
              </span>
            ))}
          </div>
        </div>

        {/* Manual Continuation Button */}
        <div className="mt-3 flex w-full flex-col items-center gap-1.5 sm:mt-4">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              advanceFromResult();
            }}
            data-testid="next-ball-btn"
            className="pixel-btn inline-flex w-full items-center justify-center gap-2 bg-amber-400 px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 transition-colors hover:bg-amber-300 sm:w-auto sm:text-sm"
          >
            <span>{ctaLabel}</span>
          </button>
          <span className="hidden text-[10px] font-medium text-slate-400 sm:inline">
            Press <kbd className="border border-slate-700 bg-slate-900 px-1 py-0.5 text-[9px] text-slate-200">Enter</kbd> to continue
          </span>
        </div>
      </div>
    </div>
  );
}
