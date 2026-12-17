import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { ActionMenu, Button } from '../../../components/ui';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing } from '../../../theme/spacing';
import { Radius } from '../../../theme/radius';
import { scheduleApi, type WorkWeek } from '../../../lib/api/schedule';
import { getApiErrorMessage } from '../../../lib/api/base_api';
import { Resources } from '../../../lib/api/permission';
import { usePermissionCheck } from '../../../store/slices/permissions-slice';
import { formatWeekLabel } from '../schedule-format';
import { BulkScheduleListSection } from './BulkScheduleListSection';

// The "Bulk Schedules" tab's content on Manage Schedules — owns its own
// query, its own create button, and its own list. Mounted only while this
// tab is active, so mounting itself is the fetch trigger for the query
// below (no `enabled` flag needed).
export function BulkSchedulesTab() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const can = usePermissionCheck();

  const {
    data: bulkScheduleData,
    isPending: isBulkSchedulesLoading,
    isError: isBulkSchedulesError,
    error: bulkSchedulesError,
  } = useQuery({ queryKey: ['bulk-schedules'], queryFn: scheduleApi.bulkList });
  const bulkSchedules = bulkScheduleData?.results ?? [];

  // Same cache key BulkScheduleScreen uses for this list, so arriving there
  // right after creating a week almost always hits an already-warm cache.
  const { data: workWeekData, isPending: isWorkWeeksLoading, isError: isWorkWeeksError, error: workWeeksError } =
    useQuery({ queryKey: ['work-weeks', 'upcoming'], queryFn: () => scheduleApi.listWorkWeeks('upcoming') });
  // Weeks that already have a bulk schedule are left out — picking one here
  // would create a second, conflicting roster under the same week number
  // instead of opening the existing one.
  const availableWeeks = (workWeekData?.results ?? []).filter(
    (week) => !bulkSchedules.some((bulkSchedule) => bulkSchedule.week_number === week.week_number),
  );

  const [createError, setCreateError] = useState<string | undefined>();
  // Set once bulkScheduleCreate resolves — opens the "start auto scheduler?"
  // confirmation. Holds the new bulk schedule's own uuid, needed for the
  // startAutoScheduler call, separately from the week (needed for the
  // eventual navigation into the editor either way).
  const [pendingAutoScheduler, setPendingAutoScheduler] = useState<{ week: WorkWeek; bulkScheduleUuid: string } | null>(
    null,
  );
  const [autoSchedulerError, setAutoSchedulerError] = useState<string | undefined>();
  // Set once startAutoScheduler is confirmed as kicked off — the run itself
  // happens server-side and isn't something this screen polls for, so this
  // is just an acknowledgement banner, not a live status.
  const [autoSchedulerStartedWeek, setAutoSchedulerStartedWeek] = useState<WorkWeek | null>(null);

  const createMutation = useMutation({
    mutationFn: (week: WorkWeek) => scheduleApi.bulkScheduleCreate(week.week_number),
    onSuccess: (response, week) => {
      queryClient.invalidateQueries({ queryKey: ['bulk-schedules'] });
      if (response.uuid) {
        setAutoSchedulerError(undefined);
        setPendingAutoScheduler({ week, bulkScheduleUuid: response.uuid });
      }
      // else {
      //   // Shouldn't happen — the week we just created it for should be in
      //   // the response — but still get the admin into the editor either way.
      //   router.push({ pathname: '/bulk-schedule', params: { week_number: week.week_number } });
      // }
    },
    onError: (error) => setCreateError(getApiErrorMessage(error, 'Failed to create schedule.')),
  });

  const autoSchedulerMutation = useMutation({
    mutationFn: (bulkScheduleUuid: string) => scheduleApi.startAutoScheduler(bulkScheduleUuid),
  });

  const goToPendingWeek = () => {
    if (!pendingAutoScheduler) return;
    const { week } = pendingAutoScheduler;
    setPendingAutoScheduler(null);
    router.push({ pathname: '/bulk-schedule', params: { week_number: week.week_number } });
  };

  const handleStartAutoScheduler = () => {
    if (!pendingAutoScheduler) return;
    const { week, bulkScheduleUuid } = pendingAutoScheduler;
    autoSchedulerMutation.mutate(bulkScheduleUuid, {
      onSuccess: () => {
        setPendingAutoScheduler(null);
        setAutoSchedulerStartedWeek(week);
      },
      onError: (error) => setAutoSchedulerError(getApiErrorMessage(error, 'Failed to start auto scheduler.')),
    });
  };

  const canCreate = can(Resources.SCHEDULE, 'add');

  return (
    <>
      <Button
        label="New Schedule"
        icon={<MaterialIcons name="calendar-month" size={20} color={Colors.onPrimary} />}
        onPress={() => router.push('/bulk-schedule')}
        permission={{ resource: Resources.SCHEDULE, action: 'add' }}
      />

      {canCreate ? (
        <ActionMenu
          trigger={
            <View style={[styles.createButton, (isWorkWeeksLoading || createMutation.isPending) && styles.createButtonDisabled]}>
              {createMutation.isPending ? (
                <ActivityIndicator color={Colors.primary} />
              ) : (
                <>
                  <Text style={styles.createButtonLabel}>Create Bulk Schedule</Text>
                  <MaterialIcons name="calendar-today" size={20} color={Colors.primary} />
                </>
              )}
            </View>
          }
          items={availableWeeks.map((week) => ({
            label: formatWeekLabel(week),
            icon: 'calendar-today' as const,
            onPress: () => {
              setCreateError(undefined);
              createMutation.mutate(week);
            },
          }))}
        />
      ) : null}

      {isWorkWeeksError ? (
        <Text style={styles.errorText}>{getApiErrorMessage(workWeeksError, 'Failed to load selectable weeks.')}</Text>
      ) : createError ? (
        <Text style={styles.errorText}>{createError}</Text>
      ) : null}

      {autoSchedulerStartedWeek ? (
        <View style={styles.startedBanner}>
          <MaterialIcons name="check-circle" size={20} color={Colors.onSecondaryContainer} />
          <Text style={styles.startedBannerText}>
            Auto-scheduler has been started for Week {autoSchedulerStartedWeek.week_number}. We'll let you know
            when it finishes.
          </Text>
          <Pressable onPress={() => setAutoSchedulerStartedWeek(null)} hitSlop={8}>
            <MaterialIcons name="close" size={18} color={Colors.onSecondaryContainer} />
          </Pressable>
        </View>
      ) : null}

      {isBulkSchedulesLoading ? (
        <ActivityIndicator color={Colors.primary} style={styles.loading} />
      ) : isBulkSchedulesError ? (
        <Text style={styles.errorText}>{getApiErrorMessage(bulkSchedulesError, 'Failed to load bulk schedules.')}</Text>
      ) : (
        <BulkScheduleListSection
          bulkSchedules={bulkSchedules}
          onSelect={(bulkSchedule) =>
            router.push({ pathname: '/bulk-schedule', params: { week_number: bulkSchedule.week_number } })
          }
        />
      )}

      <Modal visible={!!pendingAutoScheduler} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Start Auto Scheduler?</Text>
            <Text style={styles.sheetMessage}>
              Week {pendingAutoScheduler?.week.week_number} has been created. Do you want to start the auto
              scheduler for it now?
            </Text>
            {autoSchedulerError ? <Text style={styles.errorText}>{autoSchedulerError}</Text> : null}
            <View style={styles.sheetFooter}>
              <Button
                label="Not Now"
                variant="secondary"
                onPress={goToPendingWeek}
                disabled={autoSchedulerMutation.isPending}
                style={styles.sheetButton}
              />
              <Button
                label="Start"
                onPress={handleStartAutoScheduler}
                loading={autoSchedulerMutation.isPending}
                style={styles.sheetButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: Spacing.gutter,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.primary,
    marginTop: Spacing.gutter,
  },
  createButtonDisabled: {
    opacity: 0.7,
  },
  createButtonLabel: {
    ...Typography.titleMd,
    color: Colors.primary,
  },
  loading: {
    marginTop: Spacing.sectionGap,
  },
  errorText: {
    ...Typography.bodyMd,
    color: Colors.error,
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(11,28,48,0.4)',
  },
  sheet: {
    width: '85%',
    maxWidth: 360,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.lg,
    padding: Spacing.cardPadding,
    gap: Spacing.gutter,
  },
  sheetTitle: {
    ...Typography.titleMd,
    color: Colors.onSurface,
  },
  sheetMessage: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: Spacing.gutter,
  },
  sheetButton: {
    flex: 1,
  },
  startedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 2,
    padding: Spacing.cardPadding,
    borderRadius: Radius.lg,
    backgroundColor: Colors.secondaryContainer,
  },
  startedBannerText: {
    ...Typography.bodyMd,
    color: Colors.onSecondaryContainer,
    flex: 1,
  },
});
