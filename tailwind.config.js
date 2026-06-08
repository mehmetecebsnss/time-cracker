/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        // Dark theme
        dark: {
          bg:       '#0c0c0e',
          surface:  '#131316',
          card:     '#18181c',
          border:   '#26262e',
          hover:    '#1e1e24',
          text:     '#f0f0f5',
          secondary:'#a0a0b0',
          muted:    '#55556a',
          accent:   '#7c6af5',
          accentHover: '#6b59e0',
        },
        // Light theme
        light: {
          bg:       '#f5f5f7',
          surface:  '#ffffff',
          card:     '#fafafa',
          border:   '#e0e0e8',
          hover:    '#f0f0f5',
          text:     '#0c0c0e',
          secondary:'#5a5a70',
          muted:    '#9090a8',
          accent:   '#6c5ce7',
          accentHover: '#5a4dd0',
        },
      },
      boxShadow: {
        'glass': '0 4px 24px rgba(0,0,0,0.3)',
        'card': '0 1px 3px rgba(0,0,0,0.12), 0 4px 16px rgba(0,0,0,0.08)',
        'float': '0 8px 32px rgba(0,0,0,0.24), 0 2px 8px rgba(0,0,0,0.12)',
        'glow': '0 0 20px rgba(124,106,245,0.25)',
      },
      borderRadius: {
        'xl2': '1rem',
        'xl3': '1.25rem',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s cubic-bezier(0.16,1,0.3,1)',
        'scale-in': 'scaleIn 0.2s cubic-bezier(0.16,1,0.3,1)',
        'fill-up': 'fillUp 0.6s cubic-bezier(0.16,1,0.3,1)',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        scaleIn: { from: { opacity: '0', transform: 'scale(0.95)' }, to: { opacity: '1', transform: 'scale(1)' } },
        fillUp: { from: { height: '0%' }, to: {} },
      },
    },
  },
  plugins: [],
}
