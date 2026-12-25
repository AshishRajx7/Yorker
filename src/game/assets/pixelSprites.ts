import Phaser from 'phaser';

/**
 * High-detail procedural 16-bit pixel-art generator.
 * Uses coherent 32x40 character canvases drawn at 2x pixel scale (64x80 native)
 * so close-up zoom (1.9x) stays sharp and anatomically proportional.
 */
interface CanvasPainter {
  ctx: CanvasRenderingContext2D;
  px: (x: number, y: number, w: number, h: number, color: string) => void;
  outlinedRect: (x: number, y: number, w: number, h: number, fill: string, outline?: string) => void;
  line: (x1: number, y1: number, x2: number, y2: number, thickness: number, color: string) => void;
}

function makeSpriteTexture(
  scene: Phaser.Scene,
  key: string,
  gridW: number,
  gridH: number,
  draw: (p: CanvasPainter) => void,
  pixelSize = 2,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, gridW * pixelSize, gridH * pixelSize);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x) * pixelSize,
      Math.round(y) * pixelSize,
      Math.max(1, Math.round(w)) * pixelSize,
      Math.max(1, Math.round(h)) * pixelSize,
    );
  };

  const outlinedRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    outline = '#090d16',
  ) => {
    px(x - 1, y - 1, w + 2, h + 2, outline);
    px(x, y, w, h, fill);
  };

  const line = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    thickness: number,
    color: string,
  ) => {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const cx = Math.round(x1 + (x2 - x1) * t);
      const cy = Math.round(y1 + (y2 - y1) * t);
      px(cx - Math.floor(thickness / 2), cy - Math.floor(thickness / 2), thickness, thickness, color);
    }
  };

  draw({ ctx, px, outlinedRect, line });
  tex.refresh();
}

const C = {
  outline: '#080d17',
  skin: '#d99b66',
  skinDark: '#b67844',
  helmet: '#1d4ed8',
  helmetHi: '#60a5fa',
  helmetDark: '#1e3a8a',
  visor: '#cbd5e1',
  batJersey: '#1e40af',
  batJerseyDark: '#172554',
  gold: '#fbbf24',
  pad: '#f8fafc',
  padShade: '#cbd5e1',
  padStrap: '#64748b',
  glove: '#f8fafc',
  willow: '#eab364',
  willowEdge: '#b45309',
  grip: '#0f172a',
  boot: '#0f172a',
  bowlerJersey: '#dc2626',
  bowlerShade: '#991b1b',
  hair: '#1e293b',
  fielderJersey: '#e11d48',
  fielderShade: '#9f1239',
  keeperJersey: '#0f766e',
  keeperShade: '#115e59',
  umpireWhite: '#f8fafc',
  umpireShade: '#cbd5e1',
  umpireTrouser: '#1e293b',
};

function drawHelmetAndFace(p: CanvasPainter, hx: number, hy: number, facingLeft = false): void {
  // Helmet dome
  p.outlinedRect(hx, hy, 8, 6, C.helmet);
  p.px(hx + 1, hy, 5, 2, C.helmetHi); // top highlight
  p.px(hx, hy + 5, 8, 1, C.helmetDark);
  // Peak + grille
  const peakX = facingLeft ? hx - 2 : hx + 6;
  p.px(peakX, hy + 3, 4, 1, C.helmetDark);
  p.px(hx + 1, hy + 4, 6, 4, C.skin);
  p.px(facingLeft ? hx + 1 : hx + 4, hy + 4, 3, 3, C.visor); // grille
  p.px(hx + 2, hy + 5, 1, 1, C.outline); // eye slit
}

function drawBat(
  p: CanvasPainter,
  hx: number,
  hy: number,
  bx: number,
  by: number,
  width = 3,
): void {
  // Outline pass
  p.line(hx, hy, bx, by, width + 2, C.outline);
  // Willow blade
  const midX = Math.round(hx + (bx - hx) * 0.28);
  const midY = Math.round(hy + (by - hy) * 0.28);
  p.line(midX, midY, bx, by, width, C.willow);
  p.line(midX + 1, midY, bx + 1, by, 1, C.willowEdge);
  // Handle & grip
  p.line(hx, hy, midX, midY, Math.max(2, width - 1), C.grip);
}

