import BackLink from '@/components/BackLink';
import Screen, { EmptyText, ScreenTitle } from '@/components/Screen';
import { useApiData } from '@/hooks/use-api-data';
import { deleteSheet, fetchSheet, SheetItem } from '@/lib/api/sheets';
import { shareSheetPdf } from '@/lib/sheet-pdf';
import { formatDate, plural } from '@/utils/format';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';

export default function SheetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => fetchSheet(id), [id]);
  const { data: sheet, error, isRefreshing, refresh } = useApiData(load, {
    // Au retour du formulaire, la fiche affiche les modifications
    reloadOnFocus: true,
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  async function exportPdf() {
    if (!sheet) return;
    setIsExporting(true);
    try {
      await shareSheetPdf(sheet);
    } catch (e) {
      Alert.alert('Export impossible', e instanceof Error ? e.message : undefined);
    } finally {
      setIsExporting(false);
    }
  }

  async function remove() {
    setIsDeleting(true);
    try {
      await deleteSheet(Number(id));
      router.back();
    } catch (e) {
      setIsDeleting(false);
      Alert.alert('Suppression impossible', e instanceof Error ? e.message : undefined);
    }
  }

  function confirmRemove() {
    Alert.alert('Supprimer cette fiche ?', 'Tous ses mots seront effacés définitivement.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: remove },
    ]);
  }

  return (
    <Screen isLoading={!sheet} error={error} isRefreshing={isRefreshing} onRefresh={refresh}>
      <View className="flex-row items-center justify-between">
        <BackLink />
        {sheet && (
          <View className="flex-row items-center gap-6">
            <Pressable
              onPress={() => router.push(`/sheet/edit/${id}`)}
              disabled={isDeleting}
              hitSlop={12}
              accessibilityLabel="Modifier la fiche"
            >
              <Ionicons name="create-outline" size={24} color="#a78bfa" />
            </Pressable>
            <Pressable
              onPress={confirmRemove}
              disabled={isDeleting}
              hitSlop={12}
              accessibilityLabel="Supprimer la fiche"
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
            <>
              <View className="flex-row gap-3">
                <SheetAction
                  icon="albums-outline"
                  label="Créer un quiz"
                  onPress={() => router.push({ pathname: '/quiz/new', params: { sheet: sheet.id } })}
                />
                <SheetAction
                  icon="document-outline"
                  label="Exporter en PDF"
                  isLoading={isExporting}
                  onPress={exportPdf}
                />
              </View>

              <View className="rounded-2xl bg-primary-container px-4">
                {sheet.items.map((item, index) => (
                  <WordRow key={item.id} item={item} position={index + 1} />
                ))}
              </View>
            </>
          )}
        </>
      )}
    </Screen>
  );
}

type SheetActionProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  isLoading?: boolean;
  onPress: () => void;
};

function SheetAction({ icon, label, isLoading = false, onPress }: SheetActionProps) {
  return (
    <Pressable
      className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border-2 border-primary px-2 py-3"
      onPress={onPress}
      disabled={isLoading}
      accessibilityRole="button"
    >
      {isLoading ? <ActivityIndicator size="small" color="#a78bfa" /> : <Ionicons name={icon} size={20} color="#a78bfa" />}
      <Text className="shrink text-sm font-bold text-base-content">{label}</Text>
    </Pressable>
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
