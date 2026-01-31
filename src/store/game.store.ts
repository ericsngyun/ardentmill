/**
 * Ardentmill Game Store (Zustand)
 *
 * Central state for the Phaser game world.
 * This store is accessible from BOTH React components AND Phaser scenes.
 *
 * Key insight: Zustand stores can be used outside of React via:
 *   useGameStore.getState()
 *   useGameStore.subscribe()
 */

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { AgentInstance, CraftingJob, ProfessionType } from '@/types/agent.types';
import { EventBus } from '@/lib/event-bus';

interface GameState {
  /** Whether the Phaser game is initialized and ready */
  isReady: boolean;

  /** Game is paused */
  isPaused: boolean;

  /** Currently active scene */
  activeScene: string | null;

  /** All spawned agents, keyed by ID */
  agents: Map<string, AgentInstance>;

  /** Currently selected agent ID */
  selectedAgentId: string | null;

  /** Active crafting jobs, keyed by job ID */
  activeJobs: Map<string, CraftingJob>;

  /** Materials in the workshop (dropped files) */
  materials: Map<string, {
    id: string;
    filename: string;
    type: 'ore' | 'scroll' | 'essence' | 'fragment';
    position: { x: number; y: number };
  }>;
}

interface GameActions {
  /** Mark game as ready (called from Phaser BootScene) */
  setReady: (ready: boolean) => void;

  /** Set active scene */
  setActiveScene: (sceneName: string) => void;

  /** Toggle pause state */
  togglePause: () => void;

  /** Add a new agent to the workshop */
  spawnAgent: (profession: ProfessionType, position?: { x: number; y: number }) => string;

  /** Remove an agent from the workshop */
  despawnAgent: (agentId: string) => void;

  /** Update agent state */
  updateAgent: (agentId: string, updates: Partial<AgentInstance>) => void;

  /** Select an agent */
  selectAgent: (agentId: string | null) => void;

  /** Start a crafting job */
  startJob: (agentId: string, materialId: string, action: CraftingJob['action']) => string;

  /** Update job progress */
  updateJobProgress: (jobId: string, progress: number, step: string) => void;

  /** Complete a job */
  completeJob: (jobId: string, success: boolean, result?: CraftingJob['result']) => void;

  /** Add material to workshop */
  addMaterial: (id: string, filename: string, type: 'ore' | 'scroll' | 'essence' | 'fragment', position: { x: number; y: number }) => void;

  /** Remove material from workshop */
  removeMaterial: (materialId: string) => void;

  /** Get agent by ID */
  getAgent: (agentId: string) => AgentInstance | undefined;

  /** Reset the entire store */
  reset: () => void;
}

type GameStore = GameState & GameActions;

/** Generate unique IDs */
const generateId = (prefix: string): string =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

/** Initial state */
const initialState: GameState = {
  isReady: false,
  isPaused: false,
  activeScene: null,
  agents: new Map(),
  selectedAgentId: null,
  activeJobs: new Map(),
  materials: new Map(),
};

/**
 * The main game store
 *
 * Use with React: const { agents, spawnAgent } = useGameStore();
 * Use outside React: useGameStore.getState().spawnAgent('smith');
 */
