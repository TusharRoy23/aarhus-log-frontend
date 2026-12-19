import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { AppShell } from '../../../components/layout/AppShell';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing } from '../../../theme/spacing';
import { Radius } from '../../../theme/radius';
import { designationApi } from '../../../lib/api/designation';
import { organizationApi } from '../../../lib/api/organization';
import { scheduleApi, ScheduleTemplateSlot, type ScheduleTimeSlot } from '../../../lib/api/schedule';
import { getApiErrorMessage } from '../../../lib/api/base_api';
import { TimeSlotCard } from './TimeSlotCard';
import { TimeSlotEditModal, type TimeSlotEditTarget } from './TimeSlotEditModal';
import { PaginatedResponse } from '../../../constants/types';

// 0 = Monday .. 6 = Sunday, same convention BulkShiftEntry.dayIndex already
// uses elsewhere in this codebase.
const WEEKDAY_LABELS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function ScheduleTemplateSlotsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const templateUuid = id ?? '';

  const {
    data: slots,
    isPending: isSlotsPending,
    isError: isSlotsError,
    error: slotsError,
  } = useQuery<PaginatedResponse<ScheduleTemplateSlot>>({
    queryKey: ['schedule-template-slots', templateUuid],
    queryFn: () => scheduleApi.getScheduleTemplateSlotList(templateUuid),
    enabled: !!templateUuid,
  });

  const { data: designationData } = useQuery({ queryKey: ['designations'], queryFn: designationApi.list });
  const designationOptions = (designationData?.results ?? [])
    .filter((designation) => designation.is_active)
    .map((designation) => ({ label: designation.name, value: designation.uuid }));

  const { data: skillData } = useQuery({ queryKey: ['skills'], queryFn: organizationApi.skillList });
  const skillOptions = (skillData?.results ?? [])
    .filter((skill) => skill.is_active)
    .map((skill) => ({ label: skill.name, value: skill.uuid }));

  const timeSlotsByWeekday = new Map<number, ScheduleTimeSlot[]>();
  for (const bucket of slots?.results ?? []) timeSlotsByWeekday.set(bucket.weekday, bucket.time_slots);

  const [expandedSlotUuid, setExpandedSlotUuid] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<TimeSlotEditTarget | null>(null);

  return (
    <AppShell hideBottomNav>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <MaterialIcons name="arrow-back" size={24} color={Colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Time Slots</Text>
        <View style={styles.headerSide} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {isSlotsPending ? (
          <ActivityIndicator color={Colors.primary} style={styles.loading} />
        ) : isSlotsError ? (
          <Text style={styles.errorText}>{getApiErrorMessage(slotsError, 'Failed to load time slots.')}</Text>
        ) : (
          WEEKDAY_LABELS.map((label, weekday) => {
            const daySlots = timeSlotsByWeekday.get(weekday) ?? [];
            return (
              <View key={weekday} style={styles.dayCard}>
                <View style={styles.dayHeader}>
                  <View style={styles.dayHeaderLeft}>
                    <Text style={styles.dayLabel}>{label}</Text>
                    {daySlots.length > 0 ? <Text style={styles.dayCount}>({daySlots.length})</Text> : null}
                  </View>
                  <Pressable
                    style={styles.addSlotButton}
                    onPress={() => setEditTarget({ weekday, slot: null })}
                    hitSlop={8}
                  >
                    <MaterialIcons name="add" size={18} color={Colors.primary} />
                    <Text style={styles.addSlotText}>Add Slot</Text>
                  </Pressable>
                </View>

                {daySlots.length === 0 ? (
                  <View style={styles.emptyDay}>
                    <MaterialIcons name="event-busy" size={22} color={Colors.outline} />
                    <Text style={styles.emptyDayText}>No time slots</Text>
                  </View>
                ) : (
                  <View style={styles.slotList}>
                    {daySlots.map((slot) => (
                      <TimeSlotCard
                        key={slot.uuid}
                        templateUuid={templateUuid}
                        weekday={weekday}
                        slot={slot}
                        isExpanded={expandedSlotUuid === slot.uuid}
                        onToggleExpand={() =>
                          setExpandedSlotUuid((current) => (current === slot.uuid ? null : slot.uuid))
                        }
                        onEdit={() => setEditTarget({ weekday, slot })}
                        designationOptions={designationOptions}
                        skillOptions={skillOptions}
                      />
                    ))}
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      <TimeSlotEditModal templateUuid={templateUuid} target={editTarget} onClose={() => setEditTarget(null)} />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutter,
    padding: Spacing.containerPaddingMobile,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceContainerLowest,
  },
  headerTitle: {
    ...Typography.titleMd,
    color: Colors.onSurface,
  },
  headerSide: {
    width: 24,
  },
  scrollContent: {
    padding: Spacing.containerPaddingMobile,
    gap: Spacing.gutter,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: Spacing.sectionGap * 2,
  },
  loading: {
    marginTop: Spacing.sectionGap,
  },
  errorText: {
    ...Typography.bodyMd,
    color: Colors.error,
  },
  dayCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.cardPadding,
    gap: Spacing.unit * 3,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.unit * 2,
  },
  dayLabel: {
    ...Typography.titleMd,
    color: Colors.onSurface,
  },
  dayCount: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
  },
  addSlotButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit,
  },
  addSlotText: {
    ...Typography.labelSm,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  emptyDay: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.unit * 2,
    paddingVertical: Spacing.sectionGap,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.DEFAULT,
  },
  emptyDayText: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
  slotList: {
    gap: Spacing.unit * 3,
  },
});
