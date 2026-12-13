import { useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  DEMO_PASSWORD,
  DEMO_USERNAME,
  validateDemoCredentials,
} from '../config/demoAuth';
import {
  colors,
  pressableOpacity,
  radius,
  shadow,
  spacing,
  typography,
} from '../theme/theme';
import { successHaptic, warningHaptic } from '../utils/haptics';

export default function LoginScreen({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const loginLockRef = useRef(false);
  const passwordRef = useRef(null);

  function handleUsernameChange(nextUsername) {
    setUsername(nextUsername);
    if (errorMessage) {
      setErrorMessage('');
    }
  }

  function handlePasswordChange(nextPassword) {
    setPassword(nextPassword);
    if (errorMessage) {
      setErrorMessage('');
    }
  }

  function handleLogin() {
    if (loginLockRef.current || submitting) {
      return;
    }

    setErrorMessage('');

    const result = validateDemoCredentials(username, password);

    if (!result.ok) {
      warningHaptic();

      if (result.reason === 'empty_username' || result.reason === 'empty_password') {
        setErrorMessage('Kullanıcı adı ve şifre zorunludur.');
        return;
      }

      if (result.reason === 'invalid_type') {
        setErrorMessage('Geçersiz giriş bilgisi.');
        return;
      }

      setErrorMessage('Kullanıcı adı veya şifre hatalı.');
      return;
    }

    loginLockRef.current = true;
    setSubmitting(true);
    successHaptic();
    onLoginSuccess();
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandBlock}>
          <Image
            source={require('../../assets/icon.png')}
            style={styles.logo}
            accessibilityLabel="NetOps Field uygulaması ikonu"
          />
          <Text style={styles.title} accessibilityRole="header">
            NetOps Field
          </Text>
          <Text style={styles.subtitle}>Ağ Saha Operasyon Merkezi</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Giriş</Text>
          <Text style={styles.cardHint}>
            Üretim düzeyinde güvenlik sağlamaz.
          </Text>

          <Text style={styles.label}>Kullanıcı adı</Text>
          <TextInput
            style={styles.input}
            value={username}
            onChangeText={handleUsernameChange}
            placeholder="Kullanıcı adı"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            keyboardType="default"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            editable={!submitting}
            accessibilityLabel="Kullanıcı adı"
          />

          <Text style={styles.label}>Şifre</Text>
          <View style={styles.passwordRow}>
            <TextInput
              ref={passwordRef}
              style={styles.passwordInput}
              value={password}
              onChangeText={handlePasswordChange}
              placeholder="Şifre"
              placeholderTextColor={colors.textMuted}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              editable={!submitting}
              accessibilityLabel="Şifre"
            />
            <Pressable
              style={({ pressed }) => [
                styles.toggleButton,
                pressed ? styles.toggleButtonPressed : null,
              ]}
              onPress={() => {
                if (!submitting) {
                  setShowPassword((current) => !current);
                }
              }}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityLabel={
                showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'
              }
              hitSlop={8}
            >
              <Text style={styles.toggleButtonText}>
                {showPassword ? 'Gizle' : 'Göster'}
              </Text>
            </Pressable>
          </View>

          {errorMessage ? (
            <Text style={styles.errorText} accessibilityLiveRegion="polite">
              {errorMessage}
            </Text>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.loginButton,
              submitting ? styles.loginButtonDisabled : null,
              pressed && !submitting ? styles.loginButtonPressed : null,
            ]}
            onPress={handleLogin}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel="Giriş yap"
            accessibilityState={{ disabled: submitting }}
          >
            <Text style={styles.loginButtonText}>
              {submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </Text>
          </Pressable>
        </View>

        <View
          style={styles.demoCard}
          accessibilityRole="summary"
          accessibilityLabel="Eğitim demo hesabı bilgileri"
        >
          <Text style={styles.demoTitle}>Eğitim Demo Hesabı</Text>
          <Text style={styles.demoLine}>Kullanıcı adı: {DEMO_USERNAME}</Text>
          <Text style={styles.demoLine}>Şifre: {DEMO_PASSWORD}</Text>
          <Text style={styles.demoNote}>
            Yerel demo doğrulaması. İnternet bağlantısı gerektirmez.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.hero,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    ...shadow.card,
  },
  cardTitle: {
    ...typography.section,
    marginBottom: spacing.sm,
  },
  cardHint: {
    ...typography.meta,
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 48,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  passwordInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 48,
    fontSize: 15,
    color: colors.textPrimary,
  },
  toggleButton: {
    minHeight: 48,
    minWidth: 72,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleButtonPressed: {
    backgroundColor: colors.borderSubtle,
    opacity: pressableOpacity.pressed,
  },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  errorText: {
    fontSize: 14,
    color: colors.danger,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  loginButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  loginButtonPressed: {
    backgroundColor: colors.primaryDark,
    opacity: pressableOpacity.pressed,
  },
  loginButtonDisabled: {
    opacity: pressableOpacity.disabled,
  },
  loginButtonText: {
    ...typography.button,
    fontSize: 16,
  },
  demoCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  demoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  demoLine: {
    ...typography.meta,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    lineHeight: 20,
  },
  demoNote: {
    ...typography.meta,
    marginTop: spacing.sm,
    lineHeight: 20,
  },
});
