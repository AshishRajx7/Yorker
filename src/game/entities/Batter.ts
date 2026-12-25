import Phaser from 'phaser';
import type { ShotType } from '../../types/game';

const SHOT_TEXTURE_MAP: Record<ShotType, string> = {
  cover_drive: 'batter-cover-drive',
  straight_drive: 'batter-straight-drive',
  pull_shot: 'batter-pull-shot',
  cut_shot: 'batter-cut-shot',
  sweep: 'batter-sweep',
  lofted_drive: 'batter-lofted-drive',
  helicopter_shot: 'batter-helicopter',
  defend: 'batter-defend',
  yorker_miss: 'batter-yorker-jam',
};

export class Batter {
  public readonly sprite: Phaser.GameObjects.Sprite;
  public readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly homeX: number;
  private readonly homeY: number;
  private readonly baseScale: number;
  private idleTimer?: Phaser.Time.TimerEvent;
  private runTimer?: Phaser.Time.TimerEvent;
  private idleFrame = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, baseScale = 0.86) {
    this.homeX = x;
    this.homeY = y;
    this.baseScale = baseScale;
    this.shadow = scene.add
      .ellipse(x, y + 32 * baseScale, 36 * baseScale, 10 * baseScale, 0x020617, 0.42)
      .setDepth(27);
    this.sprite = scene.add
      .sprite(x, y, 'batter-idle-0')
      .setScale(baseScale)
      .setDepth(28);
    this.startIdle(scene);
  }

  public startIdle(scene: Phaser.Scene): void {
    this.stopLoops();
    this.sprite.setTexture('batter-idle-0').setScale(this.baseScale).setFlipX(false).setAngle(0);
    this.syncShadow();
    this.idleTimer = scene.time.addEvent({
      delay: 440,
      loop: true,
      callback: () => {
        this.idleFrame = 1 - this.idleFrame;
        this.sprite.setTexture(this.idleFrame === 0 ? 'batter-idle-0' : 'batter-idle-1');
      },
    });
  }

  public playPrep(): void {
    this.stopLoops();
    this.sprite.setTexture('batter-prep');
  }

  public playDejected(): void {
    this.stopLoops();
    this.sprite.setTexture('batter-dejected');
  }

  public playShotPose(scene: Phaser.Scene, shotType: ShotType): void {
    this.stopLoops();
    const textureKey = SHOT_TEXTURE_MAP[shotType] ?? 'batter-straight-drive';
    this.sprite.setTexture(textureKey);

    const offsetX =
      shotType === 'cover_drive' || shotType === 'cut_shot'
        ? -8
        : shotType === 'pull_shot' || shotType === 'sweep'
          ? 8
          : 0;
    const offsetY =
      shotType === 'sweep' || shotType === 'yorker_miss'
        ? 4
        : shotType === 'lofted_drive' || shotType === 'helicopter_shot'
          ? -3
          : 2;

    scene.tweens.add({
      targets: this.sprite,
      x: this.homeX + offsetX,
      y: this.homeY + offsetY,
      duration: 120,
      ease: 'Quad.easeOut',
      onUpdate: () => this.syncShadow(),
    });
  }

  public playRunBetweenWickets(
    scene: Phaser.Scene,
    targetX: number,
    targetY: number,
    laps: number,
    durationPerLap: number,
  ): void {
    this.stopLoops();
    let runFrame = 0;
    this.runTimer = scene.time.addEvent({
      delay: 115,
      loop: true,
      callback: () => {
        runFrame = 1 - runFrame;
        this.sprite.setTexture(runFrame === 0 ? 'batter-run-0' : 'batter-run-1');
      },
    });

    const step = (remaining: number, goingTowardBowler: boolean) => {
      if (remaining <= 0) {
        this.runTimer?.destroy();
        this.runTimer = undefined;
        this.sprite.setTexture('batter-idle-0').setScale(this.baseScale);
        this.syncShadow();
        return;
      }
      this.sprite.setFlipX(!goingTowardBowler);
      scene.tweens.add({
        targets: this.sprite,
        x: goingTowardBowler ? targetX : this.homeX,
        y: goingTowardBowler ? targetY : this.homeY,
        scale: goingTowardBowler ? this.baseScale * 1.24 : this.baseScale,
        duration: durationPerLap,
        ease: 'Linear',
        onUpdate: () => this.syncShadow(),
        onComplete: () => step(remaining - 1, !goingTowardBowler),
      });
    };

    step(laps, true);
  }

  private syncShadow(): void {
    const s = this.sprite.scale;
    this.shadow.setPosition(this.sprite.x, this.sprite.y + 34 * s).setScale(s / this.baseScale);
  }

  public stopLoops(): void {
    this.idleTimer?.destroy();
    this.idleTimer = undefined;
    this.runTimer?.destroy();
    this.runTimer = undefined;
  }

  public reset(scene: Phaser.Scene): void {
    this.stopLoops();
    scene.tweens.killTweensOf(this.sprite);
    this.sprite.setPosition(this.homeX, this.homeY);
    this.sprite.setScale(this.baseScale);
    this.sprite.setFlipX(false);
    this.sprite.setAngle(0);
    this.startIdle(scene);
  }
}
