import { useId, type ReactNode, type Ref } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { Brand, DeskControl, DeskRadius, DeskSpace, DeskStatus } from '../constants/brand';
import { Typography } from '../constants/typography';
import { AppText } from './app-text';

type ActionButtonProps = {
  label: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'inverse';
  comfortable?: boolean;
  icon?: ReactNode;
  trailingIcon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

// Provides one wrapping, accessible action control with consistent interaction states.
export function ActionButton({ label, accessibilityLabel, onPress, loading = false, disabled = false, variant = 'primary', comfortable = false, icon, trailingIcon, style }: ActionButtonProps) {
  const unavailable = disabled || loading || !onPress;
  const foreground = variant === 'primary' || variant === 'inverse' ? Brand.surface : variant === 'danger' ? Brand.error : Brand.blue;
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel || label}
    accessibilityState={{ disabled: unavailable, busy: loading }}
    disabled={unavailable}
    onPress={() => { if (!unavailable) onPress?.(); }}
    style={({ pressed }) => [controlStyles.button, styles[variant], comfortable && styles.comfortable, style, unavailable && styles.disabled, pressed && !unavailable && styles.pressed]}
  >
    {loading ? <ActivityIndicator color={foreground} accessibilityLabel={`${label} in progress`} /> : icon}
    <AppText style={[styles.buttonText, { color: foreground }]}>{label}</AppText>
    {trailingIcon}
  </Pressable>;
}

type FormFieldProps = TextInputProps & {
  label: string;
  hint?: string;
  error?: string;
  inputRef?: Ref<TextInput>;
};

// Keeps visible labels, accessible input names and optional feedback together.
export function FormField({ label, hint, error, inputRef, style, accessibilityLabel, accessibilityHint, ...props }: FormFieldProps) {
  const generatedId = useId();
  const labelId = `${generatedId}-label`;
  return <View style={styles.field}>
    <AppText nativeID={labelId} style={controlStyles.label}>{label}</AppText>
    <TextInput
      {...props}
      ref={inputRef}
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={accessibilityHint || error || hint}
      aria-labelledby={accessibilityLabel ? undefined : labelId}
      aria-invalid={Boolean(error)}
      style={[controlStyles.input, props.editable === false && styles.readOnly, error && styles.invalid, style]}
    />
    {hint ? <AppText style={styles.hint}>{hint}</AppText> : null}
    {error ? <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{error}</AppText> : null}
  </View>;
}

// Shows explicit status text so color is never the only status indicator.
export function StatusBadge({ label, tone = 'neutral' }: { label: string; tone?: keyof typeof DeskStatus }) {
  return <View style={[styles.badge, { backgroundColor: DeskStatus[tone].surface }]}>
    <AppText style={[styles.badgeText, { color: DeskStatus[tone].text }]}>{label}</AppText>
  </View>;
}

// Exposes low-level styles for existing forms that cannot yet adopt the field wrapper.
export const controlStyles = StyleSheet.create({
  button: { minHeight: DeskControl.minimum, minWidth: DeskControl.minimum, maxWidth: '100%', borderWidth: DeskControl.borderWidth, borderRadius: DeskRadius.button, paddingHorizontal: DeskSpace.md, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: DeskSpace.sm },
  label: { color: Brand.ink, marginBottom: DeskSpace.sm, ...Typography.label },
  input: { minWidth: 0, width: '100%', minHeight: DeskControl.comfortable, borderWidth: DeskControl.borderWidth, borderColor: Brand.inputBorder, borderRadius: DeskRadius.input, paddingHorizontal: DeskSpace.md, paddingVertical: 12, color: Brand.ink, backgroundColor: Brand.surface, fontFamily: Typography.family, ...Typography.body },
});

const styles = StyleSheet.create({
  primary: { backgroundColor: Brand.navy, borderColor: Brand.navy },
  secondary: { backgroundColor: Brand.surface, borderColor: Brand.blue },
  danger: { backgroundColor: Brand.surface, borderColor: Brand.error },
  inverse: { backgroundColor: 'transparent', borderColor: Brand.onNavy },
  comfortable: { minHeight: DeskControl.comfortable },
  disabled: { opacity: DeskControl.disabledOpacity },
  pressed: { opacity: DeskControl.pressedOpacity },
  buttonText: { flexShrink: 1, textAlign: 'center', ...Typography.button },
  field: { minWidth: 0, maxWidth: '100%', marginBottom: DeskSpace.sm },
  hint: { color: Brand.muted, marginTop: DeskSpace.xs, ...Typography.caption },
  error: { color: Brand.error, marginTop: DeskSpace.xs, ...Typography.label },
  invalid: { borderColor: Brand.error },
  readOnly: { backgroundColor: Brand.canvas },
  badge: { maxWidth: '100%', alignSelf: 'flex-start', borderRadius: DeskRadius.pill, paddingHorizontal: DeskSpace.sm, paddingVertical: DeskSpace.xs },
  badgeText: { flexShrink: 1, ...Typography.caption },
});
