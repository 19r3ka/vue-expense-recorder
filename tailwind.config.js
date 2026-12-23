import tailwindAnimate from 'tailwindcss-animate'

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx,vue}',
    './components/**/*.{ts,tsx,vue}',
    './app/**/*.{ts,tsx,vue}',
    './src/**/*.{ts,tsx,vue}'
  ],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px'
      }
    },
    extend: {
      colors: {
        // OVERWRITING WITH SCROOGE TOKENS
        border: '#27272a', // border-dark
        input: '#27272a',
        ring: '#6366f1', // primary
        background: '#09090B', // background-dark
        foreground: '#f1f5f9', // slate-100

        primary: {
          DEFAULT: '#6366f1',
          dark: '#4338ca',
          foreground: '#ffffff'
        },
        card: {
          DEFAULT: '#121217', // card-dark
          highlight: '#18181b',
          foreground: '#f1f5f9'
        },
        popover: {
          DEFAULT: '#121217',
          foreground: '#f1f5f9'
        },
        success: '#10b981',
        health: '#86efac', // Sage Green for 165cm BMI Goal tracking
        danger: '#f43f5e',

        // Retaining Shadcn semantic naming for compatibility
        secondary: {
          DEFAULT: '#18181b',
          foreground: '#f1f5f9'
        },
        muted: {
          DEFAULT: '#18181b',
          foreground: '#94a3b8' // slate-400
        },
        accent: {
          DEFAULT: '#1e1e24',
          foreground: '#f1f5f9'
        }
      },
      borderRadius: {
        xl: '12px', // Specific to Scrooge cards
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
      },
      fontFamily: {
        display: ['Inter', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'] // Forces the "Pro-Tool" look
      },
      spacing: {
        14: '3.5rem', // Header height
        18: '4.5rem' // Nav height
      },
      keyframes: {
        'accordion-down': {
          from: { height: 0 },
          to: { height: 'var(--radix-accordion-content-height)' }
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: 0 }
        }
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out'
      }
    }
  },
  plugins: [tailwindAnimate]
}
