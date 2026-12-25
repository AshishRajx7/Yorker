import Phaser from 'phaser';
import { CAMERA_FIELD_REVEAL } from '../config/gameConfig';
import type { Batter } from '../entities/Batter';
import type { Bowler } from '../entities/Bowler';
import type { CricketBall } from '../entities/CricketBall';

export interface DeliveryFlightOptions {
  isYorker: boolean;
  pitchX: number;
  pitchY: number;
  targetX: number;
  targetY: number;
  runUpMs: number;
  flightMs: number;
  onImpact: () => void;
}

export function animateBowlerDelivery(
  scene: Phaser.Scene,
  bowler: Bowler,
  batter: Batter,
  ball: CricketBall,
  opts: DeliveryFlightOptions,
): void {
  const releaseX = 818;
  const releaseY = 486;

  // STATE B: Smooth 0.85s–1.0s camera pullback reveals full oval, curved stands & fielders
  if (opts.isYorker) {
    scene.cameras.main.pan(800, 456, Math.round(opts.runUpMs * 0.65), 'Sine.easeInOut', true);
    scene.cameras.main.zoomTo(1.74, Math.round(opts.runUpMs * 0.65), 'Sine.easeInOut', true);
  } else {
    scene.cameras.main.pan(
      CAMERA_FIELD_REVEAL.x,
      CAMERA_FIELD_REVEAL.y,
      Math.round(opts.runUpMs * 0.65),
      'Cubic.easeOut',
      true,
    );
    scene.cameras.main.zoomTo(
      CAMERA_FIELD_REVEAL.zoom,
      Math.round(opts.runUpMs * 0.65),
      'Cubic.easeOut',
      true,
    );
  }

  // Batter raises bat into backlift right before delivery release
  scene.time.delayedCall(Math.round(opts.runUpMs * 0.72), () => {
    if (batter.sprite.scene) {
      batter.playPrep();
    }
  });

  bowler.playRunUpAndBowl(scene, 822, 526, 0.96, opts.runUpMs, () => {
    ball.showAt(releaseX, releaseY, 1.16, 532);
    ball.startTrail(scene, opts.isYorker ? 0xf97316 : 0xfef2f2, opts.isYorker ? 3.2 : 2.2);

    if (opts.isYorker) {
      scene.cameras.main.pan(800, 384, opts.flightMs, 'Cubic.easeOut', true);
      scene.cameras.main.zoomTo(2.05, opts.flightMs, 'Cubic.easeOut', true);
    } else {
      scene.cameras.main.pan(800, 444, opts.flightMs, 'Sine.easeOut', true);
      scene.cameras.main.zoomTo(0.86, opts.flightMs, 'Sine.easeOut', true);
    }

    const firstLegMs = Math.round(opts.flightMs * 0.64);
    const secondLegMs = Math.max(120, opts.flightMs - firstLegMs);

    const leg1 = { t: 0 };
    scene.tweens.add({
      targets: leg1,
      t: 1,
      duration: firstLegMs,
      ease: opts.isYorker ? 'Cubic.easeIn' : 'Quad.easeIn',
      onUpdate: () => {
        const t = leg1.t;
        const x = Phaser.Math.Linear(releaseX, opts.pitchX, t);
        const groundY = Phaser.Math.Linear(532, opts.pitchY, t);
        const arcHeight = Math.sin((1 - t * 0.85) * Math.PI * 0.5) * 34;
        const scale = Phaser.Math.Linear(1.16, 0.82, t);
        ball.sprite.setPosition(x, groundY - arcHeight).setScale(scale);
        ball.syncShadow(x, groundY, arcHeight);
      },
      onComplete: () => {
        const puff = scene.add
          .circle(opts.pitchX, opts.pitchY, 6, 0xfde68a, 0.6)
          .setDepth(26);
        scene.tweens.add({
          targets: puff,
          scale: 2.2,
          alpha: 0,
          duration: 260,
          onComplete: () => puff.destroy(),
        });

        const leg2 = { t: 0 };
        scene.tweens.add({
          targets: leg2,
          t: 1,
          duration: secondLegMs,
          ease: 'Linear',
          onUpdate: () => {
            const t = leg2.t;
            const x = Phaser.Math.Linear(opts.pitchX, opts.targetX, t);
            const y = Phaser.Math.Linear(opts.pitchY, opts.targetY, t);
            const groundY = Phaser.Math.Linear(opts.pitchY, 392, t);
            const scale = Phaser.Math.Linear(0.82, 0.76, t);
            ball.sprite.setPosition(x, y).setScale(scale);
            ball.syncShadow(x, groundY, Math.max(0, groundY - y));
          },
          onComplete: opts.onImpact,
        });
      },
    });
  });
}