function drawBatterBody(
  p: CanvasPainter,
  cx: number,
  hipY: number,
  leftLegDx: number,
  rightLegDx: number,
  crouch = 0,
): void {
  // Back/front legs + knee-roll pads
  const lx = cx - 4 + leftLegDx;
  const rx = cx + 1 + rightLegDx;
  p.outlinedRect(lx, hipY, 4, 11 - crouch, C.pad);
  p.px(lx + 1, hipY + 3, 2, 1, C.padStrap);
  p.px(lx + 3, hipY, 1, 10 - crouch, C.padShade);
  p.outlinedRect(lx - 1, hipY + 11 - crouch, 5, 2, C.boot);

  p.outlinedRect(rx, hipY, 4, 11 - crouch, C.pad);
  p.px(rx + 1, hipY + 3, 2, 1, C.padStrap);
  p.px(rx + 3, hipY, 1, 10 - crouch, C.padShade);
  p.outlinedRect(rx, hipY + 11 - crouch, 5, 2, C.boot);

  // Torso jersey + gold sash
  p.outlinedRect(cx - 5, hipY - 10, 11, 10, C.batJersey);
  p.px(cx - 5, hipY - 4, 11, 2, C.gold);
  p.px(cx + 3, hipY - 10, 3, 10, C.batJerseyDark);
}

function registerBatterTextures(scene: Phaser.Scene): void {
  // 1. Idle 0 (guard poised, bat tapped down beside off pad)
  makeSpriteTexture(scene, 'batter-idle-0', 34, 42, (p) => {
    drawBatterBody(p, 16, 25, 0, 1);
    drawHelmetAndFace(p, 12, 6);
    // Arms & gloves holding bat handle
    p.outlinedRect(10, 17, 3, 5, C.batJersey);
    p.outlinedRect(19, 17, 3, 5, C.batJerseyDark);
    p.outlinedRect(11, 22, 4, 3, C.glove);
    p.outlinedRect(17, 22, 3, 3, C.gold);
    drawBat(p, 12, 23, 8, 37, 3);
  });

  // 2. Idle 1 (bat lifted slightly on tap)
  makeSpriteTexture(scene, 'batter-idle-1', 34, 42, (p) => {
    drawBatterBody(p, 16, 26, 0, 1, 1);
    drawHelmetAndFace(p, 12, 7);
    p.outlinedRect(10, 18, 3, 5, C.batJersey);
    p.outlinedRect(19, 18, 3, 5, C.batJerseyDark);
    p.outlinedRect(11, 23, 4, 3, C.glove);
    p.outlinedRect(17, 23, 3, 3, C.gold);
    drawBat(p, 12, 23, 6, 35, 3);
  });

  // 3. Backlift Prep (coiled before any shot!)
  makeSpriteTexture(scene, 'batter-prep', 34, 42, (p) => {
    drawBatterBody(p, 16, 25, -1, 2);
    drawHelmetAndFace(p, 12, 6);
    drawBat(p, 11, 18, 4, 5, 3);
    p.outlinedRect(9, 15, 4, 5, C.batJersey);
    p.outlinedRect(10, 17, 3, 3, C.glove);
  });

  // 4. Cover Drive (front leg lunges off-side, high elbow, classical drive!)
  makeSpriteTexture(scene, 'batter-cover-drive', 36, 42, (p) => {
    drawBatterBody(p, 17, 26, -4, 3, 1);
    drawHelmetAndFace(p, 12, 7, true);
    drawBat(p, 12, 20, 2, 34, 3);
    p.outlinedRect(10, 17, 4, 5, C.batJersey);
    p.outlinedRect(11, 19, 3, 3, C.glove);
  });

  // 5. Straight Drive (full vertical face presented straight down pitch)
  makeSpriteTexture(scene, 'batter-straight-drive', 34, 42, (p) => {
    drawBatterBody(p, 16, 25, -1, 2);
    drawHelmetAndFace(p, 12, 6);
    p.outlinedRect(10, 17, 4, 4, C.batJersey);
    p.outlinedRect(18, 17, 4, 4, C.batJerseyDark);
    p.outlinedRect(14, 19, 4, 3, C.glove);
    drawBat(p, 16, 21, 16, 38, 3);
  });

  // 6. Pull Shot (chest swivel, horizontal whip across leg-side)
  makeSpriteTexture(scene, 'batter-pull-shot', 38, 42, (p) => {
    drawBatterBody(p, 17, 25, -2, 3);
    drawHelmetAndFace(p, 13, 6);
    drawBat(p, 19, 17, 35, 16, 3);
    p.outlinedRect(17, 16, 4, 4, C.glove);
  });

  // 7. Cut Shot (square off-side slash)
  makeSpriteTexture(scene, 'batter-cut-shot', 38, 42, (p) => {
    drawBatterBody(p, 20, 25, -2, 2);
    drawHelmetAndFace(p, 16, 6, true);
    drawBat(p, 16, 17, 2, 18, 3);
    p.outlinedRect(14, 16, 4, 4, C.glove);
  });

  // 8. Sweep Shot (knee drop + low horizontal sweep to leg-side)
  makeSpriteTexture(scene, 'batter-sweep', 38, 42, (p) => {
    drawBatterBody(p, 16, 28, -3, 4, 3);
    drawHelmetAndFace(p, 12, 10);
    drawBat(p, 19, 24, 35, 30, 3);
    p.outlinedRect(18, 22, 4, 3, C.glove);
  });

  // 9. Lofted Drive (clearing front leg, bat pointing high)
  makeSpriteTexture(scene, 'batter-lofted-drive', 36, 42, (p) => {
    drawBatterBody(p, 17, 26, -2, 2);
    drawHelmetAndFace(p, 14, 7);
    drawBat(p, 13, 16, 4, 2, 3);
    p.outlinedRect(11, 14, 4, 4, C.glove);
  });

  // 10. Helicopter Shot (whipping bottom-hand high flourish!)
  makeSpriteTexture(scene, 'batter-helicopter', 38, 42, (p) => {
    drawBatterBody(p, 18, 25, -2, 3);
    drawHelmetAndFace(p, 14, 6);
    drawBat(p, 20, 14, 33, 4, 3);
    p.outlinedRect(18, 13, 4, 4, C.glove);
  });

  // 11. Forward Defence (dead-bat stop)
  makeSpriteTexture(scene, 'batter-defend', 34, 42, (p) => {
    drawBatterBody(p, 16, 26, -2, 2, 1);
    drawHelmetAndFace(p, 12, 8);
    p.outlinedRect(13, 19, 5, 3, C.glove);
    drawBat(p, 15, 22, 15, 37, 3);
  });

  // 12. Yorker Miss (late bat-jam below knees!)
  makeSpriteTexture(scene, 'batter-yorker-jam', 34, 42, (p) => {
    drawBatterBody(p, 15, 27, -2, 3, 2);
    drawHelmetAndFace(p, 11, 9);
    drawBat(p, 16, 24, 19, 36, 3);
    p.outlinedRect(14, 22, 4, 3, C.glove);
  });

  // 13. Running 0 & 1
  makeSpriteTexture(scene, 'batter-run-0', 34, 42, (p) => {
    drawBatterBody(p, 16, 25, -3, 4, 1);
    drawHelmetAndFace(p, 13, 6);
    drawBat(p, 21, 20, 30, 13, 2);
    p.outlinedRect(19, 19, 4, 3, C.glove);
  });

  makeSpriteTexture(scene, 'batter-run-1', 34, 42, (p) => {
    drawBatterBody(p, 16, 25, 2, -2, 0);
    drawHelmetAndFace(p, 13, 6);
    drawBat(p, 20, 21, 28, 28, 2);
    p.outlinedRect(19, 20, 3, 3, C.glove);
  });

  // 14. Dejected reaction after getting bowled!
  makeSpriteTexture(scene, 'batter-dejected', 34, 42, (p) => {
    drawBatterBody(p, 16, 26, 0, 1, 1);
    drawHelmetAndFace(p, 12, 10); // head bowed forward
    p.outlinedRect(11, 20, 4, 4, C.glove);
    p.outlinedRect(18, 20, 4, 4, C.glove);
    drawBat(p, 13, 24, 9, 38, 3);
  });
}

