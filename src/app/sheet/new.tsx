import SheetForm from '@/components/SheetForm';
import { createSheet, SheetInput } from '@/lib/api/sheets';
import { router } from 'expo-router';

export default function NewSheetScreen() {
  async function create(input: SheetInput) {
    const sheet = await createSheet(input);
    // replace : « Retour » depuis la fiche mène à l'écran précédent, pas à ce formulaire
    router.replace(`/sheet/${sheet.id}`);
  }

  return <SheetForm heading="Nouvelle fiche" onSubmit={create} />;
}
