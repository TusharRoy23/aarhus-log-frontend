import { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Button, SelectField } from '../../../components/ui';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing } from '../../../theme/spacing';
import { Radius } from '../../../theme/radius';
import { scheduleApi } from '../../../lib/api/schedule';

export interface AutoSchedulerModalProps {
  visible: boolean;
  weekNumber?: number;
  /** Overrides the default "pick a template for Week N" copy — e.g. BulkSchedulesTab
   * frames this right after creating the week, not just as a bare prompt. */
  message?: string;
  onCancel: () => void;
  onConfirm: (templateUuid: string) => void;
  isSubmitting?: boolean;
  error?: string;
  cancelLabel?: string;
}

// Shared "pick a template, then auto-generate" confirmation — opened both
// right after creating a bulk schedule (BulkSchedulesTab) and from an
// already-open, still-empty week (BulkScheduleScreen). Owns the schedule
// template list/selection only; the caller owns the actual
// startAutoScheduler call and its own success/error handling.
export function AutoSchedulerModal({
  visible,
  weekNumber,
  message,
  onCancel,
  onConfirm,
  isSubmitting = false,
  error,
  cancelLabel = 'Cancel',
}: AutoSchedulerModalProps) {
  const { data: scheduleTemplateData, isPending: isScheduleTemplatesLoading } = useQuery({
    queryKey: ['schedule-templates'],
    queryFn: scheduleApi.getScheduleTemplates,
  });
  const templateOptions = (scheduleTemplateData?.results ?? [])
    .filter((template) => template.is_active)
    .map((template) => ({ label: `${template.name} — ${template.branch.name}`, value: template.uuid }));

  const [selectedTemplateUuid, setSelectedTemplateUuid] = useState('');

  // Clears any previously selected template each time this reopens — one
  // instance is reused across every week/bulk schedule it's opened for.
  useEffect(() => {
    if (visible) setSelectedTemplateUuid('');
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Start Auto Scheduler?</Text>
          <Text style={styles.sheetMessage}>
            {message ?? `Choose a schedule template to auto-generate shifts for Week ${weekNumber}.`}
          </Text>
          <SelectField
            label="Schedule Template"
            placeholder={templateOptions.length === 0 ? 'No schedule templates available' : 'Select a template'}
            value={selectedTemplateUuid}
            options={templateOptions}
            onChange={setSelectedTemplateUuid}
            loading={isScheduleTemplatesLoading}
          />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <View style={styles.sheetFooter}>
            <Button
              label={cancelLabel}
              variant="secondary"
              onPress={onCancel}
              disabled={isSubmitting}
              style={styles.sheetButton}
            />
            <Button
              label="Start"
              onPress={() => onConfirm(selectedTemplateUuid)}
              loading={isSubmitting}
              disabled={!selectedTemplateUuid}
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
  errorText: {
    ...Typography.bodyMd,
    color: Colors.error,
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: Spacing.gutter,
  },
  sheetButton: {
    flex: 1,
  },
});
