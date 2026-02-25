/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        neon: {
          50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7',
          400: '#34d399', 500: '#10b981', 600: '#059669', 700: '#047857',
          800: '#065f46', 900: '#064e3b', 950: '#022c22',
        },
        stake: {
          dark: '#040d09', panel: '#0a1f15', surface: '#122a1e',
          border: '#1e3f2e', muted: '#6ba68b',
        },
      },
      fontFamily: {
        display: ['"Space Mono"', 'monospace'],
        body: ['"Nunito Sans"', 'sans-serif'],
        mono: ['"Fira Code"', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'glow': 'glow 2.5s ease-in-out infinite',
        'count': 'count 0.4s ease-out',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        glow: { '0%,100%': { boxShadow: '0 0 8px rgba(16,185,129,0.15)' }, '50%': { boxShadow: '0 0 24px rgba(16,185,129,0.35)' } },
      },
    },
  },
  plugins: [],
};
