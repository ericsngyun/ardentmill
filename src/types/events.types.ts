/**
 * Ardentmill Event Bus Type Definitions
 *
 * Strictly typed events for the React <-> Phaser bridge.
 * All communication between React UI and Phaser game world
 * must flow through these typed events.
 */

import type { ProfessionType } from './agent.types';

/** Bubble color variants for agent speech */
export type BubbleVariant = 'success' | 'error' | 'thinking' | 'idle';

/** Position in 2D game space */
export interface GamePosition {
  x: number;
  y: number;
}

/** Material types that can be crafted */
export type MaterialType = 'ore' | 'scroll' | 'essence' | 'fragment';

/**
 * Events dispatched FROM React TO Phaser
 * React UI -> EventBus -> Phaser Scene
 */
export interface ReactToPhaserEvents {
  /** Spawn a new agent sprite in the workshop */
  SPAWN_AGENT: {
    job: ProfessionType;
    position?: GamePosition;
  };

  /** Remove an agent from the workshop */
  DESPAWN_AGENT: {
    agentId: string;
  };

  /** Spawn a material item (file dropped into game) */
  SPAWN_MATERIAL: {
    materialId: string;
    type: MaterialType;
    filename: string;
    position: GamePosition;
  };

  /** Initiate a crafting action */
  CRAFT_ACTION: {
    agentId: string;
    materialId: string;
    action: 'refactor' | 'debug' | 'document';
  };

  /** Toggle agent selection state */
  SELECT_AGENT: {
    agentId: string;
  };

  /** Move camera to focus on agent */
  FOCUS_AGENT: {
    agentId: string;
  };

  /** Pause/resume game physics */
  TOGGLE_PAUSE: {
    paused: boolean;
  };
}

/**
 * Events dispatched FROM Phaser TO React
 * Phaser Scene -> EventBus -> React Store/UI
 */
export interface PhaserToReactEvents {
  /** Game scene is ready */
  SCENE_READY: {
    sceneName: string;
  };

  /** Agent finished spawning */
  AGENT_SPAWNED: {
    agentId: string;
    job: ProfessionType;
    position: GamePosition;
  };

  /** Agent state changed (animation, status) */
  AGENT_UPDATE: {
    agentId: string;
    state: 'idle' | 'working' | 'success' | 'error';
    message?: string;
  };

  /** Agent is speaking (bubble appeared) */
  AGENT_SPEAK: {
    agentId: string;
    message: string;
    variant: BubbleVariant;
  };

  /** Crafting job started */
  JOB_START: {
    jobId: string;
    agentId: string;
    materialId: string;
  };

  /** Crafting job progress update */
  JOB_PROGRESS: {
    jobId: string;
    progress: number; // 0-100
    step: string;
  };

  /** Crafting job completed */
  JOB_COMPLETE: {
    jobId: string;
    success: boolean;
    result?: {
      filename: string;
      changes: number;
    };
  };

  /** Material item was picked up or consumed */
  MATERIAL_CONSUMED: {
    materialId: string;
  };

  /** User clicked on empty space */
  CANVAS_CLICK: {
    position: GamePosition;
  };

  /** Item drag interaction */
  ITEM_DRAG: {
    materialId: string;
    position: GamePosition;
    phase: 'start' | 'move' | 'end';
  };

  /** Item dropped on agent */
  ITEM_DROP_ON_AGENT: {
    materialId: string;
    agentId: string;
  };
}

/** Union type for all event names */
export type ReactToPhaserEventName = keyof ReactToPhaserEvents;
export type PhaserToReactEventName = keyof PhaserToReactEvents;
export type AllEventName = ReactToPhaserEventName | PhaserToReactEventName;

/** Combined event map for the full bus */
export type GameEventMap = ReactToPhaserEvents & PhaserToReactEvents;
