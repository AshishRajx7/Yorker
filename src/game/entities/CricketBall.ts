import Phaser from 'phaser';

export class CricketBall {
  public readonly sprite: Phaser.GameObjects.Sprite;
  public readonly shadow: Phaser.GameObjects.Ellipse;
  private trailDots: Phaser.GameObjects.Arc[] = [];
  private trailTimer?: Phaser.Time.TimerEvent;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.shadow = scene.add
      .ellipse(x, y + 6, 14, 5, 0x020617, 0.45)
      .setDepth(27)
      .setVisible(false);
    this.sprite = scene.add
      .sprite(x, y, 'cricket-ball')
      .setDepth(38)
      .setVisible(false);
  }

  public showAt(x: number, y: number, scale = 1, shadowY?: number): void {
    this.sprite.setPosition(x, y).setScale(scale).setVisible(true);
    this.shadow
      .setPosition(x, shadowY ?? y + 6 * scale)
      .setScale(Math.max(0.45, scale * 0.85))
      .setVisible(true);
  }

  public syncShadow(shadowX: number, shadowY: number, heightOffset = 0): void {
    const scaleFactor = Math.max(0.4, 1 - heightOffset / 180);
    this.shadow
      .setPosition(shadowX, shadowY)
      .setScale(scaleFactor)
      .setAlpha(Math.max(0.16, 0.45 * scaleFactor));
  }

  public hide(): void {
    this.stopTrail();
    this.sprite.setVisible(false);
    this.shadow.setVisible(false);
  }

  public startTrail(scene: Phaser.Scene, color: number, radius = 3): void {
    this.stopTrail();
    this.trailTimer = scene.time.addEvent({
      delay: 24,
      loop: true,
      callback: () => {
        if (!this.sprite.visible) return;
        const dot = scene.add
          .circle(this.sprite.x, this.sprite.y, radius * this.sprite.scale, color, 0.72)
          .setDepth(37);
        this.trailDots.push(dot);
        scene.tweens.add({
          targets: dot,
          alpha: 0,
          scale: 0.25,
          duration: 240,
          onComplete: () => {
            dot.destroy();
            this.trailDots = this.trailDots.filter((d) => d !== dot);
          },
        });
      },
    });
  }

  public stopTrail(): void {
    this.trailTimer?.destroy();
    this.trailTimer = undefined;
  }

  public clearAll(scene: Phaser.Scene): void {
    scene.tweens.killTweensOf(this.sprite);
    scene.tweens.killTweensOf(this.shadow);
    this.hide();
    for (const dot of this.trailDots) {
      dot.destroy();
    }
    this.trailDots = [];
  }
}
