import { FIELD_LABELS } from '@/constants/game';
import { GameMode, Kanji } from '@/types/kanji';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ComponentRef, memo, useRef } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

/** Mot en cours de saisie. `key` l'identifie à l'écran, `id` en base (absent s'il est nouveau). */
export type WordDraft = Kanji & { key: number; id?: number };

type WordEditorProps = {
  /** « Question 1 », « Mot 1 »… */
  label: string;
  draft: WordDraft;
  /** Champs à mettre en rouge, après un enregistrement refusé. */
  missingFields?: GameMode[];
  /** Place le curseur dans le champ kanji à l'apparition de la carte. */
  autoFocus: boolean;
  // Ces fonctions reçoivent la clé du mot : la même sert à toutes les cartes,
  // ce qui permet à memo de ne redessiner que la carte modifiée
  onChange: (key: number, field: GameMode, text: string) => void;
  onOpenDrawPad: (key: number) => void;
  /** Absent quand il ne reste qu'un mot. */
  onRemove?: (key: number) => void;
  /** Touche « suivant » sur le dernier champ. */
  onSubmitLast: () => void;
};

/** Carte de saisie d'un mot : kanji, lecture et traduction. */
function WordEditor({
  label,
  draft,
  missingFields,
  autoFocus,
  onChange,
  onOpenDrawPad,
  onRemove,
  onSubmitLast,
}: WordEditorProps) {
  // useRef garde un accès direct aux champs, pour leur donner le focus depuis le code
  const readingRef = useRef<ComponentRef<typeof TextInput>>(null);
  const translationRef = useRef<ComponentRef<typeof TextInput>>(null);

  function inputClasses(field: GameMode): string {
    return `flex-1 rounded-xl border-2 px-4 py-3 text-lg text-primary-container-content ${
      field === 'translation' ? '' : 'font-jp'
    } ${missingFields?.includes(field) ? 'border-error' : 'border-primary-container-content/20'}`;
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
          {label}
        </Text>
        {onRemove && (
          <Pressable
            onPress={() => onRemove(draft.key)}
            hitSlop={12}
            accessibilityLabel={`Supprimer : ${label.toLowerCase()}`}
          >
            <Ionicons name="trash-outline" size={20} color="#ff5252" />
          </Pressable>
        )}
      </View>

      <View className="flex-row gap-2">
        <TextInput
          {...commonProps}
          className={inputClasses('kanji')}
          value={draft.kanji}
          onChangeText={(text) => onChange(draft.key, 'kanji', text)}
          placeholder={FIELD_LABELS.kanji}
          autoFocus={autoFocus}
          onSubmitEditing={() => readingRef.current?.focus()}
        />
        <Pressable
          className="items-center justify-center rounded-xl bg-primary px-4"
          onPress={() => onOpenDrawPad(draft.key)}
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
          value={draft.reading}
          onChangeText={(text) => onChange(draft.key, 'reading', text)}
          placeholder={FIELD_LABELS.reading}
          onSubmitEditing={() => translationRef.current?.focus()}
        />
      </View>

      <View className="flex-row">
        <TextInput
          {...commonProps}
          ref={translationRef}
          className={inputClasses('translation')}
          value={draft.translation}
          onChangeText={(text) => onChange(draft.key, 'translation', text)}
          placeholder={FIELD_LABELS.translation}
          onSubmitEditing={onSubmitLast}
        />
      </View>
    </View>
  );
}

export default memo(WordEditor);
