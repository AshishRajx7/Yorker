import Phaser from 'phaser';

export const STADIUM_WIDTH = 960;
export const STADIUM_HEIGHT = 540;
export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 900;

export const STADIUM_GEOMETRY = {
  cx: 800,
  cy: 468,
  outerBowl: { rx: 745, ry: 316 },
  standsInner: { rx: 620, ry: 230 },
  turfEdge: { rx: 604, ry: 218 },
  boundary: { rx: 556, ry: 184 },
  innerCircle: { rx: 312, ry: 106 },
  pitch: {
    topY: 374,
    bottomY: 562,
    topHalfW: 40,
    bottomHalfW: 70,
  },
} as const;

export const CAMERA_CLOSEUP = {
  x: 800,
  y: 468,
  zoom: 1.88,
} as const;

export const CAMERA_FIELD_REVEAL = {
  x: 800,
  y: 468,
  zoom: 0.74,
} as const;

export function pointOnStadiumEllipse(
  rx: number,
  ry: number,
  angleRad: number,
): { x: number; y: number } {
  return {
    x: STADIUM_GEOMETRY.cx + Math.cos(angleRad) * rx,
    y: STADIUM_GEOMETRY.cy + Math.sin(angleRad) * ry,
  };
}

export function createPhaserConfig(
  parent: HTMLElement,
  scene: typeof Phaser.Scene | Phaser.Scene[],
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: STADIUM_WIDTH,
    height: STADIUM_HEIGHT,
    backgroundColor: '#050b18',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene,
  };
}
