import { Link, useLocation } from 'react-router-dom';
import { Settings, Swords, Trophy, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../../services/audio';
import { useGameStore } from '../../store/useGameStore';

export function Navbar() {
  const location = useLocation();
  const phase = useGameStore((s) => s.phase);
  const soundEnabled = useGameStore((s) => s.settings.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 border-b-2 border-slate-800 bg-[#090d16]/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-3 sm:px-6">
        <Link
          to="/"
          onClick={() => soundEngine.playClick()}
          className="group flex shrink-0 items-center gap-2"
        >
          <span className="flex h-7 w-7 items-center justify-center border-2 border-amber-400 bg-slate-900 shadow-[2px_2px_0_#000] transition-transform group-hover:-translate-y-0.5 sm:h-8 sm:w-8">
            <span className="flex items-end gap-0.5">
              <span className="h-4 w-1 bg-amber-300" />
              <span className="h-4 w-1 bg-amber-400" />
              <span className="h-4 w-1 bg-amber-300" />
            </span>
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-pixel text-xs tracking-wider text-amber-400 sm:text-sm">
              YORKER
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:block">
              Cricket Trivia Arcade
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            to="/"
            onClick={() => soundEngine.playClick()}
            className={`px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors sm:px-3 sm:text-xs ${
              isActive('/')
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            Home
          </Link>

          <Link
            to="/modes"
            onClick={() => soundEngine.playClick()}
            className={`flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors sm:px-3 sm:text-xs ${
              isActive('/modes')
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Swords className="hidden h-3.5 w-3.5 sm:block" />
            <span>Modes</span>
          </Link>

          {phase !== 'READY' && phase !== 'GAME_COMPLETE' && !isActive('/play') && (
            <Link
              to="/play"
              onClick={() => soundEngine.playClick()}
              className="flex items-center gap-1 bg-emerald-500/20 px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300 transition-colors hover:bg-emerald-500/30 sm:px-3 sm:text-xs"
            >
              <Trophy className="hidden h-3.5 w-3.5 sm:block" />
              <span>Live</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => {
              toggleSound();
              soundEngine.playClick();
            }}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Sound On' : 'Sound Muted'}
            className="ml-1 flex h-8 w-8 items-center justify-center border border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:border-amber-400 hover:text-amber-300"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setSettingsOpen(true);
            }}
            aria-label="Open settings"
            title="Settings"
            className="flex h-8 w-8 items-center justify-center border border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:border-amber-400 hover:text-amber-300"
          >
            <Settings className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </header>
  );
}