export const useGameStore = create<GameStore>()(
  subscribeWithSelector((set, get) => ({
    ...initialState,

    setReady: (ready) => {
      set({ isReady: ready });
    },

    setActiveScene: (sceneName) => {
      set({ activeScene: sceneName });
      EventBus.toReact('SCENE_READY', { sceneName });
    },

    togglePause: () => {
      const newPaused = !get().isPaused;
      set({ isPaused: newPaused });
      EventBus.toPhaser('TOGGLE_PAUSE', { paused: newPaused });
    },

    spawnAgent: (profession, position = { x: 400, y: 700 }) => {
      const agentId = generateId('agent');

      const newAgent: AgentInstance = {
        id: agentId,
        profession,
        state: 'idle',
        mastery: 1,
        xp: 0,
        xpToNextLevel: 100,
        position,
        currentJobId: null,
        stats: {
          jobsCompleted: 0,
          jobsFailed: 0,
          totalLinesChanged: 0,
        },
        lastActiveAt: Date.now(),
      };

      set((state) => ({
        agents: new Map(state.agents).set(agentId, newAgent),
      }));

      // Dispatch to Phaser to create the sprite
      EventBus.toPhaser('SPAWN_AGENT', { job: profession, position });

      return agentId;
    },

    despawnAgent: (agentId) => {
      set((state) => {
        const newAgents = new Map(state.agents);
        newAgents.delete(agentId);
        return {
          agents: newAgents,
          selectedAgentId:
            state.selectedAgentId === agentId ? null : state.selectedAgentId,
        };
      });

      EventBus.toPhaser('DESPAWN_AGENT', { agentId });
    },

    updateAgent: (agentId, updates) => {
      set((state) => {
        const agent = state.agents.get(agentId);
        if (!agent) return state;

        const newAgents = new Map(state.agents);
        newAgents.set(agentId, { ...agent, ...updates, lastActiveAt: Date.now() });
        return { agents: newAgents };
      });
    },

    selectAgent: (agentId) => {
      set({ selectedAgentId: agentId });
      if (agentId) {
        EventBus.toPhaser('SELECT_AGENT', { agentId });
      }
    },

    startJob: (agentId, materialId, action) => {
      const jobId = generateId('job');
      const material = get().materials.get(materialId);

      if (!material) {
        console.error(`[GameStore] Material not found: ${materialId}`);
        return '';
      }

      const job: CraftingJob = {
        id: jobId,
        agentId,
        targetFile: material.filename,
        action,
        status: 'running',
        progress: 0,
        currentStep: 'Initializing...',
        createdAt: Date.now(),
        startedAt: Date.now(),
      };

      set((state) => ({
        activeJobs: new Map(state.activeJobs).set(jobId, job),
      }));

      // Update agent state
      get().updateAgent(agentId, { state: 'working', currentJobId: jobId });

      // Notify Phaser
      EventBus.toReact('JOB_START', { jobId, agentId, materialId });

      return jobId;
    },

    updateJobProgress: (jobId, progress, step) => {
      set((state) => {
        const job = state.activeJobs.get(jobId);
        if (!job) return state;

        const newJobs = new Map(state.activeJobs);
        newJobs.set(jobId, { ...job, progress, currentStep: step });
        return { activeJobs: newJobs };
      });

      EventBus.toReact('JOB_PROGRESS', { jobId, progress, step });
    },

    completeJob: (jobId, success, result) => {
      const job = get().activeJobs.get(jobId);
      if (!job) return;

      // Update job
      set((state) => {
        const newJobs = new Map(state.activeJobs);
        newJobs.set(jobId, {
          ...job,
          status: success ? 'completed' : 'failed',
          progress: 100,
          result,
          completedAt: Date.now(),
        });
        return { activeJobs: newJobs };
      });

      // Update agent
      const agent = get().agents.get(job.agentId);
      if (agent) {
        get().updateAgent(job.agentId, {
          state: success ? 'success' : 'error',
          currentJobId: null,
          stats: {
            ...agent.stats,
            jobsCompleted: agent.stats.jobsCompleted + (success ? 1 : 0),
            jobsFailed: agent.stats.jobsFailed + (success ? 0 : 1),
            totalLinesChanged: agent.stats.totalLinesChanged + (result?.changes ?? 0),
          },
        });

        // Award XP on success
        if (success) {
          const xpGain = 25 + (result?.changes ?? 0);
          const newXp = agent.xp + xpGain;
          const leveledUp = newXp >= agent.xpToNextLevel;

          get().updateAgent(job.agentId, {
            xp: leveledUp ? newXp - agent.xpToNextLevel : newXp,
            mastery: leveledUp ? agent.mastery + 1 : agent.mastery,
            xpToNextLevel: leveledUp
              ? Math.floor(agent.xpToNextLevel * 1.5)
              : agent.xpToNextLevel,
          });
        }
      }

      // Notify
      EventBus.toReact('JOB_COMPLETE', {
        jobId,
        success,
        result: result
          ? { filename: job.targetFile, changes: result.changes }
          : undefined,
      });

      // Reset agent state after delay
      setTimeout(() => {
        get().updateAgent(job.agentId, { state: 'idle' });
      }, 2000);
    },

    addMaterial: (id, filename, type, position) => {
      set((state) => ({
        materials: new Map(state.materials).set(id, {
          id,
          filename,
          type,
          position,
        }),
      }));
    },

    removeMaterial: (materialId) => {
      set((state) => {
        const newMaterials = new Map(state.materials);
        newMaterials.delete(materialId);
        return { materials: newMaterials };
      });

      EventBus.toReact('MATERIAL_CONSUMED', { materialId });
    },

    getAgent: (agentId) => {
      return get().agents.get(agentId);
    },

    reset: () => {
      set(initialState);
    },
  }))
);

/**
 * Subscribe to store changes from outside React (e.g., Phaser scenes)
 *
 * @example
 * // In a Phaser scene:
 * subscribeToGameStore(
 *   (state) => state.selectedAgentId,
 *   (agentId) => this.highlightAgent(agentId)
 * );
 */
export const subscribeToGameStore = useGameStore.subscribe;

/**
 * Get current state snapshot (for Phaser)
 */
export const getGameState = useGameStore.getState;
