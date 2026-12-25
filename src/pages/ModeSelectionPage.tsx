import { useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, Flame, Play, ShieldAlert, Swords } from 'lucide-react';
import { MODE_RULES } from '../services/scoring';
import { soundEngine } from '../services/audio';
import { useGameStore } from '../store/useGameStore';
import type { GameMode } from '../types/game';

export function ModeSelectionPage() {
  const navigate = useNavigate();
  const startMatch = useGameStore((s) => s.startMatch);

  const launchMode = (mode: GameMode) => {
    soundEngine.playClick();
    startMatch(mode);
    navigate('/play');
  };

  const daily = MODE_RULES.daily;
  const competitive = MODE_RULES.competitive;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-8 text-center">
        <span className="font-pixel text-[11px] uppercase tracking-widest text-amber-400">
          Choose Your Innings
        </span>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
          Select Game Mode
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
          Both formats test your cricket memory over a six-ball arcade over with 25 seconds on every delivery.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Mode A: Daily Challenge */}
        <article className="pixel-panel flex flex-col justify-between border-emerald-400/60 bg-slate-950/95 p-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                <Calendar className="h-3.5 w-3.5" />
                Mode A
              </span>
              <span className="font-mono-num text-xs font-bold text-slate-400">
                {daily.totalBalls} BALLS · {daily.secondsPerBall}s / BALL
              </span>
            </div>

            <h2 className="mt-4 font-display text-2xl font-extrabold text-white">
              {daily.name}
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Face today&apos;s curated six-ball over. Keep swinging until you nail the answer or the yorker strikes.
            </p>

            <ul className="mt-5 space-y-2.5 border-t border-slate-800 pt-4 text-sm text-slate-200">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>6 balls &middot; 6 questions (shared Asia/Kolkata daily set)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Unlimited wrong-answer retries while timer runs</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>No wicket cap &mdash; play all 6 balls</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Flame className="h-4 w-4 shrink-0 text-amber-400" />
                <span>Timer reaching 0 triggers Yorker Wicket</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => launchMode('daily')}
            data-testid="select-daily-btn"
            className="pixel-btn mt-6 flex w-full items-center justify-center gap-2 bg-emerald-400 px-5 py-3 text-xs text-slate-950 transition-colors hover:bg-emerald-300"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            <span>Start Daily Challenge</span>
          </button>
        </article>

        {/* Mode B: Competitive Challenge */}
        <article className="pixel-panel flex flex-col justify-between border-rose-500/60 bg-slate-950/95 p-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-rose-300">
                <Swords className="h-3.5 w-3.5" />
                Mode B
              </span>
              <span className="font-mono-num text-xs font-bold text-slate-400">
                {competitive.totalBalls} BALLS MAX · {competitive.secondsPerBall}s / BALL
              </span>
            </div>

            <h2 className="mt-4 font-display text-2xl font-extrabold text-white">
              {competitive.name}
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              High-stakes arcade cricket. Every swing counts and two clean yorkers send you back to the pavilion.
            </p>

            <ul className="mt-5 space-y-2.5 border-t border-slate-800 pt-4 text-sm text-slate-200">
              <li className="flex items-center gap-2.5">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                <span>No second chances &mdash; 1 attempt per delivery</span>
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                <span>Incorrect answer = Dot ball (0 runs)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                <span>Maximum 2 wickets &mdash; 2nd wicket ends innings</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Flame className="h-4 w-4 shrink-0 text-amber-400" />
                <span>Shared daily Super Over pool (separate from Daily Challenge)</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => launchMode('competitive')}
            data-testid="select-competitive-btn"
            className="pixel-btn mt-6 flex w-full items-center justify-center gap-2 bg-rose-500 px-5 py-3 text-xs text-white transition-colors hover:bg-rose-400"
          >
            <Play className="h-4 w-4 fill-white" />
            <span>Start Competitive Super Over</span>
          </button>
        </article>
      </div>
    </div>
  );
}
