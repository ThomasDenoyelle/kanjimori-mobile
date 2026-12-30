import BackLink from '@/components/BackLink';
import QuizSession from '@/components/QuizSession';
import { SaveStatus } from '@/components/QuizSummary';
import { RetryButton } from '@/components/Screen';
import { ALL_FIELDS, FIELD_LABELS } from '@/constants/game';
import { useAuth } from '@/contexts/auth-context';
import { useApiData } from '@/hooks/use-api-data';
import { deleteQuiz, fetchQuiz, QuestionResult, saveQuizAttempt } from '@/lib/api/quizzes';
import { GameMode, Kanji } from '@/types/kanji';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function QuizScreen() {
  // [id] dans le nom du fichier : Expo Router met la valeur de l'URL dans les paramètres
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();

  const { user } = useAuth();

  // Rechargé au retour sur l'écran, pour afficher le quiz qu'on vient de modifier
  const loadQuiz = useCallback(() => fetchQuiz(id), [id]);
  const { data: quiz, error, refresh } = useApiData(loadQuiz, { reloadOnFocus: true });
  const [isDeleting, setIsDeleting] = useState(false);

  // Réglages choisis avant de jouer, comme sur le site
  const [mode, setMode] = useState<GameMode>('kanji');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);

  // Changer sessionKey recrée QuizSession : c'est notre « Rejouer » (même astuce que key sur la carte)
  const [sessionKey, setSessionKey] = useState(0);
  // Questions à rejouer. null = tout le quiz
  const [mistakes, setMistakes] = useState<Kanji[] | null>(null);
  const [results, setResults] = useState<QuestionResult[] | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');

  async function remove() {
    if (!quiz) return;
    setIsDeleting(true);
    try {
      await deleteQuiz(quiz.id);
      router.back();
    } catch (e) {
      setIsDeleting(false);
      Alert.alert('Suppression impossible', e instanceof Error ? e.message : undefined);
    }
  }

  function confirmRemove() {
    Alert.alert(
      'Supprimer ce quiz ?',
      'Ses questions et toutes les parties jouées dessus seront effacées définitivement.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: remove },
      ],
    );
  }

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

  /** Nouvelle partie, avec tout le quiz ou seulement les questions données. */
  function restart(questions: Kanji[] | null) {
    setMistakes(questions);
    setResults(null);
    setSaveStatus('idle');
    setSessionKey((prev) => prev + 1);
  }

  if (error && !quiz) {
    return (
      <Centered>
        <Text className="text-center text-error">{error}</Text>
        <RetryButton onPress={refresh} />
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
        {/* Pendant la partie, pas de retour par balayage : il perdrait les réponses sans prévenir */}
        <Stack.Screen options={{ gestureEnabled: results !== null }} />
        <QuizSession
          key={sessionKey}
          title={mistakes ? 'Mes erreurs' : quiz.title}
          questions={mistakes ?? quiz.questions}
          mode={mode}
          shuffleQuestions={shuffleQuestions}
          onFinish={handleFinish}
          saveStatus={saveStatus}
          onRetrySave={() => results && save(results)}
          onReplayMistakes={restart}
          onRestart={() => restart(null)}
          onAbandon={() => {
            setMistakes(null);
            setIsPlaying(false);
          }}
          onQuit={() => router.back()}
        />
      </View>
    );
  }

  // Écran de réglages avant la partie
  const count = quiz.questions.length;
  // Symfony vérifie aussi que l'on est l'auteur : ici, on évite juste d'afficher les boutons
  const isMine = user !== null && quiz.author?.id === user.id;

  return (
    <View className="flex-1 bg-base-200 px-8" style={{ paddingTop: insets.top + 8 }}>
      <Stack.Screen options={{ gestureEnabled: true }} />
      <View className="flex-row items-center justify-between">
        <BackLink />
        {isMine && (
          <View className="flex-row items-center gap-6">
            <Pressable
              onPress={() => router.push(`/quiz/edit/${quiz.id}`)}
              disabled={isDeleting}
              hitSlop={12}
              accessibilityLabel="Modifier le quiz"
            >
              <Ionicons name="create-outline" size={24} color="#a78bfa" />
            </Pressable>
            <Pressable
              onPress={confirmRemove}
              disabled={isDeleting}
              hitSlop={12}
              accessibilityLabel="Supprimer le quiz"
            >
              {isDeleting ? (
                <ActivityIndicator color="#ff5252" />
              ) : (
                <Ionicons name="trash-outline" size={24} color="#ff5252" />
              )}
            </Pressable>
          </View>
        )}
      </View>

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
