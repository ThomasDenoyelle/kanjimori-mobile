import BackLink from '@/components/BackLink';
import CreateFab from '@/components/CreateFab';
import { FolderRow, QuizRow } from '@/components/ListRow';
import Screen, { EmptyText, ScreenTitle, SectionTitle } from '@/components/Screen';
import { useAuth } from '@/contexts/auth-context';
import { useApiData } from '@/hooks/use-api-data';
import { deleteFolder, fetchFolder } from '@/lib/api/folders';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';

export default function FolderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => fetchFolder(id), [id]);
  const { data: folder, error, isRefreshing, refresh } = useApiData(load, {
    // Un quiz modifié ou supprimé doit l'être ici aussi au retour
    reloadOnFocus: true,
  });

  const { user } = useAuth();
  const isMine = user !== null && folder?.author?.id === user.id;
  const [isDeleting, setIsDeleting] = useState(false);

  async function remove() {
    setIsDeleting(true);
    try {
      await deleteFolder(Number(id));
      router.back();
    } catch (e) {
      setIsDeleting(false);
      Alert.alert('Suppression impossible', e instanceof Error ? e.message : undefined);
    }
  }

  function confirmRemove() {
    Alert.alert(
      folder?.isPublic ? 'Supprimer cette classe ?' : 'Supprimer ce dossier ?',
      'Ses sous-dossiers seront supprimés aussi. Les quiz sont gardés.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: remove },
      ],
    );
  }

  const children = folder?.children ?? [];
  const quizzes = folder?.quizzes ?? [];

  return (
    <View className="flex-1">
      <Screen isLoading={!folder} error={error} isRefreshing={isRefreshing} onRefresh={refresh} hasFab={isMine}>
        <View className="flex-row items-center justify-between">
          <BackLink />
          {isMine && (
            <View className="flex-row items-center gap-6">
              <Pressable
                onPress={() => router.push(`/folder/edit/${id}`)}
                disabled={isDeleting}
                hitSlop={12}
                accessibilityLabel="Modifier le dossier"
              >
                <Ionicons name="create-outline" size={24} color="#a78bfa" />
              </Pressable>
              <Pressable
                onPress={confirmRemove}
                disabled={isDeleting}
                hitSlop={12}
                accessibilityLabel="Supprimer le dossier"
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

            {/* Dans mes dossiers, la section reste affichée même vide, pour montrer qu'on peut en ajouter */}
            {(children.length > 0 || isMine) && (
              <View className="gap-3">
                <SectionTitle>Sous-dossiers</SectionTitle>
                {children.map((child) => (
                  <FolderRow key={child.id} folder={child} />
                ))}
                {isMine && (
                  <Pressable
                    className="flex-row items-center justify-center gap-2 rounded-2xl border-2 border-base-content/20 py-3"
                    onPress={() => router.push({ pathname: '/folder/new', params: { folder: folder.id } })}
                    accessibilityRole="button"
                  >
                    <Ionicons name="add" size={22} color="#ffffff" />
                    <Text className="text-base font-bold text-base-content">Ajouter un sous-dossier</Text>
                  </Pressable>
                )}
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
      {/* Seulement dans mes dossiers : ce qu'on crée est rangé ici */}
      {isMine && <CreateFab folderId={Number(id)} />}
    </View>
  );
}
