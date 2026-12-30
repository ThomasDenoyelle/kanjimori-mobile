import { FolderRow, QuizRow } from '@/components/ListRow';
import Screen, { EmptyText, ScreenTitle } from '@/components/Screen';
import SegmentedControl from '@/components/SegmentedControl';
import { useAuth } from '@/contexts/auth-context';
import { useApiData } from '@/hooks/use-api-data';
import { fetchMe } from '@/lib/api/auth';
import { fetchJoinedClasses } from '@/lib/api/folders';
import { fetchPublicQuizzes } from '@/lib/api/quizzes';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

type CommunityView = 'classes' | 'quizzes';

export default function CommunityScreen() {
  const { user } = useAuth();
  const [view, setView] = useState<CommunityView>('classes');

  const fetchCommunity = useCallback(async () => {
    const { id } = user ?? (await fetchMe());
    const [classes, quizzes] = await Promise.all([fetchJoinedClasses(id), fetchPublicQuizzes(id)]);
    return { classes, quizzes };
  }, [user]);
  const { data, error, isRefreshing, refresh } = useApiData(fetchCommunity);

  return (
    <Screen isLoading={!data} error={error} isRefreshing={isRefreshing} onRefresh={refresh}>
      <ScreenTitle>Communauté</ScreenTitle>
      <SegmentedControl
        options={[
          { value: 'classes', label: 'Mes classes' },
          { value: 'quizzes', label: 'Quiz publics' },
        ]}
        value={view}
        onChange={setView}
      />

      {data && view === 'classes' && (
        <View className="gap-3">
          {data.classes.length === 0 && <EmptyText>Tu n’es membre d’aucune classe pour l’instant.</EmptyText>}
          {data.classes.map((folder) => (
            <FolderRow key={folder.id} folder={folder} showAuthor />
          ))}
        </View>
      )}

      {data && view === 'quizzes' && (
        <View className="gap-3">
          {data.quizzes.length === 0 && <EmptyText>Personne n’a encore partagé de quiz.</EmptyText>}
          {data.quizzes.map((quiz) => (
            <QuizRow key={quiz.id} quiz={quiz} showAuthor />
          ))}
        </View>
      )}
    </Screen>
  );
}
