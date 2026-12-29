import { Pressable, Text, View } from 'react-native';

type QuizSummaryProps = {
  score: number;
  total: number;
  onRestart: () => void;
};

export default function QuizSummary({ score, total, onRestart }: QuizSummaryProps) {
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
        <Text className="mt-2 text-lg text-secondary">{percent} % de bonnes réponses</Text>
      </View>

      <Pressable className="w-full items-center rounded-xl bg-primary py-3" onPress={onRestart}>
        <Text className="text-lg font-bold text-primary-content">Recommencer</Text>
      </Pressable>
    </View>
  );
}
