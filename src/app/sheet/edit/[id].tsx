import BackLink from '@/components/BackLink';
import Screen from '@/components/Screen';
import SheetForm from '@/components/SheetForm';
import { useApiData } from '@/hooks/use-api-data';
import { fetchSheet, SheetInput, updateSheet } from '@/lib/api/sheets';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

export default function EditSheetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => fetchSheet(id), [id]);
  const { data: sheet, error } = useApiData(load);

  // Le formulaire lit ses valeurs de départ une seule fois : on attend d'avoir la fiche
  if (!sheet) {
    return (
      <Screen isLoading error={error}>
        <BackLink />
      </Screen>
    );
  }

  async function update(input: SheetInput) {
    await updateSheet(Number(id), input);
    router.back();
  }

  return <SheetForm heading="Modifier la fiche" sheet={sheet} onSubmit={update} />;
}
