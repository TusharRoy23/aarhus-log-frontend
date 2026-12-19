import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { Checkbox, SelectField, type SelectFieldOption } from '../../../components/ui';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing } from '../../../theme/spacing';
import { Radius } from '../../../theme/radius';
import { scheduleApi, type ScheduleTemplateSlot, type ScheduleTimeSlot } from '../../../lib/api/schedule';
import { getApiErrorMessage } from '../../../lib/api/base_api';
import { PaginatedResponse } from '../../../constants/types';

let rowIdCounter = 0;
function createRowId(): string {
  return `row-${Date.now()}-${rowIdCounter++}`;
}

interface DesignationDraftRow {
  rowId: string;
  designationUuid: string;
  count: number;
}

interface SkillDraftRow {
  rowId: string;
  skillUuid: string;
  isRequired: boolean;
}

export interface TimeSlotCardProps {
  templateUuid: string;
  weekday: number;
  slot: ScheduleTimeSlot;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onEdit: () => void;
  designationOptions: SelectFieldOption[];
  skillOptions: SelectFieldOption[];
}

// Matches SelectField's rendered field height (12 vertical padding × 2 +
// bodyMd's 20 line-height + 2 border) so the stepper and delete buttons
// line up with the dropdown beside them.
const FIELD_HEIGHT = 46;

function removeTimeSlotFromSlots(slots: ScheduleTemplateSlot[], weekday: number, slotUuid: string): ScheduleTemplateSlot[] {
  return slots.map((bucket) =>
    bucket.weekday === weekday ? { ...bucket, time_slots: bucket.time_slots.filter((t) => t.uuid !== slotUuid) } : bucket,
  );
}

