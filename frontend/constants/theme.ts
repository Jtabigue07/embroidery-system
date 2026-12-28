export const theme = {
  colors: {
    // Brand — updated to match reference (was #E91E63)
    primary: '#FF4D8D',
    primaryPressed: '#E6397A',
    primarySoft: '#FFE4EE',
    background: '#FFF5F8',
    onPrimary: '#FFFFFF',
    brandError: '#D45656',

    // Surfaces
    canvas: '#FFFFFF',
    canvasDark: '#1A1A1A',
    surface: '#FFF0F5',
    surfaceSoft: '#FFF5F8',
    pillInactive: '#F5F5F5',
    searchBg: '#F7F7F9',

    // Lines
    hairline: '#F8BBD0',
    hairlineSoft: '#FFE4EE',
    hairlineDark: '#4A2635',

    // Text
    ink: '#1A1A1A',
    charcoal: '#333333',
    slate: '#555555',
    steel: '#757575',
    stone: '#888888',
    muted: '#9E9E9E',
    onDark: '#FFFFFF',
    onDarkMuted: '#E8DCE1',
  },

  fonts: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semiBold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
    extraBold: 'Inter_800ExtraBold',
    mono: 'GeistMono_400Regular',
  },

  fontSizes: {
    hero: 72,
    display: 56,
    heading1: 48,
    heading2: 36,
    heading3: 28,
    heading4: 22,
    heading5: 18,
    subtitle: 18,
    body: 16,
    bodySmall: 14,
    caption: 13,
    micro: 12,
    microUppercase: 11,
    button: 14,
    code: 14,
    codeSmall: 13,
  },

  lineHeights: {
    hero: 1.05,
    display: 1.1,
    heading1: 1.1,
    heading2: 1.2,
    body: 1.5,
    heading3: 1.25,
    heading4: 1.3,
    heading5: 1.4,
    subtitle: 1.5,
    bodySmall: 1.5,
    caption: 1.4,
    micro: 1.4,
    button: 1.3,
    code: 1.5,
  },

  fontWeights: {
    regular: 400,
    medium: 500,
    semiBold: 600,
    bold: 700,
    extraBold: 800,
  },

  letterSpacing: {
    hero: -2,
    display: -1.5,
    heading1: -1,
    heading2: -0.5,
    microUppercase: 0.5,
  },

  radius: {
    xs: 4,
    sm: 6,
    md: 8,
    lg: 12,
    xl: 16,
    xxl: 24,
    full: 9999,
  },

  spacing: {
    xxs: 4,
    xs: 8,
    sm: 12,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
    xxxl: 40,
    sectionSm: 48,
    section: 64,
    sectionLg: 96,
    hero: 120,
  },

  // NEW — soft pink-tinted shadows used by cards & floating tab bar
  shadows: {
    card: {
      shadowColor: '#FF4D8D',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 3,
    },
    floating: {
      shadowColor: '#FF4D8D',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.18,
      shadowRadius: 20,
      elevation: 12,
    },
    fab: {
      shadowColor: '#FF4D8D',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.35,
      shadowRadius: 14,
      elevation: 10,
    },
  },

    // ---- Auth flow palette (Landing / Login only) ----
  auth: {
    gradientBg: ['#E9D5FF', '#FBCFE8', '#FED7AA'] as const, // lavender → pink → peach
    gradientButton: ['#F5A3B8', '#B79CE8'] as const,        // pink → lavender
    card: '#FFFFFF',
    heading: '#1A1A1A',
    subtitle: '#888888',
    inputBg: '#F8F5FB',
    inputBorder: '#EDE4F5',
    placeholder: '#B0A8BD',
    backText: '#555555',
    link: '#8E6FD8',
  },

  gradients: {
    page: ['#FFF5F8', '#FFFFFF'] as const,
    hero: ['rgba(0,0,0,0)', 'rgba(0,0,0,0.72)'] as const,
  },
} as const;