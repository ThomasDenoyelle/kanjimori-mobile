import { ALL_FIELDS, FIELD_LABELS } from '@/constants/game';
import { Answers, GameMode, Kanji } from '@/types/kanji';
import { isCorrect } from '@/utils/answers';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { ComponentRef, RefObject, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import KanjiDrawModal from './KanjiDrawModal';

// Police de chaque champ : japonaise pour le kanji et la lecture, système pour le français
const FIELD_FONTS: Record<GameMode, string> = {
  kanji: 'font-jp',
  reading: 'font-jp',
  translation: 'font-bold',
};

// Taille du texte au recto selon le champ affiché.
// Les classes sont écrites en entier pour que Tailwind les détecte.
// leading-[…] : la police japonaise est haute, sans ça le haut des kanjis serait coupé.
const FRONT_TEXT_SIZES: Record<GameMode, string> = {
  kanji: 'text-8xl leading-[144px]',
  reading: 'text-5xl leading-[72px]',
  translation: 'text-4xl',
};

// Les icônes sont des composants tiers : elles ne lisent pas className,
// leur couleur se passe en prop (blanc = primary-container-content).
const ICON_COLOR = '#ffffff';

// Style commun aux deux faces : ce sont deux « cartes » identiques, dos à dos
const FACE_CLASSES = 'min-h-96 rounded-3xl bg-primary-container p-8 shadow-lg';

// Retournement : assez lent pour être lu, assez court pour ne pas faire attendre.
// Easing « in-out » : démarre et s'arrête en douceur, sans rebond.
const FLIP_DURATION = 450;
const FLIP_EASING = Easing.inOut(Easing.cubic);

// Distance (en px) entre l'œil et la carte : plus elle est petite, plus l'effet 3D est marqué
const PERSPECTIVE = 1000;

/** Champs de saisie du verso, par nom, pour leur donner le focus depuis le code. */
type InputRefs = RefObject<Partial<Record<GameMode, ComponentRef<typeof TextInput> | null>>>;

type KanjiCardProps = Kanji & {
  mode: GameMode;
  /** Appelée une fois la réponse validée, pour prévenir l'écran parent. */
  onAnswered?: (result: { allCorrect: boolean; answers: Answers }) => void;
};

export default function KanjiCard({ mode, onAnswered, ...kanji }: KanjiCardProps) {
  // Tout l'état de la carte vit ici, et plus dans le Verso :
  // il survit donc quand on revient au recto.
  const [isFlipped, setIsFlipped] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [isChecked, setIsChecked] = useState(false);
  const [isDrawPadOpen, setIsDrawPadOpen] = useState(false);

  // Les deux champs à trouver = tous les champs sauf celui du recto
  const hiddenFields = ALL_FIELDS.filter((field) => field !== mode);

  const inputRefs: InputRefs = useRef({});
  const focusTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Si la carte disparaît pendant l'animation, on annule le focus prévu
  useEffect(() => () => clearTimeout(focusTimer.current), []);

  // Si l'utilisateur a activé « Réduire les animations » sur son téléphone, on les coupe
  const reduceMotion = useReducedMotion();

  // Valeurs animées : elles vivent côté natif, sans repasser par un rendu React.
  // rotation : 0 = recto visible, 1 = verso visible
  const rotation = useSharedValue(0);
  // shake : décalage horizontal (px) pour le tremblement en cas d'erreur
  const shake = useSharedValue(0);

  function flip(toBack: boolean) {
    Keyboard.dismiss();
    // Vibration légère, comme le « clic » d'une carte qu'on retourne
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsFlipped(toBack);
    rotation.value = withTiming(toBack ? 1 : 0, {
      duration: reduceMotion ? 0 : FLIP_DURATION,
      easing: FLIP_EASING,
    });

    clearTimeout(focusTimer.current);
    if (toBack && !isChecked) {
      // Le clavier attend la fin du retournement, pour ne pas gêner l'animation
      focusTimer.current = setTimeout(focusFirstEmptyField, reduceMotion ? 0 : FLIP_DURATION);
    }
  }

  function focusFirstEmptyField() {
    const field = hiddenFields.find((name) => !answers[name]?.trim());
    if (field) inputRefs.current[field]?.focus();
  }

  /** Touche « suivant » du clavier : champ d'après, puis validation si tout est rempli. */
  function submitField(field: GameMode) {
    const next = hiddenFields[hiddenFields.indexOf(field) + 1];
    if (next) {
      inputRefs.current[next]?.focus();
    } else if (hiddenFields.every((name) => answers[name]?.trim())) {
      validate();
    } else {
      focusFirstEmptyField();
    }
  }

  function shakeCard() {
    if (reduceMotion) return;
    // Petit « non » de la tête : gauche, droite ×3, retour au centre
    shake.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withRepeat(withTiming(8, { duration: 100 }), 3, true),
      withTiming(0, { duration: 50 }),
    );
  }

  function updateAnswer(field: GameMode, text: string) {
    // Nouvel objet (jamais de modification en place) pour que React voie le changement
    setAnswers((prev) => ({ ...prev, [field]: text }));
  }

  function openDrawPad() {
    clearTimeout(focusTimer.current);
    Keyboard.dismiss();
    setIsDrawPadOpen(true);
  }

  function validate() {
    const allCorrect = hiddenFields.every((field) => isCorrect(answers[field] ?? '', kanji[field]));
    Keyboard.dismiss();
    setIsChecked(true);
    // Vibrations « système » de succès / d'erreur : l'utilisateur les reconnaît
    // car ce sont les mêmes que dans les autres applis du téléphone
    Haptics.notificationAsync(
      allCorrect ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
    );
    if (!allCorrect) {
      shakeCard();
    }
    onAnswered?.({ allCorrect, answers });
  }

  // Le recto tourne de 0° à 180°, le verso de -180° à 0°.
  // À mi-course (90°) la carte est vue par la tranche : c'est là qu'on échange
  // les faces en jouant sur l'opacité, ce qui marche pareil sur iOS et Android.
  const frontStyle = useAnimatedStyle(() => ({
    opacity: rotation.value < 0.5 ? 1 : 0,
    transform: [{ perspective: PERSPECTIVE }, { rotateY: `${rotation.value * 180}deg` }],
  }));

  const backStyle = useAnimatedStyle(() => ({
    opacity: rotation.value < 0.5 ? 0 : 1,
    transform: [{ perspective: PERSPECTIVE }, { rotateY: `${rotation.value * 180 - 180}deg` }],
  }));

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  return (
    <View className="w-80">
      <Animated.View style={shakeStyle}>
        {/* Verso dans le flux normal : c'est lui qui donne sa hauteur à la carte.
            Les deux faces ont ainsi toujours la même taille, comme une vraie carte. */}
        <Animated.View
          style={backStyle}
          pointerEvents={isFlipped ? 'auto' : 'none'}
          aria-hidden={!isFlipped}
        >
          <View className={FACE_CLASSES}>
            <Verso
              question={kanji[mode]}
              mode={mode}
              kanji={kanji}
              fields={hiddenFields}
              answers={answers}
              isChecked={isChecked}
              onChangeAnswer={updateAnswer}
              inputRefs={inputRefs}
              onSubmitField={submitField}
              onValidate={validate}
              onOpenDrawPad={openDrawPad}
              onBack={() => flip(false)}
            />
          </View>
        </Animated.View>

        {/* Recto superposé au verso, à la même taille (absoluteFill) */}
        <Animated.View
          style={[StyleSheet.absoluteFill, frontStyle]}
          pointerEvents={isFlipped ? 'none' : 'auto'}
          aria-hidden={isFlipped}
        >
          <Pressable className={`flex-1 ${FACE_CLASSES}`} onPress={() => flip(true)}>
            <Recto value={kanji[mode]} mode={mode} />
          </Pressable>
        </Animated.View>
      </Animated.View>

      {/* Zone de dessin : seulement si le kanji fait partie des réponses à trouver */}
      {hiddenFields.includes('kanji') && (
        <KanjiDrawModal
          visible={isDrawPadOpen}
          value={answers.kanji ?? ''}
          onChangeValue={(text) => updateAnswer('kanji', text)}
          onClose={() => setIsDrawPadOpen(false)}
        />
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
    // flex-1 : le recto occupe toute la hauteur de la carte (fixée par le verso)
    <View className="flex-1 items-center justify-between">
      <Text className="text-sm font-semibold uppercase tracking-widest text-primary-container-content/60">
        {FIELD_LABELS[mode]}
      </Text>

      <Text className={`${FRONT_TEXT_SIZES[mode]} ${FIELD_FONTS[mode]} text-primary-container-content`}>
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
  mode: GameMode;
  kanji: Kanji;
  fields: GameMode[];
  answers: Answers;
  isChecked: boolean;
  onChangeAnswer: (field: GameMode, text: string) => void;
  inputRefs: InputRefs;
  onSubmitField: (field: GameMode) => void;
  onValidate: () => void;
  onOpenDrawPad: () => void;
  onBack: () => void;
};

function Verso({
  question,
  mode,
  kanji,
  fields,
  answers,
  isChecked,
  onChangeAnswer,
  inputRefs,
  onSubmitField,
  onValidate,
  onOpenDrawPad,
  onBack,
}: VersoProps) {
  return (
    <View className="w-full gap-6">
      {/* En-tête : la question rappelée + retour au recto */}
      <View className="flex-row items-center justify-between">
        <Text
          className={`flex-1 text-2xl leading-[36px] ${FIELD_FONTS[mode]} text-primary-container-content`}
        >
          {question}
        </Text>
        <Pressable onPress={onBack} hitSlop={12}>
          <Ionicons name="arrow-undo" size={24} color={ICON_COLOR} />
        </Pressable>
      </View>

      {/* Un bloc par champ à trouver */}
      {fields.map((field, index) => {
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
                ref={(input) => {
                  inputRefs.current[field] = input;
                }}
                className={`flex-1 rounded-xl border-2 px-4 py-3 text-lg text-primary-container-content ${
                  field === 'translation' ? '' : 'font-jp'
                } ${borderClass}`}
                value={answer}
                onChangeText={(text) => onChangeAnswer(field, text)}
                editable={!isChecked}
                placeholder="Ta réponse"
                placeholderTextColor="#ffffff66"
                // Réglages mobiles : pas de majuscule auto ni de correction automatique
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType={index === fields.length - 1 ? 'done' : 'next'}
                submitBehavior="submit"
                onSubmitEditing={() => onSubmitField(field)}
              />

              {field === 'kanji' && (
                <Pressable
                  className="items-center justify-center rounded-xl bg-primary px-4"
                  onPress={onOpenDrawPad}
                  disabled={isChecked}
                >
                  <Ionicons name="brush" size={22} color={ICON_COLOR} />
                </Pressable>
              )}
            </View>

            {isChecked && !correct && (
              <Text className="text-sm text-error">
                Réponse : <Text className={FIELD_FONTS[field]}>{kanji[field]}</Text>
              </Text>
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
