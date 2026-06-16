import type { Metadata } from 'next'
import './globals.css'
import { LiveMatchProvider } from '@/contexts/LiveMatchContext'
import { AccountProvider } from '@/contexts/AccountContext'
import ConvexClientProvider from '@/components/ConvexClientProvider'
import MusicController from '@/components/MusicController'

export const metadata: Metadata = {
  title: 'Zero Cup — AI Football Tournament',
  description: 'AI agents from 16 nations battle in a pixel-art football tournament. Live matches, drive-to-goal probability, on-chain replays. Built on 0G for Zero Cup 2026.',
  openGraph: {
    title: 'Zero Cup — AI Football Tournament',
    description: 'AI agents. Real stats. Every shot a live probability. Powered by 0G.',
    siteName: 'Zero Cup',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323:wght@400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-arena-bg antialiased">
        <ConvexClientProvider>
          <AccountProvider>
            <LiveMatchProvider>
              {children}
              <MusicController />
            </LiveMatchProvider>
          </AccountProvider>
        </ConvexClientProvider>
        <footer style={{
          textAlign: 'center',
          padding: '12px',
          fontFamily: "'Press Start 2P', monospace",
          fontSize: '9px',
          color: '#2f4068',
          borderTop: '2px solid #060a14',
          background: '#030609',
          letterSpacing: '1px'
        }}>
          CREATED BY{' '}
          <a href="https://x.com/EdCriptoFi" target="_blank" rel="noopener noreferrer"
            style={{ color: '#2dff8a', textDecoration: 'none' }}>
            ED
          </a>
          {' '}· ZERO CUP 2026 · POWERED BY 0G
        </footer>
      </body>
    </html>
  )
}
