import BackLink from '@/components/BackLink';
import FormField from '@/components/FormField';
import Screen, { ScreenTitle, SectionTitle } from '@/components/Screen';
import { useAuth } from '@/contexts/auth-context';
import { useApiData } from '@/hooks/use-api-data';
import { useConfirmLeave } from '@/hooks/use-confirm-leave';
import { AccountInput, Me, MIN_PASSWORD_LENGTH } from '@/lib/api/auth';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, Text, View } from 'react-native';

export default function EditAccountScreen() {
  const { user, refreshUser } = useAuth();
  const { error, isRefreshing, refresh } = useApiData(refreshUser);

  // Profil pas encore connu (rare) : le formulaire lit ses valeurs de départ une seule fois
  if (!user) {
    return (
      <Screen isLoading error={error} isRefreshing={isRefreshing} onRefresh={refresh}>
        <BackLink />
      </Screen>
    );
  }
  return <AccountForm me={user} />;
}

function AccountForm({ me }: { me: Me }) {
  const { updateAccount } = useAuth();
  // Valeurs de départ gardées à part : « me » peut être rafraîchi pendant la saisie
  const [initial] = useState({ firstname: me.firstname ?? '', lastname: me.lastname ?? '', email: me.email });
  const [firstname, setFirstname] = useState(initial.firstname);
  const [lastname, setLastname] = useState(initial.lastname);
  const [email, setEmail] = useState(initial.email);
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const hasNewEmail = email.trim() !== initial.email;
  // L'email et le mot de passe donnent accès au compte : Symfony exige le mot de passe actuel
  const needsPassword = hasNewEmail || newPassword !== '';
  const isDirty = needsPassword || firstname !== initial.firstname || lastname !== initial.lastname;
  const cancel = useConfirmLeave({ isDirty, isSaving });

  function findError(): string | null {
    if (firstname.trim() === '' || lastname.trim() === '') return 'Le prénom et le nom sont obligatoires.';
    if (email.trim() === '') return "L'email est obligatoire.";
    if (newPassword !== '' && newPassword.length < MIN_PASSWORD_LENGTH) {
      return `Le nouveau mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`;
    }
    if (newPassword !== confirmation) return 'Les deux nouveaux mots de passe sont différents.';
    if (needsPassword && currentPassword === '') return 'Entre ton mot de passe actuel pour confirmer.';
    return null;
  }

  async function save() {
    if (!isDirty) {
      router.back();
      return;
    }
    const problem = findError();
    setError(problem);
    if (problem) return;

    Keyboard.dismiss();
    setIsSaving(true);
    try {
      const input: AccountInput = { firstname: firstname.trim(), lastname: lastname.trim() };
      if (hasNewEmail) input.email = email.trim();
      if (newPassword !== '') input.plainPassword = newPassword;
      if (needsPassword) input.currentPassword = currentPassword;
      await updateAccount(input);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Enregistrement impossible.');
      setIsSaving(false);
    }
  }

  return (
    <Screen>
      <Pressable className="self-start py-2" onPress={cancel} hitSlop={8}>
        <Text className="text-base font-semibold text-secondary">Annuler</Text>
      </Pressable>

      <ScreenTitle>Modifier mon compte</ScreenTitle>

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
      </View>

      <View className="gap-4">
        <SectionTitle>Changer de mot de passe</SectionTitle>
        <FormField
          label="Nouveau mot de passe (facultatif)"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />
        {newPassword !== '' && (
          <FormField
            label="Confirme le nouveau mot de passe"
            value={confirmation}
            onChangeText={setConfirmation}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
          />
        )}
      </View>

      {needsPassword && (
        <View className="gap-3 rounded-2xl bg-primary-container p-4">
          <Text className="text-sm text-primary-container-content/80">
            Pour changer ton email ou ton mot de passe, entre ton mot de passe actuel. Tes autres appareils mobiles
            seront déconnectés.
          </Text>
          <FormField
            label="Mot de passe actuel"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
          />
        </View>
      )}

      {error && <Text className="text-center text-error">{error}</Text>}

      <Pressable
        className={`items-center rounded-xl py-4 ${isSaving ? 'bg-primary/40' : 'bg-primary'}`}
        onPress={save}
        disabled={isSaving}
      >
        {isSaving ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text className="text-lg font-bold text-primary-content">Enregistrer</Text>
        )}
      </Pressable>
    </Screen>
  );
}
