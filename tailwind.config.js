/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          800: '#111827',
          900: '#0a0f1a',
          950: '#060a12',
        },
        hud: {
          cyan: '#00e5ff',
          teal: '#00bcd4',
          dim: '#0a3d4a',
          glow: 'rgba(0, 229, 255, 0.15)',
          border: 'rgba(0, 229, 255, 0.25)',
          'border-bright': 'rgba(0, 229, 255, 0.5)',
        },
        panel: {
          bg: 'rgba(6, 10, 18, 0.85)',
          surface: 'rgba(17, 24, 39, 0.6)',
        },
        status: {
          active: '#00e676',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
