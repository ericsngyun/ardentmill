'use client';

/**
 * Ardentmill - Main Workshop Page
 *
 * This is the entry point for the gamified IDE.
 * It renders the Phaser canvas and React UI overlays.
 */

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useGameStore } from '@/store/game.store';
import { EventBus } from '@/lib/event-bus';
import type { ProfessionType } from '@/types/agent.types';

// Dynamic import to avoid SSR issues with Phaser
const ArdentCanvas = dynamic(
  () => import('@/components/game/ArdentCanvas').then((mod) => mod.ArdentCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[600px] bg-slate-900 rounded-lg flex items-center justify-center">
        <div className="text-forge-ember animate-pulse font-mono">
          Loading Ardentmill...
        </div>
      </div>
    ),
  }
);

export default function WorkshopPage() {
  const [isGameReady, setIsGameReady] = useState(false);

  // Store state
  const agents = useGameStore((state) => Array.from(state.agents.values()));
  const selectedAgentId = useGameStore((state) => state.selectedAgentId);
  const selectAgent = useGameStore((state) => state.selectAgent);

  // Spawn an agent
  const handleSpawnAgent = (profession: ProfessionType) => {
    EventBus.toPhaser('SPAWN_AGENT', {
      job: profession,
      position: {
        x: 400 + Math.random() * 400,
        y: 700,
      },
    });
  };

  return (
    <main className="min-h-screen p-4 md:p-8">
      {/* Header */}
      <header className="max-w-7xl mx-auto mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-forge-ember flex items-center gap-3">
              <span className="text-4xl">⚒️</span>
              ARDENTMILL
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Gamified Agent IDE • Drop files to craft
            </p>
          </div>

          {/* Status indicator */}
          <div className="flex items-center gap-2 px-4 py-2 bg-slate-800/50 rounded-full border border-slate-700">
            <span
              className={`w-2 h-2 rounded-full ${
                isGameReady ? 'bg-green-400' : 'bg-yellow-400 animate-pulse'
              }`}
            />
            <span className="text-sm text-slate-300">
              {isGameReady ? 'Workshop Open' : 'Firing Up...'}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr,300px] gap-6">
        {/* Game Canvas */}
        <div className="space-y-4">
          <ArdentCanvas
            width="100%"
            height="600px"
            onReady={() => setIsGameReady(true)}
            onError={(err) => console.error('Game error:', err)}
          />

          {/* Spawn Controls */}
          <div className="panel">
            <div className="panel-header flex items-center justify-between">
              <span>Summon Agents</span>
              <span className="text-xs text-slate-500">
                {agents.length} active
              </span>
            </div>
            <div className="panel-content flex flex-wrap gap-3">
              <button
                onClick={() => handleSpawnAgent('smith')}
                disabled={!isGameReady}
                className="btn-profession btn-smith"
              >
                ⚒️ Summon Smith
              </button>
              <button
                onClick={() => handleSpawnAgent('alchemist')}
                disabled={!isGameReady}
                className="btn-profession btn-alchemist"
              >
                ⚗️ Summon Alchemist
              </button>
              <button
                onClick={() => handleSpawnAgent('scribe')}
                disabled={!isGameReady}
                className="btn-profession btn-scribe"
              >
                📜 Summon Scribe
              </button>
            </div>
          </div>

          {/* Instructions */}
          <div className="panel">
            <div className="panel-header">How to Craft</div>
            <div className="panel-content text-sm text-slate-400 space-y-2">
              <p>
                <span className="text-forge-ember">1.</span> Drag a file from your
                file explorer into the canvas
              </p>
              <p>
                <span className="text-alchemy-potion">2.</span> Drop the material
                onto an agent to begin crafting
              </p>
              <p>
                <span className="text-scribe-quill">3.</span> Watch as your agent
                transforms the code
              </p>
            </div>
          </div>
        </div>

        {/* Side Panel */}
        <aside className="space-y-4">
          {/* Agent List */}
          <div className="panel">
            <div className="panel-header">Active Agents</div>
            <div className="panel-content">
              {agents.length === 0 ? (
                <p className="text-sm text-slate-500 italic">
                  No agents summoned yet
                </p>
              ) : (
                <ul className="space-y-2">
                  {agents.map((agent) => (
                    <li
                      key={agent.id}
                      onClick={() => selectAgent(agent.id)}
                      className={`
                        p-3 rounded-lg cursor-pointer transition-all
                        ${
                          selectedAgentId === agent.id
                            ? 'bg-slate-700/50 border border-forge-ember/50'
                            : 'bg-slate-800/30 hover:bg-slate-700/30'
                        }
                      `}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm">
                          {agent.profession === 'smith' && '⚒️'}
                          {agent.profession === 'alchemist' && '⚗️'}
                          {agent.profession === 'scribe' && '📜'}
                          {' '}
                          {agent.profession.charAt(0).toUpperCase() +
                            agent.profession.slice(1)}
                        </span>
                        <span
                          className={`
                            text-xs px-2 py-0.5 rounded-full
                            ${agent.state === 'idle' && 'bg-slate-600 text-slate-300'}
                            ${agent.state === 'working' && 'bg-yellow-500/20 text-yellow-400'}
                            ${agent.state === 'success' && 'bg-green-500/20 text-green-400'}
                            ${agent.state === 'error' && 'bg-red-500/20 text-red-400'}
                          `}
                        >
                          {agent.state}
                        </span>
                      </div>
                      <div className="mt-2 text-xs text-slate-500">
                        Mastery: Lv.{agent.mastery} • {agent.stats.jobsCompleted} jobs
                      </div>
                      {/* XP Bar */}
                      <div className="mt-2 h-1 bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-forge-ember transition-all"
                          style={{
                            width: `${(agent.xp / agent.xpToNextLevel) * 100}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Quest Log Placeholder */}
          <div className="panel">
            <div className="panel-header">Quest Log</div>
            <div className="panel-content">
              <p className="text-sm text-slate-500 italic">
                No active quests. Drop a file to begin.
              </p>
            </div>
          </div>

          {/* Tips */}
          <div className="panel bg-slate-800/30">
            <div className="panel-content text-xs text-slate-500">
              <p className="mb-2">💡 <strong className="text-slate-400">Tip:</strong></p>
              <p>
                The <span className="text-forge-ember">Smith</span> refactors code structure.
                The <span className="text-alchemy-potion">Alchemist</span> hunts bugs.
                The <span className="text-scribe-quill">Scribe</span> writes documentation.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto mt-8 pt-4 border-t border-slate-800">
        <p className="text-center text-xs text-slate-600">
          Ardentmill v0.1.0 • Phase 1: Workshop Foundation
        </p>
      </footer>
    </main>
  );
}
