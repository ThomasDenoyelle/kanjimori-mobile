import { useAuth } from '@/contexts/auth-context';
import { fetchQuizzes, Quiz } from '@/lib/api/quizzes';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function QuizListScreen() {
  const { user, signOut } = useAuth();
  // Marges de sécurité (encoche, barre d'état) : le contenu ne passe pas dessous
  const insets = useSafeAreaInsets();

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setQuizzes(await fetchQuizzes());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Impossible de charger les quiz.');
    }
  }, []);

  useEffect(() => {
    load().finally(() => setIsLoading(false));
  }, [load]);

  async function refresh() {
    setIsRefreshing(true);
    await load();
    setIsRefreshing(false);
  }

  return (
    <View className="flex-1 bg-base-200" style={{ paddingTop: insets.top }}>
      {/* En-tête */}
      <View className="flex-row items-center justify-between px-6 pb-4 pt-2">
        <View>
          <Text className="text-3xl font-bold text-primary">KanjiMori</Text>
          {user?.firstname && (
            <Text className="text-base text-base-content/60">Bonjour {user.firstname} !</Text>
          )}
        </View>
        <Pressable onPress={signOut} hitSlop={12} accessibilityLabel="Se déconnecter">
          <Ionicons name="log-out-outline" size={26} color="#ffffff" />
        </Pressable>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#7c3aed" size="large" />
        </View>
      ) : (
        <FlatList
          data={quizzes}
          keyExtractor={(quiz) => String(quiz.id)}
          contentContainerStyle={{ gap: 12, paddingHorizontal: 24, paddingBottom: insets.bottom + 24 }}
          // Tirer la liste vers le bas pour la recharger
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor="#ffffff" />}
          ListHeaderComponent={
            error ? <Text className="mb-2 text-center text-error">{error}</Text> : undefined
          }
          ListEmptyComponent={
            error ? undefined : (
              <Text className="mt-10 text-center text-base-content/60">
                Aucun quiz pour l’instant. Crée-en un sur le site !
              </Text>
            )
          }
          renderItem={({ item }) => <QuizRow quiz={item} isMine={item.author?.id === user?.id} />}
        />
      )}
    </View>
  );
}

function QuizRow({ quiz, isMine }: { quiz: Quiz; isMine: boolean }) {
  const count = quiz.questions.length;

  return (
    <Pressable
      className="flex-row items-center gap-4 rounded-2xl bg-primary-container p-5"
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      onPress={() => router.push(`/quiz/${quiz.id}`)}
    >
      <View className="flex-1 gap-1">
        <Text className="text-lg font-bold text-primary-container-content" numberOfLines={2}>
          {quiz.title}
        </Text>
        <Text className="text-sm text-primary-container-content/60">
          {count} question{count > 1 ? 's' : ''}
          {!isMine && quiz.author?.firstname ? ` · par ${quiz.author.firstname}` : ''}
          {quiz.isPublic ? ' · public' : ''}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color="#a78bfa" />
    </Pressable>
  );
}
