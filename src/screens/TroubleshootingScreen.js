import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import demoDevices from '../data/demoDevices';
import { getFaultTypeById } from '../data/troubleshootingRules';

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
          style={styles.answerButton}
          onPress={() => handleAnswer('yes')}
        >
          <Text style={styles.answerButtonText}>Evet</Text>
        </Pressable>

        <Pressable
          style={[styles.answerButton, styles.answerButtonSecondary]}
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
    backgroundColor: '#f5f7fa',
    padding: 24,
  },
  progress: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2f5f9e',
    marginBottom: 8,
  },
  deviceName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 4,
  },
  faultType: {
    fontSize: 15,
    color: '#5a6a7a',
    marginBottom: 24,
  },
  questionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 20,
    borderWidth: 1,
    borderColor: '#dde3ea',
    marginBottom: 24,
  },
  questionLabel: {
    fontSize: 13,
    color: '#5a6a7a',
    marginBottom: 8,
  },
  question: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a2332',
    lineHeight: 26,
  },
  actions: {
    gap: 12,
  },
  answerButton: {
    backgroundColor: '#2f5f9e',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
  },
  answerButtonSecondary: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dde3ea',
  },
  answerButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  answerButtonTextSecondary: {
    color: '#1a2332',
  },
  note: {
    marginTop: 24,
    fontSize: 13,
    color: '#5a6a7a',
    lineHeight: 20,
  },
  emptyText: {
    fontSize: 15,
    color: '#5a6a7a',
    lineHeight: 22,
  },
});
