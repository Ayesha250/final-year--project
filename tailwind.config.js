/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'neon-violet': '#8b5cf6',
        'neon-cyan': '#06b6d4',
        'neon-emerald': '#10b981',
        'black': '#000000',
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 3s ease-in-out infinite',
        'float-slow': 'float-slow 5s ease-in-out infinite',
        'slide-in-right': 'slide-in-right 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'slide-in-left': 'slide-in-left 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'slide-in-up': 'slide-in-up 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'slide-in-down': 'slide-in-down 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'fade-in': 'fade-in 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'fade-out': 'fade-out 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'glow-pulse': 'glow-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'border-glow': 'border-glow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': {
            opacity: '0.6',
            filter: 'drop-shadow(0 0 8px rgba(139, 92, 246, 0.6))',
          },
          '50%': {
            opacity: '1',
            filter: 'drop-shadow(0 0 16px rgba(139, 92, 246, 1))',
          },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        'slide-in-right': {
          'from': { transform: 'translateX(100px)', opacity: '0' },
          'to': { transform: 'translateX(0)', opacity: '1' },
        },
        'slide-in-left': {
          'from': { transform: 'translateX(-100px)', opacity: '0' },
          'to': { transform: 'translateX(0)', opacity: '1' },
        },
        'slide-in-up': {
          'from': { transform: 'translateY(100px)', opacity: '0' },
          'to': { transform: 'translateY(0)', opacity: '1' },
        },
        'slide-in-down': {
          'from': { transform: 'translateY(-100px)', opacity: '0' },
          'to': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          'from': { opacity: '0' },
          'to': { opacity: '1' },
        },
        'fade-out': {
          'from': { opacity: '1' },
          'to': { opacity: '0' },
        },
        'glow-pulse': {
          '0%, 100%': {
            'box-shadow': '0 0 20px rgba(139, 92, 246, 0.3), 0 0 40px rgba(139, 92, 246, 0.1)',
          },
          '50%': {
            'box-shadow': '0 0 40px rgba(139, 92, 246, 0.6), 0 0 80px rgba(139, 92, 246, 0.3)',
          },
        },
        'border-glow': {
          '0%, 100%': {
            'border-color': 'rgba(139, 92, 246, 0.3)',
            'box-shadow': 'inset 0 0 20px rgba(139, 92, 246, 0.1)',
          },
          '50%': {
            'border-color': 'rgba(139, 92, 246, 0.8)',
            'box-shadow': 'inset 0 0 40px rgba(139, 92, 246, 0.2), 0 0 20px rgba(139, 92, 246, 0.3)',
          },
        },
      },
      backdropBlur: {
        'xs': '2px',
        '2xl': '40px',
      },
    },
  },
  plugins: [],
};
