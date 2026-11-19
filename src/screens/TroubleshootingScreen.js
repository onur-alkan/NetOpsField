import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import demoDevices from '../data/demoDevices';
import { getFaultTypeById } from '../data/troubleshootingRules';
import { colors, pressableOpacity, radius, spacing, typography } from '../theme/theme';
import { selectionHaptic } from '../utils/haptics';

export default function TroubleshootingScreen({ navigation, route }) {
  const { deviceId, faultTypeId, startedAt } = route.params;
  const device = demoDevices.find((item) => item.id === deviceId);
  const faultType = getFaultTypeById(faultTypeId);

  const [currentStepId, setCurrentStepId] = useState(
    faultType ? faultType.startStepId : null
  );
  const [checkNumber, setCheckNumber] = useState(1);
  const [answers, setAnswers] = useState([]);

  if (!device || !faultType || !currentStepId) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Kontrol akışı bulunamadı.</Text>
      </View>
    );
  }

  const currentStep = faultType.steps[currentStepId];

  if (!currentStep) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Kontrol adımı bulunamadı.</Text>
      </View>
    );
  }

  function handleAnswer(answerKey) {
    selectionHaptic();

    const answerText = answerKey === 'yes' ? 'Evet' : 'Hayır';
    const next = answerKey === 'yes' ? currentStep.yesNext : currentStep.noNext;

    if (!next) {
      return;
    }

    const nextAnswers = [
      ...answers,
      {
        stepId: currentStep.id,
        question: currentStep.question,
        answer: answerText,
        sequenceNo: answers.length + 1,
      },
    ];

    if (next.type === 'result') {
      navigation.navigate('FaultResult', {
        deviceId,
        faultTypeId,
        resultId: next.id,
        startedAt,
        answers: nextAnswers,
      });
      return;
    }

    setAnswers(nextAnswers);
    setCurrentStepId(next.id);
    setCheckNumber((value) => value + 1);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.progress}>Kontrol {checkNumber}</Text>
      <Text style={styles.deviceName}>{device.name}</Text>
      <Text style={styles.faultType}>{faultType.title}</Text>

      <View style={styles.questionCard}>
        <Text style={styles.questionLabel}>Kontrol sorusu</Text>
        <Text style={styles.question}>{currentStep.question}</Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [
            styles.answerButton,
            pressed ? styles.answerButtonPressed : null,
          ]}
          onPress={() => handleAnswer('yes')}
        >
          <Text style={styles.answerButtonText}>Evet</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.answerButton,
            styles.answerButtonSecondary,
            pressed ? styles.answerButtonSecondaryPressed : null,
          ]}
          onPress={() => handleAnswer('no')}
        >
          <Text
            style={[styles.answerButtonText, styles.answerButtonTextSecondary]}
          >
            Hayır
          </Text>
        </Pressable>
      </View>

      <Text style={styles.note}>
        Bu bir rehber kontrol listesidir. Uygulama canlı ağ ölçümü yapmaz.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xxl,
  },
  progress: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  deviceName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  faultType: {
    ...typography.body,
    marginBottom: spacing.xxl,
  },
  questionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xxl,
  },
  questionLabel: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  question: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    lineHeight: 26,
  },
  actions: {
    gap: spacing.md,
  },
  answerButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 44,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerButtonPressed: {
    opacity: pressableOpacity.pressed,
  },
  answerButtonSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  answerButtonSecondaryPressed: {
    backgroundColor: colors.borderSubtle,
  },
  answerButtonText: {
    ...typography.button,
    fontSize: 16,
  },
  answerButtonTextSecondary: {
    color: colors.textPrimary,
  },
  note: {
    marginTop: spacing.xxl,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  emptyText: {
    ...typography.body,
  },
});
