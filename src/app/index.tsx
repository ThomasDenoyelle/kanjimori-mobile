import KanjiCard from '@/components/KanjiCard';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, Text } from 'react-native';

export default function HomeScreen() {
  return (
    // Remonte le contenu quand le clavier s'ouvre.
    // iOS : on ajoute du padding en bas. Android : le système redimensionne déjà la fenêtre.
    <KeyboardAvoidingView
      className="flex-1 bg-base-200"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Toucher le fond ferme le clavier */}
      <Pressable
        className="flex-1 items-center justify-center gap-6"
        onPress={Keyboard.dismiss}
        accessible={false}
      >
        <Text className="text-4xl font-bold text-primary">KanjiMori</Text>
        <KanjiCard mode="reading" kanji="水" reading="みず" translation="eau" />
      </Pressable>
    </KeyboardAvoidingView>
  );
}
