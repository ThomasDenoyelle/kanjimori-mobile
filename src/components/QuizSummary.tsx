import { ActivityIndicator, Pressable, Text, View } from 'react-native';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

type QuizSummaryProps = {
  score: number;
  total: number;
  saveStatus: SaveStatus;
  onRetrySave: () => void;
  /** Nombre de questions ratées. */
  mistakeCount: number;
  onReplayMistakes: () => void;
  /** Rejouer le quiz entier. */
  onRestart: () => void;
  onQuit: () => void;
};

export default function QuizSummary({
  score,
  total,
  saveStatus,
  onRetrySave,
  mistakeCount,
  onReplayMistakes,
  onRestart,
  onQuit,
}: QuizSummaryProps) {
  const percent = total > 0 ? Math.round((score / total) * 100) : 0;

  return (
    <View className="w-80 items-center gap-6 rounded-3xl bg-primary-container p-8 shadow-lg">
      <Text className="text-sm font-semibold uppercase tracking-widest text-primary-container-content/60">
        Session terminée
      </Text>

      <View className="items-center">
        <Text className="text-6xl font-bold text-primary-container-content">
          {score} / {total}
        </Text>
        <Text className="mt-2 text-lg text-secondary">
          {mistakeCount === 0 ? 'Aucune erreur, bravo !' : `${percent} % de bonnes réponses`}
        </Text>
      </View>

      {/* Enregistrement de la tentative sur le serveur */}
      <View className="h-6 flex-row items-center gap-2">
        {saveStatus === 'saving' && (
          <>
            <ActivityIndicator size="small" color="#ffffff" />
            <Text className="text-sm text-primary-container-content/60">Enregistrement…</Text>
          </>
        )}
        {saveStatus === 'saved' && <Text className="text-sm text-success">Résultat enregistré ✓</Text>}
        {saveStatus === 'error' && (
          <Pressable onPress={onRetrySave} hitSlop={8}>
            <Text className="text-sm text-error">Échec de l’enregistrement · Réessayer</Text>
          </Pressable>
        )}
      </View>

      <View className="w-full gap-3">
        {mistakeCount > 0 && (
          <Pressable className="items-center rounded-xl bg-primary py-3" onPress={onReplayMistakes}>
            <Text className="text-lg font-bold text-primary-content">Rejouer mes erreurs ({mistakeCount})</Text>
          </Pressable>
        )}
        {/* Bouton principal seulement s'il n'y a pas d'erreurs à revoir */}
        <Pressable
          className={`items-center rounded-xl border-2 py-3 ${
            mistakeCount > 0 ? 'border-primary-container-content/30' : 'border-primary bg-primary'
          }`}
          onPress={onRestart}
        >
          <Text className="text-lg font-bold text-primary-container-content">Rejouer tout le quiz</Text>
        </Pressable>
        <Pressable className="items-center rounded-xl border-2 border-primary-container-content/30 py-3" onPress={onQuit}>
          <Text className="text-lg font-bold text-primary-container-content">Retour aux quiz</Text>
        </Pressable>
      </View>
    </View>
  );
}
