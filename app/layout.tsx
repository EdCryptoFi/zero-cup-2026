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
      </body>
    </html>
  )
}
