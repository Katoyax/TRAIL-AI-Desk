import { Text as NativeText, type TextProps } from 'react-native';

import { Typography } from '../constants/typography';

// Applies the shared system font while preserving each screen's text semantics.
export function AppText({ style, ...props }: TextProps) {
  return <NativeText {...props} style={[{ fontFamily: Typography.family }, style]} />;
}
