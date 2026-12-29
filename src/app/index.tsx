import KanjiCard from '@/components/KanjiCard';
import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';

export default function HomeScreen() {
  // L'écran connaît le score : c'est la carte qui le prévient via onAnswered
  const [score, setScore] = useState(0);

  function handleAnswered(allCorrect: boolean) {
    if (allCorrect) {
      setScore((prev) => prev + 1);
    }
  }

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

        <View className="rounded-full border-2 border-base-content/30 px-4 py-1">
          <Text className="font-bold text-base-content">Score : {score}</Text>
        </View>

        <KanjiCard
          mode="reading"
          kanji="水"
          reading="みず"
          translation="eau"
          onAnswered={handleAnswered}
        />
      </Pressable>
    </KeyboardAvoidingView>
  );
}
