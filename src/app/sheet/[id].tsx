import BackLink from '@/components/BackLink';
import Screen, { EmptyText, ScreenTitle } from '@/components/Screen';
import { useApiData } from '@/hooks/use-api-data';
import { fetchSheet, SheetItem } from '@/lib/api/sheets';
import { formatDate, plural } from '@/utils/format';
import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Text, View } from 'react-native';

export default function SheetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => fetchSheet(id), [id]);
  const { data: sheet, error, isRefreshing, refresh } = useApiData(load);

  return (
    <Screen isLoading={!sheet} error={error} isRefreshing={isRefreshing} onRefresh={refresh}>
      <BackLink />

      {sheet && (
        <>
          <View className="gap-2">
            <ScreenTitle>{sheet.title}</ScreenTitle>
            <Text className="text-sm text-base-content/60">
              {plural(sheet.items.length, 'mot')} · Créée le {formatDate(sheet.createdAt)}
            </Text>
          </View>

          {sheet.items.length === 0 ? (
            <EmptyText>Cette fiche ne contient aucun mot.</EmptyText>
          ) : (
            <View className="rounded-2xl bg-primary-container px-4">
              {sheet.items.map((item, index) => (
                <WordRow key={item.id} item={item} position={index + 1} />
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

function WordRow({ item, position }: { item: SheetItem; position: number }) {
  // Un mot sans kanji (コーヒー, ありがとう…) : sa lecture prend la place principale
  const word = item.kanji || item.reading;
  // Inutile de répéter la lecture quand elle est identique au mot
  const reading = item.reading !== word ? item.reading : null;

  return (
    <View
      className={`flex-row items-center gap-3 py-4 ${position > 1 ? 'border-t border-primary-container-content/10' : ''}`}
    >
      <Text className="min-w-6 text-center text-xs text-primary-container-content/60">{position}</Text>
      {/* selectable : appui long pour copier le mot, par exemple vers un dictionnaire */}
      <View className="flex-1 gap-1">
        <Text className="font-jp text-xl text-primary-container-content" selectable>
          {word || '-'}
        </Text>
        {!!reading && (
          <Text className="font-jp text-base text-secondary" selectable>
            {reading}
          </Text>
        )}
      </View>
      <Text className="flex-1 text-right text-base text-primary-container-content/80" selectable>
        {item.translation || '-'}
      </Text>
    </View>
  );
}
