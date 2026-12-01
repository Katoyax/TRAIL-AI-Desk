import { Platform } from 'react-native';

// Keeps application text on a consistent platform system font without new assets.
export const Typography = {
  family: Platform.select({ web: 'system-ui', default: undefined }),
  weight: { regular: '400', medium: '500', semibold: '600', bold: '700' },
  pageTitle: { fontSize: 28, lineHeight: 36, fontWeight: '700' },
  sectionHeading: { fontSize: 22, lineHeight: 30, fontWeight: '600' },
  cardHeading: { fontSize: 18, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  button: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  navigation: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 18, fontWeight: '400' },
} as const;
