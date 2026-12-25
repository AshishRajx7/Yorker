import Phaser from 'phaser';

export class Fielder {
  public readonly sprite: Phaser.GameObjects.Sprite;
  public readonly shadow: Phaser.GameObjects.Ellipse;
  public readonly homeX: number;
  public readonly homeY: number;
  public readonly baseScale: number;
  public readonly regionName: string;
  private idleTimer?: Phaser.Time.TimerEvent;
  private runTimer?: Phaser.Time.TimerEvent;
  private idleFrame = 0;

  constructor(
    scene: Phaser.Scene,
    regionName: string,
    x: number,
    y: number,
    baseScale = 0.68,
  ) {
    this.regionName = regionName;
    this.homeX = x;
    this.homeY = y;
    this.baseScale = baseScale;
    this.shadow = scene.add
      .ellipse(x, y + 26 * baseScale, 30 * baseScale, 9 * baseScale, 0x020617, 0.36)
      .setDepth(Math.round(y * 0.1) - 1);
    this.sprite = scene.add
      .sprite(x, y, 'fielder-idle-0')
      .setScale(baseScale)
      .setDepth(Math.round(y * 0.1));
    this.startIdle(scene);
  }

  public startIdle(scene: Phaser.Scene): void {
    this.stopLoops();
    this.sprite.setTexture('fielder-idle-0').setScale(this.baseScale).setFlipX(false).setAngle(0);
    this.syncShadow();
    this.idleTimer = scene.time.addEvent({
      delay: 640 + Math.floor(Math.random() * 240),
      loop: true,
      callback: () => {
        this.idleFrame = 1 - this.idleFrame;
        this.sprite.setTexture(this.idleFrame === 0 ? 'fielder-idle-0' : 'fielder-idle-1');
      },
    });
  }

  public runTo(
    scene: Phaser.Scene,
    targetX: number,
    targetY: number,
    durationMs: number,
    onArrive?: () => void,
  ): void {
    this.stopLoops();
    this.sprite.setFlipX(targetX < this.sprite.x);
    let frame = 0;
    this.runTimer = scene.time.addEvent({
      delay: 105,
      loop: true,
      callback: () => {
        frame = 1 - frame;
        this.sprite.setTexture(frame === 0 ? 'fielder-run-0' : 'fielder-run-1');
      },
    });

    scene.tweens.add({
      targets: this.sprite,
      x: targetX,
      y: targetY,
      duration: durationMs,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        this.sprite.setDepth(Math.round(this.sprite.y * 0.1));
        this.syncShadow();
      },
      onComplete: () => {
        this.runTimer?.destroy();
        this.runTimer = undefined;
        onArrive?.();
      },
    });
  }

  public diveTo(
    scene: Phaser.Scene,
    targetX: number,
    targetY: number,
    durationMs: number,
    onComplete?: () => void,
  ): void {
    this.stopLoops();
    this.sprite.setFlipX(targetX > this.sprite.x);
    this.sprite.setTexture('fielder-dive');
    scene.tweens.add({
      targets: this.sprite,
      x: targetX,
      y: targetY,
      duration: durationMs,
      ease: 'Cubic.easeOut',
      onUpdate: () => this.syncShadow(true),
      onComplete: () => {
        onComplete?.();
      },
    });
  }

  public collectAndThrow(scene: Phaser.Scene, targetX: number): void {
    this.stopLoops();
    this.sprite.setFlipX(targetX < this.sprite.x);
    this.sprite.setTexture('fielder-pickup');
    scene.time.delayedCall(140, () => {
      if (!this.sprite.scene) return;
      this.sprite.setTexture('fielder-throw');
      scene.time.delayedCall(220, () => {
        if (this.sprite.scene) {
          this.sprite.setTexture('fielder-idle-0');
        }
      });
    });
  }

  private syncShadow(diving = false): void {
    this.shadow
      .setPosition(this.sprite.x, this.sprite.y + (diving ? 10 : 26) * this.baseScale)
      .setScale(diving ? 1.5 : 1);
  }

  public stopLoops(): void {
    this.idleTimer?.destroy();
    this.idleTimer = undefined;
    this.runTimer?.destroy();
    this.runTimer = undefined;
  }

  public reset(scene: Phaser.Scene): void {
    scene.tweens.killTweensOf(this.sprite);
    this.sprite.setPosition(this.homeX, this.homeY);
    this.sprite.setDepth(Math.round(this.homeY * 0.1));
    this.startIdle(scene);
  }
}
