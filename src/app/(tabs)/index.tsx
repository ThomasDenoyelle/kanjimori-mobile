import CreateFab from '@/components/CreateFab';
import ListRow from '@/components/ListRow';
import Screen, { EmptyText, ScreenTitle, SectionTitle } from '@/components/Screen';
import { useAuth } from '@/contexts/auth-context';
import { useApiData } from '@/hooks/use-api-data';
import { fetchRecentAttempts } from '@/lib/api/quizzes';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

const MAX_ATTEMPTS = 5;

function formatDay(date: string): string {
  return new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}

export default function HomeScreen() {
  const { user } = useAuth();
  // Rechargé à chaque retour : la partie qu'on vient de finir apparaît tout de suite
  const { data: attempts, error, isRefreshing, refresh } = useApiData(fetchRecentAttempts, {
    reloadOnFocus: true,
  });

  return (
    <View className="flex-1">
      <Screen isLoading={!attempts} error={error} isRefreshing={isRefreshing} onRefresh={refresh} hasFab>
        <View className="gap-1">
          <Text className="text-lg font-bold text-primary">KanjiMori</Text>
          <ScreenTitle>Bonjour{user?.firstname ? ` ${user.firstname}` : ''} !</ScreenTitle>
          <Text className="text-base text-base-content/60">Prêt à réviser ?</Text>
        </View>

        <Pressable
          className="items-center rounded-xl bg-primary py-4"
          onPress={() => router.navigate('/library')}
        >
          <Text className="text-lg font-bold text-primary-content">Choisir un quiz</Text>
        </Pressable>

        {attempts && (
          <View className="gap-3">
            <SectionTitle>Dernières parties</SectionTitle>
            {attempts.length === 0 && <EmptyText>Tes parties terminées apparaîtront ici.</EmptyText>}
            {attempts.slice(0, MAX_ATTEMPTS).map((attempt) => (
              <ListRow
                key={attempt.id}
                icon="refresh-outline"
                title={attempt.quiz.title}
                subtitle={`${attempt.score} / ${attempt.maxScore} · ${formatDay(attempt.createdAt)}`}
                onPress={() => router.push(`/quiz/${attempt.quiz.id}`)}
              />
            ))}
          </View>
        )}
      </Screen>
      <CreateFab aboveTabBar />
    </View>
  );
}
