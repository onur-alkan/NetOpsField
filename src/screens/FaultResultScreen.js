import { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSQLiteContext } from 'expo-sqlite';

import demoDevices from '../data/demoDevices';
import { saveFault } from '../database/faultRepository';
import { getFaultTypeById } from '../data/troubleshootingRules';
import { persistFaultPhoto } from '../utils/photoStorage';

export default function FaultResultScreen({ navigation, route }) {
  const { deviceId, faultTypeId, resultId, startedAt, answers = [] } =
    route.params;
  const db = useSQLiteContext();

  const device = demoDevices.find((item) => item.id === deviceId);
  const faultType = getFaultTypeById(faultTypeId);
  const result = faultType?.results?.[resultId];

  const [note, setNote] = useState('');
  const [status, setStatus] = useState(null);
  const [photoUri, setPhotoUri] = useState(null);
  const [showPhotoActions, setShowPhotoActions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!device || !faultType || !result) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Sonuç bulunamadı.</Text>
      </View>
    );
  }

  async function takePhoto() {
    setErrorMessage('');

    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      setErrorMessage('Fotoğraf çekmek için kamera izni gerekli.');
      return;
    }

    const resultPicker = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!resultPicker.canceled && resultPicker.assets?.[0]?.uri) {
      setPhotoUri(resultPicker.assets[0].uri);
      setShowPhotoActions(false);
    }
  }

  async function pickFromGallery() {
    setErrorMessage('');

    const resultPicker = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!resultPicker.canceled && resultPicker.assets?.[0]?.uri) {
      setPhotoUri(resultPicker.assets[0].uri);
      setShowPhotoActions(false);
    }
  }

  function removePhoto() {
    setPhotoUri(null);
    setShowPhotoActions(false);
  }

  async function handleComplete() {
    if (!status || saving || saved) {
      return;
    }

    setSaving(true);
    setErrorMessage('');

    try {
      const completedAt = new Date().toISOString();
      let persistentPhotoUri = null;

      if (photoUri) {
        persistentPhotoUri = await persistFaultPhoto(photoUri);
      }

      await saveFault(
        db,
        {
          deviceId,
          faultTypeId,
          faultTypeTitle: faultType.title,
          resultId,
          resultTitle: result.title,
          resultDescription: result.description,
          recommendation: result.recommendation,
          interventionNote: note.trim(),
          status,
          startedAt: startedAt || completedAt,
          completedAt,
        },
        answers,
        persistentPhotoUri
          ? {
              deviceId,
              uri: persistentPhotoUri,
              createdAt: completedAt,
            }
          : null
      );

      setSaved(true);
      navigation.navigate('DeviceDetail', { deviceId });
    } catch (error) {
      setErrorMessage(
        'Kayıt veya fotoğraf kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.'
      );
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Kontrol Sonucu</Text>

      <View style={styles.infoCard}>
        <InfoRow label="Cihaz" value={device.name} />
        <InfoRow label="Arıza türü" value={faultType.title} />
        <InfoRow label="Sonuç" value={result.title} last />
      </View>

      <Text style={styles.sectionTitle}>Açıklama</Text>
      <Text style={styles.bodyText}>{result.description}</Text>

      <Text style={styles.sectionTitle}>Öneri</Text>
      <Text style={styles.bodyText}>{result.recommendation}</Text>

      <Text style={styles.sectionTitle}>Yapılan müdahale / not</Text>
      <TextInput
        style={styles.input}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        placeholder="Kısa not yazın..."
        placeholderTextColor="#8a97a6"
        value={note}
        onChangeText={setNote}
        editable={!saving && !saved}
      />

      <Text style={styles.sectionTitle}>Fotoğraf (isteğe bağlı)</Text>

      {!photoUri ? (
        <Pressable
          style={styles.secondaryButton}
          onPress={() => !saving && !saved && setShowPhotoActions(true)}
          disabled={saving || saved}
        >
          <Text style={styles.secondaryButtonText}>Fotoğraf Ekle</Text>
        </Pressable>
      ) : (
        <View style={styles.photoPreviewBox}>
          <Image source={{ uri: photoUri }} style={styles.photoPreview} />
          <View style={styles.photoActionsRow}>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => !saving && !saved && setShowPhotoActions(true)}
              disabled={saving || saved}
            >
              <Text style={styles.secondaryButtonText}>Değiştir</Text>
            </Pressable>
            <Pressable
              style={styles.dangerButton}
              onPress={() => !saving && !saved && removePhoto()}
              disabled={saving || saved}
            >
              <Text style={styles.dangerButtonText}>Kaldır</Text>
            </Pressable>
          </View>
        </View>
      )}

      {showPhotoActions && !saving && !saved ? (
        <View style={styles.photoChoiceBox}>
          <Pressable style={styles.primaryButton} onPress={takePhoto}>
            <Text style={styles.primaryButtonText}>Fotoğraf Çek</Text>
          </Pressable>
          <Pressable
            style={[styles.primaryButton, styles.galleryButton]}
            onPress={pickFromGallery}
          >
            <Text style={styles.primaryButtonText}>Galeriden Seç</Text>
          </Pressable>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => setShowPhotoActions(false)}
          >
            <Text style={styles.secondaryButtonText}>Vazgeç</Text>
          </Pressable>
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Durum</Text>
      <View style={styles.statusRow}>
        <Pressable
          style={[
            styles.statusButton,
            status === 'resolved' && styles.statusButtonSelected,
          ]}
          onPress={() => !saving && !saved && setStatus('resolved')}
        >
          <Text
            style={[
              styles.statusButtonText,
              status === 'resolved' && styles.statusButtonTextSelected,
            ]}
          >
            Çözüldü
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.statusButton,
            status === 'open' && styles.statusButtonSelected,
          ]}
          onPress={() => !saving && !saved && setStatus('open')}
        >
          <Text
            style={[
              styles.statusButtonText,
              status === 'open' && styles.statusButtonTextSelected,
            ]}
          >
            Açık Kaldı
          </Text>
        </Pressable>
      </View>

      {status ? (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Özet</Text>
          <Text style={styles.summaryLine}>Cihaz: {device.name}</Text>
          <Text style={styles.summaryLine}>Arıza: {faultType.title}</Text>
          <Text style={styles.summaryLine}>Sonuç: {result.title}</Text>
          <Text style={styles.summaryLine}>
            Durum: {status === 'resolved' ? 'Çözüldü' : 'Açık Kaldı'}
          </Text>
          <Text style={styles.summaryLine}>
            Not: {note.trim() ? note.trim() : 'Not girilmedi'}
          </Text>
          <Text style={styles.summaryLine}>
            Fotoğraf: {photoUri ? 'Eklendi' : 'Yok'}
          </Text>
          <Text style={styles.summaryNote}>
            Tamamla ile kayıt SQLite veritabanına kaydedilecektir.
          </Text>
        </View>
      ) : null}

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      {status ? (
        <Pressable
          style={[
            styles.primaryButton,
            (saving || saved) && styles.primaryButtonDisabled,
          ]}
          onPress={handleComplete}
          disabled={saving || saved}
        >
          <Text style={styles.primaryButtonText}>
            {saved ? 'Kaydedildi' : saving ? 'Kaydediliyor...' : 'Tamamla'}
          </Text>
        </Pressable>
      ) : null}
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
  input: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dde3ea',
    padding: 14,
    minHeight: 100,
    fontSize: 15,
    color: '#1a2332',
    marginBottom: 12,
  },
  photoPreviewBox: {
    marginBottom: 12,
  },
  photoPreview: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    backgroundColor: '#dde3ea',
    marginBottom: 12,
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  photoChoiceBox: {
    gap: 10,
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statusButton: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dde3ea',
    paddingVertical: 14,
    alignItems: 'center',
  },
  statusButtonSelected: {
    borderColor: '#2f5f9e',
    backgroundColor: '#eef4fb',
  },
  statusButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a2332',
  },
  statusButtonTextSelected: {
    color: '#2f5f9e',
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dde3ea',
    padding: 18,
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a2332',
    marginBottom: 10,
  },
  summaryLine: {
    fontSize: 14,
    color: '#3a4a5a',
    marginBottom: 6,
    lineHeight: 20,
  },
  summaryNote: {
    marginTop: 8,
    fontSize: 13,
    color: '#5a6a7a',
    lineHeight: 20,
  },
  errorText: {
    fontSize: 14,
    color: '#a33a3a',
    lineHeight: 20,
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: '#2f5f9e',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 10,
  },
  galleryButton: {
    backgroundColor: '#3a6fad',
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dde3ea',
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  secondaryButtonText: {
    color: '#1a2332',
    fontSize: 15,
    fontWeight: '600',
  },
  dangerButton: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d9a0a0',
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  dangerButtonText: {
    color: '#a33a3a',
    fontSize: 15,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 15,
    color: '#5a6a7a',
    lineHeight: 22,
    padding: 24,
  },
});
