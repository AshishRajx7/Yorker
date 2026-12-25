import Phaser from 'phaser';
import {
  CAMERA_CLOSEUP,
  STADIUM_GEOMETRY,
  STADIUM_HEIGHT,
  STADIUM_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  pointOnStadiumEllipse,
} from '../config/gameConfig';
import { animateBattingShot, type FielderCrew } from '../animations/battingAnimations';
import { animateBowlerDelivery } from '../animations/bowlingAnimations';
import { animateYorkerWicket } from '../animations/wicketAnimations';
import { registerPixelTextures } from '../assets/pixelSprites';
import { Batter } from '../entities/Batter';
import { Bowler } from '../entities/Bowler';
import { CricketBall } from '../entities/CricketBall';
import { Fielder } from '../entities/Fielder';
import { gameEvents, type StadiumSyncPayload } from '../eventBus';
import type { BallDisplaySymbol, PhaserDeliveryPayload } from '../../types/game';

interface CrowdDot {
  rect: Phaser.GameObjects.Rectangle;
  baseY: number;
  phase: number;
}

const ENTRANCE_ANGLES_DEG = [36, 144, 216, 324];

function isInEntranceGap(deg: number): boolean {
  const norm = ((deg % 360) + 360) % 360;
  for (const gate of ENTRANCE_ANGLES_DEG) {
    const diff = Math.abs(norm - gate);
    if (Math.min(diff, 360 - diff) < 8) return true;
  }
  return false;
}

export class CricketStadiumScene extends Phaser.Scene {
  private batter!: Batter;
  private bowler!: Bowler;
  private ball!: CricketBall;
  private nonStriker!: Phaser.GameObjects.Sprite;
  private keeper!: Phaser.GameObjects.Sprite;
  private umpire!: Phaser.GameObjects.Sprite;
  private fielders!: FielderCrew;
  private battingStumps: Phaser.GameObjects.Sprite[] = [];
  private battingBails: Phaser.GameObjects.Sprite[] = [];
  private crowdDots: CrowdDot[] = [];
  private floodGlows: Phaser.GameObjects.Polygon[] = [];

  private uiCamera!: Phaser.Cameras.Scene2D.Camera;
  private uiLayer!: Phaser.GameObjects.Container;

  private boardScoreText!: Phaser.GameObjects.Text;
  private boardModeText!: Phaser.GameObjects.Text;
  private boardBallBoxes: Phaser.GameObjects.Rectangle[] = [];
  private boardBallLabels: Phaser.GameObjects.Text[] = [];

  private bannerGroup!: Phaser.GameObjects.Container;
  private bannerBg!: Phaser.GameObjects.Rectangle;
  private bannerBorder!: Phaser.GameObjects.Rectangle;
  private bannerTitle!: Phaser.GameObjects.Text;
  private bannerSub!: Phaser.GameObjects.Text;

  private reducedMotion = false;
  private isAnimating = false;
  private unsubPlay?: () => void;
  private unsubReturn?: () => void;
  private unsubSync?: () => void;
  private unsubReset?: () => void;
  private unsubMotion?: () => void;

  private readonly stumpBasePositions = [
    { x: 793, y: 384 },
    { x: 800, y: 384 },
    { x: 807, y: 384 },
  ];
  private readonly bailBasePositions = [
    { x: 796, y: 364 },
    { x: 804, y: 364 },
  ];

  constructor() {
    super('CricketStadiumScene');
  }

  public create(): void {
    this.cleanupSubscriptions();
    registerPixelTextures(this);

    // STATE A: Pre-delivery tight close-up centered on pitch duel
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.centerOn(CAMERA_CLOSEUP.x, CAMERA_CLOSEUP.y);
    this.cameras.main.setZoom(CAMERA_CLOSEUP.zoom);

    this.uiCamera = this.cameras.add(0, 0, STADIUM_WIDTH, STADIUM_HEIGHT);

    this.drawBackdropAndStands();
    this.drawPlayingFieldAndBoundary();
    this.drawPitchAndCreases();
    this.createCharactersAndStumps();
    this.drawScoreboard();
    this.createOutcomeBanner();
    this.setupCameraLayers();
    this.startAtmosphereLoops();

    this.unsubPlay = gameEvents.on('play-delivery', (payload) => this.handleDelivery(payload));
    this.unsubReturn = gameEvents.on('return-closeup', (payload) => this.returnToCloseup(payload));
    this.unsubSync = gameEvents.on('sync-stadium', (payload) => this.updateBoard(payload));
    this.unsubReset = gameEvents.on('reset-stadium', (payload) => {
      this.resetSceneState();
      this.updateBoard(payload);
    });
    this.unsubMotion = gameEvents.on('set-reduced-motion', ({ reducedMotion }) => {
      this.reducedMotion = reducedMotion;
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupSubscriptions());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanupSubscriptions());
  }

