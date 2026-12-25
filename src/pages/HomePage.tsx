import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Flame, Play, ShieldCheck, Sparkles, Swords, Trophy } from 'lucide-react';
import { RARITY_COLORS, RARITY_LABELS, RARITY_RUNS } from '../services/scoring';
import { soundEngine } from '../services/audio';
import { useGameStore } from '../store/useGameStore';
import type { RarityTier } from '../types/question';

const RARITY_TIERS: RarityTier[] = [
  'common',
  'uncommon',
  'rare',
  'very_rare',
  'legendary',
];

export function HomePage() {
  const navigate = useNavigate();
  const startMatch = useGameStore((s) => s.startMatch);

  const handleQuickDaily = () => {
    soundEngine.playClick();
    startMatch('daily');
    navigate('/play');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Hero Banner */}
      <section className="pixel-panel relative overflow-hidden border-amber-400/60 bg-gradient-to-br from-slate-950 via-[#0d172a] to-[#081512] p-6 sm:p-10">
        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.25fr_0.95fr]">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>The Cricket Trivia Arcade</span>
            </div>

            <h1 className="font-pixel text-2xl leading-relaxed text-amber-400 sm:text-4xl sm:leading-snug">
              YORKER
            </h1>

            <p className="mt-3 font-display text-xl font-bold text-white sm:text-2xl">
              Six balls. Six questions. One legendary over.
            </p>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              YORKER is a browser-based cricket trivia arcade game where each question is one live delivery.
              Answer before the 25-second clock hits zero—rarer picks smash bigger boundaries from 1 to 6 runs,
              while running out of time sends a searing yorker straight into your stumps.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleQuickDaily}
                data-testid="home-play-daily"
                className="pixel-btn flex items-center gap-2 bg-amber-400 px-6 py-3 text-xs text-slate-950 transition-transform hover:-translate-y-0.5 hover:bg-amber-300 sm:text-sm"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                <span>Play Daily Over</span>
              </button>

              <Link
                to="/modes"
                onClick={() => soundEngine.playClick()}
                data-testid="home-choose-mode"
                className="pixel-btn flex items-center gap-2 border-slate-500 bg-slate-800 px-5 py-3 text-xs text-white transition-colors hover:bg-slate-700 sm:text-sm"
              >
                <Swords className="h-4 w-4 text-emerald-400" />
                <span>Select Mode</span>
              </Link>
            </div>
          </div>

          {/* Right: Retro Mini Stadium Preview Card */}
          <div className="pixel-panel border-slate-700 bg-[#070b14] p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-pixel text-[10px] text-emerald-400">
                STADIUM RULES
              </span>
              <span className="font-mono-num text-xs font-bold text-amber-300">
                MAX 36 / OVER
              </span>
            </div>

            <div className="space-y-3 text-xs sm:text-sm">
              <div className="flex items-start gap-3 border border-slate-800 bg-slate-900/70 p-3">
                <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <div className="font-bold text-white">Rarity = Runs</div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Common picks score 1. Deep-cut legends smash 4s and 6s.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border border-slate-800 bg-slate-900/70 p-3">
                <Flame className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div>
                  <div className="font-bold text-white">Beat the 25s Yorker</div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Let the clock hit zero and the bowler sends a searing yorker to shatter your stumps.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border border-slate-800 bg-slate-900/70 p-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <div className="font-bold text-white">Two Arcade Formats</div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Play forgiving Daily Challenges or sudden-death Competitive overs.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rarity Scoring Matrix */}
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-pixel text-xs uppercase tracking-wider text-slate-200 sm:text-sm">
            Answer Rarity Run Scale
          </h2>
          <span className="text-xs font-medium text-slate-400">
            0 runs for Dot Ball or Wicket
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {RARITY_TIERS.map((tier) => (
            <div
              key={tier}
              className="pixel-panel border-slate-800 bg-slate-950/90 p-3.5 text-center"
            >
              <div
                className="font-mono-num text-3xl font-extrabold"
                style={{ color: RARITY_COLORS[tier] }}
              >
                +{RARITY_RUNS[tier]}
              </div>
              <div className="mt-1 text-xs font-extrabold tracking-wider text-white">
                {RARITY_LABELS[tier]}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                {RARITY_RUNS[tier] === 1
                  ? 'Single'
                  : RARITY_RUNS[tier] === 4
                    ? 'Boundary Four'
                    : RARITY_RUNS[tier] === 6
                      ? 'Lofted Six!'
                      : `${RARITY_RUNS[tier]} Runs`}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Mode Teasers */}
      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="pixel-panel border-emerald-500/40 bg-slate-950/90 p-5">
          <div className="flex items-center gap-2 text-emerald-400">
            <Calendar className="h-4 w-4" />
            <span className="text-xs font-extrabold uppercase tracking-wider">
              Mode A · Daily Challenge
            </span>
          </div>
          <h3 className="mt-2 font-display text-lg font-bold text-white">
            Today&apos;s Six-Ball Over
          </h3>
          <p className="mt-1.5 text-sm text-slate-300">
            Unlimited retries while the 25s timer ticks. Play all six balls and hunt for a 36/0 clean sweep.
          </p>
        </div>

        <div className="pixel-panel border-rose-500/40 bg-slate-950/90 p-5">
          <div className="flex items-center gap-2 text-rose-400">
            <Swords className="h-4 w-4" />
            <span className="text-xs font-extrabold uppercase tracking-wider">
              Mode B · Competitive Super Over
            </span>
          </div>
          <h3 className="mt-2 font-display text-lg font-bold text-white">
            Sudden-Death Matchplay
          </h3>
          <p className="mt-1.5 text-sm text-slate-300">
            One shot per delivery—wrong guesses count as dot balls, and two yorker wickets end your innings early.
          </p>
        </div>
      </section>
    </div>
  );
}
