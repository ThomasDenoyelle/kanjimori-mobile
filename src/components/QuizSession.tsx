import KanjiCard from '@/components/KanjiCard';
import QuizHeader from '@/components/QuizHeader';
import QuizMistakes from '@/components/QuizMistakes';
import QuizSummary, { SaveStatus } from '@/components/QuizSummary';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { QuestionResult } from '@/lib/api/quizzes';
import { Answers, GameMode, Kanji } from '@/types/kanji';
import { shuffle } from '@/utils/shuffle';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

type QuizSessionProps = {
  title: string;
  questions: Kanji[];
  mode: GameMode;
  shuffleQuestions: boolean;
  /** Appelée une fois la dernière question passée, avec tous les résultats. */
  onFinish: (results: QuestionResult[]) => void;
  saveStatus: SaveStatus;
  onRetrySave: () => void;
  /** Relance une partie avec ces seules questions. */
  onReplayMistakes: (questions: Kanji[]) => void;
  onRestart: () => void;
  /** Quitter en cours de partie. */
  onAbandon: () => void;
  /** Quitter depuis l'écran de résultat. */
  onQuit: () => void;
};

export default function QuizSession({
  title,
  questions,
  mode,
  shuffleQuestions,
  onFinish,
  saveStatus,
  onRetrySave,
  onReplayMistakes,
  onRestart,
  onAbandon,
  onQuit,
}: QuizSessionProps) {
  // Fonction passée à useState : l'ordre n'est calculé qu'une fois, au début de la session
  const [kanjis] = useState(() => (shuffleQuestions ? shuffle(questions) : questions));
  const [currentIndex, setCurrentIndex] = useState(0);
  // Résultat de chaque question déjà validée, dans l'ordre de la session
  const [results, setResults] = useState<QuestionResult[]>([]);

  const isKeyboardVisible = useKeyboardVisible();

  // État dérivé
  const total = kanjis.length;
  const isFinished = currentIndex >= total;
  const currentKanji = kanjis[currentIndex];
  const hasAnswered = results.length > currentIndex;
  const isLastQuestion = currentIndex === total - 1;
  const mistakes = results.filter((result) => !result.isCorrect);
  const score = results.length - mistakes.length;
  const progress = results.length / total;

  function handleAnswered({ allCorrect, answers }: { allCorrect: boolean; answers: Answers }) {
    setResults((prev) => [...prev, { question: currentKanji, answers, isCorrect: allCorrect }]);
  }

  function goToNext() {
    if (isLastQuestion) {
      onFinish(results);
    }
    setCurrentIndex((prev) => prev + 1);
  }

  function abandon() {
    // Rien n'a encore été répondu : pas besoin de demander
    if (results.length === 0) {
      onAbandon();
      return;
    }
    Alert.alert('Quitter la partie ?', 'Tes réponses ne seront pas enregistrées.', [
      { text: 'Continuer', style: 'cancel' },
      { text: 'Quitter', style: 'destructive', onPress: onAbandon },
    ]);
  }

  // Bouton retour d'Android : même comportement que la croix
  useEffect(() => {
    if (isFinished) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      abandon();
      return true;
    });
    return () => subscription.remove();
  });

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-base-200"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Barre du haut, toujours visible. Les deux côtés ont la même largeur : le titre reste centré */}
      <View className="flex-row items-center gap-3 px-6 py-2">
        <View className="w-8">
          {!isFinished && (
            <Pressable onPress={abandon} hitSlop={12} accessibilityLabel="Quitter la partie">
              <Ionicons name="close" size={28} color="#ffffff" />
            </Pressable>
          )}
        </View>
        <Text className="flex-1 text-center text-xl font-bold text-base-content" numberOfLines={1}>
          {title}
        </Text>
        <View className="w-8" />
      </View>

      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
          paddingVertical: 16,
        }}
        // Toucher le fond ferme le clavier, toucher un bouton l'active du premier coup
        keyboardShouldPersistTaps="handled"
      >
        {isFinished ? (
          <>
            <QuizSummary
              score={score}
              total={total}
              saveStatus={saveStatus}
              onRetrySave={onRetrySave}
              mistakeCount={mistakes.length}
              onReplayMistakes={() => onReplayMistakes(mistakes.map((mistake) => mistake.question))}
              onRestart={onRestart}
              onQuit={onQuit}
            />
            {mistakes.length > 0 && <QuizMistakes mistakes={mistakes} mode={mode} />}
          </>
        ) : (
          <>
            {/* Caché pendant la saisie : la carte et « Valider » tiennent au-dessus du clavier */}
            {!isKeyboardVisible && (
              <QuizHeader
                questionNumber={currentIndex + 1}
                total={total}
                progress={progress}
                score={score}
                mode={mode}
              />
            )}

            {/* key change à chaque question : React recrée la carte,
                donc réponses, retournement et animation repartent de zéro */}
            <KanjiCard key={currentIndex} mode={mode} {...currentKanji} onAnswered={handleAnswered} />

            {hasAnswered && (
              <Pressable className="w-80 items-center rounded-xl bg-primary py-3" onPress={goToNext}>
                <Text className="text-lg font-bold text-primary-content">
                  {isLastQuestion ? 'Voir le résultat' : 'Question suivante'}
                </Text>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
