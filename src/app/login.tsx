import { useAuth } from '@/contexts/auth-context';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';

const INPUT_CLASSES =
  'rounded-xl border-2 border-base-content/20 bg-base-100 px-4 py-3 text-lg text-base-content';
const PLACEHOLDER_COLOR = '#ffffff66';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit = email.trim() !== '' && password !== '' && !isSubmitting;

  async function handleSubmit() {
    if (!canSubmit) return;
    Keyboard.dismiss();
    setError(null);
    setIsSubmitting(true);
    try {
      await signIn(email, password);
      // Pas de navigation à faire : le layout voit que l'on est connecté et affiche la liste
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connexion impossible.');
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-base-200"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Pressable className="flex-1 justify-center px-8" onPress={Keyboard.dismiss} accessible={false}>
        <View className="mb-10 items-center gap-2">
          <Text className="text-5xl font-bold text-primary">KanjiMori</Text>
          <Text className="text-base text-base-content/60">Connecte-toi avec ton compte du site</Text>
        </View>

        <View className="gap-4">
          <TextInput
            className={INPUT_CLASSES}
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor={PLACEHOLDER_COLOR}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
          />
          <TextInput
            className={INPUT_CLASSES}
            value={password}
            onChangeText={setPassword}
            placeholder="Mot de passe"
            placeholderTextColor={PLACEHOLDER_COLOR}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
          />

          {error && <Text className="text-center text-error">{error}</Text>}

          <Pressable
            className={`mt-2 items-center rounded-xl py-4 ${canSubmit ? 'bg-primary' : 'bg-primary/40'}`}
            onPress={handleSubmit}
            disabled={!canSubmit}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text className="text-lg font-bold text-primary-content">Se connecter</Text>
            )}
          </Pressable>

          <Pressable className="items-center py-2" onPress={() => router.push('/register')} disabled={isSubmitting} hitSlop={8}>
            <Text className="text-base text-base-content/60">
              Pas encore de compte ? <Text className="font-bold text-secondary">Crée-en un</Text>
            </Text>
          </Pressable>
        </View>
      </Pressable>
    </KeyboardAvoidingView>
  );
}
