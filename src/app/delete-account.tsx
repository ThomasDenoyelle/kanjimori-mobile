import BackLink from '@/components/BackLink';
import Screen, { ScreenTitle } from '@/components/Screen';
import { useAuth } from '@/contexts/auth-context';
import { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, Text, TextInput, View } from 'react-native';

// Mot à recopier : un simple « OK » se touche trop vite pour une action irréversible
const CONFIRMATION_WORD = 'SUPPRIMER';

const CONSEQUENCES = [
  'Tes quiz, même ceux que d’autres utilisent',
  'Tes dossiers et tes classes, avec leurs membres',
  'Tes fiches de vocabulaire et ton historique de parties',
];

export default function DeleteAccountScreen() {
  const { deleteAccount } = useAuth();
  const [word, setWord] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isConfirmed = word.trim().toUpperCase() === CONFIRMATION_WORD;

  async function confirm() {
    Keyboard.dismiss();
    setError(null);
    setIsDeleting(true);
    try {
      // Une fois le compte supprimé, le layout affiche tout seul l'écran de connexion
      await deleteAccount();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Suppression impossible.');
      setIsDeleting(false);
    }
  }

  return (
    <Screen>
      <BackLink />
      <ScreenTitle>Supprimer mon compte</ScreenTitle>

      <View className="gap-3 rounded-2xl border-2 border-error p-4">
        <Text className="text-base font-bold text-base-content">Seront effacés définitivement :</Text>
        {CONSEQUENCES.map((text) => (
          <Text key={text} className="text-base text-base-content/80">
            • {text}
          </Text>
        ))}
        <Text className="text-base text-base-content/80">
          Ton compte disparaîtra aussi du site. Personne ne pourra le récupérer.
        </Text>
      </View>

      <View className="gap-2">
        <Text className="text-base text-base-content">Écris {CONFIRMATION_WORD} pour confirmer</Text>
        <TextInput
          className="rounded-xl border-2 border-base-content/20 bg-base-100 px-4 py-3 text-lg text-base-content"
          value={word}
          onChangeText={setWord}
          accessibilityLabel={`Écris ${CONFIRMATION_WORD} pour confirmer`}
          autoCapitalize="characters"
          autoCorrect={false}
        />
      </View>

      {error && <Text className="text-center text-error">{error}</Text>}

      <Pressable
        className="items-center rounded-xl bg-error py-4"
        style={{ opacity: isConfirmed && !isDeleting ? 1 : 0.4 }}
        onPress={confirm}
        disabled={!isConfirmed || isDeleting}
      >
        {isDeleting ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text className="text-lg font-bold text-error-content">Supprimer définitivement</Text>
        )}
      </Pressable>
    </Screen>
  );
}
