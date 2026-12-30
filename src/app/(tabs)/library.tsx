import CreateFab from '@/components/CreateFab';
import { FolderRow, QuizRow } from '@/components/ListRow';
import Screen, { EmptyText, ScreenTitle } from '@/components/Screen';
import SegmentedControl from '@/components/SegmentedControl';
import { useAuth } from '@/contexts/auth-context';
import { useApiData } from '@/hooks/use-api-data';
import { fetchMe } from '@/lib/api/auth';
import { fetchMyFolders } from '@/lib/api/folders';
import { fetchMyQuizzes } from '@/lib/api/quizzes';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

type LibraryView = 'quizzes' | 'folders';

export default function LibraryScreen() {
  const { user } = useAuth();
  const [view, setView] = useState<LibraryView>('quizzes');

  const fetchLibrary = useCallback(async () => {
    // user peut manquer si le profil n'a pas pu être chargé au démarrage
    const { id } = user ?? (await fetchMe());
    const [quizzes, folders] = await Promise.all([fetchMyQuizzes(id), fetchMyFolders(id)]);
    return { quizzes, folders };
  }, [user]);
  const { data, error, isRefreshing, refresh } = useApiData(fetchLibrary, {
    // Un quiz qu'on vient de créer apparaît dès le retour sur cet écran
    reloadOnFocus: true,
  });

  return (
    <View className="flex-1">
      <Screen isLoading={!data} error={error} isRefreshing={isRefreshing} onRefresh={refresh} hasFab>
        <ScreenTitle>Bibliothèque</ScreenTitle>
        <SegmentedControl
          options={[
            { value: 'quizzes', label: 'Mes quiz' },
            { value: 'folders', label: 'Mes dossiers' },
          ]}
          value={view}
          onChange={setView}
        />

        {data && view === 'quizzes' && (
          <View className="gap-3">
            {data.quizzes.length === 0 && <EmptyText>Aucun quiz. Touche + pour créer le premier !</EmptyText>}
            {data.quizzes.map((quiz) => (
              <QuizRow key={quiz.id} quiz={quiz} />
            ))}
          </View>
        )}

        {data && view === 'folders' && (
          <View className="gap-3">
            {data.folders.length === 0 && <EmptyText>Aucun dossier. Touche + pour ranger tes quiz !</EmptyText>}
            {data.folders.map((folder) => (
              <FolderRow key={folder.id} folder={folder} />
            ))}
          </View>
        )}
      </Screen>
      <CreateFab aboveTabBar />
    </View>
  );
}
