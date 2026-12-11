/** @type {import('tailwindcss').Config} */

/** Couleur sémantique définie par une variable CSS « R G B » (voir index.css). */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // Mode sombre automatique : les variables CSS changent avec prefers-color-scheme.
  darkMode: 'media',
  theme: {
    extend: {
      // Tokens de couleur : un seul nom par rôle, valeurs claires / sombres dans index.css
      colors: {
        bg: v('bg'),
        surface: v('surface'),
        'surface-2': v('surface-2'),
        line: v('line'),
        fg: v('fg'),
        muted: v('muted'),
        primary: { DEFAULT: v('primary'), fg: v('on-primary'), soft: v('primary-soft'), 'soft-fg': v('on-primary-soft') },
        success: { DEFAULT: v('success'), fg: v('on-success'), soft: v('success-soft'), 'soft-fg': v('on-success-soft') },
        warn: { DEFAULT: v('warn'), fg: v('on-warn'), soft: v('warn-soft'), 'soft-fg': v('on-warn-soft') },
        danger: { DEFAULT: v('danger'), fg: v('on-danger'), soft: v('danger-soft'), 'soft-fg': v('on-danger-soft') },
        info: { soft: v('info-soft'), 'soft-fg': v('on-info-soft') },
        ring: v('ring'),
        // Vert du logo : décoratif uniquement (contraste insuffisant pour du texte sur blanc)
        'brand-green': v('brand-green'),
      },
      fontFamily: {
        sans: ['Inter', '"Noto Sans Arabic"', 'system-ui', 'sans-serif'],
        // Titres : Space Grotesk (l'arabe retombe sur Noto Sans Arabic)
        display: ['"Space Grotesk"', '"Noto Sans Arabic"', 'system-ui', 'sans-serif'],
      },
      // Échelle typographique (en rem : elle grandit d'un cran en arabe, voir index.css)
      fontSize: {
        display: ['1.75rem', { lineHeight: '2.25rem', fontWeight: '800', letterSpacing: '-0.02em' }],
        title: ['1.25rem', { lineHeight: '1.75rem', fontWeight: '700', letterSpacing: '-0.01em' }],
        heading: ['1.0625rem', { lineHeight: '1.5rem', fontWeight: '700' }],
        body: ['1rem', { lineHeight: 'var(--lh-body)' }],
        small: ['0.875rem', { lineHeight: 'var(--lh-small)' }],
        caption: ['0.8125rem', { lineHeight: 'var(--lh-small)' }],
        micro: ['0.75rem', { lineHeight: '1rem' }],
        timer: ['4.5rem', { lineHeight: '1', fontWeight: '700', letterSpacing: '-0.04em' }],
      },
      borderRadius: {
        control: '0.75rem',
        card: '1.25rem',
        sheet: '1.75rem',
      },
      boxShadow: {
        card: '0 1px 2px rgb(15 23 42 / 0.05)',
        float: '0 12px 32px -12px rgb(15 23 42 / 0.28)',
        fab: '0 8px 20px -6px rgb(79 70 229 / 0.55)',
      },
      spacing: {
        'safe-b': 'env(safe-area-inset-bottom)',
        'safe-t': 'env(safe-area-inset-top)',
      },
      transitionDuration: { fast: '150ms', base: '200ms', slow: '250ms' },
      transitionTimingFunction: { out: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(6px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        pop: { '0%': { transform: 'scale(0.85)' }, '60%': { transform: 'scale(1.08)' }, '100%': { transform: 'scale(1)' } },
        'sheet-up': { '0%': { transform: 'translateY(24px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
        shimmer: { '0%': { opacity: '0.55' }, '50%': { opacity: '1' }, '100%': { opacity: '0.55' } },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        'fade-up': 'fade-up 200ms cubic-bezier(0.2,0.8,0.2,1) both',
        'fade-in': 'fade-in 150ms ease-out both',
        pop: 'pop 220ms cubic-bezier(0.2,0.8,0.2,1)',
        'sheet-up': 'sheet-up 250ms cubic-bezier(0.2,0.8,0.2,1) both',
        shimmer: 'shimmer 1.4s ease-in-out infinite',
        'spin-slow': 'spin-slow 90s linear infinite',
      },
    },
  },
  plugins: [],
}
