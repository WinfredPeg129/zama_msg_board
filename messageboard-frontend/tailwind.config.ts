import type { Config } from 'tailwindcss';
import { designTokens } from './design-tokens';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './hooks/**/*.{js,ts,jsx,tsx,mdx}',
    './fhevm/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: designTokens.colors.light.primary,
          dark: designTokens.colors.dark.primary,
        },
        secondary: {
          DEFAULT: designTokens.colors.light.secondary,
          dark: designTokens.colors.dark.secondary,
        },
        accent: {
          DEFAULT: designTokens.colors.light.accent,
          dark: designTokens.colors.dark.accent,
        },
        surface: {
          DEFAULT: designTokens.colors.light.surface,
          glass: designTokens.colors.light.surfaceGlass,
          dark: designTokens.colors.dark.surface,
          'glass-dark': designTokens.colors.dark.surfaceGlass,
        },
        'text-primary': {
          DEFAULT: designTokens.colors.light.text,
          dark: designTokens.colors.dark.text,
        },
        'text-secondary': {
          DEFAULT: designTokens.colors.light.textSecondary,
          dark: designTokens.colors.dark.textSecondary,
        },
        border: {
          DEFAULT: designTokens.colors.light.border,
          dark: designTokens.colors.dark.border,
        },
      },
      fontFamily: {
        sans: designTokens.typography.fontFamily.sans,
        mono: designTokens.typography.fontFamily.mono,
      },
      fontSize: designTokens.typography.sizes,
      fontWeight: designTokens.typography.weights,
      spacing: designTokens.spacing.scale,
      borderRadius: designTokens.borderRadius,
      boxShadow: {
        ...designTokens.shadows,
        glass: designTokens.glassmorphism.shadow,
      },
      backdropBlur: designTokens.backdropBlur,
      transitionDuration: {
        DEFAULT: `${designTokens.transitions.duration}ms`,
      },
      transitionTimingFunction: {
        DEFAULT: designTokens.transitions.easing,
        glass: designTokens.transitions.easingGlass,
      },
      screens: {
        tablet: designTokens.breakpoints.tablet,
        desktop: designTokens.breakpoints.desktop,
      },
      animation: {
        'glass-shimmer': 'glass-shimmer 2s ease-in-out infinite',
        'fade-in': 'fade-in 0.3s ease-out',
        'slide-up': 'slide-up 0.3s ease-out',
      },
      keyframes: {
        'glass-shimmer': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.8' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [
    // 自定义 Glassmorphism 工具类
    function({ addUtilities }: { addUtilities: any }) {
      const newUtilities = {
        '.glass': {
          background: designTokens.glassmorphism.background,
          border: designTokens.glassmorphism.border,
          backdropFilter: designTokens.glassmorphism.backdrop,
          boxShadow: designTokens.glassmorphism.shadow,
        },
        '.glass-dark': {
          background: designTokens.glassmorphism.backgroundDark,
          border: designTokens.glassmorphism.borderDark,
          backdropFilter: designTokens.glassmorphism.backdrop,
          boxShadow: designTokens.glassmorphism.shadow,
        },
        '.glass-button': {
          background: 'rgba(255, 255, 255, 0.2)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          backdropFilter: 'blur(12px)',
          transition: 'all 0.2s ease',
          '&:hover': {
            background: 'rgba(255, 255, 255, 0.25)',
            transform: 'translateY(-1px)',
          },
          '&:active': {
            transform: 'translateY(0)',
          },
        },
        '.glass-input': {
          background: 'rgba(255, 255, 255, 0.1)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          backdropFilter: 'blur(12px)',
          '&:focus': {
            background: 'rgba(255, 255, 255, 0.15)',
            borderColor: designTokens.colors.light.primary,
            outline: 'none',
          },
        },
      };
      
      addUtilities(newUtilities);
    }
  ],
};

export default config;


