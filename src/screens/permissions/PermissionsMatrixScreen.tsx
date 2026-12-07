import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { AppShell } from '../../components/layout/AppShell';
import { Button, Checkbox } from '../../components/ui';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Spacing } from '../../theme/spacing';
import { Radius } from '../../theme/radius';
import { type PermissionLabel, type PermissionMatrixResponse } from '../../lib/api/permission';
import { getApiErrorMessage } from '../../lib/api/base_api';

// Fallback section title for the rare case the backend omits `name` — falls
// back to a capitalized `code` string, since the backend can add new
// permission categories without a frontend change (same reasoning as
// `Permissions` being a `Record`, not a fixed set of keys, in permission.ts).
const MODEL_LABELS: Record<string, string> = {
  designation: 'Designations',
  employee: 'Employees',
  schedule: 'Schedules',
  worklocation: 'Work Locations',
  organization: 'Organization',
};

function modelLabel(label: PermissionLabel): string {
  return label.name ?? MODEL_LABELS[label.code] ?? label.code.charAt(0).toUpperCase() + label.code.slice(1);
}

function selectedCodesFrom(results: PermissionLabel[]): Set<string> {
  const codes = new Set<string>();
  for (const label of results) {
    for (const subLabel of label.sub_labels) {
      if (subLabel.is_selected) codes.add(subLabel.code);
    }
  }
  return codes;
}

// Reconstructs the full nested payload the backend expects (a save request
// mirrors the GET shape, just with `is_selected` re-flagged) from the
// flat set of selected codes the checkboxes operate on.
function applySelection(labels: PermissionLabel[], selectedCodes: Set<string>): PermissionLabel[] {
  return labels.map((label) => ({
    ...label,
    sub_labels: label.sub_labels.map((subLabel) => ({
      ...subLabel,
      is_selected: selectedCodes.has(subLabel.code),
    })),
  }));
}

export interface PermissionsMatrixScreenProps {
  subtitle: string;
  /** Uniquely identifies this matrix's cache entry — e.g. ['designation-permissions', uuid]. */
  queryKey: QueryKey;
  enabled: boolean;
  fetchMatrix: () => Promise<PermissionMatrixResponse>;
  saveMatrix: (permissions: PermissionLabel[]) => Promise<string>;
}

// Shared shell for "manage permissions for X" screens — used for both a
// designation's and an employee's permission matrix, which the backend
// confirmed share an identical payload/response shape and only differ in
// URL. Callers supply the fetch/save functions (already bound to the right
// uuid) and the query key to cache under; everything else (state, rendering,
// the save-then-reconstruct-cache fix below) is identical either way.
export function PermissionsMatrixScreen({ subtitle, queryKey, enabled, fetchMatrix, saveMatrix }: PermissionsMatrixScreenProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isPending, isError, error } = useQuery({ queryKey, queryFn: fetchMatrix, enabled });

  // Seeded once the matrix loads, same "gate behind a spinner until the
  // record is in, no re-sync-to-changing-props" approach CreateShiftScreen
  // uses for its own edit flow.
  const [selectedCodes, setSelectedCodes] = useState<Set<string> | null>(null);
  const matrix = data?.results ?? [];
  if (data && selectedCodes === null) {
    setSelectedCodes(selectedCodesFrom(data.results));
  }

  const toggleCode = (code: string) => {
    setSelectedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const updateMutation = useMutation({
    mutationFn: () => saveMatrix(applySelection(matrix, selectedCodes ?? new Set())),
    onSuccess: () => {
      // The save endpoint's response is just a plain confirmation string,
      // not the updated record — so there's nothing to hand `setQueryData`
      // from the response itself. But the payload we just sent *is* the
      // full new selection, so rebuild the cached `results` the same way and
      // write that in directly. Without this, reopening the same matrix
      // right after save would show the stale pre-save state until this
      // query's staleTime expired.
      if (selectedCodes) {
        queryClient.setQueryData<PermissionMatrixResponse>(queryKey, (old) =>
          old ? { ...old, results: applySelection(old.results, selectedCodes) } : old,
        );
      }
      router.back();
    },
  });

  // Once the matrix loads there's always a Save button to show — long
  // permission lists shouldn't require scrolling all the way down just to
  // save a single toggle, so it floats in a footer bar instead of sitting
  // inline at the end of the card. `scrollContent`'s bottom padding reserves
  // room so the last section never sits underneath it.
  const showFooter = !isPending && selectedCodes !== null && !isError;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Pressable style={styles.backRow} onPress={() => router.back()} hitSlop={8}>
          <MaterialIcons name="arrow-back" size={20} color={Colors.onSurfaceVariant} />
          <Text style={styles.backLabel}>Back</Text>
        </Pressable>

        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>Manage Permissions</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>

          <View style={styles.divider} />

          {isPending || selectedCodes === null ? (
            <ActivityIndicator color={Colors.primary} style={styles.loading} />
          ) : isError ? (
            <Text style={styles.errorText}>{getApiErrorMessage(error, 'Failed to load permissions.')}</Text>
          ) : (
            <View style={styles.matrix}>
              {matrix.map((label) => (
                <View key={label.code} style={styles.section}>
                  <Text style={styles.sectionTitle}>{modelLabel(label)}</Text>
                  <View style={styles.actionRow}>
                    {label.sub_labels.map((subLabel) => (
                      <Pressable
                        key={subLabel.code}
                        style={styles.actionItem}
                        onPress={() => toggleCode(subLabel.code)}
                      >
                        <Checkbox checked={selectedCodes.has(subLabel.code)} onChange={() => toggleCode(subLabel.code)} />
                        <Text style={styles.actionLabel}>{subLabel.text ?? subLabel.code}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {showFooter ? (
        <View style={styles.footer}>
          {updateMutation.isError ? (
            <Text style={styles.errorText}>{getApiErrorMessage(updateMutation.error, 'Failed to save permissions.')}</Text>
          ) : null}

          <Button
            label="Save Changes"
            icon={<MaterialIcons name="save" size={18} color={Colors.onPrimary} />}
            loading={updateMutation.isPending}
            onPress={() => updateMutation.mutate()}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.containerPaddingMobile,
    gap: Spacing.gutter,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  footer: {
    padding: Spacing.containerPaddingMobile,
    gap: Spacing.unit * 3,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    backgroundColor: Colors.surfaceContainerLowest,
    borderTopWidth: 1,
    borderTopColor: Colors.outlineVariant,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 2,
    alignSelf: 'flex-start',
  },
  backLabel: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
  card: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.cardPadding,
  },
  header: {
    gap: Spacing.unit,
    marginBottom: Spacing.gutter,
  },
  title: {
    ...Typography.headlineLgMobile,
    fontSize: 24,
    lineHeight: 30,
    color: Colors.onSurface,
  },
  subtitle: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.outlineVariant,
    marginBottom: Spacing.sectionGap,
  },
  loading: {
    marginVertical: Spacing.sectionGap,
  },
  matrix: {
    gap: Spacing.sectionGap,
    marginBottom: Spacing.sectionGap,
  },
  section: {
    gap: Spacing.unit * 3,
  },
  sectionTitle: {
    ...Typography.titleMd,
    color: Colors.onSurface,
  },
  actionRow: {
    gap: Spacing.unit * 3,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 2,
  },
  actionLabel: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
    flex: 1,
  },
  errorText: {
    ...Typography.bodyMd,
    color: Colors.error,
    marginBottom: Spacing.unit * 3,
  },
});
