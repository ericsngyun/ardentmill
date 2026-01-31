/**
 * Ardentmill Phaser Configuration
 *
 * Core game engine settings. Uses Arcade Physics for
 * simple gravity and collision detection.
 */

import Phaser from 'phaser';
import { WORKSHOP_CONFIG } from '@/types/game.types';

/**
 * Create Phaser game configuration
 * Scenes are injected at runtime to support dynamic imports
 */
export function createGameConfig(
  parent: HTMLElement,
  scenes: typeof Phaser.Scene[]
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO, // WebGL with Canvas fallback
    parent,
    width: WORKSHOP_CONFIG.width,
    height: WORKSHOP_CONFIG.height,
    backgroundColor: '#1a1a2e', // Deep workshop ambient

    // Arcade Physics for simple 2D platformer mechanics
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: WORKSHOP_CONFIG.gravity },
        debug: process.env.NODE_ENV === 'development',
      },
    },

    // Scale to fit container while maintaining aspect ratio
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      min: {
        width: 800,
        height: 450,
      },
      max: {
        width: 1920,
        height: 1080,
      },
    },

    // Pixel art rendering (no anti-aliasing)
    render: {
      pixelArt: true,
      antialias: false,
      roundPixels: true,
    },

    // Input handling
    input: {
      keyboard: true,
      mouse: true,
      touch: true,
    },

    // Scene list (injected)
    scene: scenes,

    // Callbacks
    callbacks: {
      preBoot: (game) => {
        // Set up global game registry for cross-scene data
        game.registry.set('workshopConfig', WORKSHOP_CONFIG);
      },
    },

    // DOM overlay for HTML elements in game
    dom: {
      createContainer: true,
    },

    // Disable Phaser's built-in FPS display
    fps: {
      target: 60,
      forceSetTimeOut: false,
    },

    // Disable audio for now (add later)
    audio: {
      disableWebAudio: true,
    },
  };
}

/**
 * Physics body defaults for different entity types
 */
export const PHYSICS_DEFAULTS = {
  agent: {
    bounceX: 0,
    bounceY: 0.1,
    dragX: 200,
    maxVelocityX: 300,
    maxVelocityY: 600,
  },
  material: {
    bounceX: 0.3,
    bounceY: 0.5,
    dragX: 50,
    gravityY: 400,
  },
} as const;

/**
 * Animation frame rates
 */
export const ANIMATION_FPS = {
  idle: 6,
  walk: 10,
  work: 12,
  success: 8,
  error: 8,
} as const;

/**
 * Z-index depth values for layering
 */
export const DEPTH = {
  background: 0,
  midground: 100,
  floor: 200,
  materials: 300,
  agents: 400,
  effects: 500,
  bubbles: 600,
  ui: 700,
} as const;
