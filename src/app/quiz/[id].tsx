import QuizSession from '@/components/QuizSession';
import { SaveStatus } from '@/components/QuizSummary';
import { ALL_FIELDS, FIELD_LABELS } from '@/constants/game';
import { fetchQuiz, Quiz, QuestionResult, saveQuizAttempt } from '@/lib/api/quizzes';
import { GameMode } from '@/types/kanji';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function QuizScreen() {
  // [id] dans le nom du fichier : Expo Router met la valeur de l'URL dans les paramètres
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Réglages choisis avant de jouer, comme sur le site
  const [mode, setMode] = useState<GameMode>('kanji');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);

  // Changer sessionKey recrée QuizSession : c'est notre « Rejouer » (même astuce que key sur la carte)
  const [sessionKey, setSessionKey] = useState(0);
  const [results, setResults] = useState<QuestionResult[] | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');

  useEffect(() => {
    let cancelled = false;
    fetchQuiz(id)
      .then((data) => !cancelled && setQuiz(data))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Quiz introuvable.'));
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function save(sessionResults: QuestionResult[]) {
    if (!quiz) return;
    setSaveStatus('saving');
    try {
      await saveQuizAttempt(quiz.id, mode, sessionResults);
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
    }
  }

  function handleFinish(sessionResults: QuestionResult[]) {
    setResults(sessionResults);
    save(sessionResults);
  }

  function restart() {
    setResults(null);
    setSaveStatus('idle');
    setSessionKey((prev) => prev + 1);
  }

  if (error) {
    return (
      <Centered>
        <Text className="text-center text-error">{error}</Text>
        <BackLink />
      </Centered>
    );
  }

  if (!quiz) {
    return (
      <Centered>
        <ActivityIndicator color="#7c3aed" size="large" />
      </Centered>
    );
  }

  if (quiz.questions.length === 0) {
    return (
      <Centered>
        <Text className="text-center text-base-content/70">Ce quiz n’a pas encore de questions.</Text>
        <BackLink />
      </Centered>
    );
  }

  if (isPlaying) {
    return (
      <View className="flex-1 bg-base-200" style={{ paddingTop: insets.top }}>
        <QuizSession
          key={sessionKey}
          title={quiz.title}
          questions={quiz.questions}
          mode={mode}
          shuffleQuestions={shuffleQuestions}
          onFinish={handleFinish}
          saveStatus={saveStatus}
          onRetrySave={() => results && save(results)}
          onRestart={restart}
          onQuit={() => router.back()}
        />
      </View>
    );
  }

  // Écran de réglages avant la partie
  const count = quiz.questions.length;

  return (
    <View className="flex-1 bg-base-200 px-8" style={{ paddingTop: insets.top + 8 }}>
      <BackLink />

      <View className="flex-1 justify-center gap-8">
        <View className="items-center gap-2">
          <Text className="text-center text-3xl font-bold text-base-content">{quiz.title}</Text>
          <Text className="text-base text-base-content/60">
            {count} question{count > 1 ? 's' : ''}
          </Text>
        </View>

        <View className="gap-3">
          <Text className="text-sm font-semibold uppercase tracking-widest text-base-content/60">
            Mode de jeu
          </Text>
          <Text className="text-sm text-base-content/50">Le champ affiché ; tu devines les deux autres.</Text>
          <View className="flex-row gap-2">
            {ALL_FIELDS.map((field) => (
              <Pressable
                key={field}
                className={`flex-1 items-center rounded-xl border-2 py-3 ${
                  mode === field ? 'border-primary bg-primary' : 'border-base-content/20'
                }`}
                onPress={() => setMode(field)}
              >
                <Text
                  className={`font-bold ${mode === field ? 'text-primary-content' : 'text-base-content'}`}
                >
                  {FIELD_LABELS[field]}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-base text-base-content">Mélanger les questions</Text>
          <Switch
            value={shuffleQuestions}
            onValueChange={setShuffleQuestions}
            trackColor={{ true: '#7c3aed', false: '#15191e' }}
          />
        </View>

        <Pressable className="items-center rounded-xl bg-primary py-4" onPress={() => setIsPlaying(true)}>
          <Text className="text-lg font-bold text-primary-content">Commencer</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <View className="flex-1 items-center justify-center gap-6 bg-base-200 px-8">{children}</View>;
}

function BackLink() {
  return (
    <Pressable className="flex-row items-center gap-1 self-start py-2" onPress={() => router.back()} hitSlop={8}>
      <Ionicons name="chevron-back" size={22} color="#a78bfa" />
      <Text className="text-base font-semibold text-secondary">Quiz</Text>
    </Pressable>
  );
}
