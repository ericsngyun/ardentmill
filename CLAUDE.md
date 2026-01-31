# Ardentmill - Project Context

## Overview
Ardentmill is a **Gamified Agent IDE** - a Maplestory-inspired 2D side-scroller where AI "Agents" (chibi sprites) work in a digital workshop to craft, refactor, and polish code.

## Tech Stack

### Frontend
- **Next.js 15** (App Router) - React framework for UI overlays
- **Phaser 3.87+** - 2D game engine with Arcade physics
- **TypeScript** (Strict Mode) - Type safety enforced
- **Tailwind CSS v4** - Styling for React UI
- **Zustand 5** - State management accessible from both React AND Phaser

### Backend
- **Node.js v22+** - Runtime with native FS access
- **LangGraph** - Stateful multi-step agent orchestration
- **Anthropic MCP** - Model Context Protocol for file operations
- **SQLite** (Better-SQLite3) - Persistence for agents, jobs, materials

## Architecture

### The React-Phaser Bridge
Critical pattern: React and Phaser run in separate worlds.

```
src/lib/event-bus.ts     - Typed event emitter (mitt)
src/store/game.store.ts  - Zustand store accessible outside React
```

**React → Phaser:** `EventBus.toPhaser('SPAWN_AGENT', { job: 'smith' })`
**Phaser → React:** `EventBus.toReact('AGENT_SPEAK', { agentId, message, variant })`
**Store from Phaser:** `useGameStore.getState().updateAgent(...)`

### Directory Structure
```
src/
├── app/           # Next.js App Router pages & API routes
├── components/    # React components
│   ├── game/      # Phaser wrapper (ArdentCanvas)
│   └── ui/        # UI overlays (Inventory, QuestLog)
├── game/          # Phaser engine
│   ├── scenes/    # BootScene, WorkshopScene
│   ├── sprites/   # Agent sprite classes
│   └── config.ts  # Phaser configuration
├── agents/        # LangGraph workflows
│   ├── professions.ts  # Agent configs & prompts
│   └── graphs/    # LangGraph workflow definitions
├── store/         # Zustand stores
├── lib/           # Utilities (event-bus, db, utils)
└── types/         # TypeScript type definitions
```

## The Three Professions (Agent Classes)

### Smith (Refactorer)
- **Role:** Structural integrity, type safety, code organization
- **Metaphor:** Metalworking - forging, hammering, tempering
- **Temperature:** 0.4 (balanced)
- **Color:** `#ff6b35` (ember orange)

### Alchemist (Debugger)
- **Role:** Bug hunting, error analysis, surgical fixes
- **Metaphor:** Chemistry - transmuting, distilling, catalyzing
- **Temperature:** 0.0 (precise)
- **Color:** `#9b59b6` (potion purple)

### Scribe (Documenter)
- **Role:** JSDoc, READMEs, inline comments
- **Metaphor:** Scholarship - illuminating, inscribing, chronicling
- **Temperature:** 0.8 (creative)
- **Color:** `#c9a959` (quill gold)

## Key Files to Understand

| File | Purpose |
|------|---------|
| `src/lib/event-bus.ts` | The bridge - all React↔Phaser communication |
| `src/store/game.store.ts` | Central state for agents, jobs, materials |
| `src/game/scenes/WorkshopScene.ts` | Main gameplay scene |
| `src/components/game/ArdentCanvas.tsx` | Client-only Phaser mount |
| `src/agents/professions.ts` | Agent system prompts and configs |
| `src/app/api/craft/route.ts` | API endpoint for agent execution |

## Game Mechanics

### Material Types
- **Ore** - Source code files (`.ts`, `.js`, `.py`, etc.)
- **Scroll** - Documentation files (`.md`, `.txt`)
- **Essence** - Config files (`.json`, `.yaml`, `.env`)
- **Fragment** - Test files (`*.test.*`, `*.spec.*`)

### Interaction Flow
1. User drags file into canvas → spawns as Material
2. User drags Material onto Agent → triggers crafting
3. Agent plays work animation → LangGraph executes
4. Agent shows result via chat bubble → file updated

### Chat Bubble Variants
- **White:** Idle/thinking messages
- **Green:** Success ("Crafting Complete")
- **Red:** Error ("Reforging Failed")

## Development Commands

```bash
npm run dev        # Start dev server (Turbopack)
npm run build      # Production build
npm run typecheck  # TypeScript validation
npm run db:init    # Initialize SQLite database
```

## Phase Status

### Phase 1 (Current): Workshop Foundation ✅
- [x] Project scaffold and config
- [x] Type system
- [x] Event bus bridge
- [x] Zustand store
- [x] Phaser scenes (Boot, Workshop)
- [x] ArdentCanvas component
- [x] Profession definitions
- [x] Database schema
- [x] Basic UI

### Phase 2 (Next): Agent Intelligence
- [ ] LangGraph workflow implementations
- [ ] MCP filesystem tools
- [ ] Actual code transformation
- [ ] Job progress streaming

### Phase 3: Polish
- [ ] Sprite animations (LPC assets)
- [ ] Sound effects
- [ ] Achievement system
- [ ] Skin system (~/.ardentmill/skins/)

## Important Patterns

### Dynamic Import for Phaser (SSR Safety)
```typescript
const ArdentCanvas = dynamic(
  () => import('@/components/game/ArdentCanvas'),
  { ssr: false }
);
```

### Phaser Physics Config
```typescript
physics: {
  default: 'arcade',
  arcade: { gravity: { x: 0, y: 800 } }
}
```

### Store Subscription from Phaser
```typescript
subscribeToGameStore(
  (state) => state.selectedAgentId,
  (agentId) => this.highlightAgent(agentId)
);
```

## Environment Variables
See `.env.example` for required configuration:
- `ANTHROPIC_API_KEY` - For LLM calls
- `DATABASE_PATH` - SQLite file location
- `MCP_WORKSPACE_DIR` - File access boundary
