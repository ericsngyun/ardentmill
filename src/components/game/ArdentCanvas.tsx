'use client';

/**
 * Ardentmill Canvas Component
 *
 * The bridge between React and Phaser. This component:
 * 1. Creates a DOM container for Phaser
 * 2. Dynamically imports Phaser (client-only, no SSR)
 * 3. Initializes the game with proper scenes
 * 4. Handles cleanup on unmount
 *
 * IMPORTANT: Phaser cannot be imported at the top level
 * because it references `window` which doesn't exist during SSR.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { useGameStore } from '@/store/game.store';
import { EventBus } from '@/lib/event-bus';
import type { ProfessionType } from '@/types/agent.types';

interface ArdentCanvasProps {
  /** Width of the canvas container */
  width?: number | string;
  /** Height of the canvas container */
  height?: number | string;
  /** Called when the game is ready */
  onReady?: () => void;
  /** Called on game error */
  onError?: (error: Error) => void;
}

/**
 * The main game canvas component
 *
 * @example
 * <ArdentCanvas
 *   width="100%"
 *   height="600px"
 *   onReady={() => console.log('Game ready!')}
 * />
 */
export function ArdentCanvas({
  width = '100%',
  height = '600px',
  onReady,
  onError,
}: ArdentCanvasProps) {
  // DOM container ref
  const containerRef = useRef<HTMLDivElement>(null);

  // Phaser game instance ref (persists across renders)
  const gameRef = useRef<Phaser.Game | null>(null);

  // Loading and error states
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Store state
  const isReady = useGameStore((state) => state.isReady);

  /**
   * Initialize Phaser game
   * This runs only on the client, after mount
   */
  const initializeGame = useCallback(async () => {
    if (!containerRef.current) return;
    if (gameRef.current) return; // Already initialized

    try {
      setIsLoading(true);
      setError(null);

      // Dynamic import to avoid SSR issues
      const [Phaser, { createGameConfig }, { BootScene }, { WorkshopScene }] =
        await Promise.all([
          import('phaser'),
          import('@/game/config'),
          import('@/game/scenes/BootScene'),
          import('@/game/scenes/WorkshopScene'),
        ]);

      // Create game configuration
      const config = createGameConfig(containerRef.current, [
        BootScene.BootScene,
        WorkshopScene.WorkshopScene,
      ]);

      // Initialize Phaser
      gameRef.current = new Phaser.Game(config);

      // Listen for scene ready
      const unsubscribe = EventBus.once('SCENE_READY', ({ sceneName }) => {
        if (sceneName === 'WorkshopScene') {
          setIsLoading(false);
          onReady?.();
        }
      });

      // Store unsubscribe for cleanup (though `once` auto-removes)
      return unsubscribe;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to initialize game');
      setError(error);
      setIsLoading(false);
      onError?.(error);
    }
  }, [onReady, onError]);

  /**
   * Initialize on mount, cleanup on unmount
   */
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    // Initialize the game
    initializeGame().then((unsub) => {
      unsubscribe = unsub;
    });

    // Cleanup function
    return () => {
      unsubscribe?.();

      // Destroy Phaser game instance
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }

      // Clear event bus listeners
      EventBus.clear();

      // Reset store state
      useGameStore.getState().reset();
    };
  }, [initializeGame]);

  /**
   * Handle drag-and-drop of files into the canvas
   */
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();

    const files = Array.from(e.dataTransfer.files);
    const rect = containerRef.current?.getBoundingClientRect();

    if (!rect) return;

    files.forEach((file, index) => {
      // Calculate drop position relative to canvas
      const x = e.clientX - rect.left + index * 50;
      const y = e.clientY - rect.top;

      // Determine material type based on file extension
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      const type: 'ore' | 'scroll' = ['md', 'txt', 'json'].includes(ext)
        ? 'scroll'
        : 'ore';

      // Generate material ID
      const materialId = `mat_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      // Dispatch to Phaser
      EventBus.toPhaser('SPAWN_MATERIAL', {
        materialId,
        type,
        filename: file.name,
        position: { x, y },
      });
    });
  }, []);

  // Error state
  if (error) {
    return (
      <div
        className="flex flex-col items-center justify-center bg-red-950/20 border border-red-500/50 rounded-lg"
        style={{ width, height }}
      >
        <div className="text-red-400 text-lg font-mono mb-2">⚠️ Forge Error</div>
        <div className="text-red-300/80 text-sm font-mono">{error.message}</div>
        <button
          onClick={() => {
            setError(null);
            initializeGame();
          }}
          className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 rounded text-red-300 font-mono text-sm transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div
      className="relative overflow-hidden rounded-lg shadow-2xl"
      style={{ width, height }}
    >
      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-900/90 backdrop-blur-sm">
          <div className="text-forge-ember text-2xl font-mono mb-4 animate-pulse">
            ⚒️ ARDENTMILL
          </div>
          <div className="text-slate-400 text-sm font-mono">
            Heating the forge...
          </div>
          <div className="mt-4 w-48 h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-forge-ember animate-pulse rounded-full" style={{ width: '60%' }} />
          </div>
        </div>
      )}

      {/* Phaser canvas container */}
      <div
        ref={containerRef}
        className="w-full h-full"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      />

      {/* Ready indicator */}
      {isReady && !isLoading && (
        <div className="absolute bottom-4 left-4 px-3 py-1 bg-green-500/20 border border-green-500/50 rounded-full">
          <span className="text-green-400 text-xs font-mono flex items-center gap-2">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            Workshop Ready
          </span>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// HOOKS FOR INTERACTING WITH THE CANVAS FROM REACT
// ─────────────────────────────────────────────────────────────────

/**
 * Hook to spawn agents from React components
 *
 * @example
 * const { spawnSmith, spawnAlchemist } = useSpawnAgent();
 * <button onClick={spawnSmith}>Summon Smith</button>
 */
export function useSpawnAgent() {
  const spawnAgent = useGameStore((state) => state.spawnAgent);

  const spawnSmith = useCallback(
    (position?: { x: number; y: number }) => spawnAgent('smith', position),
    [spawnAgent]
  );

  const spawnAlchemist = useCallback(
    (position?: { x: number; y: number }) => spawnAgent('alchemist', position),
    [spawnAgent]
  );

  const spawnScribe = useCallback(
    (position?: { x: number; y: number }) => spawnAgent('scribe', position),
    [spawnAgent]
  );

  const spawn = useCallback(
    (profession: ProfessionType, position?: { x: number; y: number }) =>
      spawnAgent(profession, position),
    [spawnAgent]
  );

  return {
    spawn,
    spawnSmith,
    spawnAlchemist,
    spawnScribe,
  };
}

/**
 * Hook to access current game state
 */
export function useGameState() {
  const isReady = useGameStore((state) => state.isReady);
  const isPaused = useGameStore((state) => state.isPaused);
  const agents = useGameStore((state) => state.agents);
  const selectedAgentId = useGameStore((state) => state.selectedAgentId);
  const activeJobs = useGameStore((state) => state.activeJobs);

  return {
    isReady,
    isPaused,
    agents: Array.from(agents.values()),
    selectedAgentId,
    activeJobs: Array.from(activeJobs.values()),
  };
}

export default ArdentCanvas;
