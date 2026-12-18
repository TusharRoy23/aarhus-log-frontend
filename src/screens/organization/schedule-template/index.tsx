import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { Button } from '../../../components/ui';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing } from '../../../theme/spacing';
import { Radius } from '../../../theme/radius';
import { scheduleApi } from '../../../lib/api/schedule';
import { getApiErrorMessage } from '../../../lib/api/base_api';
import { Resources } from '../../../lib/api/permission';

export function ScheduleTemplatesTab() {
    const router = useRouter();
    const { data, isPending, isError, error } = useQuery({
        queryKey: ['schedule-templates'],
        queryFn: scheduleApi.getScheduleTemplates,
    });
    const templates = data?.results ?? [];

    return (
        <View style={styles.stack}>
            <Button
                label="Add Schedule Template"
                icon={<MaterialIcons name="add" size={20} color={Colors.onPrimary} />}
                onPress={() => router.push('/schedule-template-form')}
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
                                onPress={() => router.push({ pathname: '/schedule-template-form', params: { id: template.uuid } })}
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
});
