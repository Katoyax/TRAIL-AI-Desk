import { Typography } from '../constants/typography';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppText as Text } from './app-text';

import { Brand, DeskControl, DeskRadius, DeskSpace, DeskStatus } from '../constants/brand';
import { DeskIcon, type DeskIconName } from './desk-icon';
import { ActionButton, StatusBadge } from './ui-controls';

type DashboardHeaderProps = {
  workspace: string;
  name: string;
  email: string;
  onLogout: () => void;
};

type MetricCardProps = {
  label: string;
  value: number | null;
  description: string;
  loading: boolean;
  compact?: boolean;
  icon?: DeskIconName;
  style?: StyleProp<ViewStyle>;
};

// Preserves each dark rail's layout while sharing planned/selected navigation behavior.
export function DashboardNavItem({ icon, label, onPress, selected = false, planned = false, style, selectedStyle }: {
  icon: DeskIconName; label: string; onPress?: () => void; selected?: boolean; planned?: boolean;
  style?: StyleProp<ViewStyle>; selectedStyle?: StyleProp<ViewStyle>;
}) {
  const disabled = planned || selected || !onPress;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected, disabled }} disabled={disabled}
    onPress={() => { if (!disabled) onPress?.(); }}
    style={({ pressed }) => [styles.navigationItem, style, selected && selectedStyle, planned && styles.navigationPlanned, pressed && !disabled && styles.navigationPressed]}>
    <DeskIcon name={icon} color={Brand.onNavy} size={18} />
    <Text style={styles.navigationLabel}>{label}</Text>
    {planned ? <Text style={styles.navigationPlannedLabel}>PLANNED</Text> : null}
  </Pressable>;
}

type DashboardCardProps = {
  icon: DeskIconName;
  title: string;
  description: string;
  actionLabel?: string;
  onPress?: () => void;
  planned?: boolean;
  children?: ReactNode;
};

// Displays a consistent authenticated workspace header and account summary.
export function DashboardHeader({ workspace, name, email, onLogout }: DashboardHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerBrand}>
        <Text style={styles.brand}>TRAIL AI Desk</Text>
        <Text style={styles.workspace}>{workspace}</Text>
      </View>
      <View style={styles.accountArea}>
        <View style={styles.accountCopy}>
          <Text numberOfLines={1} style={styles.accountName}>{name}</Text>
          <Text numberOfLines={1} style={styles.accountEmail}>{email}</Text>
        </View>
        <ActionButton
          label="Sign out"
          accessibilityLabel="Sign out of TRAIL AI Desk"
          onPress={onLogout}
          variant="inverse"
          icon={<DeskIcon name="logout" color={Brand.surface} size={18} />}
        />
      </View>
    </View>
  );
}

// Shows one real dashboard count without treating a failed request as zero.
export function MetricCard({ label, value, description, loading, compact = false, icon, style }: MetricCardProps) {
  return (
    <View style={[styles.metricCard, compact && styles.metricCompact, style]}>
      <View style={styles.metricHeading}>
        <Text style={[styles.metricLabel, styles.metricHeadingLabel]}>{label}</Text>
        {icon && <View style={styles.metricIcon}><DeskIcon name={icon} color={Brand.blue} size={21} /></View>}
      </View>
      <View style={styles.metricValueArea}>
        {loading ? (
          <ActivityIndicator accessibilityLabel={`Loading ${label}`} color={Brand.blue} />
        ) : (
          <Text style={styles.metricValue}>{value ?? '—'}</Text>
        )}
      </View>
      <Text style={styles.metricDescription}>{description}</Text>
    </View>
  );
}

// Presents a working dashboard destination or a clearly unavailable planned module.
export function DashboardCard({ icon, title, description, actionLabel, onPress, planned = false, children }: DashboardCardProps) {
  return (
    <View style={[styles.card, planned && styles.plannedCard]}>
      <View style={styles.cardHeading}>
        <View style={[styles.iconBadge, planned && styles.plannedIconBadge]}>
          <DeskIcon name={icon} color={planned ? Brand.muted : Brand.blue} size={22} />
        </View>
        <View style={styles.cardTitleArea}>
          <Text style={styles.cardTitle}>{title}</Text>
          {planned && <StatusBadge label="PLANNED" />}
        </View>
      </View>
      <Text style={styles.cardDescription}>{description}</Text>
      {children}
      {actionLabel && (
        <ActionButton
          label={actionLabel}
          disabled={planned}
          onPress={onPress}
          style={styles.cardButtonSpacing}
          trailingIcon={!planned ? <DeskIcon name="arrow" color={Brand.surface} size={17} /> : undefined}
        />
      )}
    </View>
  );
}

