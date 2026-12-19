import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { Button, DateTimeField, TextField } from '../../../components/ui';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing } from '../../../theme/spacing';
import { Radius } from '../../../theme/radius';
import {
  scheduleApi,
  type ScheduleTemplateSlot,
  type ScheduleTemplateSlotPayload,
  type ScheduleTimeSlot,
} from '../../../lib/api/schedule';
import { getApiErrorMessage } from '../../../lib/api/base_api';
import { PaginatedResponse } from '../../../constants/types';

// null `slot` means "Add Slot" for this weekday; a real slot means editing
// its own start/end/min/max only — the slot's work titles and skills are
// edited inline on TimeSlotCard instead, not here.
export type TimeSlotEditTarget = { weekday: number; slot: ScheduleTimeSlot | null };

export interface TimeSlotEditModalProps {
  templateUuid: string;
  target: TimeSlotEditTarget | null;
  onClose: () => void;
}

function upsertTimeSlot(slots: ScheduleTemplateSlot[], weekday: number, timeSlot: ScheduleTimeSlot): ScheduleTemplateSlot[] {
  console.log('slots: ', slots);
  const bucket = slots?.find((entry) => entry.weekday === weekday);
  if (!bucket) return [...slots, { weekday, time_slots: [timeSlot] }];
  return slots.map((entry) =>
    entry.weekday === weekday
      ? { ...entry, time_slots: entry.time_slots.map((t) => (t.uuid === timeSlot.uuid ? timeSlot : t)) }
      : entry,
  );
}

export function TimeSlotEditModal({ templateUuid, target, onClose }: TimeSlotEditModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(target?.slot);

  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [minWorkers, setMinWorkers] = useState('');
  const [maxWorkers, setMaxWorkers] = useState('');
  const [error, setError] = useState<string | undefined>();

  // Re-seed whenever a fresh target is opened (target is null while closed).
  useEffect(() => {
    if (!target) return;
    setStart(target.slot?.start_time ?? '');
    setEnd(target.slot?.end_time ?? '');
    setMinWorkers(target.slot ? String(target.slot.min_workers) : '1');
    setMaxWorkers(target.slot ? String(target.slot.max_workers) : '1');
    setError(undefined);
  }, [target]);

  // Only used for a brand new slot — the backend assigns the real uuid, so
  // this placeholder is never read back.
  const createMutation = useMutation({
    mutationFn: (payload: ScheduleTemplateSlotPayload) => scheduleApi.createScheduleTemplateSlot(templateUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule-template-slots', templateUuid] });
      onClose();
    },
    onError: (err) => setError(getApiErrorMessage(err, 'Failed to add time slot.')),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: ScheduleTemplateSlotPayload) =>
      scheduleApi.updateScheduleTemplateSlot(templateUuid, target!.slot!.uuid, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData<PaginatedResponse<ScheduleTemplateSlot>>(['schedule-template-slots', templateUuid], (old) =>
        old ? { ...old, results: upsertTimeSlot(old.results, target!.weekday, updated) } : old,
      );
      onClose();
    },
    onError: (err) => setError(getApiErrorMessage(err, 'Failed to save time slot.')),
  });

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleSave = () => {
    if (!target) return;
    if (!start || !end) {
      setError('Please set both a start and end time.');
      return;
    }
    const min = parseInt(minWorkers, 10);
    const max = parseInt(maxWorkers, 10);
    if (!min || min < 1) {
      setError('Please enter a valid min workers.');
      return;
    }
    if (!max || max < min) {
      setError('Max workers must be at least min workers.');
      return;
    }
    setError(undefined);

    if (target.slot) {
      updateMutation.mutate({
        weekday: target.weekday,
        start_time: start,
        end_time: end,
        min_workers: min,
        max_workers: max,
      });
    } else {
      createMutation.mutate({
        weekday: target.weekday,
        start_time: start,
        end_time: end,
        min_workers: min,
        max_workers: max,
      });
    }
  };

  return (
    <Modal visible={!!target} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{isEditing ? 'Edit Time Slot' : 'Add Time Slot'}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <MaterialIcons name="close" size={20} color={Colors.onSurfaceVariant} />
            </Pressable>
          </View>

          <View style={styles.divider} />

          <View style={styles.fieldRow}>
            <View style={styles.fieldHalf}>
              <DateTimeField label="Start Time" mode="time" value={start} onChange={setStart} />
            </View>
            <View style={styles.fieldHalf}>
              <DateTimeField label="End Time" mode="time" value={end} onChange={setEnd} />
            </View>
          </View>

          <View style={styles.fieldRow}>
            <View style={styles.fieldHalf}>
              <TextField
                label="Min Workers"
                value={minWorkers}
                onChangeText={(value) => setMinWorkers(value.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.fieldHalf}>
              <TextField
                label="Max Workers"
                value={maxWorkers}
                onChangeText={(value) => setMaxWorkers(value.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
              />
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.sheetFooter}>
            <Button label="Cancel" variant="secondary" onPress={onClose} style={styles.sheetButton} disabled={isSaving} />
            <Button
              label="Save Slot"
              icon={<MaterialIcons name="check" size={16} color={Colors.onPrimary} />}
              onPress={handleSave}
              loading={isSaving}
              style={styles.sheetButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(11,28,48,0.4)',
  },
  sheet: {
    width: '90%',
    maxWidth: 420,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.lg,
    padding: Spacing.cardPadding,
    gap: Spacing.gutter,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    ...Typography.titleMd,
    color: Colors.onSurface,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.outlineVariant,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: Spacing.gutter,
  },
  fieldHalf: {
    flex: 1,
  },
  errorText: {
    ...Typography.bodyMd,
    color: Colors.error,
  },
  sheetFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.unit * 3,
  },
  sheetButton: {
    minWidth: 120,
  },
});
