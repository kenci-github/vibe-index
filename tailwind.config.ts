import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1rem',
    },
    extend: {
      colors: {
        accent: { DEFAULT: '#C4622D', ink: '#A84E1F' },
        background: '#FAF9F7',
        foreground: '#1A1814',
        surface: '#FFFFFF',
        'warm-gray': {
          mid: '#6B5E57',
          light: '#B8A89F',
        },
        border: '#E6DFD9',
        input: '#E6DFD9',
        ring: '#A84E1F',
        'design-text':    'var(--text)',
        'design-muted':   'var(--muted)',
        'design-dim':     'var(--dim)',
        'design-surface': 'var(--surface)',
        'design-bg':      'var(--bg)',
        'design-border':  'var(--border)',
        'design-card':    'var(--card)',
      },
      fontFamily: {
        sans: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
        mono: ['monospace'],
        display: ['var(--font-cormorant)', 'Georgia', 'serif'],
      },
      keyframes: {
        spring: { '0%, 100%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.35)' } },
      },
      animation: { spring: 'spring 0.3s cubic-bezier(0.22, 1, 0.36, 1)' },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [],
}

export default config
