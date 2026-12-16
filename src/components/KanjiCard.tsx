import { GameMode, Kanji } from '@/types/kanji';
import { isCorrect } from '@/utils/answers';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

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

const ICON_COLOR = '#ffffff';

type KanjiCardProps = Kanji & {
  mode: GameMode;
};

export default function KanjiCard({ mode, ...kanji }: KanjiCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  const hiddenFields = ALL_FIELDS.filter((field) => field !== mode);

  return (
    <View className="min-h-96 w-80 rounded-3xl bg-primary-container p-8 shadow-lg">
      {isFlipped ? (
        <Verso
          question={kanji[mode]}
          kanji={kanji}
          fields={hiddenFields}
          onBack={() => setIsFlipped(false)}
        />
      ) : (
        <Pressable onPress={() => setIsFlipped(true)}>
          <Recto value={kanji[mode]} mode={mode} />
        </Pressable>
      )}
    </View>
  );
}

type RectoProps = {
  value: string;
  mode: GameMode;
};

function Recto({ value, mode }: RectoProps) {
  return (
    <View className="min-h-80 items-center justify-between">
      <Text className="text-sm font-semibold uppercase tracking-widest text-primary-container-content/60">
        {FIELD_LABELS[mode]}
      </Text>

      <Text className={`${FRONT_TEXT_SIZES[mode]} font-bold text-primary-container-content`}>
        {value}
      </Text>

      <View className="items-center gap-2">
        <Ionicons name="sync" size={28} color={ICON_COLOR} style={{ opacity: 0.6 }} />
        <Text className="text-sm font-semibold text-secondary">Touche pour répondre</Text>
      </View>
    </View>
  );
}


type VersoProps = {
  question: string;
  kanji: Kanji;
  fields: GameMode[];
  onBack: () => void;
};

function Verso({ question, kanji, fields, onBack }: VersoProps) {
  const [answers, setAnswers] = useState<Partial<Record<GameMode, string>>>({});
  const [isChecked, setIsChecked] = useState(false);

  function updateAnswer(field: GameMode, text: string) {
    setAnswers((prev) => ({ ...prev, [field]: text }));
  }

  return (
    <View className="w-full gap-6">
      <View className="flex-row items-center justify-between">
        <Text className="flex-1 text-2xl font-bold text-primary-container-content">
          {question}
        </Text>
        <Pressable onPress={onBack} hitSlop={12}>
          <Ionicons name="arrow-undo" size={24} color={ICON_COLOR} />
        </Pressable>
      </View>

      {fields.map((field) => {
        const answer = answers[field] ?? '';
        const correct = isCorrect(answer, kanji[field]);

        const borderClass = !isChecked
          ? 'border-primary-container-content/30'
          : correct
            ? 'border-success'
            : 'border-error';

        return (
          <View key={field} className="gap-2">
            <Text className="text-sm font-semibold text-primary-container-content/70">
              {FIELD_LABELS[field]}
            </Text>

            <View className="flex-row gap-2">
              <TextInput
                className={`flex-1 rounded-xl border-2 px-4 py-3 text-lg text-primary-container-content ${borderClass}`}
                value={answer}
                onChangeText={(text) => updateAnswer(field, text)}
                editable={!isChecked}
                placeholder="Ta réponse"
                placeholderTextColor="#ffffff66"
                autoCapitalize="none"
                autoCorrect={false}
              />

              {field === 'kanji' && (
                <Pressable
                  className="items-center justify-center rounded-xl bg-primary px-4"
                  onPress={() => {
                    // TODO : ouvrir la zone de dessin
                  }}
                >
                  <Ionicons name="brush" size={22} color={ICON_COLOR} />
                </Pressable>
              )}
            </View>

            {isChecked && !correct && (
              <Text className="text-sm text-error">Réponse : {kanji[field]}</Text>
            )}
          </View>
        );
      })}

      <Pressable
        className={`items-center rounded-xl py-3 ${isChecked ? 'bg-primary/40' : 'bg-primary'}`}
        onPress={() => setIsChecked(true)}
        disabled={isChecked}
      >
        <Text className="text-lg font-bold text-primary-content">Valider la réponse</Text>
      </Pressable>
    </View>
  );
}