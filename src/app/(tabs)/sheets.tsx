import { SheetRow } from '@/components/ListRow';
import Screen, { EmptyText, ScreenTitle } from '@/components/Screen';
import { useApiData } from '@/hooks/use-api-data';
import { fetchMySheets } from '@/lib/api/sheets';
import { View } from 'react-native';

export default function SheetsScreen() {
  const { data: sheets, error, isRefreshing, refresh } = useApiData(fetchMySheets, {
    // Une fiche créée ou modifiée sur le site apparaît au retour sur l'onglet
    reloadOnFocus: true,
  });

  return (
    <Screen isLoading={!sheets} error={error} isRefreshing={isRefreshing} onRefresh={refresh}>
      <ScreenTitle>Mes fiches</ScreenTitle>

      {sheets && (
        <View className="gap-3">
          {sheets.length === 0 && (
            <EmptyText>Aucune fiche pour l’instant. Celles que tu crées sur le site apparaîtront ici.</EmptyText>
          )}
          {sheets.map((sheet) => (
            <SheetRow key={sheet.id} sheet={sheet} />
          ))}
        </View>
      )}
    </Screen>
  );
}
