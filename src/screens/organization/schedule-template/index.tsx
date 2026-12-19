import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { Button, Checkbox, SelectField, TextField } from '../../../components/ui';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing } from '../../../theme/spacing';
import { Radius } from '../../../theme/radius';
import { scheduleApi, type ScheduleTemplateCreatePayload } from '../../../lib/api/schedule';
import { organizationApi } from '../../../lib/api/organization';
import { getApiErrorMessage } from '../../../lib/api/base_api';
import { Resources } from '../../../lib/api/permission';
import type { PaginatedResponse } from '../../../constants/types';
import type { ScheduleTemplate } from '../../../lib/api/schedule';

const EMPTY_FORM = { name: '', branchUuid: '', description: '', isActive: true };

export function ScheduleTemplatesTab() {
    const router = useRouter();
    const queryClient = useQueryClient();

    const { data, isPending, isError, error } = useQuery({
        queryKey: ['schedule-templates'],
        queryFn: scheduleApi.getScheduleTemplates,
    });
    const templates = data?.results ?? [];

    const { data: branchData, isPending: isBranchesPending } = useQuery({
        queryKey: ['branches'],
        queryFn: organizationApi.getBranches,
    });
    const branchOptions = (branchData?.results ?? [])
        .filter((branch) => branch.is_active)
        .map((branch) => ({ label: branch.name, value: branch.uuid }));

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState<ScheduleTemplate | null>(null);
    const [name, setName] = useState(EMPTY_FORM.name);
    const [branchUuid, setBranchUuid] = useState(EMPTY_FORM.branchUuid);
    const [description, setDescription] = useState(EMPTY_FORM.description);
    const [isActive, setIsActive] = useState(EMPTY_FORM.isActive);
    const [validationError, setValidationError] = useState<string | undefined>();

    const resetForm = () => {
        setName(EMPTY_FORM.name);
        setBranchUuid(EMPTY_FORM.branchUuid);
        setDescription(EMPTY_FORM.description);
        setIsActive(EMPTY_FORM.isActive);
        setValidationError(undefined);
    };

    const createMutation = useMutation({
        mutationFn: (payload: ScheduleTemplateCreatePayload) => scheduleApi.createScheduleTemplate(payload),
        onSuccess: (created) => {
            queryClient.setQueryData<PaginatedResponse<ScheduleTemplate>>(['schedule-templates'], (old) =>
                old ? { ...old, results: [created, ...old.results], count: old.count + 1 } : old,
            );
            setIsModalOpen(false);
            resetForm();
            router.push({ pathname: '/schedule-template-slots', params: { id: created.uuid } });
        },
    });

    const updateMutation = useMutation({
        mutationFn: (payload: ScheduleTemplateCreatePayload) =>
            scheduleApi.updateScheduleTemplate(editingTemplate!.uuid, payload),
        onSuccess: (updated) => {
            queryClient.setQueryData<PaginatedResponse<ScheduleTemplate>>(['schedule-templates'], (old) =>
                old ? { ...old, results: old.results.map((t) => (t.uuid === updated.uuid ? updated : t)) } : old,
            );
            setIsModalOpen(false);
            setEditingTemplate(null);
            resetForm();
        },
    });

    const openModal = () => {
        resetForm();
        setEditingTemplate(null);
        setIsModalOpen(true);
    };

    const openEditModal = (template: ScheduleTemplate) => {
        setName(template.name);
        setBranchUuid(template.branch.uuid);
        setDescription(template.description);
        setIsActive(template.is_active);
        setValidationError(undefined);
        setEditingTemplate(template);
        setIsModalOpen(true);
    };

    const handleSave = () => {
        if (!name.trim()) {
            setValidationError('Please enter a name.');
            return;
        }
        if (!branchUuid) {
            setValidationError('Please select a branch.');
            return;
        }
        setValidationError(undefined);
        const payload = {
            name: name.trim(),
            branch_uuid: branchUuid,
            description: description.trim(),
            is_active: isActive,
        };
        if (editingTemplate) {
            updateMutation.mutate(payload);
        } else {
            createMutation.mutate(payload);
        }
    };

    const combinedError =
        validationError ??
        (getApiErrorMessage(editingTemplate ? updateMutation.error : createMutation.error, '') || undefined);

    return (
        <View style={styles.stack}>
            <Button
                label="Add Schedule Template"
                icon={<MaterialIcons name="add" size={20} color={Colors.onPrimary} />}
                onPress={openModal}
                permission={{ resource: Resources.SCHEDULE_TEMPLATE, action: 'add' }}
            />

            <View style={styles.card}>
                <View style={styles.sectionHeader}>
                    <MaterialIcons name="event-note" size={20} color={Colors.primary} />
                    <Text style={styles.sectionTitle}>Schedule Templates</Text>
                </View>

                {isPending ? (
                    <ActivityIndicator color={Colors.primary} style={styles.loading} />
                ) : isError ? (
                    <Text style={styles.errorText}>{getApiErrorMessage(error, 'Failed to load schedule templates.')}</Text>
                ) : templates.length === 0 ? (
                    <Text style={styles.emptyText}>No schedule templates configured yet.</Text>
                ) : (
                    <View style={styles.list}>
                        {templates.map((template) => (
                            <Pressable
                                key={template.uuid}
                                style={styles.listItem}
                                onPress={() => router.push({ pathname: '/schedule-template-slots', params: { id: template.uuid } })}
                            >
                                <View style={styles.listItemMain}>
                                    <Text style={styles.listItemLabel} numberOfLines={1}>
                                        {template.name}
                                    </Text>
                                    <Text style={styles.listItemBranch} numberOfLines={1}>
                                        {template.branch.name}
                                    </Text>
                                </View>
                                <Text style={[styles.listItemStatus, !template.is_active && styles.listItemStatusInactive]}>
                                    {template.is_active ? 'Active' : 'Inactive'}
                                </Text>
                                <Pressable onPress={() => openEditModal(template)} hitSlop={8}>
                                    <MaterialIcons name="edit" size={18} color={Colors.onSurfaceVariant} />
                                </Pressable>
                                <MaterialIcons name="chevron-right" size={18} color={Colors.onSurfaceVariant} />
                            </Pressable>
                        ))}
                    </View>
                )}
            </View>

            <Modal visible={isModalOpen} transparent animationType="fade" onRequestClose={() => setIsModalOpen(false)}>
                <View style={styles.overlay}>
                    <View style={styles.sheet}>
                        <Text style={styles.sheetTitle}>{editingTemplate ? 'Edit Schedule Template' : 'Add Schedule Template'}</Text>

                        <View style={styles.form}>
                            <TextField
                                label="Name"
                                placeholder="e.g. Weekday Floor Staff"
                                value={name}
                                onChangeText={setName}
                                icon={<MaterialIcons name="event-note" size={20} color={Colors.outline} />}
                            />
                            <SelectField
                                label="Branch"
                                placeholder="Select branch"
                                value={branchUuid}
                                options={branchOptions}
                                onChange={setBranchUuid}
                                loading={isBranchesPending}
                                icon={<MaterialIcons name="store" size={20} color={Colors.outline} />}
                            />
                            <TextField
                                label="Description (Optional)"
                                placeholder="What this template is for"
                                value={description}
                                onChangeText={setDescription}
                                icon={<MaterialIcons name="notes" size={20} color={Colors.outline} />}
                            />
                            <View style={styles.activeRow}>
                                <Checkbox checked={isActive} onChange={setIsActive} />
                                <Text style={styles.activeLabel}>Active</Text>
                            </View>

                            {combinedError ? <Text style={styles.errorText}>{combinedError}</Text> : null}
                        </View>

                        <View style={styles.sheetFooter}>
                            <Button
                                label="Cancel"
                                variant="secondary"
                                onPress={() => setIsModalOpen(false)}
                                style={styles.sheetButton}
                                disabled={createMutation.isPending || updateMutation.isPending}
                            />
                            <Button
                                label={editingTemplate ? 'Save' : 'Create'}
                                onPress={handleSave}
                                loading={createMutation.isPending || updateMutation.isPending}
                                style={styles.sheetButton}
                            />
                        </View>
                    </View>
                </View>
            </Modal>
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
        gap: Spacing.unit * 2,
        paddingVertical: Spacing.unit * 2,
        paddingHorizontal: Spacing.unit * 3,
        backgroundColor: Colors.surfaceContainerLow,
        borderRadius: Radius.DEFAULT,
    },
    listItemMain: {
        flex: 1,
        gap: 2,
    },
    listItemLabel: {
        ...Typography.bodyMd,
        fontFamily: 'Inter_600SemiBold',
        color: Colors.onSurface,
    },
    listItemBranch: {
        ...Typography.labelSm,
        color: Colors.onSurfaceVariant,
    },
    listItemStatus: {
        ...Typography.labelSm,
        color: Colors.primary,
    },
    listItemStatusInactive: {
        color: Colors.onSurfaceVariant,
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
    sheetFooter: {
        flexDirection: 'row',
        gap: Spacing.gutter,
    },
    sheetButton: {
        flex: 1,
    },
});
