import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { Button, Checkbox, TextField } from '../../../components/ui';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing } from '../../../theme/spacing';
import { Radius } from '../../../theme/radius';
import { organizationApi, type Skill } from '../../../lib/api/organization';
import { getApiErrorMessage } from '../../../lib/api/base_api';

const EMPTY_FORM = { name: '', isActive: true };

// The "Skills" tab on Organization Settings — same "one form, two modes"
// add/edit pattern as AbsenceConfigTab, no modal.
export function SkillsTab() {
  const queryClient = useQueryClient();
  const { data, isPending, isError, error } = useQuery({
    queryKey: ['skills'],
    queryFn: organizationApi.skillList,
  });
  const skills = data?.results ?? [];

  const [editingUuid, setEditingUuid] = useState<string | null>(null);
  const [name, setName] = useState(EMPTY_FORM.name);
  const [isActive, setIsActive] = useState(EMPTY_FORM.isActive);
  const [validationError, setValidationError] = useState<string | undefined>();

  const resetForm = () => {
    setEditingUuid(null);
    setName(EMPTY_FORM.name);
    setIsActive(EMPTY_FORM.isActive);
    setValidationError(undefined);
  };

  const startEdit = (skill: Skill) => {
    setEditingUuid(skill.uuid);
    setName(skill.name);
    setIsActive(skill.is_active);
    setValidationError(undefined);
  };

  const saveMutation = useMutation({
    mutationFn: (payload: { name: string; is_active: boolean }) =>
      organizationApi.saveSkill(payload, editingUuid ?? ''),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => organizationApi.deleteSkill(editingUuid as string),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      resetForm();
    },
  });

  const isEditing = editingUuid !== null;

  const handleSubmit = () => {
    if (!name.trim()) {
      setValidationError('Please enter a name.');
      return;
    }

    setValidationError(undefined);
    saveMutation.mutate({ name: name.trim(), is_active: isActive });
  };

  const combinedError =
    validationError ??
    (saveMutation.isError
      ? getApiErrorMessage(saveMutation.error, 'Failed to save skill.')
      : deleteMutation.isError
        ? getApiErrorMessage(deleteMutation.error, 'Failed to delete skill.')
        : undefined);

  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name={isEditing ? 'edit' : 'add-circle-outline'} size={20} color={Colors.primary} />
          <Text style={styles.sectionTitle}>{isEditing ? 'Edit Skill' : 'Add Skill'}</Text>
        </View>

        <View style={styles.form}>
          <TextField
            label="Name"
            placeholder="e.g. Grilling"
            value={name}
            onChangeText={setName}
            icon={<MaterialIcons name="construction" size={20} color={Colors.outline} />}
          />
          <View style={styles.activeRow}>
            <Checkbox checked={isActive} onChange={setIsActive} />
            <Text style={styles.activeLabel}>Active</Text>
          </View>
          {combinedError ? <Text style={styles.errorText}>{combinedError}</Text> : null}

          {isEditing ? (
            <View style={styles.editFooterRow}>
              <Button
                label="Delete"
                variant="destructive"
                onPress={() => deleteMutation.mutate()}
                loading={deleteMutation.isPending}
                style={styles.editFooterButton}
              />
              <Button label="Cancel" variant="secondary" onPress={resetForm} style={styles.editFooterButton} />
              <Button label="Save" onPress={handleSubmit} loading={saveMutation.isPending} style={styles.editFooterButton} />
            </View>
          ) : (
            <Button label="Add Skill" onPress={handleSubmit} loading={saveMutation.isPending} />
          )}
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="construction" size={20} color={Colors.primary} />
          <Text style={styles.sectionTitle}>Skills</Text>
        </View>

        {isPending ? (
          <ActivityIndicator color={Colors.primary} style={styles.loading} />
        ) : isError ? (
          <Text style={styles.errorText}>{getApiErrorMessage(error, 'Failed to load skills.')}</Text>
        ) : skills.length === 0 ? (
          <Text style={styles.emptyText}>No skills configured yet.</Text>
        ) : (
          <View style={styles.list}>
            {skills.map((skill) => (
              <Pressable key={skill.uuid} style={styles.listItem} onPress={() => startEdit(skill)}>
                <Text style={styles.listItemLabel}>{skill.name}</Text>
                <Text style={[styles.listItemStatus, !skill.is_active && styles.listItemStatusInactive]}>
                  {skill.is_active ? 'Active' : 'Inactive'}
                </Text>
                <MaterialIcons name="chevron-right" size={18} color={Colors.onSurfaceVariant} />
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: Spacing.gutter,
  },
  card: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.cardPadding,
    gap: Spacing.unit * 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 2,
  },
  sectionTitle: {
    ...Typography.titleMd,
    color: Colors.onSurface,
  },
  loading: {
    marginVertical: Spacing.unit * 2,
  },
  emptyText: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
  list: {
    gap: Spacing.unit * 2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.unit * 2,
    paddingVertical: Spacing.unit * 2,
    paddingHorizontal: Spacing.unit * 3,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.DEFAULT,
  },
  listItemLabel: {
    ...Typography.bodyMd,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.onSurface,
    flex: 1,
  },
  listItemStatus: {
    ...Typography.labelSm,
    color: Colors.primary,
  },
  listItemStatusInactive: {
    color: Colors.onSurfaceVariant,
  },
  form: {
    gap: Spacing.unit * 4,
  },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 3,
  },
  activeLabel: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
  errorText: {
    ...Typography.bodyMd,
    color: Colors.error,
  },
  editFooterRow: {
    flexDirection: 'row',
    gap: Spacing.unit * 3,
  },
  editFooterButton: {
    flex: 1,
  },
});
