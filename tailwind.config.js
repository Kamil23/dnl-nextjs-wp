/** @type {import('tailwindcss').Config} */

// Design system "na luzie, ale premium": neutralne szarości w stylu Apple
// (czysty grafit zamiast niebieskawych szarości Tailwinda) + jeden ciepły
// akcent marki. brand-600 to kolor przycisków: biały tekst ma na nim
// kontrast ≥ 4.5:1 (WCAG AA), brand-500 tylko do dekoracji (gwiazdki, kropki).
const brand = {
  50: '#FFF7F1',
  100: '#FFEBDC',
  200: '#FFD3B3',
  300: '#FFB27F',
  400: '#FB8B46',
  500: '#EC6A1E',
  600: '#C94A0A',
  700: '#A33B0B',
  800: '#84320F',
  900: '#6C2B10',
  950: '#3B1405',
}

module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand,
        // Apple-like neutrals: 50 = #f5f5f7 (tła sekcji), 900 = #1d1d1f (tekst)
        gray: {
          50: '#F5F5F7',
          100: '#EDEDF0',
          200: '#E3E3E8',
          300: '#D2D2D7',
          400: '#AEAEB2',
          500: '#86868B',
          600: '#6E6E73',
          700: '#48484A',
          800: '#2C2C2E',
          900: '#1D1D1F',
          950: '#0A0A0B',
        },
        'accent-1': '#F5F5F7',
        'accent-2': '#E3E3E8',
        'accent-7': '#333',
        success: '#0070f3',
        cyan: '#79FFE1',
      },
      spacing: {
        28: '7rem',
        30: '7.5rem',
      },
      maxWidth: {
        site: '1200px',
        prose: '680px',
      },
      letterSpacing: {
        tighter: '-.04em',
        headline: '-.025em',
      },
      lineHeight: {
        tight: 1.2,
      },
      fontFamily: {
        // Pacifico zostaje tylko dla logo w panelu admina (ładowane tam osobno)
        Pacifico: ['Pacifico', 'cursive'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      fontSize: {
        // Skala w duchu apple.com: tekst 17 px, nagłówki sekcji 32-56, hero do 96
        body: ['1.0625rem', { lineHeight: '1.6' }],
        '5xl': '2.5rem',
        '6xl': '2.75rem',
        '7xl': '4.5rem',
        '8xl': '6.25rem',
        'display-xs': ['2rem', { lineHeight: '1.1', letterSpacing: '-0.025em' }],
        'display-sm': ['2.5rem', { lineHeight: '1.08', letterSpacing: '-0.03em' }],
        'display-md': ['3.5rem', { lineHeight: '1.05', letterSpacing: '-0.035em' }],
        'display-lg': ['4.75rem', { lineHeight: '1.02', letterSpacing: '-0.04em' }],
        'display-xl': ['6rem', { lineHeight: '1', letterSpacing: '-0.045em' }],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        // Cienie ledwo widoczne - głębię robi kolor tła sekcji, nie cień
        bottomSmall: '0 1px 2px rgba(0,0,0,0.04), 0 2px 8px rgba(0,0,0,0.04)',
        small: '0 2px 10px rgba(0, 0, 0, 0.06)',
        medium: '0 8px 30px rgba(0, 0, 0, 0.08)',
        card: '0 1px 2px rgba(0,0,0,0.03), 0 4px 16px rgba(0,0,0,0.04)',
        lift: '0 2px 6px rgba(0,0,0,0.04), 0 24px 48px -12px rgba(0,0,0,0.18)',
        glow: '0 10px 30px -8px rgba(201, 74, 10, 0.5)',
      },
      transitionTimingFunction: {
        apple: 'cubic-bezier(0.28, 0.11, 0.32, 1)',
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      keyframes: {
        marquee: {
          from: { transform: 'translate3d(0,0,0)' },
          to: { transform: 'translate3d(-50%,0,0)' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(28px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        marquee: 'marquee 70s linear infinite',
        'marquee-reverse': 'marquee 90s linear infinite reverse',
        'fade-up': 'fade-up 1s cubic-bezier(0.28, 0.11, 0.32, 1) both',
        'fade-in': 'fade-in 0.6s ease-out both',
        'scale-in': 'scale-in 0.35s cubic-bezier(0.28, 0.11, 0.32, 1) both',
      },
    },
  },
  plugins: [],
}
