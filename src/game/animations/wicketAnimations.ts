import Phaser from 'phaser';
import type { Batter } from '../entities/Batter';
import type { Bowler } from '../entities/Bowler';
import type { CricketBall } from '../entities/CricketBall';

export interface YorkerWicketContext {
  scene: Phaser.Scene;
  batter: Batter;
  bowler: Bowler;
  umpire: Phaser.GameObjects.Sprite;
  ball: CricketBall;
  stumps: Phaser.GameObjects.Sprite[];
  bails: Phaser.GameObjects.Sprite[];
  speedScale: number;
  reducedMotion: boolean;
  onCelebrate: () => void;
  onDone: () => void;
}

export function animateYorkerWicket(ctx: YorkerWicketContext): void {
  const {
    scene,
    batter,
    bowler,
    umpire,
    ball,
    stumps,
    bails,
    speedScale,
    reducedMotion,
    onCelebrate,
    onDone,
  } = ctx;
  const ms = (v: number) => Math.max(160, Math.round(v * speedScale));

  // Batter tries frantically to jam the bat down too late!
  batter.playShotPose(scene, 'yorker_miss');
  onCelebrate();

  if (!reducedMotion) {
    scene.cameras.main.shake(ms(420), 0.013);
  }

  const impactFlash = scene.add.circle(800, 386, 22, 0xfef08a, 0.92).setDepth(39);
  scene.tweens.add({
    targets: impactFlash,
    scale: 2.5,
    alpha: 0,
    duration: ms(420),
    onComplete: () => impactFlash.destroy(),
  });

  // Ball streaks past shattered stumps toward wicketkeeper
  scene.tweens.add({
    targets: ball.sprite,
    x: 804,
    y: 342,
    scale: 0.68,
    duration: ms(360),
    ease: 'Quad.easeOut',
    onUpdate: () => ball.syncShadow(ball.sprite.x, ball.sprite.y + 8, 2),
    onComplete: () => ball.stopTrail(),
  });

  // Scatter all 3 wooden stumps dramatically
  const stumpTargets = [
    { dx: -26, dy: -22, angle: -120 },
    { dx: 3, dy: -36, angle: -175 },
    { dx: 28, dy: -18, angle: 100 },
  ];
  stumps.forEach((stump, idx) => {
    const cfg = stumpTargets[idx];
    scene.tweens.add({
      targets: stump,
      x: stump.x + cfg.dx,
      y: stump.y + cfg.dy,
      angle: cfg.angle,
      duration: ms(540),
      ease: 'Back.easeOut',
    });
  });

  // Launch both bails spinning high into the air!
  bails.forEach((bail, idx) => {
    const targetX = bail.x + (idx === 0 ? -36 : 38);
    const peakY = bail.y - (idx === 0 ? 74 : 62);
    scene.tweens.add({
      targets: bail,
      x: targetX,
      y: peakY,
      angle: idx === 0 ? -540 : 620,
      duration: ms(520),
      ease: 'Quad.easeOut',
      onComplete: () => {
        scene.tweens.add({
          targets: bail,
          y: 384,
          angle: idx === 0 ? -780 : 860,
          duration: ms(420),
          ease: 'Quad.easeIn',
        });
      },
    });
  });

  for (let i = 0; i < 14; i += 1) {
    const chip = scene.add
      .rectangle(800, 384, 3, 3, i % 2 === 0 ? 0xfde68a : 0xf97316)
      .setDepth(38);
    scene.tweens.add({
      targets: chip,
      x: 800 + (Math.random() - 0.5) * 84,
      y: 384 - 14 - Math.random() * 64,
      alpha: 0,
      duration: ms(680),
      ease: 'Quad.easeOut',
      onComplete: () => chip.destroy(),
    });
  }

  // Dramatic pause on destroyed stumps -> batter dejected, bowler celebrates, umpire signals OUT!
  scene.time.delayedCall(ms(950), () => {
    batter.playDejected();
    bowler.playCelebrate(scene);
    umpire.setTexture('umpire-out');
    scene.cameras.main.pan(800, 456, ms(760), 'Sine.easeInOut', true);
    scene.cameras.main.zoomTo(1.16, ms(760), 'Sine.easeInOut', true);
  });

  // Deliberate 2.5s total wicket sequence before broadcast result overlay opens
  scene.time.delayedCall(ms(2450), onDone);
}
