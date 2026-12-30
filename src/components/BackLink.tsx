import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';

export default function BackLink() {
  return (
    <Pressable className="flex-row items-center gap-1 self-start py-2" onPress={() => router.back()} hitSlop={8}>
      <Ionicons name="chevron-back" size={22} color="#a78bfa" />
      <Text className="text-base font-semibold text-secondary">Retour</Text>
    </Pressable>
  );
}
