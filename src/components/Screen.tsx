import { ComponentRef, ReactNode, Ref } from 'react';
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ScreenProps = {
  children: ReactNode;
  isLoading?: boolean;
  error?: string | null;
  isRefreshing?: boolean;
  /** Si présent, tirer l'écran vers le bas recharge les données. */
  onRefresh?: () => void;
  /** Laisse de la place en bas pour le bouton flottant. */
  hasFab?: boolean;
  /** Pour faire défiler l'écran depuis le code. */
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
};

/** Base commune des écrans qui défilent : fond, marges, chargement, erreur, rechargement. */
export default function Screen({ children, isLoading, error, isRefreshing = false, onRefresh, hasFab = false, scrollRef }: ScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    // La ScrollView doit rester l'élément racine : c'est elle que la barre d'onglets
    // native repère pour ajouter la marge du bas et remonter en haut au toucher.
    <ScrollView
      ref={scrollRef}
      className="flex-1 bg-base-200"
      // Formulaires : le clavier ne cache pas le champ actif (iOS), et un bouton
      // réagit du premier coup même quand le clavier est ouvert
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      // iOS ajoute lui-même les marges de sécurité ; sur Android on gère celle du haut
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        gap: 24,
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'android' ? insets.top + 16 : 16,
        paddingBottom: hasFab ? 104 : 32,
      }}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#ffffff" />
        ) : undefined
      }
    >
      {children}
      {error && (
        <View className="items-center gap-3">
          <Text className="text-center text-error">{error}</Text>
          {onRefresh && <RetryButton onPress={onRefresh} />}
        </View>
      )}
      {isLoading && !error && <ActivityIndicator className="mt-16" color="#a78bfa" size="large" />}
    </ScrollView>
  );
}

export function RetryButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable className="rounded-xl border-2 border-base-content/20 px-6 py-2" onPress={onPress}>
      <Text className="font-bold text-base-content">Réessayer</Text>
    </Pressable>
  );
}

export function ScreenTitle({ children }: { children: ReactNode }) {
  return <Text className="text-3xl font-bold text-base-content">{children}</Text>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text className="text-sm font-semibold uppercase tracking-widest text-base-content/60">{children}</Text>
  );
}

export function EmptyText({ children }: { children: ReactNode }) {
  return <Text className="py-6 text-center text-base text-base-content/60">{children}</Text>;
}
