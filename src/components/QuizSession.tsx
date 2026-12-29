import KanjiCard from '@/components/KanjiCard';
import QuizHeader from '@/components/QuizHeader';
import QuizSummary, { SaveStatus } from '@/components/QuizSummary';
import { QuestionResult } from '@/lib/api/quizzes';
import { Answers, GameMode, Kanji } from '@/types/kanji';
import { shuffle } from '@/utils/shuffle';
import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, Text } from 'react-native';

type QuizSessionProps = {
  title: string;
  questions: Kanji[];
  mode: GameMode;
  shuffleQuestions: boolean;
  /** Appelée une fois la dernière question passée, avec tous les résultats. */
  onFinish: (results: QuestionResult[]) => void;
  saveStatus: SaveStatus;
  onRetrySave: () => void;
  onRestart: () => void;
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
  onRestart,
  onQuit,
}: QuizSessionProps) {
  // Fonction passée à useState : l'ordre n'est calculé qu'une fois, au début de la session
  const [kanjis] = useState(() => (shuffleQuestions ? shuffle(questions) : questions));
  const [currentIndex, setCurrentIndex] = useState(0);
  // Résultat de chaque question déjà validée, dans l'ordre de la session
  const [results, setResults] = useState<QuestionResult[]>([]);

  // État dérivé
  const total = kanjis.length;
  const isFinished = currentIndex >= total;
  const currentKanji = kanjis[currentIndex];
  const hasAnswered = results.length > currentIndex;
  const isLastQuestion = currentIndex === total - 1;
  const score = results.filter((result) => result.isCorrect).length;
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

  return (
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
        <Text className="w-80 text-center text-2xl font-bold text-base-content" numberOfLines={2}>
          {title}
        </Text>

        {isFinished ? (
          <QuizSummary
            score={score}
            total={total}
            saveStatus={saveStatus}
            onRetrySave={onRetrySave}
            onRestart={onRestart}
            onQuit={onQuit}
          />
        ) : (
          <>
            <QuizHeader
              questionNumber={currentIndex + 1}
              total={total}
              progress={progress}
              score={score}
              mode={mode}
            />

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
      </Pressable>
    </KeyboardAvoidingView>
  );
}
