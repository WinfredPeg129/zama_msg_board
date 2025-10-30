import crypto from 'crypto';

// 计算确定性 seed
const projectName = "FHEVMMessageBoard";
const network = "sepolia";
const yearMonth = "202510";
const contractName = "MessageBoard.sol";
const seedString = `${projectName}${network}${yearMonth}${contractName}`;
const seed = crypto.createHash('sha256').update(seedString).digest('hex');

// 根据 seed 选择设计维度
const seedNum = parseInt(seed.substring(0, 8), 16);
const designSystem = ['Material', 'Fluent', 'Neumorphism', 'Glassmorphism', 'Minimal'][seedNum % 5];
const colorScheme = seedNum % 8; // 0-7 对应 A-H 组

export const designTokens = {
  system: designSystem,
  seed: seed,
  
  colors: {
    light: {
      // F 组 (Teal/Green/Cyan) - 清新自然风格
      primary: '#14B8A6',      // Teal
      secondary: '#10B981',    // Green
      accent: '#06B6D4',       // Cyan
      background: '#FFFFFF',
      surface: 'rgba(248, 250, 252, 0.8)',     // 毛玻璃效果背景
      surfaceGlass: 'rgba(255, 255, 255, 0.1)', // Glassmorphism 表面
      text: '#0F172A',
      textSecondary: '#64748B',
      border: 'rgba(148, 163, 184, 0.2)',
      shadow: 'rgba(0, 0, 0, 0.1)',
    },
    dark: {
      primary: '#2DD4BF',      // Light Teal
      secondary: '#34D399',    // Light Green
      accent: '#22D3EE',       // Light Cyan
      background: '#0F172A',
      surface: 'rgba(30, 41, 59, 0.8)',        // 毛玻璃效果背景
      surfaceGlass: 'rgba(255, 255, 255, 0.05)', // 暗色 Glassmorphism
      text: '#F8FAFC',
      textSecondary: '#94A3B8',
      border: 'rgba(148, 163, 184, 0.1)',
      shadow: 'rgba(0, 0, 0, 0.3)',
    },
  },
  
  typography: {
    fontFamily: {
      sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      mono: ['JetBrains Mono', 'Consolas', 'monospace'],
    },
    scale: 1.25,
    sizes: {
      xs: '0.75rem',    // 12px
      sm: '0.875rem',   // 14px
      base: '1rem',     // 16px
      lg: '1.125rem',   // 18px
      xl: '1.25rem',    // 20px
      '2xl': '1.5rem',  // 24px
      '3xl': '1.875rem', // 30px
      '4xl': '2.25rem', // 36px
    },
    weights: {
      normal: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
    },
  },
  
  spacing: {
    unit: 8, // 基础间距单位 8px
    scale: {
      '1': '0.25rem',  // 4px
      '2': '0.5rem',   // 8px
      '3': '0.75rem',  // 12px
      '4': '1rem',     // 16px
      '5': '1.25rem',  // 20px
      '6': '1.5rem',   // 24px
      '8': '2rem',     // 32px
      '10': '2.5rem',  // 40px
      '12': '3rem',    // 48px
      '16': '4rem',    // 64px
      '20': '5rem',    // 80px
    },
  },
  
  borderRadius: {
    none: '0',
    sm: '4px',
    md: '8px',    // 中圆角 - 符合选型
    lg: '12px',
    xl: '16px',
    '2xl': '24px',
    full: '9999px',
  },
  
  shadows: {
    sm: '0 1px 2px rgba(0,0,0,0.05)',
    md: '0 4px 6px rgba(0,0,0,0.1)',   // 中阴影 - 符合选型
    lg: '0 10px 15px rgba(0,0,0,0.15)',
    xl: '0 20px 25px rgba(0,0,0,0.2)',
    // Glassmorphism 特效阴影
    glass: '0 8px 32px rgba(31, 38, 135, 0.37)',
    glassInset: 'inset 0 1px 0 rgba(255, 255, 255, 0.2)',
  },
  
  backdropBlur: {
    none: '0',
    sm: '4px',
    md: '12px',   // Glassmorphism 模糊效果
    lg: '16px',
    xl: '24px',
  },
  
  transitions: {
    duration: 200,  // 标准时长 - 符合选型
    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
    easingGlass: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)', // Glassmorphism 专用
  },
  
  layout: 'sidebar', // 左侧边栏布局
  
  density: {
    compact: {
      padding: { sm: '4px 8px', md: '8px 16px', lg: '12px 24px' },
      gap: '8px',
      height: { button: '32px', input: '36px' },
    },
    comfortable: {
      padding: { sm: '8px 16px', md: '16px 24px', lg: '20px 32px' },
      gap: '16px',
      height: { button: '40px', input: '44px' },
    },
  },
  
  // Glassmorphism 专用配置
  glassmorphism: {
    background: 'rgba(255, 255, 255, 0.1)',
    backgroundDark: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderDark: '1px solid rgba(255, 255, 255, 0.1)',
    backdrop: 'blur(12px)',
    shadow: '0 8px 32px rgba(31, 38, 135, 0.37)',
  },
  
  breakpoints: {
    mobile: '0px',      // < 768px
    tablet: '768px',    // 768px - 1024px
    desktop: '1024px',  // > 1024px
  },
};

export type DesignTokens = typeof designTokens;


