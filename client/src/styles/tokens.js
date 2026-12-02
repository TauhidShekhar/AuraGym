export const colors = {
  background: {
    primary: '#101010',
    secondary: '#1B1B1B',
    card: '#181818',
    elevated: '#1F1F1F',
    overlay: '#252525',
    lowest: '#0D0D0D',
  },
  accent: {
    primary: '#E53935',
    hover: '#FF4545',
    glow: 'rgba(229, 57, 53, 0.12)',
    borderGlow: 'rgba(229, 57, 53, 0.4)',
  },
  text: {
    primary: '#FFFFFF',
    secondary: '#B3B3B3',
    muted: '#777777',
  },
  border: {
    subtle: '#303030',
    divider: '#252525',
    focus: '#E53935',
  },
  status: {
    success: '#22C55E',
    warning: '#F59E0B',
    error: '#EF4444',
  },
};

export const typography = {
  fonts: {
    heading: 'Manrope, sans-serif',
    body: 'Inter, sans-serif',
  },
  weights: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
  scale: {
    display: { fontSize: '56px', lineHeight: '64px', letterSpacing: '-0.03em', weight: 800 },
    displayMobile: { fontSize: '36px', lineHeight: '42px', letterSpacing: '-0.025em', weight: 800 },
    headlineLg: { fontSize: '36px', lineHeight: '44px', letterSpacing: '-0.02em', weight: 700 },
    headlineLgMobile: { fontSize: '26px', lineHeight: '32px', letterSpacing: '-0.015em', weight: 700 },
    headlineMd: { fontSize: '24px', lineHeight: '30px', letterSpacing: '-0.015em', weight: 700 },
    headlineSm: { fontSize: '20px', lineHeight: '26px', letterSpacing: '-0.01em', weight: 600 },
    titleLg: { fontSize: '18px', lineHeight: '24px', letterSpacing: '-0.005em', weight: 600 },
    titleMd: { fontSize: '16px', lineHeight: '22px', letterSpacing: '0em', weight: 600 },
    bodyLg: { fontSize: '16px', lineHeight: '24px', letterSpacing: '0em', weight: 400 },
    bodyMd: { fontSize: '14px', lineHeight: '20px', letterSpacing: '0em', weight: 400 },
    labelMd: { fontSize: '13px', lineHeight: '16px', letterSpacing: '0.04em', weight: 600 },
    labelSm: { fontSize: '11px', lineHeight: '14px', letterSpacing: '0.08em', weight: 700 },
    caption: { fontSize: '12px', lineHeight: '16px', letterSpacing: '0.01em', weight: 400 },
  },
};

export const spacing = {
  xs: '0.25rem',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2.5rem',
  section: '5rem',
};

export const radii = {
  sm: '0.125rem',
  control: '0.25rem',
  card: '0.5rem',
  modal: '0.75rem',
  pill: '9999px',
};

export const shadows = {
  card: 'none',
  elevated: '0 8px 32px rgba(0, 0, 0, 0.6)',
  crimsonGlow: '0 0 24px rgba(229, 57, 53, 0.25)',
  buttonGlow: '0 0 16px rgba(229, 57, 53, 0.35)',
};

export const layout = {
  containerMaxWidth: '1440px',
  sidebarWidth: '256px',
  headerHeight: '80px',
  breakpoints: {
    xs: '320px',
    sm: '375px',
    mobileLg: '430px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1440px',
  },
  transitions: {
    fast: '150ms',
    base: '200ms',
    slow: '300ms',
  },
};

export const designTokens = {
  colors,
  typography,
  spacing,
  radii,
  shadows,
  layout,
};

export default designTokens;
