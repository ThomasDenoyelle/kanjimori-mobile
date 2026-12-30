import CreateFab from '@/components/CreateFab';
import { FolderRow, QuizRow, SheetRow } from '@/components/ListRow';
import Screen, { EmptyText, ScreenTitle } from '@/components/Screen';
import SegmentedControl from '@/components/SegmentedControl';
import { useAuth } from '@/contexts/auth-context';
import { useApiData } from '@/hooks/use-api-data';
import { fetchMe } from '@/lib/api/auth';
import { fetchMyFolders } from '@/lib/api/folders';
import { fetchMyQuizzes } from '@/lib/api/quizzes';
import { fetchMySheets } from '@/lib/api/sheets';
import { LibraryView, readLibraryView, saveLibraryView } from '@/lib/library-view';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

export default function LibraryScreen() {
  const { user } = useAuth();
  const [view, setView] = useState(readLibraryView);

  function changeView(next: LibraryView) {
    setView(next);
    saveLibraryView(next);
  }

  const fetchLibrary = useCallback(async () => {
    // user peut manquer si le profil n'a pas pu être chargé au démarrage
    const { id } = user ?? (await fetchMe());
    const [quizzes, folders, sheets] = await Promise.all([
      fetchMyQuizzes(id),
      fetchMyFolders(id),
      fetchMySheets(),
    ]);
    return { quizzes, folders, sheets };
  }, [user]);
  const { data, error, isRefreshing, refresh } = useApiData(fetchLibrary, {
    // Ce qu'on vient de créer apparaît dès le retour sur cet écran
    reloadOnFocus: true,
  });

  return (
    <View className="flex-1">
      <Screen isLoading={!data} error={error} isRefreshing={isRefreshing} onRefresh={refresh} hasFab>
        <ScreenTitle>Bibliothèque</ScreenTitle>
        <SegmentedControl
          options={[
            { value: 'quizzes', label: 'Quiz' },
            { value: 'folders', label: 'Dossiers' },
            { value: 'sheets', label: 'Fiches' },
          ]}
          value={view}
          onChange={changeView}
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

        {data && view === 'sheets' && (
          <View className="gap-3">
            {data.sheets.length === 0 && <EmptyText>Aucune fiche. Touche + pour noter ton vocabulaire !</EmptyText>}
            {data.sheets.map((sheet) => (
              <SheetRow key={sheet.id} sheet={sheet} />
            ))}
          </View>
        )}
      </Screen>
      <CreateFab aboveTabBar />
    </View>
  );
}
