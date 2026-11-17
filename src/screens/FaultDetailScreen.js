import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import demoDevices from '../data/demoDevices';
import {
  getFaultAnswers,
  getFaultById,
  getPhotosByFault,
} from '../database/faultRepository';

function formatDateTime(isoString) {
  if (!isoString) {
    return '-';
  }

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return date.toLocaleString('tr-TR');
}

function statusLabel(status) {
  return status === 'resolved' ? 'Çözüldü' : 'Açık';
}

export default function FaultDetailScreen({ route }) {
  const { faultId } = route.params;
  const db = useSQLiteContext();

  const [fault, setFault] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDetail() {
      setLoading(true);
      setErrorMessage('');

      try {
        const faultRow = await getFaultById(db, faultId);
        const answerRows = await getFaultAnswers(db, faultId);
        const photoRows = await getPhotosByFault(db, faultId);

        if (!active) {
          return;
        }

        if (!faultRow) {
          setErrorMessage('Arıza kaydı bulunamadı.');
          setFault(null);
          setAnswers([]);
          setPhoto(null);
          return;
        }

        setFault(faultRow);
        setAnswers(answerRows);
        setPhoto(photoRows.length > 0 ? photoRows[0] : null);
      } catch (error) {
        if (active) {
          setErrorMessage('Arıza detayı yüklenirken bir hata oluştu.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDetail();

    return () => {
      active = false;
    };
  }, [db, faultId]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#2f5f9e" />
      </View>
    );
  }

  if (errorMessage || !fault) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>
          {errorMessage || 'Arıza kaydı bulunamadı.'}
        </Text>
      </View>
    );
  }

  const device = demoDevices.find((item) => item.id === fault.device_id);
  const deviceName = device ? device.name : fault.device_id;
  const noteText =
    fault.intervention_note && fault.intervention_note.trim()
      ? fault.intervention_note.trim()
      : 'Not girilmedi.';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Arıza Detayı</Text>

      <View style={styles.infoCard}>
        <InfoRow label="Cihaz" value={deviceName} />
        <InfoRow label="Arıza türü" value={fault.fault_type_title} />
        <InfoRow label="Sonuç" value={fault.result_title} />
        <InfoRow label="Durum" value={statusLabel(fault.status)} />
        <InfoRow label="Başlangıç" value={formatDateTime(fault.started_at)} />
        <InfoRow
          label="Tamamlanma"
          value={formatDateTime(fault.completed_at)}
          last
        />
      </View>

      <Text style={styles.sectionTitle}>Açıklama</Text>
      <Text style={styles.bodyText}>
        {fault.result_description || 'Açıklama bulunmuyor.'}
      </Text>

      <Text style={styles.sectionTitle}>Öneri</Text>
      <Text style={styles.bodyText}>
        {fault.recommendation || 'Öneri bulunmuyor.'}
      </Text>

      <Text style={styles.sectionTitle}>Yapılan müdahale / not</Text>
      <Text style={styles.bodyText}>{noteText}</Text>

      {photo?.uri ? (
        <>
          <Text style={styles.sectionTitle}>Müdahale Fotoğrafı</Text>
          <Image source={{ uri: photo.uri }} style={styles.photo} />
        </>
      ) : null}

      <Text style={styles.sectionTitle}>Yapılan Kontroller</Text>

      {answers.length === 0 ? (
        <Text style={styles.bodyText}>Kontrol cevabı bulunmuyor.</Text>
      ) : (
        answers.map((item) => (
          <View key={item.id} style={styles.answerCard}>
            <Text style={styles.answerQuestion}>
              {item.sequence_no}. {item.question}
            </Text>
            <Text style={styles.answerValue}>{item.answer}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

function InfoRow({ label, value, last }) {
  return (
    <View style={[styles.infoRow, last && styles.infoRowLast]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  content: {
    padding: 24,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    backgroundColor: '#f5f7fa',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 16,
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#dde3ea',
    marginBottom: 20,
  },
  infoRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eef1f5',
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  infoLabel: {
    fontSize: 13,
    color: '#5a6a7a',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    color: '#1a2332',
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 8,
    marginTop: 8,
  },
  bodyText: {
    fontSize: 15,
    color: '#5a6a7a',
    lineHeight: 22,
    marginBottom: 12,
  },
  photo: {
    width: '100%',
    height: 240,
    borderRadius: 10,
    backgroundColor: '#dde3ea',
    marginBottom: 16,
  },
  answerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dde3ea',
    padding: 16,
    marginBottom: 10,
  },
  answerQuestion: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a2332',
    marginBottom: 6,
    lineHeight: 22,
  },
  answerValue: {
    fontSize: 14,
    color: '#2f5f9e',
    fontWeight: '600',
  },
  errorText: {
    fontSize: 15,
    color: '#a33a3a',
    lineHeight: 22,
    textAlign: 'center',
  },
});