function registerBowlerTextures(scene: Phaser.Scene): void {
  const drawBaseBowler = (
    p: CanvasPainter,
    cx: number,
    hipY: number,
    legL: number,
    legR: number,
    rightArmUp: boolean,
    leftArmUp: boolean,
  ) => {
    // Trousers & boots (seen from behind looking down pitch)
    p.outlinedRect(cx - 5 + legL, hipY, 4, 12, C.pad);
    p.px(cx - 3 + legL, hipY, 2, 12, C.padShade);
    p.outlinedRect(cx - 5 + legL, hipY + 12, 4, 2, C.boot);

    p.outlinedRect(cx + 1 + legR, hipY, 4, 12, C.pad);
    p.px(cx + 3 + legR, hipY, 2, 12, C.padShade);
    p.outlinedRect(cx + 1 + legR, hipY + 12, 4, 2, C.boot);

    // Jersey torso + number stripe
    p.outlinedRect(cx - 6, hipY - 11, 12, 11, C.bowlerJersey);
    p.px(cx - 6, hipY - 11, 12, 2, C.gold);
    p.px(cx - 2, hipY - 7, 4, 4, C.pad); // jersey number block
    p.px(cx + 3, hipY - 11, 3, 11, C.bowlerShade);

    // Back of head / hair
    p.outlinedRect(cx - 4, hipY - 19, 8, 7, C.hair);
    p.px(cx - 3, hipY - 14, 6, 2, C.skinDark);

    // Arms
    if (leftArmUp) {
      p.outlinedRect(cx - 9, hipY - 16, 3, 7, C.skin);
    } else {
      p.outlinedRect(cx - 9, hipY - 10, 3, 7, C.bowlerJersey);
      p.px(cx - 9, hipY - 4, 3, 3, C.skin);
    }

    if (rightArmUp) {
      p.outlinedRect(cx + 6, hipY - 21, 3, 11, C.skin);
      p.px(cx + 6, hipY - 23, 3, 3, '#ef4444'); // ball at top of arc!
    } else {
      p.outlinedRect(cx + 6, hipY - 10, 3, 7, C.bowlerShade);
      p.px(cx + 6, hipY - 4, 3, 3, C.skin);
      p.px(cx + 7, hipY - 2, 2, 2, '#ef4444');
    }
  };

  makeSpriteTexture(scene, 'bowler-idle', 34, 44, (p) => {
    drawBaseBowler(p, 17, 26, 0, 0, false, false);
  });

  makeSpriteTexture(scene, 'bowler-run-0', 34, 44, (p) => {
    drawBaseBowler(p, 17, 26, -2, 2, false, true);
  });

  makeSpriteTexture(scene, 'bowler-run-1', 34, 44, (p) => {
    drawBaseBowler(p, 17, 25, 2, -2, true, false);
  });

  makeSpriteTexture(scene, 'bowler-release', 34, 44, (p) => {
    drawBaseBowler(p, 17, 26, -3, 3, true, true);
  });

  // Wicket Celebration (arms raised high in triumph!)
  makeSpriteTexture(scene, 'bowler-celebrate', 34, 44, (p) => {
    drawBaseBowler(p, 17, 24, -2, 2, true, true);
    p.outlinedRect(7, 3, 3, 10, C.skin);
    p.outlinedRect(23, 3, 3, 10, C.skin);
  });
}

