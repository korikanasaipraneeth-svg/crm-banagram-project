/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#0B1F3A',
          'navy-deep': '#071426',
          'navy-dark': '#07111F',
          blue: '#2563EB',
          'blue-hover': '#1D4ED8',
          'blue-light': '#3B82F6',
          gold: '#D4A72C',
          cyan: '#22D3EE',
          purple: '#7C3AED',
          teal: '#0F9D8A',
        },
        surface: {
          light: '#FFFFFF',
          'light-subtle': '#F1F5F9',
          'light-bg': '#F8FAFC',
          dark: '#0B1628',
          'dark-subtle': '#0F1C2E',
          'dark-elevated': '#14243A',
          'dark-bg': '#07111F',
        },
        border: {
          light: '#E2E8F0',
          dark: '#1E293B',
        }
      },
      fontFamily: {
        heading: ['Manrope', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        'clay-sm': '2px 2px 5px rgba(0, 0, 0, 0.04), -2px -2px 5px rgba(255, 255, 255, 0.7)',
        'clay-md': '4px 4px 10px rgba(0, 0, 0, 0.05), -4px -4px 10px rgba(255, 255, 255, 0.8)',
        'clay-dark': '4px 4px 10px rgba(0, 0, 0, 0.3), -2px -2px 6px rgba(255, 255, 255, 0.03)',
        'glass': '0 8px 32px 0 rgba(11, 31, 58, 0.08)',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.4)',
        'ai-glow': '0 0 25px -5px rgba(34, 211, 238, 0.25), 0 0 15px -3px rgba(124, 58, 237, 0.2)',
        'gold-glow': '0 0 20px -5px rgba(212, 167, 44, 0.3)',
      },
      backdropBlur: {
        'xs': '2px',
      }
    },
  },
  plugins: [],
}
