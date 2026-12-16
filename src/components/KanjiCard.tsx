import { GameMode, Kanji } from '@/types/kanji';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

const FIELD_LABELS: Record<GameMode, string> = {
  kanji: 'Kanji',
  reading: 'Lecture',
  translation: 'Traduction',
};

const FRONT_TEXT_SIZES: Record<GameMode, string> = {
  kanji: 'text-8xl',
  reading: 'text-5xl',
  translation: 'text-4xl',
};

const ALL_FIELDS: GameMode[] = ['kanji', 'reading', 'translation'];

type KanjiCardProps = Kanji & {
  mode: GameMode;
};

export default function KanjiCard({ mode, ...kanji }: KanjiCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  const hiddenFields = ALL_FIELDS.filter((field) => field !== mode);

  return (
    <Pressable
      className="h-96 w-80 items-center justify-center rounded-3xl bg-primary-container p-8 shadow-lg"
      onPress={() => setIsFlipped((prev) => !prev)}
    >
      {isFlipped ? (
        <Verso kanji={kanji} fields={hiddenFields} />
      ) : (
        <Recto value={kanji[mode]} mode={mode} />
      )}
    </Pressable>
  );
}

type RectoProps = {
  value: string;
  mode: GameMode;
};

function Recto({ value, mode }: RectoProps) {
  return (
    <>
      <Text className={`${FRONT_TEXT_SIZES[mode]} text-primary-container-content`}>
        {value}
      </Text>
      <Text className="mt-6 text-sm text-primary-container-content/50">
        Touche pour retourner
      </Text>
    </>
  );
}

type VersoProps = {
  kanji: Kanji;
  fields: GameMode[];
};

function Verso({ kanji, fields }: VersoProps) {
  return (
    <View className="w-full gap-6">
      {fields.map((field) => (
        <View key={field} className="items-center">
          <Text className="text-sm uppercase text-secondary">{FIELD_LABELS[field]}</Text>
          <Text className="mt-1 text-3xl text-primary-container-content">{kanji[field]}</Text>
        </View>
      ))}
    </View>
  );
}
