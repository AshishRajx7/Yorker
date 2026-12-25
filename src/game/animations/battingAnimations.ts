import Phaser from 'phaser';
import { STADIUM_GEOMETRY, pointOnStadiumEllipse } from '../config/gameConfig';
import type { Batter } from '../entities/Batter';
import type { Fielder } from '../entities/Fielder';
import type { CricketBall } from '../entities/CricketBall';
import type { BallOutcomeType, ShotType } from '../../types/game';

export interface FielderCrew {
  cover: Fielder;
  deepCover: Fielder;
  point: Fielder;
  midOff: Fielder;
  midWicket: Fielder;
  deepMidWicket: Fielder;
  fineLeg: Fielder;
}

export interface ShotAnimationContext {
  scene: Phaser.Scene;
  batter: Batter;
  nonStriker: Phaser.GameObjects.Sprite;
  umpire: Phaser.GameObjects.Sprite;
  fielders: FielderCrew;
  ball: CricketBall;
  outcome: Exclude<BallOutcomeType, 'wicket'>;
  shotType: ShotType;
  speedScale: number;
  reducedMotion: boolean;
  onCelebrate: (tier: 'mild' | 'boundary' | 'six') => void;
  onDone: () => void;
}

function runNonStriker(
  scene: Phaser.Scene,
  nonStriker: Phaser.GameObjects.Sprite,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  laps: number,
  durationPerLap: number,
): void {
  let frame = 0;
  const runAnim = scene.time.addEvent({
    delay: 120,
    loop: true,
    callback: () => {
      frame = 1 - frame;
      nonStriker.setTexture(frame === 0 ? 'batter-run-0' : 'batter-run-1');
    },
  });

  const step = (remaining: number, goingFar: boolean) => {
    if (remaining <= 0) {
      runAnim.destroy();
      nonStriker.setPosition(startX, startY).setScale(0.98).setFlipX(false);
      return;
    }
    nonStriker.setFlipX(goingFar);
    scene.tweens.add({
      targets: nonStriker,
      x: goingFar ? targetX : startX,
      y: goingFar ? targetY : startY,
      scale: goingFar ? 0.86 : 0.98,
      duration: durationPerLap,
      ease: 'Linear',
      onComplete: () => step(remaining - 1, !goingFar),
    });
  };
  step(laps, true);
}

function spawnFireworks(scene: Phaser.Scene, x: number, y: number): void {
  const colors = [0xfbbf24, 0xf43f5e, 0x38bdf8, 0x34d399, 0xffffff];
  for (let i = 0; i < 20; i += 1) {
    const angle = (Math.PI * 2 * i) / 20;
    const dist = 26 + Math.random() * 48;
    const spark = scene.add
      .rectangle(x, y, 4, 4, colors[i % colors.length])
      .setDepth(52);
    scene.tweens.add({
      targets: spark,
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist,
      alpha: 0,
      duration: 750,
      ease: 'Quad.easeOut',
      onComplete: () => spark.destroy(),
    });
  }
}

function throwBackToKeeper(
  scene: Phaser.Scene,
  ball: CricketBall,
  fielder: Fielder,
  durationMs: number,
  onReturn: () => void,
): void {
  fielder.collectAndThrow(scene, 800);
  scene.time.delayedCall(220, () => {
    if (!ball.sprite.scene) return;
    const startX = ball.sprite.x;
    const startY = ball.sprite.y;
    const progress = { t: 0 };
    scene.tweens.add({
      targets: progress,
      t: 1,
      duration: durationMs,
      ease: 'Linear',
      onUpdate: () => {
        const t = progress.t;
        const x = Phaser.Math.Linear(startX, 800, t);
        const groundY = Phaser.Math.Linear(startY, 370, t);
        const arc = Math.sin(t * Math.PI) * 32;
        ball.sprite.setPosition(x, groundY - arc).setScale(Phaser.Math.Linear(0.8, 0.7, t));
        ball.syncShadow(x, groundY, arc);
      },
      onComplete: () => {
        ball.stopTrail();
        onReturn();
      },
    });
  });
}

