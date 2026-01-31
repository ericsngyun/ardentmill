import type { Metadata } from 'next';
import { JetBrains_Mono } from 'next/font/google';
import './globals.css';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-game',
});

export const metadata: Metadata = {
  title: 'Ardentmill - Gamified Agent IDE',
  description: 'A Maplestory-inspired 2D workshop where AI agents craft, refactor, and polish your code.',
  keywords: ['AI', 'IDE', 'game', 'Maplestory', 'code', 'refactor', 'debug', 'document'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={jetbrainsMono.variable}>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
