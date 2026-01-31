/**
 * Ardentmill Workshop Scene
 *
 * The main gameplay scene. This is where agents work, items drop,
 * and crafting happens.
 */

import Phaser from 'phaser';
import { EventBus, subscribeToEvent } from '@/lib/event-bus';
import { getGameState, subscribeToGameStore } from '@/store/game.store';
import { WORKSHOP_CONFIG, DEPTH } from '@/types/game.types';
import type { ProfessionType } from '@/types/agent.types';
import type { GamePosition, BubbleVariant } from '@/types/events.types';

/** Agent sprite with custom data */
interface AgentSprite extends Phaser.Physics.Arcade.Sprite {
  agentId: string;
  profession: ProfessionType;
  chatBubble?: Phaser.GameObjects.Container;
}

/** Material sprite with custom data */
interface MaterialSprite extends Phaser.Physics.Arcade.Sprite {
  materialId: string;
  filename: string;
}

export class WorkshopScene extends Phaser.Scene {
  /** Agents in the scene */
  private agents: Map<string, AgentSprite> = new Map();

  /** Materials (dropped files) in the scene */
  private materials: Map<string, MaterialSprite> = new Map();

  /** Floor collider */
  private floor!: Phaser.Physics.Arcade.StaticGroup;

  /** Event unsubscribers for cleanup */
  private unsubscribers: (() => void)[] = [];

  constructor() {
    super({ key: 'WorkshopScene' });
  }

  create(): void {
    this.createBackground();
    this.createFloor();
    this.setupEventListeners();
    this.setupStoreSubscriptions();

    // Notify React that workshop is ready
    getGameState().setActiveScene('WorkshopScene');
    EventBus.toReact('SCENE_READY', { sceneName: 'WorkshopScene' });
  }

  update(_time: number, _delta: number): void {
    // Update agent behaviors
    this.agents.forEach((sprite) => {
      this.updateAgentBehavior(sprite);
    });
  }

  /** Clean up when scene shuts down */
  shutdown(): void {
    this.unsubscribers.forEach((unsub) => unsub());
    this.unsubscribers = [];
  }

  // ─────────────────────────────────────────────────────────────────
  // SETUP METHODS
  // ─────────────────────────────────────────────────────────────────

  private createBackground(): void {
    const { width, height } = WORKSHOP_CONFIG;

    // Far background (slowest parallax)
    const farBg = this.add.tileSprite(0, 0, width, height, 'workshop-far');
    farBg.setOrigin(0, 0);
    farBg.setDepth(DEPTH.background);
    farBg.setScrollFactor(0.1);

    // Mid background
    const midBg = this.add.tileSprite(0, 0, width, height, 'workshop-mid');
    midBg.setOrigin(0, 0);
    midBg.setDepth(DEPTH.midground);
    midBg.setScrollFactor(0.3);

    // Workshop ambient lighting effect
    const ambientLight = this.add.rectangle(
      width / 2,
      height / 2,
      width,
      height,
      0xffd54f,
      0.05
    );
    ambientLight.setDepth(DEPTH.effects);
    ambientLight.setBlendMode(Phaser.BlendModes.ADD);
  }

  private createFloor(): void {
    this.floor = this.physics.add.staticGroup();

    // Create invisible floor collider
    const floorCollider = this.add.rectangle(
      WORKSHOP_CONFIG.width / 2,
      WORKSHOP_CONFIG.floorY,
      WORKSHOP_CONFIG.width,
      32,
      0x5d4037,
      1
    );
    floorCollider.setDepth(DEPTH.floor);

    this.physics.add.existing(floorCollider, true);
    this.floor.add(floorCollider);

    // Visual floor texture
    const floorTile = this.add.tileSprite(
      0,
      WORKSHOP_CONFIG.floorY - 16,
      WORKSHOP_CONFIG.width,
      64,
      'workshop-floor'
    );
    floorTile.setOrigin(0, 0);
    floorTile.setDepth(DEPTH.floor - 1);
  }

  private setupEventListeners(): void {
    // Listen for React commands
    this.unsubscribers.push(
      subscribeToEvent('SPAWN_AGENT', (payload) => {
        this.spawnAgent(payload.job, payload.position);
      })
    );

    this.unsubscribers.push(
      subscribeToEvent('DESPAWN_AGENT', (payload) => {
        this.despawnAgent(payload.agentId);
      })
    );

    this.unsubscribers.push(
      subscribeToEvent('SPAWN_MATERIAL', (payload) => {
        this.spawnMaterial(payload.materialId, payload.type, payload.filename, payload.position);
      })
    );

    this.unsubscribers.push(
      subscribeToEvent('CRAFT_ACTION', (payload) => {
        this.handleCraftAction(payload.agentId, payload.materialId, payload.action);
      })
    );

    this.unsubscribers.push(
      subscribeToEvent('SELECT_AGENT', (payload) => {
        this.highlightAgent(payload.agentId);
      })
    );

    this.unsubscribers.push(
      subscribeToEvent('TOGGLE_PAUSE', (payload) => {
        if (payload.paused) {
          this.physics.pause();
        } else {
          this.physics.resume();
        }
      })
    );
  }

