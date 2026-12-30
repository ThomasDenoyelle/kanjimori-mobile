import { FolderRow, QuizRow } from '@/components/ListRow';
import Screen, { EmptyText, ScreenTitle } from '@/components/Screen';
import SegmentedControl from '@/components/SegmentedControl';
import { useAuth } from '@/contexts/auth-context';
import { useApiData } from '@/hooks/use-api-data';
import { fetchMe } from '@/lib/api/auth';
import { fetchMyFolders } from '@/lib/api/folders';
import { fetchMyQuizzes } from '@/lib/api/quizzes';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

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
    <Screen isLoading={!data} error={error} isRefreshing={isRefreshing} onRefresh={refresh}>
      <View className="flex-row items-center justify-between">
        <ScreenTitle>Bibliothèque</ScreenTitle>
        <Pressable
          className="h-11 w-11 items-center justify-center rounded-full bg-primary"
          onPress={() => router.push('/quiz/new')}
          accessibilityLabel="Créer un quiz"
        >
          <Ionicons name="add" size={26} color="#ffffff" />
        </Pressable>
      </View>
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
          {data.folders.length === 0 && <EmptyText>Aucun dossier. Crée-en un sur le site !</EmptyText>}
          {data.folders.map((folder) => (
            <FolderRow key={folder.id} folder={folder} />
          ))}
        </View>
      )}
    </Screen>
  );
}
