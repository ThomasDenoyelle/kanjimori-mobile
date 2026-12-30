import FolderForm from '@/components/FolderForm';
import { createFolder, FolderInput } from '@/lib/api/folders';
import { router, useLocalSearchParams } from 'expo-router';

export default function NewFolderScreen() {
  // ?folder=12 : dossier parent, quand on crée depuis un dossier
  const { folder: parentId } = useLocalSearchParams<{ folder?: string }>();

  async function create(input: FolderInput) {
    const folder = await createFolder(input, parentId);
    router.replace(`/folder/${folder.id}`);
  }

  return (
    <FolderForm
      heading={parentId ? 'Nouveau sous-dossier' : 'Nouveau dossier'}
      isSubfolder={parentId !== undefined}
      onSubmit={create}
    />
  );
}
