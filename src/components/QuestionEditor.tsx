import { FIELD_LABELS } from '@/constants/game';
import { GameMode, Kanji } from '@/types/kanji';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ComponentRef, useRef } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

type QuestionEditorProps = {
  number: number;
  question: Kanji;
  /** Met en rouge les champs vides, après un enregistrement refusé. */
  showMissing: boolean;
  /** Place le curseur dans le champ kanji à l'apparition de la carte. */
  autoFocus: boolean;
  onChange: (field: GameMode, text: string) => void;
  onOpenDrawPad: () => void;
  /** Absent quand il ne reste qu'une question. */
  onRemove?: () => void;
  /** Touche « suivant » sur le dernier champ. */
  onSubmitLast: () => void;
};

/** Carte de saisie d'une question : kanji, lecture et traduction. */
export default function QuestionEditor({
  number,
  question,
  showMissing,
  autoFocus,
  onChange,
  onOpenDrawPad,
  onRemove,
  onSubmitLast,
}: QuestionEditorProps) {
  // useRef garde un accès direct aux champs, pour leur donner le focus depuis le code
  const readingRef = useRef<ComponentRef<typeof TextInput>>(null);
  const translationRef = useRef<ComponentRef<typeof TextInput>>(null);

  function inputClasses(field: GameMode): string {
    const isMissing = showMissing && question[field].trim() === '';
    return `flex-1 rounded-xl border-2 px-4 py-3 text-lg text-primary-container-content ${
      field === 'translation' ? '' : 'font-jp'
    } ${isMissing ? 'border-error' : 'border-primary-container-content/20'}`;
  }

  // Réglages communs aux trois champs
  const commonProps = {
    placeholderTextColor: '#ffffff66',
    autoCapitalize: 'none',
    autoCorrect: false,
    maxLength: 255, // taille des colonnes en base
    returnKeyType: 'next',
    submitBehavior: 'submit', // le clavier reste ouvert en passant au champ suivant
  } as const;

  return (
    <View className="gap-3 rounded-2xl bg-primary-container p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-semibold uppercase tracking-widest text-primary-container-content/60">
          Question {number}
        </Text>
        {onRemove && (
          <Pressable onPress={onRemove} hitSlop={12} accessibilityLabel={`Supprimer la question ${number}`}>
            <Ionicons name="trash-outline" size={20} color="#ff5252" />
          </Pressable>
        )}
      </View>

      <View className="flex-row gap-2">
        <TextInput
          {...commonProps}
          className={inputClasses('kanji')}
          value={question.kanji}
          onChangeText={(text) => onChange('kanji', text)}
          placeholder={FIELD_LABELS.kanji}
          autoFocus={autoFocus}
          onSubmitEditing={() => readingRef.current?.focus()}
        />
        <Pressable
          className="items-center justify-center rounded-xl bg-primary px-4"
          onPress={onOpenDrawPad}
          accessibilityLabel="Dessiner le kanji"
        >
          <Ionicons name="brush" size={22} color="#ffffff" />
        </Pressable>
      </View>

      <View className="flex-row">
        <TextInput
          {...commonProps}
          ref={readingRef}
          className={inputClasses('reading')}
          value={question.reading}
          onChangeText={(text) => onChange('reading', text)}
          placeholder={FIELD_LABELS.reading}
          onSubmitEditing={() => translationRef.current?.focus()}
        />
      </View>

      <View className="flex-row">
        <TextInput
          {...commonProps}
          ref={translationRef}
          className={inputClasses('translation')}
          value={question.translation}
          onChangeText={(text) => onChange('translation', text)}
          placeholder={FIELD_LABELS.translation}
          onSubmitEditing={onSubmitLast}
        />
      </View>
    </View>
  );
}
