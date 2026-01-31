/**
 * Ardentmill Event Bus
 *
 * The critical bridge between React and Phaser worlds.
 *
 * Architecture:
 * - React components dispatch commands (SPAWN_AGENT, CRAFT_ACTION)
 * - Phaser scenes listen and respond visually
 * - Phaser emits state changes (JOB_UPDATE, AGENT_SPEAK)
 * - React stores listen and update UI
 *
 * This is a singleton - both React and Phaser reference the same instance.
 */

import mitt, { type Emitter, type Handler } from 'mitt';
import type {
  GameEventMap,
  ReactToPhaserEvents,
  PhaserToReactEvents,
  ReactToPhaserEventName,
  PhaserToReactEventName,
} from '@/types/events.types';

/**
 * Strictly typed event emitter for React <-> Phaser communication
 */
class GameEventBus {
  private emitter: Emitter<GameEventMap>;
  private debugMode: boolean;

  constructor() {
    this.emitter = mitt<GameEventMap>();
    this.debugMode = process.env.NODE_ENV === 'development';
  }

  /**
   * Enable/disable debug logging
   */
  setDebugMode(enabled: boolean): void {
    this.debugMode = enabled;
  }

  /**
   * Emit an event from React to Phaser
   * Use this from React components/stores
   */
  toPhaser<K extends ReactToPhaserEventName>(
    event: K,
    payload: ReactToPhaserEvents[K]
  ): void {
    if (this.debugMode) {
      console.log(`[EventBus] React -> Phaser: ${event}`, payload);
    }
    this.emitter.emit(event, payload as GameEventMap[K]);
  }

  /**
   * Emit an event from Phaser to React
   * Use this from Phaser scenes/sprites
   */
  toReact<K extends PhaserToReactEventName>(
    event: K,
    payload: PhaserToReactEvents[K]
  ): void {
    if (this.debugMode) {
      console.log(`[EventBus] Phaser -> React: ${event}`, payload);
    }
    this.emitter.emit(event, payload as GameEventMap[K]);
  }

  /**
   * Generic emit (for internal use or when direction doesn't matter)
   */
  emit<K extends keyof GameEventMap>(
    event: K,
    payload: GameEventMap[K]
  ): void {
    if (this.debugMode) {
      console.log(`[EventBus] Emit: ${event}`, payload);
    }
    this.emitter.emit(event, payload);
  }

  /**
   * Subscribe to an event
   * Returns unsubscribe function
   */
  on<K extends keyof GameEventMap>(
    event: K,
    handler: Handler<GameEventMap[K]>
  ): () => void {
    this.emitter.on(event, handler);
    return () => this.emitter.off(event, handler);
  }

  /**
   * Subscribe to an event (one-time)
   */
  once<K extends keyof GameEventMap>(
    event: K,
    handler: Handler<GameEventMap[K]>
  ): () => void {
    const wrappedHandler: Handler<GameEventMap[K]> = (payload) => {
      this.emitter.off(event, wrappedHandler);
      handler(payload);
    };
    this.emitter.on(event, wrappedHandler);
    return () => this.emitter.off(event, wrappedHandler);
  }

  /**
   * Unsubscribe from an event
   */
  off<K extends keyof GameEventMap>(
    event: K,
    handler: Handler<GameEventMap[K]>
  ): void {
    this.emitter.off(event, handler);
  }

  /**
   * Remove all listeners for an event
   */
  clear<K extends keyof GameEventMap>(event?: K): void {
    if (event) {
      this.emitter.off(event);
    } else {
      this.emitter.all.clear();
    }
  }

  /**
   * Get all registered event names (for debugging)
   */
  getRegisteredEvents(): string[] {
    return Array.from(this.emitter.all.keys()) as string[];
  }
}

/**
 * Singleton instance - import this everywhere
 *
 * Usage from React:
 *   EventBus.toPhaser('SPAWN_AGENT', { job: 'smith' });
 *   EventBus.on('JOB_COMPLETE', (payload) => { ... });
 *
 * Usage from Phaser:
 *   EventBus.toReact('AGENT_SPEAK', { agentId, message, variant });
 *   EventBus.on('CRAFT_ACTION', (payload) => { ... });
 */
export const EventBus = new GameEventBus();

/**
 * React hook-friendly subscription helper
 * Use in useEffect for automatic cleanup
 *
 * @example
 * useEffect(() => {
 *   return subscribeToEvent('JOB_COMPLETE', (payload) => {
 *     console.log('Job done:', payload);
 *   });
 * }, []);
 */
export function subscribeToEvent<K extends keyof GameEventMap>(
  event: K,
  handler: Handler<GameEventMap[K]>
): () => void {
  return EventBus.on(event, handler);
}

/**
 * Type-safe event payload extractor
 * Useful for type narrowing in handlers
 */
export type EventPayload<K extends keyof GameEventMap> = GameEventMap[K];

export default EventBus;
