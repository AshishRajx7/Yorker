import { useEffect } from 'react';
import { Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { RARITY_COLORS, RARITY_LABELS, RARITY_RUNS } from '../../services/scoring';
import { soundEngine } from '../../services/audio';
import { useGameStore } from '../../store/useGameStore';
import type { RarityTier } from '../../types/question';

const TIERS: RarityTier[] = ['common', 'uncommon', 'rare', 'very_rare', 'legendary'];

export function SettingsModal() {
  const open = useGameStore((s) => s.settingsOpen);
  const settings = useGameStore((s) => s.settings);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const toggleReducedMotion = useGameStore((s) => s.toggleReducedMotion);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setSettingsOpen]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        className="pixel-panel w-full max-w-md border-amber-400/70 bg-slate-900 p-5 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 id="settings-title" className="font-pixel text-xs text-amber-400">
            ARCADE SETTINGS
          </h2>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setSettingsOpen(false);
            }}
            aria-label="Close settings"
            className="flex h-7 w-7 items-center justify-center border border-slate-700 bg-slate-800 text-slate-300 hover:border-amber-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              toggleSound();
              soundEngine.playClick();
            }}
            className="flex w-full items-center justify-between border border-slate-700 bg-slate-950/80 px-4 py-3 text-left transition-colors hover:border-slate-500"
          >
            <div className="flex items-center gap-3">
              {settings.soundEnabled ? (
                <Volume2 className="h-5 w-5 text-emerald-400" />
              ) : (
                <VolumeX className="h-5 w-5 text-slate-500" />
              )}
              <div>
                <div className="text-sm font-bold text-white">Arcade Sound FX</div>
                <div className="text-xs text-slate-400">
                  Bat cracks, crowd roars, clock ticks, and stump shatter
                </div>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 text-xs font-extrabold uppercase ${
                settings.soundEnabled
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {settings.soundEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              toggleReducedMotion();
            }}
            className="flex w-full items-center justify-between border border-slate-700 bg-slate-950/80 px-4 py-3 text-left transition-colors hover:border-slate-500"
          >
            <div className="flex items-center gap-3">
              <Sparkles
                className={`h-5 w-5 ${
                  settings.reducedMotion ? 'text-amber-400' : 'text-slate-400'
                }`}
              />
              <div>
                <div className="text-sm font-bold text-white">Reduced Camera Shake</div>
                <div className="text-xs text-slate-400">
                  Soften screen shake on sixes and yorker wickets
                </div>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 text-xs font-extrabold uppercase ${
                settings.reducedMotion
                  ? 'bg-amber-400/20 text-amber-300'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {settings.reducedMotion ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        <div className="mt-5 border-t border-slate-800 pt-4">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Rarity Scoring Legend
          </div>
          <div className="grid grid-cols-5 gap-1.5 text-center">
            {TIERS.map((tier) => (
              <div
                key={tier}
                className="border border-slate-800 bg-slate-950/90 px-1 py-2"
              >
                <div
                  className="font-mono-num text-base font-extrabold"
                  style={{ color: RARITY_COLORS[tier] }}
                >
                  {RARITY_RUNS[tier]}
                </div>
                <div className="mt-0.5 text-[9px] font-bold tracking-tight text-slate-400">
                  {RARITY_LABELS[tier]}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setSettingsOpen(false);
            }}
            className="pixel-btn bg-amber-400 px-4 py-2 text-xs text-slate-950 hover:bg-amber-300"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