  private cleanupSubscriptions(): void {
    this.unsubPlay?.();
    this.unsubPlay = undefined;
    this.unsubReturn?.();
    this.unsubReturn = undefined;
    this.unsubSync?.();
    this.unsubSync = undefined;
    this.unsubReset?.();
    this.unsubReset = undefined;
    this.unsubMotion?.();
    this.unsubMotion = undefined;
  }

  private drawBackdropAndStands(): void {
    const { cx, cy, outerBowl, standsInner } = STADIUM_GEOMETRY;

    // Deep night stadium backdrop contrasting sharply with the illuminated pitch
    this.add.rectangle(cx, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 0x050b18).setDepth(1);

    // Subtle night stars outside the stadium bowl
    for (let i = 0; i < 64; i += 1) {
      const sx = (i * 137 + 41) % WORLD_WIDTH;
      const sy = (i * 73 + 29) % WORLD_HEIGHT;
      const dx = (sx - cx) / outerBowl.rx;
      const dy = (sy - cy) / outerBowl.ry;
      if (dx * dx + dy * dy < 1.04) continue;
      const star = this.add.rectangle(sx, sy, 2, 2, 0xe2e8f0, 0.45).setDepth(2);
      this.tweens.add({
        targets: star,
        alpha: 0.1,
        duration: 1300 + (i % 5) * 380,
        yoyo: true,
        repeat: -1,
      });
    }

    // Concentric elliptical stadium bowl tiers (outer concrete facade -> stepped seating tiers)
    const tiers = [
      { frac: 1.0, fill: 0x0c162b, stroke: 0x263b61 },
      { frac: 0.88, fill: 0x122240, stroke: 0x1e3358 },
      { frac: 0.56, fill: 0x172b4f, stroke: 0x27406b },
      { frac: 0.24, fill: 0x1c345e, stroke: 0x334155 },
    ];
    for (const tier of tiers) {
      const rx = Phaser.Math.Linear(standsInner.rx, outerBowl.rx, tier.frac);
      const ry = Phaser.Math.Linear(standsInner.ry, outerBowl.ry, tier.frac);
      this.add
        .ellipse(cx, cy, rx * 2, ry * 2, tier.fill)
        .setStrokeStyle(2, tier.stroke)
        .setDepth(3);
    }

    // 4 Radial stadium entrance tunnels breaking the stands symmetrically
    const tunnelGfx = this.add.graphics().setDepth(4);
    for (const gateDeg of ENTRANCE_ANGLES_DEG) {
      const rad = Phaser.Math.DegToRad(gateDeg);
      const p1 = pointOnStadiumEllipse(standsInner.rx - 2, standsInner.ry - 2, rad - 0.11);
      const p2 = pointOnStadiumEllipse(outerBowl.rx + 4, outerBowl.ry + 4, rad - 0.08);
      const p3 = pointOnStadiumEllipse(outerBowl.rx + 4, outerBowl.ry + 4, rad + 0.08);
      const p4 = pointOnStadiumEllipse(standsInner.rx - 2, standsInner.ry - 2, rad + 0.11);
      tunnelGfx.fillStyle(0x050a14, 1);
      tunnelGfx.lineStyle(2, 0x334155, 1);
      tunnelGfx.beginPath();
      tunnelGfx.moveTo(p1.x, p1.y);
      tunnelGfx.lineTo(p2.x, p2.y);
      tunnelGfx.lineTo(p3.x, p3.y);
      tunnelGfx.lineTo(p4.x, p4.y);
      tunnelGfx.closePath();
      tunnelGfx.fillPath();
      tunnelGfx.strokePath();
    }

    // Radial section aisle lines between seats
    const aisleGfx = this.add.graphics().setDepth(4);
    aisleGfx.lineStyle(1.5, 0x0b1528, 0.85);
    for (let deg = 0; deg < 360; deg += 18) {
      if (isInEntranceGap(deg)) continue;
      const rad = Phaser.Math.DegToRad(deg);
      const inner = pointOnStadiumEllipse(standsInner.rx + 4, standsInner.ry + 4, rad);
      const outer = pointOnStadiumEllipse(outerBowl.rx - 4, outerBowl.ry - 4, rad);
      aisleGfx.lineBetween(inner.x, inner.y, outer.x, outer.y);
    }

    // Curved pixel spectators arranged along 3 concentric elliptical rows inside the stands
    const fanColors = [0x38bdf8, 0xfbbf24, 0xf43f5e, 0x34d399, 0xe2e8f0, 0xa78bfa];
    const rowFractions = [0.22, 0.5, 0.78];
    rowFractions.forEach((frac, rIdx) => {
      const rx = Phaser.Math.Linear(standsInner.rx, outerBowl.rx, frac);
      const ry = Phaser.Math.Linear(standsInner.ry, outerBowl.ry, frac);
      for (let deg = 0; deg < 360; deg += 4) {
        if (isInEntranceGap(deg)) continue;
        // Leave clear dark/white sightscreen zone directly behind top batting end (258..282 deg)
        if (deg >= 257 && deg <= 283) continue;
        const rad = Phaser.Math.DegToRad(deg);
        const pt = pointOnStadiumEllipse(rx, ry, rad);
        const color = fanColors[(deg + rIdx * 3) % fanColors.length];
        const rect = this.add.rectangle(pt.x, pt.y, 5, 6, color).setDepth(5);
        this.crowdDots.push({ rect, baseY: pt.y, phase: deg * 0.1 + rIdx });
      }
    });

    // North sightscreen positioned cleanly inside the stands rim (well above playing field turf!)
    this.add
      .rectangle(cx, cy - standsInner.ry - 14, 132, 24, 0xf8fafc)
      .setStrokeStyle(3, 0x1e293b)
      .setDepth(6);
    this.add.rectangle(cx, cy - standsInner.ry - 22, 124, 6, 0x0f172a).setDepth(6);

    // Inner stadium concrete wall & LED perimeter advertising boards strictly outside turfEdge!
    this.add
      .ellipse(cx, cy, standsInner.rx * 2, standsInner.ry * 2, 0x091324)
      .setStrokeStyle(5, 0x1e293b)
      .setDepth(6);

    const adColors = [0x0f172a, 0x1e3a8a, 0x991b1b, 0x065f46];
    const adAccents = [0xfbbf24, 0x38bdf8, 0xf8fafc, 0x34d399];
    for (let deg = 0; deg < 360; deg += 12) {
      if (isInEntranceGap(deg)) continue;
      const rad = Phaser.Math.DegToRad(deg);
      const pt = pointOnStadiumEllipse(standsInner.rx - 5, standsInner.ry - 5, rad);
      const idx = (deg / 12) % adColors.length;
      const board = this.add
        .rectangle(pt.x, pt.y, 26, 7, adColors[idx])
        .setStrokeStyle(1, adAccents[idx])
        .setDepth(7);
      // Tangent angle along ellipse
      const tangent = Math.atan2(standsInner.ry * Math.cos(rad), -standsInner.rx * Math.sin(rad));
      board.setRotation(tangent);
    }

    // 4 Corner Floodlight Towers illuminating the oval field
    const towerAngles = [212, 328, 34, 146];
    for (const deg of towerAngles) {
      const rad = Phaser.Math.DegToRad(deg);
      const base = pointOnStadiumEllipse(outerBowl.rx - 6, outerBowl.ry - 6, rad);
      const topY = base.y - 68;
      this.add.rectangle(base.x, base.y - 34, 7, 68, 0x334155).setDepth(55);
      this.add.rectangle(base.x, topY, 38, 14, 0x475569).setDepth(56);
      for (let lx = -12; lx <= 12; lx += 8) {
        this.add.rectangle(base.x + lx, topY, 5, 7, 0xfef9c3).setDepth(57);
      }
      const glow = this.add
        .polygon(
          base.x,
          topY + 4,
          [0, 0, (cx - base.x) * 0.45 - 65, (cy - topY) * 0.55, (cx - base.x) * 0.45 + 65, (cy - topY) * 0.55],
          0xfef08a,
          0.038,
        )
        .setOrigin(0, 0)
        .setDepth(54);
      this.floodGlows.push(glow);
    }
  }