export function animateBattingShot(ctx: ShotAnimationContext): void {
  const {
    scene,
    batter,
    nonStriker,
    umpire,
    fielders,
    ball,
    outcome,
    shotType,
    speedScale,
    reducedMotion,
    onCelebrate,
    onDone,
  } = ctx;

  const ms = (v: number) => Math.max(160, Math.round(v * speedScale));
  const { boundary } = STADIUM_GEOMETRY;

  batter.playShotPose(scene, shotType);

  const batCrack = scene.add.circle(ball.sprite.x, ball.sprite.y, 12, 0xfef9c3, 0.88).setDepth(39);
  scene.tweens.add({
    targets: batCrack,
    scale: 2.0,
    alpha: 0,
    duration: ms(240),
    onComplete: () => batCrack.destroy(),
  });

  // 1) DOT BALL (~2.1s readable defence + fielder collect + throwback)
  if (outcome === 'dot') {
    ball.startTrail(scene, 0x94a3b8, 2);
    scene.cameras.main.pan(700, 470, ms(680), 'Sine.easeInOut', true);
    scene.cameras.main.zoomTo(1.02, ms(680), 'Sine.easeInOut', true);

    fielders.midOff.runTo(scene, 608, 500, ms(960));
    scene.tweens.add({
      targets: ball.sprite,
      x: 614,
      y: 500,
      scale: 0.84,
      duration: ms(920),
      ease: 'Quad.easeOut',
      onUpdate: () => ball.syncShadow(ball.sprite.x, ball.sprite.y + 6, 0),
      onComplete: () => {
        throwBackToKeeper(scene, ball, fielders.midOff, ms(580), () => {
          scene.time.delayedCall(ms(550), onDone);
        });
      },
    });
    return;
  }

  // 2) ONE RUN (~2.6s push into gap, 1 lap between wickets, collect & throw)
  if (outcome === 'runs_1') {
    const isCut = shotType === 'cut_shot';
    const destX = isCut ? 536 : 596;
    const destY = isCut ? 426 : 522;
    const interceptor = isCut ? fielders.point : fielders.midOff;

    ball.startTrail(scene, 0x38bdf8, 2.4);
    scene.cameras.main.startFollow(ball.sprite, true, 0.1, 0.1);
    scene.cameras.main.zoomTo(1.05, ms(680), 'Sine.easeOut', true);

    scene.time.delayedCall(ms(260), () => {
      batter.playRunBetweenWickets(scene, 772, 534, 1, ms(1100));
      runNonStriker(scene, nonStriker, 746, 536, 818, 380, 1, ms(1100));
    });

    interceptor.runTo(scene, destX, destY, ms(1150));
    scene.tweens.add({
      targets: ball.sprite,
      x: destX,
      y: destY,
      scale: 0.8,
      duration: ms(1120),
      ease: 'Quad.easeOut',
      onUpdate: () => ball.syncShadow(ball.sprite.x, ball.sprite.y + 5, 0),
      onComplete: () => {
        onCelebrate('mild');
        scene.cameras.main.stopFollow();
        scene.cameras.main.pan(760, 456, ms(640), 'Sine.easeInOut', true);
        scene.cameras.main.zoomTo(0.86, ms(640), 'Sine.easeInOut', true);
        throwBackToKeeper(scene, ball, interceptor, ms(620), () => {
          scene.time.delayedCall(ms(650), onDone);
        });
      },
    });
    return;
  }

  // 3) TWO RUNS (~3.0s outfield placement, 2 laps between wickets, deep chase)
  if (outcome === 'runs_2') {
    const isSweep = shotType === 'sweep';
    const destX = isSweep ? 1150 : 1200;
    const destY = isSweep ? 426 : 464;

    ball.startTrail(scene, 0x34d399, 2.5);
    scene.cameras.main.startFollow(ball.sprite, true, 0.1, 0.1);
    scene.cameras.main.zoomTo(1.02, ms(700), 'Sine.easeOut', true);

    scene.time.delayedCall(ms(260), () => {
      batter.playRunBetweenWickets(scene, 772, 534, 2, ms(740));
      runNonStriker(scene, nonStriker, 746, 536, 818, 380, 2, ms(740));
    });

    fielders.midWicket.runTo(scene, 1110, 456, ms(920));
    fielders.deepMidWicket.runTo(scene, destX + 10, destY, ms(1420));

    scene.tweens.add({
      targets: ball.sprite,
      x: destX,
      y: destY,
      scale: 0.78,
      duration: ms(1380),
      ease: 'Cubic.easeOut',
      onUpdate: () => ball.syncShadow(ball.sprite.x, ball.sprite.y + 5, 0),
      onComplete: () => {
        onCelebrate('mild');
        scene.cameras.main.stopFollow();
        scene.cameras.main.pan(860, 464, ms(680), 'Sine.easeInOut', true);
        scene.cameras.main.zoomTo(0.82, ms(680), 'Sine.easeInOut', true);
        throwBackToKeeper(scene, ball, fielders.deepMidWicket, ms(660), () => {
          scene.time.delayedCall(ms(650), onDone);
        });
      },
    });
    return;
  }

  // 4) THREE RUNS (~3.4s deep chase, 3 laps between wickets)
  if (outcome === 'runs_3') {
    const offSide = shotType === 'cover_drive';
    const destX = offSide ? 305 : 1280;
    const destY = 468;
    const inner = offSide ? fielders.cover : fielders.midWicket;
    const deep = offSide ? fielders.deepCover : fielders.deepMidWicket;

    ball.startTrail(scene, 0xa78bfa, 2.8);
    scene.cameras.main.startFollow(ball.sprite, true, 0.1, 0.1);
    scene.cameras.main.zoomTo(1.0, ms(740), 'Sine.easeOut', true);

    scene.time.delayedCall(ms(260), () => {
      batter.playRunBetweenWickets(scene, 772, 534, 3, ms(560));
      runNonStriker(scene, nonStriker, 746, 536, 818, 380, 3, ms(560));
    });

    inner.runTo(scene, offSide ? 450 : 1140, 468, ms(1050));
    deep.runTo(scene, destX + (offSide ? -8 : 8), destY, ms(1650));

    scene.tweens.add({
      targets: ball.sprite,
      x: destX,
      y: destY,
      scale: 0.76,
      duration: ms(1600),
      ease: 'Cubic.easeOut',
      onUpdate: () => ball.syncShadow(ball.sprite.x, ball.sprite.y + 4, 0),
      onComplete: () => {
        onCelebrate('mild');
        scene.cameras.main.stopFollow();
        scene.cameras.main.pan(800, 468, ms(680), 'Sine.easeInOut', true);
        scene.cameras.main.zoomTo(0.8, ms(680), 'Sine.easeInOut', true);
        throwBackToKeeper(scene, ball, deep, ms(700), () => {
          scene.time.delayedCall(ms(650), onDone);
        });
      },
    });
    return;
  }

  // 5) FOUR RUNS: Cover Drive (~2.9s: ball races through covers, fielder sprints & dives, boundary flash, umpire FOUR)
  if (outcome === 'runs_4') {
    const angle = Phaser.Math.DegToRad(168);
    const ropePt = pointOnStadiumEllipse(boundary.rx, boundary.ry, angle);
    const divePt = pointOnStadiumEllipse(boundary.rx - 52, boundary.ry - 16, angle - 0.04);

    ball.startTrail(scene, 0xfbbf24, 3.2);
    onCelebrate('boundary');

    scene.cameras.main.startFollow(ball.sprite, true, 0.1, 0.1);
    scene.cameras.main.zoomTo(1.22, ms(700), 'Sine.easeOut', true);

    fielders.cover.runTo(scene, 440, 488, ms(850));
    fielders.deepCover.runTo(scene, divePt.x + 42, divePt.y - 12, ms(780), () => {
      fielders.deepCover.diveTo(scene, divePt.x, divePt.y, ms(480));
    });

    scene.tweens.add({
      targets: ball.sprite,
      x: ropePt.x,
      y: ropePt.y,
      scale: 0.78,
      duration: ms(1650),
      ease: 'Cubic.easeOut',
      onUpdate: () => ball.syncShadow(ball.sprite.x, ball.sprite.y + 4, 0),
      onComplete: () => {
        ball.stopTrail();
        const spark = scene.add.circle(ropePt.x, ropePt.y, 18, 0xfbbf24, 0.94).setDepth(44);
        scene.tweens.add({
          targets: spark,
          scale: 2.5,
          alpha: 0,
          duration: ms(550),
          onComplete: () => spark.destroy(),
        });

        scene.cameras.main.stopFollow();
        umpire.setTexture('umpire-four');
        scene.cameras.main.pan(800, 476, ms(720), 'Sine.easeInOut', true);
        scene.cameras.main.zoomTo(0.95, ms(720), 'Sine.easeInOut', true);
        scene.time.delayedCall(ms(1050), onDone);
      },
    });
    return;
  }

  // 6) SIX RUNS: Lofted / Helicopter Shot (~3.1s soaring flight, fireworks, umpire SIX)
  const isHelicopter = shotType === 'helicopter_shot';
  ball.startTrail(scene, 0xf43f5e, 3.8);
  onCelebrate('six');
  if (!reducedMotion) {
    scene.cameras.main.shake(ms(220), 0.005);
  }

  const startX = ball.sprite.x;
  const startY = ball.sprite.y;
  const landingAngle = Phaser.Math.DegToRad(isHelicopter ? -22 : -42);
  const standPt = pointOnStadiumEllipse(
    STADIUM_GEOMETRY.standsInner.rx + 48,
    STADIUM_GEOMETRY.standsInner.ry + 28,
    landingAngle,
  );
  const peakY = Math.min(startY, standPt.y) - 190;

  fielders.midWicket.runTo(scene, 1135, 455, ms(1050));
  fielders.deepMidWicket.runTo(scene, 1295, 395, ms(1400));

  scene.cameras.main.startFollow(ball.sprite, true, 0.1, 0.1);
  scene.cameras.main.zoomTo(0.92, ms(760), 'Sine.easeOut', true);

  const progress = { t: 0 };
  scene.tweens.add({
    targets: progress,
    t: 1,
    duration: ms(1850),
    ease: 'Linear',
    onUpdate: () => {
      const t = progress.t;
      const x = Phaser.Math.Linear(startX, standPt.x, t);
      const inv = 1 - t;
      const y = inv * inv * startY + 2 * inv * t * peakY + t * t * standPt.y;
      const groundY = Phaser.Math.Linear(384, standPt.y + 18, t);
      const height = Math.max(0, groundY - y);
      ball.sprite.setPosition(x, y).setScale(0.76 + Math.sin(t * Math.PI) * 0.65);
      ball.syncShadow(x, groundY, height);
    },
    onComplete: () => {
      ball.stopTrail();
      spawnFireworks(scene, standPt.x, standPt.y);
      spawnFireworks(scene, standPt.x - 95, standPt.y - 40);

      scene.cameras.main.stopFollow();
      umpire.setTexture('umpire-six');
      scene.cameras.main.pan(800, 470, ms(740), 'Sine.easeInOut', true);
      scene.cameras.main.zoomTo(0.88, ms(740), 'Sine.easeInOut', true);
      scene.time.delayedCall(ms(1150), onDone);
    },
  });
}
