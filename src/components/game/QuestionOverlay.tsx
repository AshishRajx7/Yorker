import { useEffect, useRef, useState } from 'react';
import {
  Clock,
  HelpCircle,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { MODE_RULES } from '../../services/scoring';
import { soundEngine } from '../../services/audio';
import { useGameStore } from '../../store/useGameStore';

export function QuestionOverlay() {
  const mode = useGameStore((s) => s.mode);
  const phase = useGameStore((s) => s.phase);
  const questions = useGameStore((s) => s.questions);
  const currentBallIndex = useGameStore((s) => s.currentBallIndex);
  const secondsLeft = useGameStore((s) => s.secondsLeft);
  const wrongAttemptsOnBall = useGameStore((s) => s.wrongAttemptsOnBall);
  const unknownAttemptsOnBall = useGameStore((s) => s.unknownAttemptsOnBall);
  const feedback = useGameStore((s) => s.feedback);
  const unknownCheck = useGameStore((s) => s.unknownCheck);
  const submitAnswer = useGameStore((s) => s.submitAnswer);
  const acceptCompetitiveDotFromUnknown = useGameStore(
    (s) => s.acceptCompetitiveDotFromUnknown,
  );

  const [inputValue, setInputValue] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentQuestion = questions[currentBallIndex];
  const rules = MODE_RULES[mode];
  const isAsking = phase === 'QUESTION_ACTIVE';
  const competitiveUnknownLocked =
    !rules.allowRetries && unknownAttemptsOnBall >= 1 && unknownCheck !== null;

  useEffect(() => {
    setInputValue('');
    if (phase === 'QUESTION_ACTIVE') {
      const id = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(id);
    }
  }, [currentBallIndex, phase]);

  useEffect(() => {
    if (wrongAttemptsOnBall > 0) {
      setShakeKey((k) => k + 1);
      inputRef.current?.focus();
    }
  }, [wrongAttemptsOnBall]);

  if (!currentQuestion) {
    return null;
  }

  const pct = Math.max(0, Math.min(100, (secondsLeft / rules.secondsPerBall) * 100));
  const isUrgent = secondsLeft <= 6 && isAsking;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAsking || competitiveUnknownLocked) return;
    if (!inputValue.trim()) return;
    soundEngine.playClick();
    submitAnswer(inputValue);
    if (rules.allowRetries) {
      setInputValue('');
    }
  };

  return (
    <section
      aria-label="Current delivery question"
      className={`pixel-panel mx-auto w-full max-w-[900px] border-slate-700 transition-all duration-300 ${
        isAsking
          ? 'bg-slate-950/95 p-3 sm:p-4'
          : 'bg-slate-950/60 px-3 py-2 opacity-65 sm:px-4'
      }`}
    >
      {isAsking ? (
        <>
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="border border-amber-400/50 bg-amber-400/15 px-2 py-0.5 font-pixel text-[10px] text-amber-300">
                BALL {currentBallIndex + 1}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {currentQuestion.category.replace(/_/g, ' ')}
              </span>
            </div>

            <div
              data-testid="countdown-timer"
              className={`flex items-center gap-1.5 font-mono-num text-sm font-extrabold sm:text-base ${
                isUrgent ? 'text-rose-400 animate-pulse' : 'text-emerald-300'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{secondsLeft}s</span>
            </div>
          </div>

          <div className="mb-2.5 h-1.5 w-full overflow-hidden bg-slate-800">
            <div
              className={`h-full transition-all duration-300 ${
                secondsLeft <= 6
                  ? 'bg-rose-500'
                  : secondsLeft <= 12
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mb-2.5">
            <h2
              data-testid="question-prompt"
              className="font-display text-base font-bold leading-snug text-white sm:text-lg"
            >
              {currentQuestion.prompt}
            </h2>
            {currentQuestion.hint && (
              <p className="mt-0.5 text-xs text-slate-400">
                Tip: {currentQuestion.hint}
              </p>
            )}
          </div>

          <form
            key={shakeKey}
            onSubmit={handleSubmit}
            className={`flex flex-col gap-2 sm:flex-row ${
              wrongAttemptsOnBall > 0 ? 'animate-shake' : ''
            }`}
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                competitiveUnknownLocked
                  ? 'Inconclusive check for this delivery...'
                  : rules.allowRetries
                    ? 'Type player, team, or country... (unlimited tries)'
                    : 'One shot only! Wrong answer = dot ball...'
              }
              disabled={!isAsking || competitiveUnknownLocked}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              data-testid="answer-input"
              className="flex-1 border-2 border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-medium text-white placeholder-slate-500 outline-none transition-colors focus:border-amber-400 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!isAsking || competitiveUnknownLocked || !inputValue.trim()}
              data-testid="submit-answer-btn"
              className="pixel-btn flex items-center justify-center gap-2 bg-amber-400 px-5 py-2 text-xs text-slate-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Play Shot</span>
            </button>
          </form>

          {(feedback?.kind === 'wrong' || feedback?.kind === 'ambiguous') && (
            <div
              data-testid="wrong-feedback"
              role="alert"
              className={`mt-2 flex items-center justify-between border px-3 py-1.5 text-xs ${
                feedback.kind === 'ambiguous'
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-100'
                  : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
              }`}
            >
              <span>
                <strong
                  className={`font-extrabold uppercase ${
                    feedback.kind === 'ambiguous' ? 'text-amber-300' : 'text-rose-300'
                  }`}
                >
                  {feedback.title}
                </strong>{' '}
                {feedback.detail}
              </span>
              {feedback.kind === 'wrong' && (
                <span className="font-mono-num shrink-0 pl-2 font-bold text-rose-300">
                  Tries: {wrongAttemptsOnBall}
                </span>
              )}
            </div>
          )}

          {/* Neutral Inconclusive Verification Panel (no player-submission UI, no external proof claims) */}
          {unknownCheck && (
            <div
              data-testid="unknown-verification-panel"
              role="status"
              className="mt-2.5 border-2 border-sky-400/60 bg-slate-900/95 p-3 text-left"
            >
              {unknownCheck.checking ? (
                <div
                  data-testid="unknown-checking-state"
                  className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-300"
                >
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>CHECKING YOUR ANSWER...</span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 shrink-0 text-sky-400" />
                      <span
                        data-testid="unknown-status-headline"
                        className="text-xs font-extrabold uppercase tracking-wider text-sky-300"
                      >
                        WE COULDN&apos;T CONFIRM THAT ANSWER.
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">
                      {rules.allowRetries
                        ? `Could not confirm "${unknownCheck.originalAnswer}" offline. Try another answer while the clock runs.`
                        : `Could not confirm "${unknownCheck.originalAnswer}" offline. Continue to play a dot ball, or let the clock run.`}
                    </p>
                  </div>

                  {competitiveUnknownLocked && (
                    <button
                      type="button"
                      data-testid="competitive-unknown-dot-btn"
                      onClick={() => {
                        soundEngine.playClick();
                        acceptCompetitiveDotFromUnknown();
                      }}
                      className="pixel-btn border border-slate-600 bg-slate-800 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-200 hover:bg-slate-700"
                    >
                      CONTINUE (DOT BALL) &rarr;
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div
          data-testid="delivery-status"
          className="flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            {feedback?.kind === 'wicket' ? (
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
            ) : (
              <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
            )}
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span
                className={`text-xs font-extrabold uppercase tracking-wide sm:text-sm ${
                  feedback?.kind === 'wicket'
                    ? 'text-rose-400'
                    : feedback?.kind === 'dot'
                      ? 'text-slate-300'
                      : 'text-emerald-300'
                }`}
              >
                {feedback?.title ?? 'Delivery in progress...'}
              </span>
              <span className="text-xs text-slate-300">
                {phase === 'RESULT_DISPLAY'
                  ? 'Delivery complete — review the result above to continue.'
                  : feedback?.detail ?? 'Watch the pitch action!'}
              </span>
            </div>
          </div>
          <span className="shrink-0 font-pixel text-[10px] text-amber-300">
            {phase === 'DELIVERY_ANIMATION' ? 'LIVE ACTION' : 'RESULT READY'}
          </span>
        </div>
      )}
    </section>
  );
}
