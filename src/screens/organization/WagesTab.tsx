import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SegmentedControl } from '../../components/ui';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Spacing } from '../../theme/spacing';
import { Resources, type PermissionActions, type Resource } from '../../lib/api/permission';
import { usePermissionCheck } from '../../store/slices/permissions-slice';
import { FestivalWagesTab } from './FestivalWagesTab';
import { NightShiftWagesTab } from './NightShiftWagesTab';
import { WeekendWagesTab } from './WeekendWagesTab';

type WageKind = 'festival' | 'night-shift' | 'weekend';

// The 3 wage-config resources used to be sibling top-level tabs — now
// grouped under one "Wages" tab, switched locally here instead of through
// OrganizationSettingsTabs, so the outer tab strip only needs to grow when a
// genuinely new settings area is added, not every time a wage type is.
const WAGE_PANELS: { value: WageKind; label: string; resource: Resource; Component: () => React.JSX.Element | null }[] = [
  { value: 'festival', label: 'Festival', resource: Resources.FESTIVAL_WAGE, Component: FestivalWagesTab },
  { value: 'night-shift', label: 'Night Shift', resource: Resources.NIGHTSHIFT_WAGE, Component: NightShiftWagesTab },
  { value: 'weekend', label: 'Weekend', resource: Resources.WEEKEND_WAGE, Component: WeekendWagesTab },
];
// Matches OrganizationSettingsScreen's own tab gating — 'update'
const WAGE_PANEL_ACTION: keyof PermissionActions = 'update';

export function WagesTab() {
  const can = usePermissionCheck();
  const visiblePanels = WAGE_PANELS.filter((panel) => can(panel.resource, WAGE_PANEL_ACTION));

  const [activeKind, setActiveKind] = useState<WageKind>('festival');
  const panel = visiblePanels.find((p) => p.value === activeKind) ?? visiblePanels[0];

  if (!panel) {
    return <Text style={styles.emptyText}>You don't have access to any wage settings.</Text>;
  }

  const { Component } = panel;

  return (
    <View style={styles.container}>
      <SegmentedControl
        options={visiblePanels.map(({ value, label }) => ({ value, label }))}
        value={panel.value}
        onChange={setActiveKind}
      />
      <Component />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.gutter,
  },
  emptyText: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
});
