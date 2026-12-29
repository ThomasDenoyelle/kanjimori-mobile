import { FIELD_LABELS } from '@/constants/game';
import { GameMode } from '@/types/kanji';
import { Text, View } from 'react-native';

type QuizHeaderProps = {
  /** Numéro de la question en cours (à partir de 1). */
  questionNumber: number;
  total: number;
  /** Avancement entre 0 et 1, pour la barre de progression. */
  progress: number;
  score: number;
  mode: GameMode;
};

export default function QuizHeader({ questionNumber, total, progress, score, mode }: QuizHeaderProps) {
  return (
    <View className="w-80 items-center gap-3">
      <Text className="text-base text-base-content/70">
        Question {questionNumber} / {total}
      </Text>

      {/* Barre de progression : la couleur vient de className,
          la largeur (calculée) vient de style */}
      <View className="h-2 w-full overflow-hidden rounded-full bg-primary-container">
        <View className="h-full rounded-full bg-primary" style={{ width: `${progress * 100}%` }} />
      </View>

      <View className="flex-row gap-2">
        <Badge label={`Score : ${score}`} />
        <Badge label={`Mode : ${FIELD_LABELS[mode]}`} />
      </View>
    </View>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <View className="rounded-full border-2 border-base-content/30 px-3 py-1">
      <Text className="font-bold text-base-content">{label}</Text>
    </View>
  );
}