function registerFielderAndOfficialTextures(scene: Phaser.Scene): void {
  const drawFielderStand = (p: CanvasPainter, yOff = 0, legSpread = 0) => {
    // Legs
    p.outlinedRect(10 - legSpread, 20 + yOff, 3, 9, C.pad);
    p.outlinedRect(16 + legSpread, 20 + yOff, 3, 9, C.pad);
    p.outlinedRect(10 - legSpread, 29 + yOff, 3, 2, C.boot);
    p.outlinedRect(16 + legSpread, 29 + yOff, 3, 2, C.boot);
    // Jersey
    p.outlinedRect(10, 12 + yOff, 9, 8, C.fielderJersey);
    p.px(16, 12 + yOff, 3, 8, C.fielderShade);
    // Arms
    p.outlinedRect(7, 13 + yOff, 3, 5, C.skin);
    p.outlinedRect(19, 13 + yOff, 3, 5, C.skin);
    // Cap + face
    p.outlinedRect(11, 5 + yOff, 7, 6, C.skin);
    p.outlinedRect(11, 4 + yOff, 7, 3, C.fielderJersey);
    p.px(12, 6 + yOff, 5, 1, C.gold);
  };

  makeSpriteTexture(scene, 'fielder-idle-0', 30, 34, (p) => drawFielderStand(p, 0, 0));
  makeSpriteTexture(scene, 'fielder-idle-1', 30, 34, (p) => drawFielderStand(p, 1, 0));
  makeSpriteTexture(scene, 'fielder-run-0', 30, 34, (p) => drawFielderStand(p, 0, 2));
  makeSpriteTexture(scene, 'fielder-run-1', 30, 34, (p) => drawFielderStand(p, -1, 1));

  // Full-stretch horizontal dive!
  makeSpriteTexture(scene, 'fielder-dive', 44, 22, (p) => {
    // Outstretched arms left
    p.outlinedRect(2, 10, 8, 3, C.skin);
    p.outlinedRect(9, 9, 9, 6, C.fielderJersey);
    p.outlinedRect(18, 10, 12, 5, C.pad);
    p.outlinedRect(30, 10, 3, 4, C.boot);
    // Head + cap
    p.outlinedRect(10, 4, 6, 5, C.skin);
    p.outlinedRect(10, 3, 6, 2, C.gold);
  });

  // Pickup & Throw
  makeSpriteTexture(scene, 'fielder-pickup', 30, 34, (p) => {
    drawFielderStand(p, 3, 2);
  });

  makeSpriteTexture(scene, 'fielder-throw', 30, 34, (p) => {
    drawFielderStand(p, 0, 2);
    p.outlinedRect(5, 5, 3, 8, C.skin); // throwing arm high
  });

  // Wicketkeeper Crouch
  makeSpriteTexture(scene, 'keeper-0', 30, 34, (p) => {
    p.outlinedRect(9, 21, 4, 8, C.pad);
    p.outlinedRect(17, 21, 4, 8, C.pad);
    p.outlinedRect(9, 29, 4, 2, C.boot);
    p.outlinedRect(17, 29, 4, 2, C.boot);
    p.outlinedRect(10, 14, 10, 8, C.keeperJersey);
    p.outlinedRect(6, 15, 4, 4, C.gold); // big keeping gloves!
    p.outlinedRect(20, 15, 4, 4, C.gold);
    p.outlinedRect(11, 7, 8, 6, C.keeperJersey);
    p.px(12, 9, 6, 3, '#99f6e4');
  });

  // Umpire poses (standing, out, four, six)
  const drawUmpireBase = (p: CanvasPainter) => {
    p.outlinedRect(11, 20, 4, 10, C.umpireTrouser);
    p.outlinedRect(16, 20, 4, 10, C.umpireTrouser);
    p.outlinedRect(10, 30, 5, 2, C.boot);
    p.outlinedRect(16, 30, 5, 2, C.boot);
    p.outlinedRect(10, 11, 11, 10, C.umpireWhite);
    p.px(14, 11, 3, 10, C.umpireShade);
    p.outlinedRect(12, 5, 7, 5, C.skin);
    p.outlinedRect(9, 3, 13, 3, C.umpireWhite); // wide-brim umpire hat
    p.px(11, 5, 9, 1, C.umpireTrouser);
  };

  makeSpriteTexture(scene, 'umpire-0', 32, 36, (p) => {
    drawUmpireBase(p);
    p.outlinedRect(8, 12, 2, 7, C.umpireWhite);
    p.outlinedRect(21, 12, 2, 7, C.umpireWhite);
  });

  makeSpriteTexture(scene, 'umpire-out', 32, 36, (p) => {
    drawUmpireBase(p);
    p.outlinedRect(7, 3, 3, 10, C.umpireWhite);
    p.px(7, 1, 2, 3, C.skin); // index finger raised!
    p.outlinedRect(21, 12, 2, 7, C.umpireWhite);
  });

  makeSpriteTexture(scene, 'umpire-four', 36, 36, (p) => {
    drawUmpireBase(p);
    p.outlinedRect(2, 12, 9, 3, C.umpireWhite);
    p.outlinedRect(21, 12, 9, 3, C.umpireWhite);
  });

  makeSpriteTexture(scene, 'umpire-six', 32, 36, (p) => {
    drawUmpireBase(p);
    p.outlinedRect(7, 2, 3, 10, C.umpireWhite);
    p.outlinedRect(21, 2, 3, 10, C.umpireWhite);
  });
}

