/**
 * Ardentmill Boot Scene
 *
 * Handles asset preloading and skin fallback logic.
 * Transitions to WorkshopScene when complete.
 */

import Phaser from 'phaser';
import { EventBus } from '@/lib/event-bus';
import { getGameState } from '@/store/game.store';
import { SPRITE_DIMENSIONS } from '@/types/game.types';

export class BootScene extends Phaser.Scene {
  private loadingText!: Phaser.GameObjects.Text;
  private progressBar!: Phaser.GameObjects.Graphics;
  private progressBox!: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.createLoadingUI();
    this.setupLoadEvents();
    this.loadAssets();
  }

  create(): void {
    this.createAnimations();

    // Notify store that boot is complete
    getGameState().setReady(true);

    // Transition to workshop
    this.scene.start('WorkshopScene');
  }

  private createLoadingUI(): void {
    const { width, height } = this.cameras.main;
    const centerX = width / 2;
    const centerY = height / 2;

    // Progress box background
    this.progressBox = this.add.graphics();
    this.progressBox.fillStyle(0x222222, 0.8);
    this.progressBox.fillRect(centerX - 160, centerY - 25, 320, 50);

    // Progress bar (fills as loading progresses)
    this.progressBar = this.add.graphics();

    // Loading text
    this.loadingText = this.add.text(centerX, centerY - 50, 'Firing up the forge...', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#ffd54f',
    });
    this.loadingText.setOrigin(0.5);

    // Ardentmill title
    this.add.text(centerX, centerY - 100, '⚒️ ARDENTMILL ⚒️', {
      fontFamily: 'monospace',
      fontSize: '32px',
      color: '#ff6b35',
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }

  private setupLoadEvents(): void {
    this.load.on('progress', (value: number) => {
      this.progressBar.clear();
      this.progressBar.fillStyle(0xff6b35, 1);
      this.progressBar.fillRect(
        this.cameras.main.width / 2 - 150,
        this.cameras.main.height / 2 - 15,
        300 * value,
        30
      );
    });

    this.load.on('fileprogress', (file: Phaser.Loader.File) => {
      this.loadingText.setText(`Loading: ${file.key}`);
    });

    this.load.on('complete', () => {
      this.loadingText.setText('Ready!');
      this.progressBar.destroy();
      this.progressBox.destroy();
    });
  }

  private loadAssets(): void {
    // Load agent sprites (with skin fallback - simplified for now)
    // In production, check ~/.ardentmill/skins/ first via API call
    this.loadSpritesheet('smith', '/assets/sprites/smith.png');
    this.loadSpritesheet('alchemist', '/assets/sprites/alchemist.png');
    this.loadSpritesheet('scribe', '/assets/sprites/scribe.png');

    // Load background layers
    this.load.image('workshop-far', '/assets/backgrounds/workshop-far.png');
    this.load.image('workshop-mid', '/assets/backgrounds/workshop-mid.png');
    this.load.image('workshop-floor', '/assets/backgrounds/workshop-floor.png');

    // Load item sprites
    this.load.image('ore-raw', '/assets/items/ore-raw.png');
    this.load.image('scroll', '/assets/items/scroll.png');

    // Load placeholder if assets don't exist (development)
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      console.warn(`[BootScene] Failed to load: ${file.key}, using placeholder`);
      // Create colored rectangle placeholder
      this.createPlaceholderTexture(file.key);
    });
  }

  private loadSpritesheet(key: string, path: string): void {
    this.load.spritesheet(key, path, {
      frameWidth: SPRITE_DIMENSIONS.agent.width,
      frameHeight: SPRITE_DIMENSIONS.agent.height,
    });
  }

  private createPlaceholderTexture(key: string): void {
    // Create a simple colored placeholder
    const colors: Record<string, number> = {
      smith: 0xff6b35,
      alchemist: 0x9b59b6,
      scribe: 0xc9a959,
      'workshop-far': 0x2c3e50,
      'workshop-mid': 0x34495e,
      'workshop-floor': 0x5d4037,
      'ore-raw': 0x71797e,
      scroll: 0xf5e6d3,
    };

    const color = colors[key] ?? 0x888888;
    const size = key.includes('workshop') ? 256 : 64;

    const graphics = this.make.graphics({ x: 0, y: 0 });
    graphics.fillStyle(color, 1);
    graphics.fillRect(0, 0, size, size);

    // Add border
    graphics.lineStyle(2, 0xffffff, 0.5);
    graphics.strokeRect(0, 0, size, size);

    graphics.generateTexture(key, size, size);
    graphics.destroy();
  }

  private createAnimations(): void {
    const professions = ['smith', 'alchemist', 'scribe'];
    const animStates = [
      { key: 'idle', start: 0, end: 3, rate: 6, repeat: -1 },
      { key: 'walk', start: 4, end: 7, rate: 10, repeat: -1 },
      { key: 'work', start: 8, end: 11, rate: 12, repeat: -1 },
      { key: 'success', start: 12, end: 15, rate: 8, repeat: 0 },
      { key: 'error', start: 16, end: 19, rate: 8, repeat: 0 },
    ];

    for (const profession of professions) {
      for (const anim of animStates) {
        const animKey = `${profession}-${anim.key}`;

        // Check if animation already exists
        if (this.anims.exists(animKey)) continue;

        // Check if texture exists and has enough frames
        const texture = this.textures.get(profession);
        const frameCount = texture.frameTotal - 1; // Exclude __BASE

        // Only create animation if we have enough frames
        if (frameCount > anim.end) {
          this.anims.create({
            key: animKey,
            frames: this.anims.generateFrameNumbers(profession, {
              start: anim.start,
              end: anim.end,
            }),
            frameRate: anim.rate,
            repeat: anim.repeat,
          });
        } else {
          // Create single-frame fallback animation
          this.anims.create({
            key: animKey,
            frames: [{ key: profession, frame: 0 }],
            frameRate: 1,
            repeat: -1,
          });
        }
      }
    }

    EventBus.toReact('SCENE_READY', { sceneName: 'BootScene' });
  }
}