  private setupStoreSubscriptions(): void {
    // React to agent state changes in the store
    this.unsubscribers.push(
      subscribeToGameStore(
        (state) => state.agents,
        (agents) => {
          // Sync sprites with store state
          agents.forEach((agent, agentId) => {
            const sprite = this.agents.get(agentId);
            if (sprite) {
              this.updateAgentVisuals(sprite, agent.state);
            }
          });
        }
      )
    );
  }

  // ─────────────────────────────────────────────────────────────────
  // AGENT METHODS
  // ─────────────────────────────────────────────────────────────────

  private spawnAgent(profession: ProfessionType, position?: GamePosition): void {
    const pos = position ?? {
      x: Phaser.Math.Between(200, WORKSHOP_CONFIG.width - 200),
      y: WORKSHOP_CONFIG.floorY - 100,
    };

    // Create sprite
    const sprite = this.physics.add.sprite(
      pos.x,
      pos.y,
      profession
    ) as AgentSprite;

    // Generate ID
    const agentId = `agent_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    sprite.agentId = agentId;
    sprite.profession = profession;

    // Configure physics
    sprite.setCollideWorldBounds(true);
    sprite.setBounce(0.1);
    sprite.setDrag(200, 0);
    sprite.setDepth(DEPTH.agents);

    // Scale up for visibility
    sprite.setScale(2);

    // Add floor collision
    this.physics.add.collider(sprite, this.floor);

    // Play idle animation
    sprite.play(`${profession}-idle`);

    // Make interactive
    sprite.setInteractive({ useHandCursor: true });
    sprite.on('pointerdown', () => {
      getGameState().selectAgent(agentId);
    });

    // Store reference
    this.agents.set(agentId, sprite);

    // Notify React
    EventBus.toReact('AGENT_SPAWNED', {
      agentId,
      job: profession,
      position: pos,
    });

    // Spawn speech bubble
    this.showChatBubble(sprite, 'Ready to work!', 'idle');
  }

  private despawnAgent(agentId: string): void {
    const sprite = this.agents.get(agentId);
    if (!sprite) return;

    // Remove chat bubble if exists
    if (sprite.chatBubble) {
      sprite.chatBubble.destroy();
    }

    // Destroy sprite
    sprite.destroy();
    this.agents.delete(agentId);
  }

  private highlightAgent(agentId: string): void {
    // Remove highlight from all agents
    this.agents.forEach((sprite) => {
      sprite.clearTint();
    });

    // Highlight selected agent
    const sprite = this.agents.get(agentId);
    if (sprite) {
      sprite.setTint(0xffd54f);
    }
  }

  private updateAgentVisuals(
    sprite: AgentSprite,
    state: 'idle' | 'working' | 'success' | 'error'
  ): void {
    const animKey = `${sprite.profession}-${state === 'working' ? 'work' : state}`;

    if (sprite.anims.currentAnim?.key !== animKey) {
      sprite.play(animKey);
    }
  }

  private updateAgentBehavior(sprite: AgentSprite): void {
    // Simple idle wandering behavior
    const body = sprite.body as Phaser.Physics.Arcade.Body;

    if (body.velocity.x === 0 && Math.random() < 0.005) {
      // Randomly start walking
      const direction = Math.random() > 0.5 ? 1 : -1;
      body.setVelocityX(direction * 50);
      sprite.setFlipX(direction < 0);
    } else if (body.velocity.x !== 0 && Math.random() < 0.01) {
      // Randomly stop
      body.setVelocityX(0);
    }

    // Keep within bounds
    if (sprite.x < 100) {
      body.setVelocityX(50);
      sprite.setFlipX(false);
    } else if (sprite.x > WORKSHOP_CONFIG.width - 100) {
      body.setVelocityX(-50);
      sprite.setFlipX(true);
    }
  }

  // ─────────────────────────────────────────────────────────────────
  // MATERIAL METHODS
  // ─────────────────────────────────────────────────────────────────

  private spawnMaterial(
    materialId: string,
    type: 'ore' | 'scroll' | 'essence' | 'fragment',
    filename: string,
    position: GamePosition
  ): void {
    const spriteKey = type === 'scroll' ? 'scroll' : 'ore-raw';

    const sprite = this.physics.add.sprite(
      position.x,
      position.y,
      spriteKey
    ) as MaterialSprite;

    sprite.materialId = materialId;
    sprite.filename = filename;

    sprite.setBounce(0.5);
    sprite.setCollideWorldBounds(true);
    sprite.setDepth(DEPTH.materials);
    sprite.setScale(1.5);

    // Add floor collision
    this.physics.add.collider(sprite, this.floor);

    // Make draggable
    sprite.setInteractive({ useHandCursor: true, draggable: true });

    this.input.setDraggable(sprite);

    sprite.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      sprite.x = dragX;
      sprite.y = dragY;
      sprite.body?.reset(dragX, dragY);

      EventBus.toReact('ITEM_DRAG', {
        materialId,
        position: { x: dragX, y: dragY },
        phase: 'move',
      });
    });

    sprite.on('dragend', () => {
      // Check if dropped on an agent
      this.agents.forEach((agentSprite, agentId) => {
        const distance = Phaser.Math.Distance.Between(
          sprite.x,
          sprite.y,
          agentSprite.x,
          agentSprite.y
        );

        if (distance < 80) {
          EventBus.toReact('ITEM_DROP_ON_AGENT', {
            materialId,
            agentId,
          });
        }
      });
    });

    // Floating animation
    this.tweens.add({
      targets: sprite,
      y: sprite.y - 10,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.materials.set(materialId, sprite);

    // Add to store
    getGameState().addMaterial(materialId, filename, type, position);
  }

  // ─────────────────────────────────────────────────────────────────
  // CRAFTING METHODS
  // ─────────────────────────────────────────────────────────────────

  private handleCraftAction(
    agentId: string,
    materialId: string,
    _action: 'refactor' | 'debug' | 'document'
  ): void {
    const agentSprite = this.agents.get(agentId);
    const materialSprite = this.materials.get(materialId);

    if (!agentSprite || !materialSprite) return;

    // Move material to agent
    this.tweens.add({
      targets: materialSprite,
      x: agentSprite.x,
      y: agentSprite.y - 50,
      duration: 500,
      ease: 'Power2',
      onComplete: () => {
        // Start working animation
        agentSprite.play(`${agentSprite.profession}-work`);
        this.showChatBubble(agentSprite, 'Smelting Logic...', 'thinking');

        // Consume material visually
        this.tweens.add({
          targets: materialSprite,
          alpha: 0,
          scale: 0.1,
          duration: 300,
          onComplete: () => {
            materialSprite.destroy();
            this.materials.delete(materialId);
          },
        });
      },
    });
  }

  // ─────────────────────────────────────────────────────────────────
  // CHAT BUBBLE METHODS
  // ─────────────────────────────────────────────────────────────────

  private showChatBubble(
    sprite: AgentSprite,
    message: string,
    variant: BubbleVariant
  ): void {
    // Remove existing bubble
    if (sprite.chatBubble) {
      sprite.chatBubble.destroy();
    }

    // Bubble colors
    const colors: Record<BubbleVariant, number> = {
      success: 0x00d4aa,
      error: 0xff4444,
      thinking: 0xffffff,
      idle: 0xffffff,
    };

    const textColors: Record<BubbleVariant, string> = {
      success: '#ffffff',
      error: '#ffffff',
      thinking: '#333333',
      idle: '#333333',
    };

    // Create container
    const container = this.add.container(sprite.x, sprite.y - 80);
    container.setDepth(DEPTH.bubbles);

    // Bubble background
    const padding = 12;
    const text = this.add.text(0, 0, message, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: textColors[variant],
      wordWrap: { width: 150 },
    });
    text.setOrigin(0.5);

    const bubbleWidth = text.width + padding * 2;
    const bubbleHeight = text.height + padding * 2;

    const bubble = this.add.graphics();
    bubble.fillStyle(colors[variant], 0.95);
    bubble.fillRoundedRect(
      -bubbleWidth / 2,
      -bubbleHeight / 2,
      bubbleWidth,
      bubbleHeight,
      8
    );

    // Bubble tail
    bubble.fillTriangle(0, bubbleHeight / 2, -10, bubbleHeight / 2 + 10, 10, bubbleHeight / 2);

    container.add([bubble, text]);
    sprite.chatBubble = container;

    // Pop-in animation
    container.setScale(0);
    this.tweens.add({
      targets: container,
      scale: 1,
      duration: 200,
      ease: 'Back.easeOut',
    });

    // Follow sprite
    this.time.addEvent({
      delay: 16,
      repeat: -1,
      callback: () => {
        if (container.active && sprite.active) {
          container.setPosition(sprite.x, sprite.y - 80);
        }
      },
    });

    // Auto-dismiss after delay (except for 'thinking')
    if (variant !== 'thinking') {
      this.time.delayedCall(3000, () => {
        if (container.active) {
          this.tweens.add({
            targets: container,
            alpha: 0,
            scale: 0.5,
            duration: 200,
            onComplete: () => container.destroy(),
          });
        }
      });
    }

    // Notify React
    EventBus.toReact('AGENT_SPEAK', {
      agentId: sprite.agentId,
      message,
      variant,
    });
  }
}
