/**
 * Ardentmill Craft API Route
 *
 * POST /api/craft
 *
 * Executes a crafting action via LangGraph agents.
 * This is where the actual AI-powered code transformation happens.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, createJob, updateJob, saveAgent, getAgent } from '@/lib/db';
import { getProfession, getSystemPrompt, getTaskPrompt } from '@/agents/professions';
import type { ProfessionType } from '@/types/agent.types';

// Request body type
interface CraftRequest {
  agentId: string;
  profession: ProfessionType;
  action: 'refactor' | 'debug' | 'document';
  targetFile: string;
  fileContent: string;
  taskType?: string; // Specific task prompt key
}

// Response type
interface CraftResponse {
  success: boolean;
  jobId: string;
  result?: {
    modifiedContent: string;
    changes: number;
    explanation: string;
  };
  error?: string;
}

export async function POST(request: NextRequest): Promise<NextResponse<CraftResponse>> {
  try {
    const body = (await request.json()) as CraftRequest;

    const { agentId, profession, action, targetFile, fileContent, taskType } = body;

    // Validate request
    if (!agentId || !profession || !action || !targetFile) {
      return NextResponse.json(
        {
          success: false,
          jobId: '',
          error: 'Missing required fields: agentId, profession, action, targetFile',
        },
        { status: 400 }
      );
    }

    // Get profession config
    const professionConfig = getProfession(profession);
    if (!professionConfig) {
      return NextResponse.json(
        {
          success: false,
          jobId: '',
          error: `Unknown profession: ${profession}`,
        },
        { status: 400 }
      );
    }

    // Generate job ID
    const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    // Create job record
    createJob({
      id: jobId,
      agent_id: agentId,
      target_file: targetFile,
      action,
      status: 'running',
      progress: 0,
      current_step: 'Analyzing code...',
      started_at: Math.floor(Date.now() / 1000),
      result_success: null,
      result_changes: null,
      result_error: null,
      completed_at: null,
    });

    // Build prompts
    const systemPrompt = getSystemPrompt(profession);
    const taskPromptKey = taskType || getDefaultTaskKey(action);
    const taskPrompt = getTaskPrompt(profession, taskPromptKey) || '';

    // For now, return a placeholder response
    // In Phase 2, this will call LangGraph with MCP tools
    const placeholderResult = {
      modifiedContent: fileContent,
      changes: 0,
      explanation: `[Phase 1 Placeholder] The ${professionConfig.displayName} would ${action} this code using the "${taskPromptKey}" workflow.`,
    };

    // Update job as complete
    updateJob(jobId, {
      status: 'completed',
      progress: 100,
      current_step: 'Complete',
      result_success: 1,
      result_changes: placeholderResult.changes,
      completed_at: Math.floor(Date.now() / 1000),
    });

    // Update agent stats
    const agentRecord = getAgent(agentId);
    if (agentRecord) {
      saveAgent({
        ...agentRecord,
        jobs_completed: agentRecord.jobs_completed + 1,
        last_active_at: Math.floor(Date.now() / 1000),
      });
    }

    return NextResponse.json({
      success: true,
      jobId,
      result: placeholderResult,
    });
  } catch (error) {
    console.error('[Craft API] Error:', error);

    return NextResponse.json(
      {
        success: false,
        jobId: '',
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

/**
 * Get default task prompt key based on action type
 */
function getDefaultTaskKey(action: string): string {
  const actionToTask: Record<string, string> = {
    refactor: 'refactorFunction',
    debug: 'fixBug',
    document: 'documentFunction',
  };

  return actionToTask[action] || 'refactorFunction';
}

/**
 * GET handler for checking API status
 */
export async function GET(): Promise<NextResponse> {
  // Ensure DB is initialized
  try {
    getDatabase();
    return NextResponse.json({
      status: 'ok',
      message: 'Craft API is ready',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: 'error',
        message: 'Database connection failed',
      },
      { status: 500 }
    );
  }
}
