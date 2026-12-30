import { ALL_FIELDS, FIELD_FONTS, FIELD_LABELS } from '@/constants/game';
import { QuestionResult } from '@/lib/api/quizzes';
import { GameMode } from '@/types/kanji';
import { isCorrect } from '@/utils/answers';
import { Text, View } from 'react-native';

type QuizMistakesProps = {
  mistakes: QuestionResult[];
  mode: GameMode;
};

/** Correction des questions ratées : ce qu'on a répondu, et la bonne réponse. */
export default function QuizMistakes({ mistakes, mode }: QuizMistakesProps) {
  const hiddenFields = ALL_FIELDS.filter((field) => field !== mode);

  return (
    <View className="w-80 gap-3">
      <Text className="text-sm font-semibold uppercase tracking-widest text-base-content/60">À revoir</Text>
      {mistakes.map(({ question, answers }, index) => (
        <View key={index} className="gap-3 rounded-2xl bg-primary-container p-4">
          <Text className={`text-2xl leading-[36px] ${FIELD_FONTS[mode]} text-primary-container-content`}>
            {question[mode]}
          </Text>
          {hiddenFields.map((field) => (
            <FieldCorrection key={field} field={field} given={answers[field]?.trim() ?? ''} expected={question[field]} />
          ))}
        </View>
      ))}
    </View>
  );
}

type FieldCorrectionProps = {
  field: GameMode;
  given: string;
  expected: string;
};

function FieldCorrection({ field, given, expected }: FieldCorrectionProps) {
  const correct = isCorrect(given, expected);

  return (
    <View className="gap-1">
      <Text className="text-xs font-semibold text-primary-container-content/60">{FIELD_LABELS[field]}</Text>
      {!correct &&
        (given ? (
          <Text className={`text-base text-error line-through ${FIELD_FONTS[field]}`}>{given}</Text>
        ) : (
          <Text className="text-base text-error">Pas de réponse</Text>
        ))}
      <Text className={`text-lg text-success ${FIELD_FONTS[field]}`} selectable>
        {expected}
      </Text>
    </View>
  );
}
