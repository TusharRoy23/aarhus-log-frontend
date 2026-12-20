import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppShell } from '../../components/layout/AppShell';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Spacing } from '../../theme/spacing';
import { OrganizationSettingsTabs, type OrganizationSettingsTabKey } from './OrganizationSettingsTabs';
import { GeneralSettingsTab } from './GeneralSettingsTab';
import { WagesTab } from './WagesTab';
import { RulesTab } from './RulesTab';
import { AbsenceConfigTab } from './AbsenceConfigTab';
import { ScheduleTemplatesTab } from './schedule-template';
import { SkillsTab } from './skill';
import { Resources, type PermissionActions, type Resource } from '../../lib/api/permission';
import { usePermissionCheck } from '../../store/slices/permissions-slice';

type TAB_CONTENT_PROPS = {
  title: string,
  subtitle: string,
  Component: () => React.JSX.Element | null,
}

const TAB_CONTENT: Record<OrganizationSettingsTabKey, TAB_CONTENT_PROPS> = {
  general: {
    title: "General Settings",
    subtitle: "Manage your organization's contact info and weekly schedule.",
    Component: GeneralSettingsTab,
  },
  wages: {
    title: "Wages",
    subtitle: 'Configure extra pay for festival, night shift, and weekend hours.',
    Component: WagesTab,
  },
  rules: {
    title: "Rules",
    subtitle: 'Set up and enable the rules your organization enforces.',
    Component: RulesTab,
  },
  'absence-config': {
    title: "Absence Config",
    subtitle: 'Manage the absence types employees can request.',
    Component: AbsenceConfigTab,
  },
  'schedule-templates': {
    title: "Schedule Templates",
    subtitle: 'Manage the schedule templates your organization can use.',
    Component: ScheduleTemplatesTab,
  },
  skills: {
    title: "Skills",
    subtitle: 'Manage the skills your organization can assign to employees.',
    Component: SkillsTab,
  },
};

const TAB_KEYS = Object.keys(TAB_CONTENT) as OrganizationSettingsTabKey[];

// Which permission(s) gate each tab — 'rules' has no dedicated resource of
// its own (it lives under the same /organization/ namespace as General
// Settings), so it's gated the same way. 'wages' covers all three
// wage-config resources since WagesTab itself picks between them.
const TAB_PERMISSIONS: Record<OrganizationSettingsTabKey, [Resource, keyof PermissionActions][]> = {
  general: [[Resources.ORGANIZATION, 'update']],
  wages: [
    [Resources.FESTIVAL_WAGE, 'update'],
    [Resources.NIGHTSHIFT_WAGE, 'update'],
    [Resources.WEEKEND_WAGE, 'update'],
  ],
  rules: [[Resources.ORGANIZATION, 'update']],
  'absence-config': [[Resources.ABSENCE_TYPE, 'update']],
  'schedule-templates': [[Resources.SCHEDULE_TEMPLATE, 'update']],
  skills: [[Resources.SKILL, 'update']],
};

export function OrganizationSettingsScreen() {
  const can = usePermissionCheck();
  const visibleTabKeys = TAB_KEYS.filter((key) =>
    TAB_PERMISSIONS[key].some(([resource, action]) => can(resource, action)),
  );

  const [activeTab, setActiveTab] = useState<OrganizationSettingsTabKey>('general');
  // Falls back to the first tab the user can actually see — covers both the
  // 'general' default when it's not permitted, and a tab that was visible
  // when selected but no longer is (e.g. permissions changed underneath).
  const effectiveTab = visibleTabKeys.includes(activeTab) ? activeTab : visibleTabKeys[0];

  if (effectiveTab) {
    const { title, subtitle, Component } = TAB_CONTENT[effectiveTab];
    return (
      <AppShell>
        <OrganizationSettingsTabs activeKey={effectiveTab} onSelect={setActiveTab} visibleKeys={visibleTabKeys} />
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>

          <Component />
        </ScrollView>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <View style={styles.header}>
        <Text style={styles.title}>Organization Settings</Text>
        <Text style={styles.subtitle}>You don't have access to any organization settings.</Text>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: Spacing.containerPaddingMobile,
    gap: Spacing.gutter,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    gap: Spacing.unit,
    marginBottom: Spacing.unit,
  },
  title: {
    ...Typography.headlineLgMobile,
    color: Colors.onSurface,
  },
  subtitle: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
});
