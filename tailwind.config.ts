import type { Config } from 'tailwindcss';

/**
 * Ardentmill - Tailwind CSS Configuration
 *
 * Theme inspired by the Maplestory Ardentmill aesthetic:
 * - Warm forge colors (amber, orange)
 * - Cool alchemy tones (purple, cyan)
 * - Parchment and ink for the Scribe
 */
const config: Config = {
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Forge palette (Smith)
        forge: {
          ember: '#ff6b35',
          iron: '#4a4a4a',
          steel: '#71797e',
          molten: '#ff4500',
        },
        // Alchemy palette (Alchemist)
        alchemy: {
          potion: '#9b59b6',
          elixir: '#00d4aa',
          vial: '#3498db',
          smoke: '#95a5a6',
        },
        // Scribe palette (Documenter)
        scribe: {
          parchment: '#f5e6d3',
          ink: '#2c3e50',
          quill: '#c9a959',
          seal: '#8b0000',
        },
        // Workshop ambient
        workshop: {
          floor: '#5d4037',
          wall: '#8d6e63',
          glow: '#ffd54f',
        },
      },
      fontFamily: {
        game: ['var(--font-game)', 'monospace'],
      },
      animation: {
        'bubble-pop': 'bubblePop 0.3s ease-out',
        'forge-glow': 'forgeGlow 2s ease-in-out infinite',
        'item-float': 'itemFloat 3s ease-in-out infinite',
      },
      keyframes: {
        bubblePop: {
          '0%': { transform: 'scale(0)', opacity: '0' },
          '50%': { transform: 'scale(1.1)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        forgeGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(255, 107, 53, 0.5)' },
          '50%': { boxShadow: '0 0 40px rgba(255, 107, 53, 0.8)' },
        },
        itemFloat: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
