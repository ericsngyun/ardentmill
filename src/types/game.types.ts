/**
 * Ardentmill Game Type Definitions
 *
 * Types specific to the Phaser game engine integration.
 */

import type Phaser from 'phaser';
import type { ProfessionType } from './agent.types';

/** Phaser scene keys used in the workshop */
export type SceneKey = 'BootScene' | 'WorkshopScene';

/** Sprite animation configuration */
export interface SpriteAnimationConfig {
  key: string;
  frames: {
    start: number;
    end: number;
  };
  frameRate: number;
  repeat: number; // -1 for infinite loop
}

/** Asset manifest entry */
export interface AssetManifest {
  sprites: {
    key: string;
    path: string;
    frameWidth: number;
    frameHeight: number;
    /** Custom skin path override (from ~/.ardentmill/skins/) */
    customPath?: string;
  }[];
  backgrounds: {
    key: string;
    path: string;
  }[];
  items: {
    key: string;
    path: string;
  }[];
  audio?: {
    key: string;
    path: string;
  }[];
}

/** Parallax layer configuration */
export interface ParallaxLayer {
  key: string;
  scrollFactor: number; // 0 = static, 1 = full scroll
  y: number;
  tileWidth?: number;
}

/** Game world configuration */
export interface WorldConfig {
  width: number;
  height: number;
  gravity: number;
  floorY: number;
  parallaxLayers: ParallaxLayer[];
}

/** Chat bubble configuration */
export interface ChatBubbleConfig {
  text: string;
  variant: 'success' | 'error' | 'thinking' | 'idle';
  duration: number; // ms before auto-dismiss
  position: {
    x: number;
    y: number;
  };
}

/** Material item (dropped file representation) */
export interface MaterialItemConfig {
  id: string;
  type: 'ore' | 'scroll' | 'essence' | 'fragment';
  filename: string;
  spriteKey: string;
}

/** Phaser game instance with typed scenes */
export interface ArdentGame extends Phaser.Game {
  scene: Phaser.Scenes.SceneManager;
}

/** Agent sprite data attached to Phaser GameObject */
export interface AgentSpriteData {
  agentId: string;
  profession: ProfessionType;
  isSelected: boolean;
}

/** Material sprite data attached to Phaser GameObject */
export interface MaterialSpriteData {
  materialId: string;
  filename: string;
  type: 'ore' | 'scroll' | 'essence' | 'fragment';
  isDragging: boolean;
}

/** Default world constants */
export const WORKSHOP_CONFIG: WorldConfig = {
  width: 1920,
  height: 1080,
  gravity: 800,
  floorY: 900,
  parallaxLayers: [
    { key: 'workshop-far', scrollFactor: 0.1, y: 0 },
    { key: 'workshop-mid', scrollFactor: 0.3, y: 0 },
    { key: 'workshop-floor', scrollFactor: 1, y: 800 },
  ],
};

/** Default sprite dimensions */
export const SPRITE_DIMENSIONS = {
  agent: {
    width: 64,
    height: 64,
  },
  item: {
    width: 32,
    height: 32,
  },
} as const;