  private drawPlayingFieldAndBoundary(): void {
    const { cx, cy, turfEdge, boundary, innerCircle } = STADIUM_GEOMETRY;

    // Region A Outer Turf Apron (deep shaded emerald between stands and boundary rope)
    this.add
      .ellipse(cx, cy, turfEdge.rx * 2, turfEdge.ry * 2, 0x0f572e)
      .setStrokeStyle(3, 0x073b1d)
      .setDepth(8);

    // Subtle concentric oval turf shading + mowed horizontal bands strictly clipped inside turfEdge
    this.add
      .ellipse(cx, cy, boundary.rx * 2 + 12, boundary.ry * 2 + 10, 0x156e39)
      .setDepth(8);

    const mowGfx = this.add.graphics().setDepth(9);
    const bandHeight = 20;
    for (let y = cy - turfEdge.ry + 4; y < cy + turfEdge.ry - 4; y += bandHeight) {
      const bandIndex = Math.floor((y - (cy - turfEdge.ry)) / bandHeight);
      if (bandIndex % 2 === 1) continue;
      const midY = y + bandHeight / 2;
      const normY = (midY - cy) / (turfEdge.ry - 4);
      if (Math.abs(normY) >= 0.99) continue;
      const halfW = (turfEdge.rx - 4) * Math.sqrt(1 - normY * normY);
      mowGfx.fillStyle(0x1a8244, 0.55);
      mowGfx.fillRect(cx - halfW, y, halfW * 2, bandHeight - 1);
    }

    // Center pitch halo highlight for strong visual contrast
    this.add
      .ellipse(cx, cy, innerCircle.rx * 2, innerCircle.ry * 2, 0x1f8e4a, 0.35)
      .setDepth(10);

    // Region B: Clearly Defined Boundary Rope completely inside turfEdge
    const ropeGfx = this.add.graphics().setDepth(11);
    // Dark grass shadow beneath rope for crisp figure-ground contrast
    ropeGfx.lineStyle(7, 0x052e16, 0.75);
    ropeGfx.strokeEllipse(cx, cy, boundary.rx * 2, boundary.ry * 2);
    // Main white boundary rope
    ropeGfx.lineStyle(3.5, 0xf8fafc, 0.95);
    ropeGfx.strokeEllipse(cx, cy, boundary.rx * 2, boundary.ry * 2);

    // Alternating gold & crimson rope cushions every 15 degrees around the boundary
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = Phaser.Math.DegToRad(deg);
      const pt = pointOnStadiumEllipse(boundary.rx, boundary.ry, rad);
      const cushion = this.add
        .rectangle(pt.x, pt.y, 10, 4, (deg / 15) % 2 === 0 ? 0xfbbf24 : 0xe11d48)
        .setDepth(12);
      const tangent = Math.atan2(boundary.ry * Math.cos(rad), -boundary.rx * Math.sin(rad));
      cushion.setRotation(tangent);
    }

