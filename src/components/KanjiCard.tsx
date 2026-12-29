import { Answers, GameMode, Kanji } from '@/types/kanji';
import { isCorrect } from '@/utils/answers';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

const FIELD_LABELS: Record<GameMode, string> = {
  kanji: 'Kanji',
  reading: 'Lecture',
  translation: 'Traduction',
};

// Taille du texte au recto selon le champ affiché.
// Les classes sont écrites en entier pour que Tailwind les détecte.
const FRONT_TEXT_SIZES: Record<GameMode, string> = {
  kanji: 'text-8xl',
  reading: 'text-5xl',
  translation: 'text-4xl',
};

const ALL_FIELDS: GameMode[] = ['kanji', 'reading', 'translation'];

// Les icônes sont des composants tiers : elles ne lisent pas className,
// leur couleur se passe en prop (blanc = primary-container-content).
const ICON_COLOR = '#ffffff';

type KanjiCardProps = Kanji & {
  mode: GameMode;
  /** Appelée une fois la réponse validée, pour prévenir l'écran parent. */
  onAnswered?: (allCorrect: boolean) => void;
};

export default function KanjiCard({ mode, onAnswered, ...kanji }: KanjiCardProps) {
  // Tout l'état de la carte vit ici, et plus dans le Verso :
  // il survit donc quand on revient au recto.
  const [isFlipped, setIsFlipped] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [isChecked, setIsChecked] = useState(false);

  // Les deux champs à trouver = tous les champs sauf celui du recto
  const hiddenFields = ALL_FIELDS.filter((field) => field !== mode);

  function updateAnswer(field: GameMode, text: string) {
    // Nouvel objet (jamais de modification en place) pour que React voie le changement
    setAnswers((prev) => ({ ...prev, [field]: text }));
  }

  function validate() {
    const allCorrect = hiddenFields.every((field) => isCorrect(answers[field] ?? '', kanji[field]));
    setIsChecked(true);
    onAnswered?.(allCorrect);
  }

  return (
    <View className="min-h-96 w-80 rounded-3xl bg-primary-container p-8 shadow-lg">
      {isFlipped ? (
        <Verso
          question={kanji[mode]}
          kanji={kanji}
          fields={hiddenFields}
          answers={answers}
          isChecked={isChecked}
          onChangeAnswer={updateAnswer}
          onValidate={validate}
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

/* ---------- Recto ---------- */

type RectoProps = {
  value: string;
  mode: GameMode;
};

function Recto({ value, mode }: RectoProps) {
  return (
    // min-h-80 = hauteur de la carte (384 px) moins son padding (2 × 32 px)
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

/* ---------- Verso ---------- */

// Le Verso n'a plus d'état : il affiche ce qu'on lui donne
// et prévient la carte via les fonctions on...
type VersoProps = {
  question: string;
  kanji: Kanji;
  fields: GameMode[];
  answers: Answers;
  isChecked: boolean;
  onChangeAnswer: (field: GameMode, text: string) => void;
  onValidate: () => void;
  onBack: () => void;
};

function Verso({
  question,
  kanji,
  fields,
  answers,
  isChecked,
  onChangeAnswer,
  onValidate,
  onBack,
}: VersoProps) {
  return (
    <View className="w-full gap-6">
      {/* En-tête : la question rappelée + retour au recto */}
      <View className="flex-row items-center justify-between">
        <Text className="flex-1 text-2xl font-bold text-primary-container-content">
          {question}
        </Text>
        <Pressable onPress={onBack} hitSlop={12}>
          <Ionicons name="arrow-undo" size={24} color={ICON_COLOR} />
        </Pressable>
      </View>

      {/* Un bloc par champ à trouver */}
      {fields.map((field) => {
        const answer = answers[field] ?? '';
        const correct = isCorrect(answer, kanji[field]);

        // Bordure neutre avant validation, verte ou rouge après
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
                onChangeText={(text) => onChangeAnswer(field, text)}
                editable={!isChecked}
                placeholder="Ta réponse"
                placeholderTextColor="#ffffff66"
                // Réglages mobiles : pas de majuscule auto ni de correction automatique
                autoCapitalize="none"
                autoCorrect={false}
              />

              {field === 'kanji' && (
                <Pressable
                  className="items-center justify-center rounded-xl bg-primary px-4"
                  onPress={() => {
                    // TODO : ouvrir la zone de dessin (étape KanjiCanvas)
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
        onPress={onValidate}
        disabled={isChecked}
      >
        <Text className="text-lg font-bold text-primary-content">Valider la réponse</Text>
      </Pressable>
    </View>
  );
}
