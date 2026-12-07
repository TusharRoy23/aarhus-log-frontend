import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Avatar, Button } from '../../../components/ui';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing } from '../../../theme/spacing';
import { Radius } from '../../../theme/radius';
import { employeeApi } from '../../../lib/api/employee';
import { formatClockTime } from '../schedule-format';

export interface MessagesSectionProps {
  /** 'YYYY-MM-DD' */
  date?: string;
}

export function MessagesSection({ date }: MessagesSectionProps) {
  const router = useRouter();

  const { data, isPending } = useQuery({
    queryKey: ['day-notes', date],
    queryFn: () => employeeApi.getDayNotes(date),
    enabled: !!date,
  });
  const notes = data?.results ?? [];

  return (
    <View style={styles.sectionGapTop}>
      <View style={styles.sectionHeading}>
        <MaterialIcons name="chat-bubble-outline" size={18} color={Colors.onSurfaceVariant} />
        <Text style={styles.sectionHeadingText}>Messages on the day</Text>
      </View>
      <View style={styles.detailList}>
        {isPending ? (
          <ActivityIndicator color={Colors.primary} style={styles.loading} />
        ) : notes.length > 0 ? (
          notes.map((note, index) => (
            <View key={note.uuid}>
              <View style={styles.noteRow}>
                <Avatar label={`${note.author.first_name} ${note.author.last_name}`} size={36} />
                <View style={styles.noteBody}>
                  <View style={styles.noteHeader}>
                    <Text style={styles.noteAuthor} numberOfLines={1}>
                      {note.author.first_name} {note.author.last_name}
                    </Text>
                    <Text style={styles.noteTime}>{formatClockTime(note.created_at)}</Text>
                  </View>
                  <Text style={styles.noteText}>{note.text}</Text>
                </View>
              </View>
              {index < notes.length - 1 ? <View style={styles.rowDivider} /> : null}
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>There are no messages</Text>
        )}

        <View style={styles.rowDivider} />
        <Button
          label="Write Message"
          variant="secondary"
          disabled={!date}
          onPress={() => router.push({ pathname: '/write-message', params: { date } })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionGapTop: {
    marginTop: Spacing.sectionGap,
    gap: Spacing.gutter,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.unit * 2,
  },
  sectionHeadingText: {
    ...Typography.titleMd,
    fontSize: 16,
    color: Colors.onSurface,
  },
  loading: {
    marginVertical: Spacing.unit * 2,
  },
  detailList: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.cardPadding,
    gap: Spacing.unit * 4,
  },
  noteRow: {
    flexDirection: 'row',
    gap: Spacing.unit * 3,
    paddingVertical: Spacing.unit * 2,
  },
  noteBody: {
    flex: 1,
    gap: Spacing.unit,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.unit * 2,
  },
  noteAuthor: {
    ...Typography.bodyMd,
    color: Colors.onSurface,
    fontFamily: 'Inter_600SemiBold',
    flex: 1,
  },
  noteTime: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
  },
  noteText: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
  rowDivider: {
    height: 1,
    backgroundColor: Colors.outlineVariant,
  },
  emptyText: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
    paddingVertical: Spacing.unit * 2,
  },
});