    // Inner 30-yard Fielding Circle centered symmetrically around the pitch (800, 468)
    const circleGfx = this.add.graphics().setDepth(12);
    circleGfx.lineStyle(2, 0xf1f5f9, 0.42);
    circleGfx.strokeEllipse(cx, cy, innerCircle.rx * 2, innerCircle.ry * 2);
    for (let deg = 0; deg < 360; deg += 30) {
      const pt = pointOnStadiumEllipse(innerCircle.rx, innerCircle.ry, Phaser.Math.DegToRad(deg));
      this.add.circle(pt.x, pt.y, 2, 0xf8fafc, 0.55).setDepth(12);
    }
  }

  private drawPitchAndCreases(): void {
    const { cx, pitch } = STADIUM_GEOMETRY;

    // Ground shadow rim around clay square
    const pitchBorder = this.add.graphics().setDepth(13);
    pitchBorder.fillStyle(0x7c5a2c, 0.55);
    pitchBorder.beginPath();
    pitchBorder.moveTo(cx - pitch.topHalfW - 4, pitch.topY - 2);
    pitchBorder.lineTo(cx + pitch.topHalfW + 4, pitch.topY - 2);
    pitchBorder.lineTo(cx + pitch.bottomHalfW + 5, pitch.bottomY + 3);
    pitchBorder.lineTo(cx - pitch.bottomHalfW - 5, pitch.bottomY + 3);
    pitchBorder.closePath();
    pitchBorder.fillPath();

    // Contrasting warm brown/tan cricket pitch trapezoid centered symmetrically at (800, 468)
    const pitchPoly = this.add.graphics().setDepth(14);
    pitchPoly.fillStyle(0xd2ad74, 1);
    pitchPoly.lineStyle(2, 0x9c7643, 1);
    pitchPoly.beginPath();
    pitchPoly.moveTo(cx - pitch.topHalfW, pitch.topY);
    pitchPoly.lineTo(cx + pitch.topHalfW, pitch.topY);
    pitchPoly.lineTo(cx + pitch.bottomHalfW, pitch.bottomY);
    pitchPoly.lineTo(cx - pitch.bottomHalfW, pitch.bottomY);
    pitchPoly.closePath();
    pitchPoly.fillPath();
    pitchPoly.strokePath();

    // Subtle worn footmark / good-length patches
    this.add.ellipse(cx, 412, 34, 12, 0xb88f54, 0.55).setDepth(15);
    this.add.ellipse(cx, 526, 48, 16, 0xb88f54, 0.55).setDepth(15);

    // Crisp white popping, bowling, and return creases at both ends
    const creases = this.add.graphics().setDepth(16);
    creases.lineStyle(2, 0xf8fafc, 0.94);
    // Far batting end
    creases.lineBetween(cx - 41, 386, cx + 41, 386); // bowling crease
    creases.lineBetween(cx - 44, 402, cx + 44, 402); // popping crease
    creases.lineBetween(cx - 34, 374, cx - 36, 402); // return crease L
    creases.lineBetween(cx + 34, 374, cx + 36, 402); // return crease R
    // Near bowling end
    creases.lineBetween(cx - 66, 546, cx + 66, 546); // bowling crease
    creases.lineBetween(cx - 62, 526, cx + 62, 526); // popping crease
    creases.lineBetween(cx - 52, 526, cx - 56, 562); // return crease L
    creases.lineBetween(cx + 52, 526, cx + 56, 562); // return crease R

    // Near non-striker stumps + bails
    for (const sx of [cx - 9, cx, cx + 9]) {
      this.add.sprite(sx, 540, 'stump').setScale(0.95).setDepth(40);
    }
    this.add.sprite(cx - 5, 519, 'bail').setScale(0.95).setDepth(41);
    this.add.sprite(cx + 5, 519, 'bail').setScale(0.95).setDepth(41);
  }

  private createCharactersAndStumps(): void {
    // Far batting stumps & bails (dramatically scattered on YORKER!)
    this.battingStumps = this.stumpBasePositions.map((pos) =>
      this.add.sprite(pos.x, pos.y, 'stump').setScale(0.88).setDepth(26),
    );
    this.battingBails = this.bailBasePositions.map((pos) =>
      this.add.sprite(pos.x, pos.y, 'bail').setScale(0.88).setDepth(27),
    );

    // Wicketkeeper behind far stumps
    this.keeper = this.add.sprite(802, 352, 'keeper-0').setScale(0.72).setDepth(23);

    // Prominent Striker Batter facing down pitch
    this.batter = new Batter(this, 774, 376, 0.88);

    // Non-striker, Umpire & Foreground Bowler
    this.nonStriker = this.add.sprite(746, 536, 'batter-idle-0').setScale(0.98).setDepth(40);
    this.umpire = this.add.sprite(854, 534, 'umpire-0').setScale(1.02).setDepth(41);
    this.bowler = new Bowler(this, 826, 558, 1.08);

    // 7 Fielders aligned symmetrically to innerCircle (rx=312, ry=106) and outfield inside boundary (rx=556, ry=184)
    // Placed outside State A close-up (x: 545..1055) so they appear dynamically on State B pullback!
    this.fielders = {
      point: new Fielder(this, 'point', 515, 420, 0.72),
      cover: new Fielder(this, 'cover', 525, 505, 0.74),
      midOff: new Fielder(this, 'midOff', 510, 535, 0.76),
      deepCover: new Fielder(this, 'deepCover', 345, 442, 0.68),
      midWicket: new Fielder(this, 'midWicket', 1080, 498, 0.74),
      deepMidWicket: new Fielder(this, 'deepMidWicket', 1245, 448, 0.68),
      fineLeg: new Fielder(this, 'fineLeg', 1072, 405, 0.7),
    };

    this.ball = new CricketBall(this, 820, 490);
  }

  private drawScoreboard(): void {
    // Compact pinned stadium broadcast bug (top-left, rendered on unzoomed uiCamera)
    const cx = 142;
    const cy = 42;
    this.uiLayer = this.add.container(0, 0).setDepth(60);

    const bg = this.add
      .rectangle(cx, cy, 258, 64, 0x091326, 0.92)
      .setStrokeStyle(2, 0x2b4470);
    this.uiLayer.add(bg);

    this.boardModeText = this.add
      .text(cx, cy - 21, 'YORKER · DAILY CHALLENGE', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '8px',
        color: '#fbbf24',
      })
      .setOrigin(0.5);
    this.uiLayer.add(this.boardModeText);

    this.boardScoreText = this.add
      .text(cx, cy - 4, 'SCORE 0/0   OVER 0.0', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '12px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    this.uiLayer.add(this.boardScoreText);

    this.boardBallBoxes = [];
    this.boardBallLabels = [];
    const startX = cx - 78;
    for (let i = 0; i < 6; i += 1) {
      const bx = startX + i * 31;
      const box = this.add
        .rectangle(bx, cy + 16, 23, 17, 0x0f1f3d)
        .setStrokeStyle(1.5, 0x2b4470);
      const lbl = this.add
        .text(bx, cy + 16, String(i + 1), {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#64748b',
        })
        .setOrigin(0.5);
      this.uiLayer.add([box, lbl]);
      this.boardBallBoxes.push(box);
      this.boardBallLabels.push(lbl);
    }
  }

  private createOutcomeBanner(): void {
    this.bannerBg = this.add
      .rectangle(0, 0, 440, 58, 0x07101f, 0.94)
      .setStrokeStyle(3, 0xfbbf24);
    this.bannerBorder = this.add.rectangle(0, -27, 440, 4, 0xfbbf24);
    this.bannerTitle = this.add
      .text(0, -7, '', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '19px',
        color: '#fbbf24',
      })
      .setOrigin(0.5);
    this.bannerSub = this.add
      .text(0, 15, '', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '13px',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);

    this.bannerGroup = this.add
      .container(STADIUM_WIDTH / 2 + 125, 42, [
        this.bannerBg,
        this.bannerBorder,
        this.bannerTitle,
        this.bannerSub,
      ])
      .setDepth(65)
      .setVisible(false);
    this.uiLayer.add(this.bannerGroup);
  }

  private setupCameraLayers(): void {
    this.cameras.main.ignore(this.uiLayer);
    this.events.on(Phaser.Scenes.Events.PRE_RENDER, () => {
      for (const child of this.children.list) {
        if (child !== this.uiLayer) {
          this.uiCamera.ignore(child);
        }
      }
    });
  }

  private startAtmosphereLoops(): void {
    this.time.addEvent({
      delay: 190,
      loop: true,
      callback: () => {
        if (this.reducedMotion) return;
        const t = this.time.now * 0.004;
        for (const c of this.crowdDots) {
          const offset = Math.sin(t + c.phase) > 0.45 ? -2 : 0;
          c.rect.setY(c.baseY + offset);
        }
      },
    });

    this.tweens.add({
      targets: this.keeper,
      y: 350,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private showBanner(title: string, subtitle: string, accentHex: number): void {
    this.bannerTitle.setText(title);
    this.bannerSub.setText(subtitle);
    this.bannerBg.setStrokeStyle(3, accentHex);
    this.bannerBorder.setFillStyle(accentHex);
    this.bannerTitle.setColor(`#${accentHex.toString(16).padStart(6, '0')}`);

    this.bannerGroup.setScale(0.8).setAlpha(0).setVisible(true);
    this.tweens.add({
      targets: this.bannerGroup,
      scale: 1,
      alpha: 1,
      duration: 180,
      ease: 'Back.easeOut',
    });
  }

  private celebrateCrowd(tier: 'mild' | 'boundary' | 'six' | 'wicket'): void {
    if (this.reducedMotion) return;
    if (tier === 'boundary' || tier === 'six') {
      for (const cone of this.floodGlows) {
        this.tweens.add({
          targets: cone,
          alpha: 0.12,
          duration: 160,
          yoyo: true,
          repeat: tier === 'six' ? 3 : 1,
        });
      }
    }

    const jumps = tier === 'six' ? 4 : tier === 'boundary' ? 2 : 1;
    this.crowdDots.forEach((c, idx) => {
      if (idx % 2 !== 0 && tier === 'mild') return;
      this.tweens.add({
        targets: c.rect,
        y: c.baseY - (tier === 'six' ? 5 : 3),
        duration: 130,
        yoyo: true,
        repeat: jumps,
        delay: (idx % 6) * 20,
      });
    });
  }

  private handleDelivery(payload: PhaserDeliveryPayload): void {
    if (!this.sys || !this.scene?.isActive()) return;
    if (this.isAnimating) {
      this.resetSceneState();
    }
    this.isAnimating = true;
    const speedScale = this.reducedMotion ? 0.6 : 1;
    const isYorker = payload.outcome === 'wicket';

    this.updateBoard({
      mode: payload.mode,
      totalRuns: payload.totalRuns,
      wickets: payload.wickets,
      ballNumber: payload.ballNumber,
      ballHistory: payload.ballHistory,
    });

    const accentByOutcome: Record<PhaserDeliveryPayload['outcome'], number> = {
      runs_1: 0x38bdf8,
      runs_2: 0x34d399,
      runs_3: 0xa78bfa,
      runs_4: 0xfbbf24,
      runs_6: 0xf43f5e,
      dot: 0x94a3b8,
      wicket: 0xef4444,
    };

    const finish = () => {
      // Keep the stadium outcome view framed behind the Result screen until the user continues!
      if (!this.sys || !this.scene?.isActive()) return;
      this.isAnimating = false;
      gameEvents.emit('delivery-complete', { ballNumber: payload.ballNumber });
    };

    animateBowlerDelivery(this, this.bowler, this.batter, this.ball, {
      isYorker,
      pitchX: isYorker ? 798 : 792,
      pitchY: isYorker ? 396 : 444,
      targetX: isYorker ? 800 : 786,
      targetY: isYorker ? 386 : 378,
      runUpMs: Math.round(1550 * speedScale),
      flightMs: Math.round((isYorker ? 580 : 660) * speedScale),
      onImpact: () => {
        this.showBanner(payload.label, payload.sublabel, accentByOutcome[payload.outcome]);

        if (payload.outcome === 'wicket') {
          animateYorkerWicket({
            scene: this,
            batter: this.batter,
            bowler: this.bowler,
            umpire: this.umpire,
            ball: this.ball,
            stumps: this.battingStumps,
            bails: this.battingBails,
            speedScale,
            reducedMotion: this.reducedMotion,
            onCelebrate: () => this.celebrateCrowd('wicket'),
            onDone: finish,
          });
          return;
        }

        animateBattingShot({
          scene: this,
          batter: this.batter,
          nonStriker: this.nonStriker,
          umpire: this.umpire,
          fielders: this.fielders,
          ball: this.ball,
          outcome: payload.outcome,
          shotType: payload.shotType,
          speedScale,
          reducedMotion: this.reducedMotion,
          onCelebrate: (tier) => this.celebrateCrowd(tier),
          onDone: finish,
        });
      },
    });
  }

  private updateBoard(payload: StadiumSyncPayload): void {
    if (!this.sys || !this.scene?.isActive() || !this.boardScoreText?.scene) return;
    const modeLabel = payload.mode === 'daily' ? 'DAILY CHALLENGE' : 'COMPETITIVE';
    const ballsDone = payload.ballHistory.length;
    const overText = `OVER 0.${Math.min(6, ballsDone)}`;
    this.boardModeText.setText(`YORKER · ${modeLabel}`);
    this.boardScoreText.setText(`SCORE ${payload.totalRuns}/${payload.wickets}   ${overText}`);

    for (let i = 0; i < 6; i += 1) {
      const sym: BallDisplaySymbol | undefined = payload.ballHistory[i];
      const box = this.boardBallBoxes[i];
      const lbl = this.boardBallLabels[i];
      if (sym) {
        lbl.setText(sym);
        if (sym === 'W') {
          box.setFillStyle(0x7f1d1d).setStrokeStyle(1.5, 0xef4444);
          lbl.setColor('#fecaca');
        } else if (sym === '6') {
          box.setFillStyle(0x881337).setStrokeStyle(1.5, 0xf43f5e);
          lbl.setColor('#fda4af');
        } else if (sym === '4') {
          box.setFillStyle(0x78350f).setStrokeStyle(1.5, 0xfbbf24);
          lbl.setColor('#fde68a');
        } else if (sym === '0') {
          box.setFillStyle(0x1e293b).setStrokeStyle(1.5, 0x64748b);
          lbl.setColor('#cbd5e1');
        } else {
          box.setFillStyle(0x0c4a6e).setStrokeStyle(1.5, 0x38bdf8);
          lbl.setColor('#e0f2fe');
        }
      } else {
        const isCurrent = i === ballsDone;
        lbl.setText(String(i + 1));
        box
          .setFillStyle(0x0f1f3d)
          .setStrokeStyle(1.5, isCurrent ? 0xfbbf24 : 0x2b4470);
        lbl.setColor(isCurrent ? '#fbbf24' : '#64748b');
      }
    }
  }

  private returnToCloseup(payload: StadiumSyncPayload): void {
    if (!this.sys || !this.scene?.isActive()) return;
    this.updateBoard(payload);
    this.bannerGroup.setVisible(false);
    this.cameras.main.stopFollow();
    const speedScale = this.reducedMotion ? 0.6 : 1;
    const dur = Math.round(680 * speedScale);
    this.cameras.main.pan(CAMERA_CLOSEUP.x, CAMERA_CLOSEUP.y, dur, 'Cubic.easeInOut', true);
    this.cameras.main.zoomTo(CAMERA_CLOSEUP.zoom, dur, 'Cubic.easeInOut', true);
    this.resetActors();
    this.isAnimating = false;
  }

  private resetActors(): void {
    this.batter.reset(this);
    this.bowler.reset(this);
    this.ball.clearAll(this);

    this.tweens.killTweensOf(this.nonStriker);
    this.nonStriker.setTexture('batter-idle-0').setPosition(746, 536).setScale(0.98).setFlipX(false);

    this.umpire.setTexture('umpire-0');

    Object.values(this.fielders).forEach((f) => f.reset(this));

    this.battingStumps.forEach((stump, idx) => {
      this.tweens.killTweensOf(stump);
      stump
        .setPosition(this.stumpBasePositions[idx].x, this.stumpBasePositions[idx].y)
        .setScale(0.88)
        .setAngle(0);
    });

    this.battingBails.forEach((bail, idx) => {
      this.tweens.killTweensOf(bail);
      bail
        .setPosition(this.bailBasePositions[idx].x, this.bailBasePositions[idx].y)
        .setScale(0.88)
        .setAngle(0);
    });

    this.bannerGroup.setVisible(false);
  }

  private resetSceneState(): void {
    if (!this.sys || !this.scene?.isActive()) return;
    this.time.removeAllEvents();
    this.cameras.main.stopFollow();
    this.cameras.main.centerOn(CAMERA_CLOSEUP.x, CAMERA_CLOSEUP.y);
    this.cameras.main.setZoom(CAMERA_CLOSEUP.zoom);
    this.resetActors();
    this.isAnimating = false;
    this.startAtmosphereLoops();
  }
}