// Displays a recoverable dashboard API error with an accessible retry action.
export function DashboardError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorCard}>
      <View style={styles.errorCopy}>
        <Text style={styles.errorTitle}>Some dashboard data is unavailable</Text>
        <Text style={styles.errorMessage}>{message}</Text>
      </View>
      <ActionButton label="Try again" accessibilityLabel="Retry loading dashboard data" onPress={onRetry} variant="danger" />
    </View>
  );
}

const styles = StyleSheet.create({
  navigationItem: { minHeight: 48, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: DeskSpace.sm, padding: DeskSpace.sm },
  navigationLabel: { color: Brand.surface, flexShrink: 1, ...Typography.navigation },
  navigationPlannedLabel: { color: Brand.onNavy, ...Typography.caption },
  navigationPlanned: { opacity: DeskControl.disabledOpacity }, navigationPressed: { backgroundColor: '#24336B' },
  metricCompact: { minHeight: 126, flexBasis: 185, padding: DeskSpace.md },
  header: { minHeight: 82, paddingHorizontal: 28, paddingVertical: 16, backgroundColor: Brand.navy, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  headerBrand: { flexShrink: 1 },
  brand: { color: Brand.surface, fontSize: 20, fontWeight: '800' },
  workspace: { color: Brand.onNavy, fontSize: 12, marginTop: 4 },
  accountArea: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, maxWidth: '100%' },
  accountCopy: { alignItems: 'flex-end', flexShrink: 1 },
  accountName: { color: Brand.surface, fontSize: 13, fontWeight: '700', maxWidth: 220 },
  accountEmail: { color: Brand.onNavy, fontSize: 11, marginTop: 2, maxWidth: 220 },
  metricCard: { flexGrow: 1, flexBasis: 220, minWidth: 0, minHeight: 176, backgroundColor: Brand.surface, borderColor: Brand.line, borderWidth: DeskControl.borderWidth, borderRadius: DeskRadius.panel, padding: 20 },
  metricLabel: { color: Brand.muted, ...Typography.label },
  metricHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  metricHeadingLabel: { flex: 1 },
  metricIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: Brand.pale, alignItems: 'center', justifyContent: 'center' },
  metricValueArea: { minHeight: 56, justifyContent: 'center', alignItems: 'flex-start' },
  metricValue: { color: Brand.navy, ...Typography.pageTitle },
  metricDescription: { color: Brand.muted, ...Typography.caption },
  card: { flexGrow: 1, flexBasis: 310, minWidth: 0, backgroundColor: Brand.surface, borderWidth: DeskControl.borderWidth, borderColor: Brand.line, borderRadius: DeskRadius.panel, padding: DeskSpace.lg },
  plannedCard: { backgroundColor: DeskStatus.neutral.surface },
  cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  iconBadge: { width: 42, height: 42, borderRadius: 12, backgroundColor: Brand.pale, alignItems: 'center', justifyContent: 'center' },
  plannedIconBadge: { backgroundColor: Brand.line },
  cardTitleArea: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  cardTitle: { color: Brand.navy, flexShrink: 1, ...Typography.cardHeading },
  cardDescription: { color: Brand.muted, ...Typography.body, flexGrow: 1 },
  cardButtonSpacing: { alignSelf: 'flex-start', marginTop: DeskSpace.md },
  errorCard: { marginTop: DeskSpace.md, backgroundColor: DeskStatus.error.surface, borderColor: DeskStatus.error.text, borderWidth: DeskControl.borderWidth, borderRadius: DeskRadius.input, padding: DeskSpace.md, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: DeskSpace.sm },
  errorCopy: { flexGrow: 1, flexShrink: 1, flexBasis: 220, minWidth: 0 },
  errorTitle: { color: Brand.error, ...Typography.label },
  errorMessage: { color: Brand.error, ...Typography.body, marginTop: DeskSpace.xs },
});
