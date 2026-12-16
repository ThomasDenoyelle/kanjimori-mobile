import KanjiCardProps from "@/types/KanjiCardProps";
import { Text, View } from "react-native";

export default function KanjiCard({
  kanji,
  reading,
  translation,
}: KanjiCardProps) {
  return (
    <View className="bg-primary-container rounded-3xl p-8 w-80 shadow-lg items-center">
      <Text className="text-8xl text-primary-container-content">{kanji}</Text>
      <Text className="text-2xl text-primary-container-content">{reading}</Text>
      <Text className="mt-4 text-xl text-primary-container-content">{translation}</Text>
    </View>
  );
}
