import KanjiCard from '@/components/KanjiCard';
import QuizHeader from '@/components/QuizHeader';
import QuizSummary from '@/components/QuizSummary';
import { SAMPLE_KANJIS } from '@/data/sample-kanjis';
import { GameMode } from '@/types/kanji';
import { shuffle } from '@/utils/shuffle';
import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, Text } from 'react-native';

// Mode fixe pour l'instant : on le rendra choisissable plus tard
const MODE: GameMode = 'reading';

export default function HomeScreen() {
  // Fonction passée à useState : le mélange n'est fait qu'une fois, à la création de l'écran
  const [kanjis, setKanjis] = useState(() => shuffle(SAMPLE_KANJIS));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [hasAnswered, setHasAnswered] = useState(false);

  // État dérivé : calculé à chaque rendu au lieu d'être stocké
  const total = kanjis.length;
  const isFinished = currentIndex >= total;
  const currentKanji = kanjis[currentIndex];
  const isLastQuestion = currentIndex === total - 1;
  // La barre avance dès que la question en cours est validée
  const progress = (currentIndex + (hasAnswered ? 1 : 0)) / total;

  function handleAnswered(allCorrect: boolean) {
    setHasAnswered(true);
    if (allCorrect) {
      setScore((prev) => prev + 1);
    }
  }

  function goToNext() {
    setCurrentIndex((prev) => prev + 1);
    setHasAnswered(false);
  }

  function restart() {
    setKanjis(shuffle(SAMPLE_KANJIS));
    setCurrentIndex(0);
    setScore(0);
    setHasAnswered(false);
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

        {isFinished ? (
          <QuizSummary score={score} total={total} onRestart={restart} />
        ) : (
          <>
            <QuizHeader
              questionNumber={currentIndex + 1}
              total={total}
              progress={progress}
              score={score}
              mode={MODE}
            />

            {/* key change à chaque question : React recrée la carte,
                donc réponses, retournement et animation repartent de zéro */}
            <KanjiCard
              key={currentIndex}
              mode={MODE}
              {...currentKanji}
              onAnswered={handleAnswered}
            />

            {hasAnswered && (
              <Pressable className="w-80 items-center rounded-xl bg-primary py-3" onPress={goToNext}>
                <Text className="text-lg font-bold text-primary-content">
                  {isLastQuestion ? 'Voir le résultat' : 'Question suivante'}
                </Text>
              </Pressable>
            )}
          </>
        )}
      </Pressable>
    </KeyboardAvoidingView>
  );
}
