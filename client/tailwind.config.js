/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    screens: {
      xs: '375px',
      sm: '430px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1440px',
    },
    extend: {
      colors: {
        canvas: '#101010',
        surface: {
          lowest: '#0D0D0D',
          card: '#181818',
          secondary: '#1B1B1B',
          elevated: '#1F1F1F',
          overlay: '#252525',
        },
        accent: {
          DEFAULT: '#E53935',
          hover: '#FF4545',
          tint: 'rgba(229, 57, 53, 0.12)',
        },
        text: {
          primary: '#FFFFFF',
          secondary: '#B3B3B3',
          muted: '#777777',
        },
        border: {
          subtle: '#303030',
          divider: '#252525',
        },
        status: {
          success: '#22C55E',
          warning: '#F59E0B',
          error: '#EF4444',
        },
      },
      fontFamily: {
        hero: ['Barlow Condensed', 'Manrope', 'sans-serif'],
        display: ['Manrope', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
      },
      fontSize: {
        'display-xl': ['3.5rem', { lineHeight: '4rem', letterSpacing: '-0.03em', fontWeight: '800' }],
        'display-sm': ['2.25rem', { lineHeight: '2.625rem', letterSpacing: '-0.025em', fontWeight: '800' }],
        'headline-lg': ['2.25rem', { lineHeight: '2.75rem', letterSpacing: '-0.02em', fontWeight: '700' }],
        'headline-md': ['1.5rem', { lineHeight: '1.875rem', letterSpacing: '-0.015em', fontWeight: '700' }],
        'headline-sm': ['1.25rem', { lineHeight: '1.625rem', letterSpacing: '-0.01em', fontWeight: '600' }],
        'title-lg': ['1.125rem', { lineHeight: '1.5rem', letterSpacing: '-0.005em', fontWeight: '600' }],
        'title-md': ['1rem', { lineHeight: '1.375rem', letterSpacing: '0em', fontWeight: '600' }],
        'body-lg': ['1rem', { lineHeight: '1.5rem', fontWeight: '400' }],
        'body-md': ['0.875rem', { lineHeight: '1.25rem', fontWeight: '400' }],
        'label-md': ['0.8125rem', { lineHeight: '1rem', letterSpacing: '0.04em', fontWeight: '600' }],
        'label-sm': ['0.6875rem', { lineHeight: '0.875rem', letterSpacing: '0.08em', fontWeight: '700' }],
        caption: ['0.75rem', { lineHeight: '1rem', letterSpacing: '0.01em', fontWeight: '400' }],
      },
      maxWidth: {
        canvas: '1440px',
      },
      boxShadow: {
        elevated: '0 8px 32px rgba(0, 0, 0, 0.6)',
        'card-3d': '0 24px 56px -12px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(255, 255, 255, 0.05)',
        'crimson-glow': '0 0 24px rgba(229, 57, 53, 0.25)',
        'button-glow': '0 0 16px rgba(229, 57, 53, 0.35)',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0)' },
          '50%': { transform: 'translate3d(0, -8px, 0)' },
        },
        scrollPulse: {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '35%': { opacity: '1' },
          '100%': { transform: 'translateY(140%)', opacity: '0' },
        },
        orbitSpin: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        'float-slow': 'floatSlow 6s ease-in-out infinite',
        'scroll-pulse': 'scrollPulse 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite',
        'orbit-slow': 'orbitSpin 36s linear infinite',
        'orbit-reverse': 'orbitSpin 48s linear infinite reverse',
      },
      transitionDuration: {
        fast: '150ms',
        base: '200ms',
        slow: '300ms',
      },
    },
  },
  plugins: [],
};
