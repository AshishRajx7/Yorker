import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { DeliveryResultOverlay } from '../components/game/DeliveryResultOverlay';
import { QuestionOverlay } from '../components/game/QuestionOverlay';
import { ScoreboardHud } from '../components/game/ScoreboardHud';
import { PhaserGame } from '../game/PhaserGame';
import { soundEngine } from '../services/audio';
import { useGameStore } from '../store/useGameStore';

export function GamePage() {
  const navigate = useNavigate();
  const mode = useGameStore((s) => s.mode);
  const phase = useGameStore((s) => s.phase);
  const startMatch = useGameStore((s) => s.startMatch);
  const replayMatch = useGameStore((s) => s.replayMatch);
  const tickSecond = useGameStore((s) => s.tickSecond);

  // Ensure direct visits to /play always start an active match
  useEffect(() => {
    if (phase === 'READY') {
      startMatch(mode);
    }
  }, [mode, phase, startMatch]);

  // Countdown tick runs strictly during QUESTION_ACTIVE
  useEffect(() => {
    if (phase !== 'QUESTION_ACTIVE') return;
    const intervalId = window.setInterval(() => {
      tickSecond();
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [phase, tickSecond]);

  // Transition to final scorecard ONLY after user advances past the final ball result
  useEffect(() => {
    if (phase === 'GAME_COMPLETE') {
      navigate('/results', { replace: true });
    }
  }, [phase, navigate]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-2 px-3 py-2.5 sm:px-5 sm:py-3">
      <ScoreboardHud />

      {/* Main Visual Focus: Phaser 3 Stadium + Broadcast Result Overlay */}
      <div className="relative mx-auto w-full max-w-[900px] aspect-video overflow-hidden border-2 border-slate-700 bg-[#060e1d] shadow-[0_8px_32px_rgba(0,0,0,0.75)]">
        <PhaserGame />
        <DeliveryResultOverlay />
      </div>

      <QuestionOverlay />

      <div className="flex items-center justify-between px-1 text-xs text-slate-400">
        <span>
          Type your answer and press <kbd className="border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-200">Enter</kbd> to play a shot.
        </span>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            replayMatch();
          }}
          data-testid="restart-over-btn"
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-slate-300 transition-colors hover:text-amber-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restart Over</span>
        </button>
      </div>
    </div>
  );
}
