import BackLink from '@/components/BackLink';
import FormField from '@/components/FormField';
import Screen, { ScreenTitle } from '@/components/Screen';
import { useAuth } from '@/contexts/auth-context';
import { MIN_PASSWORD_LENGTH, register } from '@/lib/api/auth';
import { SITE_URL } from '@/lib/api/config';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, Linking, Pressable, Text, View } from 'react-native';

export default function RegisterScreen() {
  const { signIn } = useAuth();
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [hasAccepted, setHasAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function findError(): string | null {
    if (firstname.trim() === '' || lastname.trim() === '') return 'Le prénom et le nom sont obligatoires.';
    if (email.trim() === '') return "L'email est obligatoire.";
    if (password.length < MIN_PASSWORD_LENGTH) {
      return `Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`;
    }
    if (password !== confirmation) return 'Les deux mots de passe sont différents.';
    if (!hasAccepted) return "Accepte les conditions d'utilisation pour continuer.";
    return null;
  }

  async function submit() {
    const problem = findError();
    setError(problem);
    if (problem) return;

    Keyboard.dismiss();
    setIsSubmitting(true);
    try {
      await register({
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        email: email.trim(),
        plainPassword: password,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Inscription impossible.');
      setIsSubmitting(false);
      return;
    }

    try {
      // Pas de navigation à faire : une fois connecté, le layout affiche l'accueil
      await signIn(email, password);
    } catch {
      // Le compte existe déjà : relancer l'inscription afficherait « email déjà pris »
      Alert.alert('Compte créé', 'Connecte-toi avec ton email et ton mot de passe.');
      router.back();
    }
  }

  return (
    <Screen>
      <BackLink />
      <ScreenTitle>Créer un compte</ScreenTitle>

      <View className="gap-4">
        <FormField label="Prénom" value={firstname} onChangeText={setFirstname} autoComplete="given-name" />
        <FormField label="Nom" value={lastname} onChangeText={setLastname} autoComplete="family-name" />
        <FormField
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <FormField
          label={`Mot de passe (${MIN_PASSWORD_LENGTH} caractères minimum)`}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />
        <FormField
          label="Confirme le mot de passe"
          value={confirmation}
          onChangeText={setConfirmation}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />
      </View>

      <View className="gap-3">
        <Pressable
          className="flex-row items-center gap-3"
          onPress={() => setHasAccepted((prev) => !prev)}
          hitSlop={8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: hasAccepted }}
        >
          <Ionicons name={hasAccepted ? 'checkbox' : 'square-outline'} size={26} color={hasAccepted ? '#a78bfa' : '#ffffff99'} />
          <Text className="flex-1 text-base text-base-content">J’accepte les conditions d’utilisation</Text>
        </Pressable>
        <View className="flex-row flex-wrap gap-x-6 gap-y-3">
          <SiteLink label="Mentions légales" path="/legal-mentions" />
          <SiteLink label="Confidentialité" path="/privacy" />
        </View>
      </View>

      {error && <Text className="text-center text-error">{error}</Text>}

      <Pressable
        className={`items-center rounded-xl py-4 ${isSubmitting ? 'bg-primary/40' : 'bg-primary'}`}
        onPress={submit}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text className="text-lg font-bold text-primary-content">M’inscrire</Text>
        )}
      </Pressable>
    </Screen>
  );
}

/** Lien vers une page du site, ouverte dans le navigateur. */
function SiteLink({ label, path }: { label: string; path: string }) {
  return (
    <Text
      className="py-1 text-sm text-secondary underline"
      onPress={() => Linking.openURL(`${SITE_URL}${path}`)}
      accessibilityRole="link"
    >
      {label}
    </Text>
  );
}
