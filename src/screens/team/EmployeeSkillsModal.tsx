import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, SelectField } from '../../components/ui';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Spacing } from '../../theme/spacing';
import { Radius } from '../../theme/radius';
import { employeeApi, type Employee } from '../../lib/api/employee';
import { organizationApi } from '../../lib/api/organization';
import { getApiErrorMessage } from '../../lib/api/base_api';

export interface EmployeeSkillsModalProps {
  /** The modal is visible whenever this is non-null; pass null to close it. */
  employee: Employee | null;
  onClose: () => void;
}

// Opened from EmployeeCard's "Skills" action — shows which of the
// organization's skills this employee has, with a picker to assign another
// one. A skill assignment here is just a flag (has it or doesn't), so
// there's no edit step, only add/remove, unlike EmployeeWagesModal's history.
export function EmployeeSkillsModal({ employee, onClose }: EmployeeSkillsModalProps) {
  const queryClient = useQueryClient();
  const employeeUuid = employee?.uuid;

  const {
    data: employeeSkillsData,
    isPending: isEmployeeSkillsPending,
    isError: isEmployeeSkillsError,
    error: employeeSkillsError,
  } = useQuery({
    queryKey: ['employee-skills', employeeUuid],
    queryFn: () => employeeApi.getSkillsForEmployee(employeeUuid as string),
    enabled: Boolean(employeeUuid),
  });
  const assignedSkills = employeeSkillsData?.results ?? [];

  const { data: allSkillsData, isPending: isAllSkillsPending } = useQuery({
    queryKey: ['skills'],
    queryFn: organizationApi.skillList,
  });
  const assignableOptions = (allSkillsData?.results ?? [])
    .filter((skill) => skill.is_active && !assignedSkills.some((assigned) => assigned.uuid === skill.uuid))
    .map((skill) => ({ label: skill.name, value: skill.uuid }));

  const [selectedSkillUuid, setSelectedSkillUuid] = useState('');

  const addMutation = useMutation({
    mutationFn: (skillUuid: string) => employeeApi.saveSkillsForEmployee(employeeUuid as string, { skill_uuid: skillUuid }, ''),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-skills', employeeUuid] });
      setSelectedSkillUuid('');
    },
  });

  const removeMutation = useMutation({
    mutationFn: (empSkillUuid: string) => employeeApi.deleteSkillsForEmployee(employeeUuid as string, empSkillUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-skills', employeeUuid] });
    },
  });

  const handleAddSkill = () => {
    if (!selectedSkillUuid) return;
    addMutation.mutate(selectedSkillUuid);
  };

  const combinedError = getApiErrorMessage(addMutation.error, '') || undefined;

  return (
    <Modal visible={Boolean(employee)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle} numberOfLines={1}>
              Skills{employee ? ` — ${employee.first_name} ${employee.last_name}` : ''}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <MaterialIcons name="close" size={22} color={Colors.onSurfaceVariant} />
            </Pressable>
          </View>

          <ScrollView style={styles.sheetScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.sheetScrollContent}>
              <Text style={styles.sectionLabel}>ASSIGNED SKILLS</Text>
              {isEmployeeSkillsPending ? (
                <ActivityIndicator color={Colors.primary} style={styles.loading} />
              ) : isEmployeeSkillsError ? (
                <Text style={styles.errorText}>{getApiErrorMessage(employeeSkillsError, 'Failed to load skills.')}</Text>
              ) : assignedSkills.length === 0 ? (
                <Text style={styles.emptyText}>No skills assigned yet.</Text>
              ) : (
                <View style={styles.chipRow}>
                  {assignedSkills.map((empSkill) => (
                    <View key={empSkill.uuid} style={styles.chip}>
                      <Text style={styles.chipText}>{empSkill.skill.name}</Text>
                      <Pressable
                        onPress={() => removeMutation.mutate(empSkill.uuid)}
                        disabled={removeMutation.isPending}
                        hitSlop={8}
                      >
                        <MaterialIcons name="close" size={14} color={Colors.onSurfaceVariant} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.divider} />

              <Text style={styles.sectionLabel}>ADD SKILL</Text>
              <View style={styles.form}>
                <SelectField
                  placeholder={assignableOptions.length === 0 ? 'No more skills to add' : 'Select a skill'}
                  value={selectedSkillUuid}
                  options={assignableOptions}
                  onChange={setSelectedSkillUuid}
                  loading={isAllSkillsPending}
                />
              </View>

              {combinedError ? <Text style={styles.errorText}>{combinedError}</Text> : null}
            </View>
          </ScrollView>

          <View style={styles.sheetFooter}>
            <Button label="Close" variant="secondary" onPress={onClose} style={styles.sheetButton} />
            <Button
              label="Add Skill"
              onPress={handleAddSkill}
              loading={addMutation.isPending}
              disabled={!selectedSkillUuid}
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
    padding: Spacing.containerPaddingMobile,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '85%',
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.lg,
    padding: Spacing.cardPadding,
    gap: Spacing.gutter,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.unit * 3,
  },
  sheetTitle: {
    ...Typography.titleMd,
    color: Colors.onSurface,
    flexShrink: 1,
  },
  sheetScroll: {
    flexShrink: 1,
  },
  sheetScrollContent: {
    gap: Spacing.gutter,
  },
  sectionLabel: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
  },
  loading: {
    marginVertical: Spacing.unit * 2,
  },
  emptyText: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.unit * 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 2,
    paddingVertical: Spacing.unit,
    paddingHorizontal: Spacing.unit * 3,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.full,
  },
  chipText: {
    ...Typography.labelSm,
    color: Colors.onSurface,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.outlineVariant,
  },
  form: {
    gap: Spacing.unit * 4,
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
