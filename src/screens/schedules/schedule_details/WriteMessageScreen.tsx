import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, TextField } from '../../../components/ui';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing } from '../../../theme/spacing';
import { DetailHeader } from './DetailHeader';
import { employeeApi, type DayNote } from '../../../lib/api/employee';
import { getApiErrorMessage } from '../../../lib/api/base_api';
import { formatChipDate } from './schedule-detail-format';
import type { PaginatedResponse } from '../../../constants/types';

// Pushed as a modal on top of the (already-modal) schedule-detail screen —
// see _layout.tsx's `write-message` Stack.Screen — from MessagesSection's
// "Write Message" button.
export function WriteMessageScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { date } = useLocalSearchParams<{ date?: string }>();

  const [text, setText] = useState('');
  const [validationError, setValidationError] = useState<string | undefined>();

  const submitMutation = useMutation({
    mutationFn: () => employeeApi.submitDayNote({ date: date!, text: text.trim() }),
    onSuccess: (created) => {
      // The API hands back the full created note — prepend it to this
      // date's cached list directly instead of refetching.
      queryClient.setQueryData<PaginatedResponse<DayNote>>(['day-notes', date], (old) =>
        old ? { ...old, results: [created, ...old.results], count: old.count + 1 } : old,
      );
      router.back();
    },
  });

  const errorMessage = validationError ?? (getApiErrorMessage(submitMutation.error, '') || undefined);

  const handleSend = () => {
    if (!text.trim()) {
      setValidationError('Please write a message.');
      return;
    }
    setValidationError(undefined);
    submitMutation.mutate();
  };

  return (
    <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
      <DetailHeader title="Write Message" onClose={() => router.back()} />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.content}>
          {/* `date` is a bare 'YYYY-MM-DD' — formatChipDate expects a full
              ISO timestamp and reads it back with local-time getters, so a
              bare date (parsed as UTC midnight) can display as the day
              before in timezones behind UTC. Forcing local midnight avoids
              that shift. */}
          {date ? <Text style={styles.dateLabel}>{formatChipDate(`${date}T00:00:00`)}</Text> : null}

          <TextField
            label="Message"
            placeholder="Write a message for everyone scheduled this day…"
            value={text}
            onChangeText={setText}
            multiline
            numberOfLines={6}
            style={styles.textArea}
          />

          {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

          <Button label="Send" variant="primary" loading={submitMutation.isPending} onPress={handleSend} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    padding: Spacing.containerPaddingMobile,
    gap: Spacing.gutter,
  },
  dateLabel: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  errorText: {
    ...Typography.bodyMd,
    color: Colors.error,
  },
});