function registerEquipmentTextures(scene: Phaser.Scene): void {
  // Detailed wooden stump with cream-gold highlight & bevel
  makeSpriteTexture(scene, 'stump', 5, 22, (p) => {
    p.outlinedRect(1, 1, 3, 20, '#fde68a', '#451a03');
    p.px(3, 2, 1, 18, '#d97706');
    p.px(1, 7, 3, 1, '#92400e');
  });

  makeSpriteTexture(scene, 'bail', 9, 4, (p) => {
    p.outlinedRect(1, 1, 7, 2, '#fef3c7', '#451a03');
    p.px(4, 1, 1, 2, '#d97706');
  });

  // High-visibility stitched crimson leather ball
  makeSpriteTexture(scene, 'cricket-ball', 10, 10, (p) => {
    p.outlinedRect(2, 1, 6, 8, '#dc2626', '#450a0a');
    p.px(1, 2, 8, 6, '#dc2626');
    p.px(2, 2, 3, 3, '#f87171'); // glossy shine
    p.px(4, 1, 2, 8, '#fef2f2'); // white stitched seam
  });
}

export function registerPixelTextures(scene: Phaser.Scene): void {
  registerBatterTextures(scene);
  registerBowlerTextures(scene);
  registerFielderAndOfficialTextures(scene);
  registerEquipmentTextures(scene);
}
