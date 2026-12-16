import KanjiCard from '@/components/KanjiCard';
import { Text, View } from 'react-native';

export default function HomeScreen() {
  return (
    <View className="flex-1 items-center justify-center gap-6 bg-base-200">
      <Text className="text-4xl font-bold text-primary">KanjiMori</Text>
      <KanjiCard mode="kanji" kanji="水" reading="みず" translation="eau" />
    </View>
  );
}
