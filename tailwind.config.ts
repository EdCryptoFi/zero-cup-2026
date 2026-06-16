import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        arena: {
          bg: '#050508',
          card: '#0d0d1a',
          border: '#1a1a3a',
          cyan: '#00f5ff',
          purple: '#8b5cf6',
          gold: '#fbbf24',
          red: '#ef4444',
          green: '#22c55e',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'monospace'],
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'float': 'float 3s ease-in-out infinite',
        'slide-up': 'slide-up 0.4s ease-out',
        'flash-red': 'flash-red 0.3s ease-out',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(0,245,255,0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(0,245,255,0.8)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'flash-red': {
          '0%': { background: 'rgba(239,68,68,0.6)' },
          '100%': { background: 'transparent' },
        },
      },
    },
  },
  plugins: [],
}

export default config
