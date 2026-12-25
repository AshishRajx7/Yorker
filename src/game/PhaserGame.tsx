import Phaser from 'phaser';
import { useEffect, useRef } from 'react';
import { createPhaserConfig } from './config/gameConfig';
import { gameEvents } from './eventBus';
import { CricketStadiumScene } from './scenes/CricketStadiumScene';
import { useGameStore } from '../store/useGameStore';

export function PhaserGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const config = createPhaserConfig(container, CricketStadiumScene);
    const game = new Phaser.Game(config);
    gameRef.current = game;

    const syncTimer = setTimeout(() => {
      const s = useGameStore.getState();
      gameEvents.emit('set-reduced-motion', { reducedMotion: s.settings.reducedMotion });
      gameEvents.emit('sync-stadium', {
        mode: s.mode,
        totalRuns: s.totalRuns,
        wickets: s.wickets,
        ballNumber: s.currentBallIndex + 1,
        ballHistory: s.balls.map((b) => b.symbol),
      });
    }, 120);

    const unsubComplete = gameEvents.on('delivery-complete', ({ ballNumber }) => {
      const { matchId, completeDeliveryAnimation } = useGameStore.getState();
      completeDeliveryAnimation(ballNumber, matchId);
    });

    return () => {
      clearTimeout(syncTimer);
      unsubComplete();
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="phaser-stadium"
      className="w-full h-full flex items-center justify-center overflow-hidden rounded-md border-2 border-[#253c66] bg-[#060e1d] shadow-[0_6px_0_#02060f]"
    />
  );
}
