import BackLink from '@/components/BackLink';
import FolderForm from '@/components/FolderForm';
import Screen from '@/components/Screen';
import { useApiData } from '@/hooks/use-api-data';
import { fetchFolder, FolderInput, updateFolder } from '@/lib/api/folders';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

export default function EditFolderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => fetchFolder(id), [id]);
  const { data: folder, error, isRefreshing, refresh } = useApiData(load);

  if (!folder) {
    return (
      <Screen isLoading error={error} isRefreshing={isRefreshing} onRefresh={refresh}>
        <BackLink />
      </Screen>
    );
  }

  async function update(input: FolderInput) {
    await updateFolder(Number(id), input);
    router.back();
  }

  return (
    <FolderForm
      heading="Modifier le dossier"
      folder={folder}
      isSubfolder={Boolean(folder.parent)}
      onSubmit={update}
    />
  );
}
