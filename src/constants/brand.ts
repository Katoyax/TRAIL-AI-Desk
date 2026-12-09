/** Existing TRAIL colors, visually consistent with the supplied USTP assets.
 * These are project UI colors, not a claim about official university hex codes.
 */
export const Brand = {
  navy: '#123553',
  blue: '#1E6484',
  gold: '#E6B95F',
  ink: '#172B3A',
  muted: '#526675',
  canvas: '#F7F8FA',
  surface: '#FFFFFF',
  line: '#DCE4EA',
  inputBorder: '#718193',
  pale: '#EAF2F6',
  goldPale: '#FFF4DB',
  success: '#16734C',
  warning: '#87631B',
  error: '#A72B3A',
  disabled: '#526675',
  onNavy: '#CBD8E4',
  sidebar: '#181A3B',
  sidebarActive: '#24275B',
  sidebarDivider: '#444666',
  accent: '#FF9D00',
  accentLight: '#FFB83F',
  avatar: '#FFF000',
} as const;

export const DeskSpace = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const DeskRadius = { input: 12, button: 12, panel: 16, card: 18, pill: 999 } as const;

// Shares existing feedback colors without introducing a second brand palette.
export const DeskStatus = {
  success: { text: Brand.success, surface: '#E6F6EE' },
  warning: { text: Brand.warning, surface: Brand.goldPale },
  error: { text: Brand.error, surface: '#FFF0F1' },
  neutral: { text: Brand.muted, surface: Brand.pale },
} as const;

export const DeskControl = { minimum: 44, comfortable: 52, borderWidth: 1, pressedOpacity: 0.85, disabledOpacity: 0.6 } as const;
// Shared cards stay flat; raised elevation is opt-in on platforms supporting native elevation.
export const DeskElevation = { flat: 0, raised: 2 } as const;
