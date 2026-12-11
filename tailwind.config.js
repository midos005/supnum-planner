/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // Mode sombre automatique : suit le réglage du système (prefers-color-scheme).
  darkMode: 'media',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '"Noto Naskh Arabic"', 'system-ui', 'sans-serif'],
        arabic: ['"Noto Naskh Arabic"', 'Inter', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pop: {
          '0%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.15)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
        pop: 'pop 0.3s ease-out',
      },
    },
  },
  plugins: [],
}
