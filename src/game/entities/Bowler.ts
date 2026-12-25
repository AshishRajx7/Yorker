import Phaser from 'phaser';

export class Bowler {
  public readonly sprite: Phaser.GameObjects.Sprite;
  public readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly homeX: number;
  private readonly homeY: number;
  private readonly baseScale: number;
  private idleTween?: Phaser.Tweens.Tween;
  private runTimer?: Phaser.Time.TimerEvent;

  constructor(scene: Phaser.Scene, x: number, y: number, baseScale = 1.1) {
    this.homeX = x;
    this.homeY = y;
    this.baseScale = baseScale;
    this.shadow = scene.add
      .ellipse(x, y + 36 * baseScale, 40 * baseScale, 12 * baseScale, 0x020617, 0.45)
      .setDepth(41);
    this.sprite = scene.add
      .sprite(x, y, 'bowler-idle')
      .setScale(baseScale)
      .setDepth(42);
    this.startIdle(scene);
  }

  public startIdle(scene: Phaser.Scene): void {
    this.idleTween?.stop();
    this.runTimer?.destroy();
    this.runTimer = undefined;
    this.sprite.setTexture('bowler-idle').setScale(this.baseScale);
    this.syncShadow();
    this.idleTween = scene.tweens.add({
      targets: this.sprite,
      y: this.homeY - 2,
      duration: 540,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  public playRunUpAndBowl(
    scene: Phaser.Scene,
    creaseX: number,
    creaseY: number,
    targetScale: number,
    durationMs: number,
    onRelease: () => void,
  ): void {
    this.idleTween?.stop();
    this.sprite.setY(this.homeY);

    let frame = 0;
    this.runTimer = scene.time.addEvent({
      delay: 115,
      loop: true,
      callback: () => {
        frame = 1 - frame;
        this.sprite.setTexture(frame === 0 ? 'bowler-run-0' : 'bowler-run-1');
      },
    });

    scene.tweens.add({
      targets: this.sprite,
      x: creaseX,
      y: creaseY,
      scale: targetScale,
      duration: durationMs,
      ease: 'Quad.easeIn',
      onUpdate: () => this.syncShadow(),
      onComplete: () => {
        this.runTimer?.destroy();
        this.runTimer = undefined;
        this.sprite.setTexture('bowler-release');
        this.syncShadow();
        onRelease();
      },
    });
  }

  public playCelebrate(scene: Phaser.Scene): void {
    this.runTimer?.destroy();
    this.runTimer = undefined;
    this.idleTween?.stop();
    this.sprite.setTexture('bowler-celebrate');
    scene.tweens.add({
      targets: this.sprite,
      y: this.sprite.y - 10,
      duration: 240,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeOut',
      onUpdate: () => this.syncShadow(),
    });
  }

  private syncShadow(): void {
    const s = this.sprite.scale;
    this.shadow.setPosition(this.sprite.x, this.sprite.y + 36 * s).setScale(s / this.baseScale);
  }

  public reset(scene: Phaser.Scene): void {
    this.runTimer?.destroy();
    this.runTimer = undefined;
    scene.tweens.killTweensOf(this.sprite);
    this.sprite.setPosition(this.homeX, this.homeY);
    this.sprite.setScale(this.baseScale);
    this.startIdle(scene);
  }
}
