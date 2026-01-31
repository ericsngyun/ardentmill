import type { NextConfig } from 'next';

/**
 * Ardentmill - Next.js 15 Configuration
 *
 * Key considerations:
 * - Phaser must be loaded client-side only (no SSR)
 * - Better-SQLite3 requires native bindings (server-only)
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Transpile Phaser for proper ESM handling
  transpilePackages: ['phaser'],

  // Ensure native modules stay server-side
  serverExternalPackages: ['better-sqlite3'],

  // Optimize for game assets
  images: {
    formats: ['image/avif', 'image/webp'],
  },

  // Headers for game performance
  async headers() {
    return [
      {
        source: '/assets/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
