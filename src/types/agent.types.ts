/**
 * Ardentmill Agent Type Definitions
 *
 * Agents are the core actors in the workshop. Each agent has:
 * - A Profession (Job class with system prompt)
 * - A visual representation (Sprite)
 * - Mastery levels (XP/progression)
 */

/** The three core professions in the Ardentmill workshop */
export type ProfessionType = 'smith' | 'alchemist' | 'scribe';

/** Agent execution state */
export type AgentState = 'idle' | 'working' | 'success' | 'error' | 'cooldown';

/** Temperature presets for different task types */
export interface TemperatureConfig {
  creative: number;   // For documentation, comments
  balanced: number;   // For general refactoring
  precise: number;    // For bug fixes, critical paths
}

/** System prompt configuration for each profession */
export interface ProfessionPrompt {
  /** Core identity prompt */
  system: string;
  /** Specialized sub-prompts for different tasks */
  tasks: {
    [taskName: string]: string;
  };
}

/** Full profession configuration */
export interface ProfessionConfig {
  type: ProfessionType;
  /** Display name shown in UI */
  displayName: string;
  /** Short description for tooltips */
  description: string;
  /** Visual theming */
  theme: {
    primaryColor: string;
    secondaryColor: string;
    icon: string; // Emoji or icon name
  };
  /** Sprite asset key (matches filename without extension) */
  spriteKey: string;
  /** LLM configuration */
  llm: {
    temperature: TemperatureConfig;
    defaultTemperature: keyof TemperatureConfig;
    maxTokens: number;
  };
  /** System prompts */
  prompts: ProfessionPrompt;
  /** Animation keys for this profession */
  animations: {
    idle: string;
    walk: string;
    work: string;
    success: string;
    error: string;
  };
}

/** Runtime agent instance */
export interface AgentInstance {
  /** Unique identifier for this agent */
  id: string;
  /** Profession configuration */
  profession: ProfessionType;
  /** Current state */
  state: AgentState;
  /** Mastery level (1-100) */
  mastery: number;
  /** Experience points */
  xp: number;
  /** XP needed for next level */
  xpToNextLevel: number;
  /** Position in game world */
  position: {
    x: number;
    y: number;
  };
  /** Currently processing job ID, if any */
  currentJobId: string | null;
  /** Stats tracking */
  stats: {
    jobsCompleted: number;
    jobsFailed: number;
    totalLinesChanged: number;
  };
  /** Timestamp of last activity */
  lastActiveAt: number;
}

/** Job/task being processed by an agent */
export interface CraftingJob {
  id: string;
  agentId: string;
  /** File being processed */
  targetFile: string;
  /** Type of action */
  action: 'refactor' | 'debug' | 'document';
  /** Current status */
  status: 'queued' | 'running' | 'completed' | 'failed';
  /** Progress 0-100 */
  progress: number;
  /** Current step description */
  currentStep: string;
  /** Result of the job */
  result?: {
    success: boolean;
    changes: number;
    error?: string;
  };
  /** Timestamps */
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
}

/** Mastery tier thresholds */
export const MASTERY_TIERS = {
  novice: { min: 1, max: 19, title: 'Novice' },
  apprentice: { min: 20, max: 39, title: 'Apprentice' },
  journeyman: { min: 40, max: 59, title: 'Journeyman' },
  expert: { min: 60, max: 79, title: 'Expert' },
  master: { min: 80, max: 99, title: 'Master' },
  grandmaster: { min: 100, max: 100, title: 'Grandmaster' },
} as const;

export type MasteryTier = keyof typeof MASTERY_TIERS;

/** Get mastery tier from level */
export function getMasteryTier(level: number): MasteryTier {
  if (level >= 100) return 'grandmaster';
  if (level >= 80) return 'master';
  if (level >= 60) return 'expert';
  if (level >= 40) return 'journeyman';
  if (level >= 20) return 'apprentice';
  return 'novice';
}