export function TimeSlotCard({
  templateUuid,
  weekday,
  slot,
  isExpanded,
  onToggleExpand,
  onEdit,
  designationOptions,
  skillOptions,
}: TimeSlotCardProps) {
  const queryClient = useQueryClient();

  const [designationDrafts, setDesignationDrafts] = useState<DesignationDraftRow[]>([]);
  const [skillDrafts, setSkillDrafts] = useState<SkillDraftRow[]>([]);
  const [saveError, setSaveError] = useState<string | undefined>();

  const seedDraftsAndExpand = () => {
    setDesignationDrafts(
      slot.slot_designations.map((d) => ({
        rowId: createRowId(),
        designationUuid: d.designation.uuid,
        count: d.count,
      })),
    );
    setSkillDrafts(
      slot.skills.map((s) => ({
        rowId: createRowId(),
        skillUuid: s.skill.uuid,
        isRequired: s.is_required,
      })),
    );
    setSaveError(undefined);
    onToggleExpand();
  };

  const deleteMutation = useMutation({
    mutationFn: () => scheduleApi.deleteScheduleTemplateSlot(templateUuid, slot.uuid),
    onSuccess: () => {
      queryClient.setQueryData<PaginatedResponse<ScheduleTemplateSlot>>(['schedule-template-slots', templateUuid], (old) =>
        old ? { ...old, results: removeTimeSlotFromSlots(old.results, weekday, slot.uuid) } : old,
      );
    },
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      scheduleApi.saveTemplateSlotRequirements(templateUuid, slot.uuid, {
        designations: designationDrafts
          .filter((row) => row.designationUuid)
          .map((row) => ({ uuid: row.designationUuid, count: row.count })),
        skills: skillDrafts
          .filter((row) => row.skillUuid)
          .map((row) => ({ uuid: row.skillUuid, is_required: row.isRequired })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule-template-slots', templateUuid] });
      onToggleExpand();
    },
    onError: (err) => setSaveError(getApiErrorMessage(err, 'Failed to save changes.')),
  });

  const handleSave = () => {
    if (!designationDrafts.some((row) => row.designationUuid)) {
      setSaveError('Please add at least one work title.');
      return;
    }
    setSaveError(undefined);
    saveMutation.mutate();
  };

  const updateDesignationRow = (rowId: string, patch: Partial<DesignationDraftRow>) => {
    setDesignationDrafts((rows) => rows.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row)));
  };
  const updateSkillRow = (rowId: string, patch: Partial<SkillDraftRow>) => {
    setSkillDrafts((rows) => rows.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row)));
  };

  return (
    <View style={[styles.card, isExpanded && styles.cardExpanded]}>
      <View style={styles.headerRow}>
        <View style={styles.timeRow}>
          <MaterialIcons name="schedule" size={16} color={Colors.onSurfaceVariant} />
          <Text style={styles.timeText}>
            {slot.start_time} - {slot.end_time}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable onPress={onEdit} hitSlop={8}>
            <MaterialIcons name="edit" size={18} color={Colors.onSurfaceVariant} />
          </Pressable>
          <Pressable onPress={() => deleteMutation.mutate()} hitSlop={8} disabled={deleteMutation.isPending}>
            <MaterialIcons name="delete-outline" size={18} color={Colors.error} />
          </Pressable>
        </View>
      </View>

      {/* <View style={styles.workerChipRow}>
        <View style={styles.workerChip}>
          <Text style={styles.workerChipText}>Min {slot.min_workers}</Text>
        </View>
        <View style={styles.workerChip}>
          <Text style={styles.workerChipText}>Max {slot.max_workers}</Text>
        </View>
      </View> */}

      {!isExpanded ? (
        <View style={styles.pillRow}>
          <Pressable style={styles.pill} onPress={seedDraftsAndExpand}>
            <MaterialIcons name="add" size={14} color={Colors.primary} />
            <Text style={styles.pillText}>Add Work Titles ({slot.slot_designations.length})</Text>
          </Pressable>
          <Pressable style={styles.pill} onPress={seedDraftsAndExpand}>
            <MaterialIcons name="add" size={14} color={Colors.primary} />
            <Text style={styles.pillText}>Add Skills ({slot.skills.length})</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.expandedBody}>
          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>WORK TITLES</Text>
          <View style={styles.rowsList}>
            {designationDrafts.map((row) => (
              <View key={row.rowId} style={styles.designationRow}>
                <View style={styles.selectFlex}>
                  <SelectField
                    placeholder="Select work title"
                    value={row.designationUuid}
                    options={designationOptions}
                    onChange={(value) => updateDesignationRow(row.rowId, { designationUuid: value })}
                  />
                </View>
                <View style={styles.stepper}>
                  <Pressable
                    style={styles.stepperButton}
                    onPress={() => updateDesignationRow(row.rowId, { count: Math.max(1, row.count - 1) })}
                  >
                    <MaterialIcons name="remove" size={16} color={Colors.onSurface} />
                  </Pressable>
                  <Text style={styles.stepperValue}>{row.count}</Text>
                  <Pressable
                    style={styles.stepperButton}
                    onPress={() => updateDesignationRow(row.rowId, { count: row.count + 1 })}
                  >
                    <MaterialIcons name="add" size={16} color={Colors.onSurface} />
                  </Pressable>
                </View>
                <Pressable
                  style={styles.rowDeleteButton}
                  onPress={() => setDesignationDrafts((rows) => rows.filter((r) => r.rowId !== row.rowId))}
                  hitSlop={8}
                >
                  <MaterialIcons name="delete-outline" size={18} color={Colors.error} />
                </Pressable>
              </View>
            ))}
          </View>
          <Pressable
            style={styles.addRowButton}
            onPress={() =>
              setDesignationDrafts((rows) => [...rows, { rowId: createRowId(), designationUuid: '', count: 1 }])
            }
          >
            <MaterialIcons name="add" size={16} color={Colors.primary} />
            <Text style={styles.addRowText}>Add Work Title</Text>
          </Pressable>

          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>SKILLS (OPTIONAL)</Text>
          <View style={styles.rowsList}>
            {skillDrafts.map((row) => (
              <View key={row.rowId} style={styles.skillRow}>
                <View style={styles.selectFlex}>
                  <SelectField
                    placeholder="Select skill"
                    value={row.skillUuid}
                    options={skillOptions}
                    onChange={(value) => updateSkillRow(row.rowId, { skillUuid: value })}
                  />
                </View>
                <Pressable
                  style={styles.requiredToggle}
                  onPress={() => updateSkillRow(row.rowId, { isRequired: !row.isRequired })}
                >
                  <Checkbox checked={row.isRequired} onChange={(checked) => updateSkillRow(row.rowId, { isRequired: checked })} />
                  <Text style={styles.requiredLabel}>Required</Text>
                </Pressable>
                <Pressable
                  style={styles.rowDeleteButton}
                  onPress={() => setSkillDrafts((rows) => rows.filter((r) => r.rowId !== row.rowId))}
                  hitSlop={8}
                >
                  <MaterialIcons name="delete-outline" size={18} color={Colors.error} />
                </Pressable>
              </View>
            ))}
          </View>
          <Pressable
            style={styles.addRowButton}
            onPress={() => setSkillDrafts((rows) => [...rows, { rowId: createRowId(), skillUuid: '', isRequired: false }])}
          >
            <MaterialIcons name="add" size={16} color={Colors.primary} />
            <Text style={styles.addRowText}>Add Skill</Text>
          </Pressable>

          {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}

          <View style={styles.footerRow}>
            <Pressable
              style={[styles.smallButton, styles.smallButtonSecondary]}
              onPress={onToggleExpand}
              disabled={saveMutation.isPending}
            >
              <Text style={styles.smallButtonSecondaryText}>Close</Text>
            </Pressable>
            <Pressable
              style={[styles.smallButton, styles.smallButtonPrimary]}
              onPress={handleSave}
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? (
                <ActivityIndicator size="small" color={Colors.onPrimary} />
              ) : (
                <Text style={styles.smallButtonPrimaryText}>Save</Text>
              )}
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surfaceContainerLow,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
    borderRadius: Radius.DEFAULT,
    padding: Spacing.unit * 3,
    gap: Spacing.unit * 3,
  },
  cardExpanded: {
    borderLeftColor: Colors.onSurface,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 2,
  },
  timeText: {
    ...Typography.bodyMd,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.onSurface,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 3,
  },
  workerChipRow: {
    flexDirection: 'row',
    gap: Spacing.unit * 2,
  },
  workerChip: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.unit * 3,
    paddingVertical: Spacing.unit,
  },
  workerChipText: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.unit * 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.unit * 3,
    paddingVertical: Spacing.unit * 2,
  },
  pillText: {
    ...Typography.labelSm,
    color: Colors.primary,
  },
  expandedBody: {
    gap: Spacing.unit * 3,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.outlineVariant,
  },
  sectionLabel: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
  },
  rowsList: {
    gap: Spacing.unit * 3,
  },
  designationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 2,
  },
  selectFlex: {
    flex: 1,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: FIELD_HEIGHT,
    borderWidth: 1,
    borderColor: Colors.outline,
    borderRadius: Radius.DEFAULT,
    paddingHorizontal: Spacing.unit,
  },
  stepperButton: {
    padding: Spacing.unit * 2,
  },
  stepperValue: {
    ...Typography.bodyMd,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.onSurface,
    minWidth: 20,
    textAlign: 'center',
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 2,
  },
  requiredToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 2,
    height: FIELD_HEIGHT,
  },
  rowDeleteButton: {
    width: FIELD_HEIGHT,
    height: FIELD_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requiredLabel: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
  },
  addRowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit,
    alignSelf: 'flex-start',
  },
  addRowText: {
    ...Typography.labelSm,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  errorText: {
    ...Typography.bodyMd,
    color: Colors.error,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.unit * 3,
  },
  smallButton: {
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.unit * 2,
    paddingHorizontal: Spacing.unit * 4,
    borderRadius: Radius.DEFAULT,
  },
  smallButtonSecondary: {
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  smallButtonSecondaryText: {
    ...Typography.labelSm,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  smallButtonPrimary: {
    backgroundColor: Colors.primary,
  },
  smallButtonPrimaryText: {
    ...Typography.labelSm,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.onPrimary,
  },
});
