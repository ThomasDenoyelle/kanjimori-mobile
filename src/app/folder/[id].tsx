import BackLink from '@/components/BackLink';
import { FolderRow, QuizRow } from '@/components/ListRow';
import Screen, { EmptyText, ScreenTitle, SectionTitle } from '@/components/Screen';
import { useApiData } from '@/hooks/use-api-data';
import { fetchFolder } from '@/lib/api/folders';
import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Text, View } from 'react-native';

export default function FolderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => fetchFolder(id), [id]);
  const { data: folder, error, isRefreshing, refresh } = useApiData(load, {
    // Un quiz modifié ou supprimé doit l'être ici aussi au retour
    reloadOnFocus: true,
  });

  const children = folder?.children ?? [];
  const quizzes = folder?.quizzes ?? [];

  return (
    <Screen isLoading={!folder} error={error} isRefreshing={isRefreshing} onRefresh={refresh}>
      <BackLink />

      {folder && (
        <>
          <View className="gap-2">
            <ScreenTitle>{folder.title}</ScreenTitle>
            <Text className="text-sm text-base-content/60">
              {folder.isPublic ? 'Classe' : 'Dossier'}
              {folder.author?.firstname ? ` de ${folder.author.firstname}` : ''}
            </Text>
            {!!folder.description && (
              <Text className="text-base text-base-content/80">{folder.description}</Text>
            )}
          </View>

          {children.length > 0 && (
            <View className="gap-3">
              <SectionTitle>Dossiers</SectionTitle>
              {children.map((child) => (
                <FolderRow key={child.id} folder={child} />
              ))}
            </View>
          )}

          <View className="gap-3">
            <SectionTitle>Quiz</SectionTitle>
            {quizzes.length === 0 && <EmptyText>Aucun quiz dans ce dossier.</EmptyText>}
            {quizzes.map((quiz) => (
              <QuizRow key={quiz.id} quiz={quiz} />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
