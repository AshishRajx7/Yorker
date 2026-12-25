import { MODE_RULES, formatOvers, formatScore } from '../../services/scoring';
import { useGameStore } from '../../store/useGameStore';
import type { BallDisplaySymbol } from '../../types/game';

function chipStyle(symbol: BallDisplaySymbol | null, isCurrent: boolean): string {
  if (symbol === 'W') {
    return 'border-rose-500 bg-rose-600/30 text-rose-300';
  }
  if (symbol === '6') {
    return 'border-rose-400 bg-amber-400/25 text-amber-300';
  }
  if (symbol === '4') {
    return 'border-amber-400 bg-amber-500/25 text-amber-300';
  }
  if (symbol === '3' || symbol === '2' || symbol === '1') {
    return 'border-emerald-400 bg-emerald-500/20 text-emerald-300';
  }
  if (symbol === '0') {
    return 'border-slate-600 bg-slate-800 text-slate-400';
  }
  if (isCurrent) {
    return 'border-amber-400 bg-amber-400/15 text-amber-300 animate-pulse';
  }
  return 'border-slate-800 bg-slate-950/70 text-slate-600';
}

export function ScoreboardHud() {
  const mode = useGameStore((s) => s.mode);
  const totalRuns = useGameStore((s) => s.totalRuns);
  const wickets = useGameStore((s) => s.wickets);
  const balls = useGameStore((s) => s.balls);
  const currentBallIndex = useGameStore((s) => s.currentBallIndex);
  const phase = useGameStore((s) => s.phase);

  const rules = MODE_RULES[mode];
  const lastBall = balls.length > 0 ? balls[balls.length - 1] : null;
  const activeBallNumber = Math.min(currentBallIndex + 1, rules.totalBalls);

  return (
    <section
      aria-label="Live cricket scoreboard"
      className="pixel-panel border-slate-700/90 bg-slate-950/95 px-3 py-2.5 sm:px-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Mode & Score */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div className="flex flex-col">
            <span
              className={`inline-flex w-fit items-center px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                mode === 'daily'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              }`}
            >
              {rules.name}
            </span>
            <span className="mt-1 text-[11px] font-medium text-slate-400">
              {rules.maxWickets === null
                ? 'Unlimited retries · 6 balls'
                : `${wickets}/${rules.maxWickets} Wickets · Sudden Death`}
            </span>
          </div>

          <div className="h-8 w-px bg-slate-800 hidden sm:block" />

          <div className="flex items-baseline gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Score
              </div>
              <div
                data-testid="hud-score"
                className="font-mono-num text-2xl font-extrabold leading-none text-amber-400 sm:text-3xl"
              >
                {formatScore(totalRuns, wickets)}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Overs
              </div>
              <div
                data-testid="hud-overs"
                className="font-mono-num text-lg font-bold leading-none text-slate-100 sm:text-xl"
              >
                {formatOvers(balls.length)}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Ball
              </div>
              <div
                data-testid="hud-ball"
                className="font-mono-num text-lg font-bold leading-none text-emerald-300 sm:text-xl"
              >
                {phase === 'GAME_COMPLETE' ? `${balls.length}` : `${activeBallNumber}`}/{rules.totalBalls}
              </div>
            </div>
          </div>
        </div>

        {/* Right: 6-ball progression & last ball badge */}
        <div className="flex items-center gap-3">
          {lastBall && (
            <div className="hidden text-right md:block">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Last Ball
              </div>
              <div
                className={`text-xs font-extrabold uppercase ${
                  lastBall.isWicket
                    ? 'text-rose-400'
                    : lastBall.runs >= 4
                      ? 'text-amber-300'
                      : lastBall.runs > 0
                        ? 'text-emerald-300'
                        : 'text-slate-400'
                }`}
              >
                {lastBall.isWicket
                  ? 'WICKET (YORKER)'
                  : lastBall.runs === 0
                    ? 'DOT BALL'
                    : `+${lastBall.runs} ${lastBall.runs === 1 ? 'RUN' : 'RUNS'}`}
              </div>
            </div>
          )}

          <div
            data-testid="ball-progression"
            className="flex items-center gap-1.5"
            aria-label="Over ball-by-ball progression"
          >
            {Array.from({ length: rules.totalBalls }, (_, idx) => {
              const record = balls[idx];
              const isCurrent =
                phase !== 'GAME_COMPLETE' && idx === currentBallIndex && !record;
              return (
                <div
                  key={idx}
                  title={`Ball ${idx + 1}: ${record ? record.symbol : isCurrent ? 'Current' : 'Pending'}`}
                  className={`font-mono-num flex h-8 w-8 items-center justify-center border-2 text-xs font-extrabold transition-all sm:h-9 sm:w-9 sm:text-sm ${chipStyle(
                    record?.symbol ?? null,
                    isCurrent,
                  )}`}
                >
                  {record ? record.symbol : idx + 1}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
