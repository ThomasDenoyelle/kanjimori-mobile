import KanjiDrawModal from '@/components/KanjiDrawModal';
import QuestionEditor from '@/components/QuestionEditor';
import Screen, { ScreenTitle, SectionTitle } from '@/components/Screen';
import { ALL_FIELDS } from '@/constants/game';
import { Quiz, QuizInput } from '@/lib/api/quizzes';
import { GameMode, Kanji } from '@/types/kanji';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Keyboard,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

/**
 * Question en cours de saisie. `key` l'identifie à l'écran.
 * `id` est son id en base, absent tant qu'elle n'est pas enregistrée.
 */
type Draft = Kanji & { key: number; id?: number };

const emptyDraft = (key: number): Draft => ({ key, kanji: '', reading: '', translation: '' });

const isEmpty = (draft: Draft) => ALL_FIELDS.every((field) => draft[field].trim() === '');
const isComplete = (draft: Draft) => ALL_FIELDS.every((field) => draft[field].trim() !== '');

function initialDrafts(quiz?: Quiz): Draft[] {
  if (!quiz || quiz.questions.length === 0) return [emptyDraft(0)];
  return quiz.questions.map(({ id, kanji, reading, translation }, index) => ({
    key: index,
    id,
    kanji,
    reading,
    translation,
  }));
}

type QuizFormProps = {
  heading: string;
  /** Quiz à modifier. Absent pour une création. */
  quiz?: Quiz;
  /** Enregistre puis quitte l'écran. Une erreur levée ici s'affiche dans le formulaire. */
  onSubmit: (input: QuizInput) => Promise<void>;
};

/** Formulaire partagé par la création et la modification d'un quiz. */
export default function QuizForm({ heading, quiz, onSubmit }: QuizFormProps) {
  const [title, setTitle] = useState(quiz?.title ?? '');
  const [isPublic, setIsPublic] = useState(quiz?.isPublic ?? false);
  const [drafts, setDrafts] = useState<Draft[]>(() => initialDrafts(quiz));
  // Dernière question ajoutée : c'est elle qui reçoit le curseur
  const [addedKey, setAddedKey] = useState<number | null>(null);
  // Question dont la zone de dessin est ouverte
  const [drawingKey, setDrawingKey] = useState<number | null>(null);
  const [showMissing, setShowMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // Version de départ, pour savoir si quelque chose a changé
  const [initialState] = useState(() => JSON.stringify([title, isPublic, drafts]));
  const isDirty = JSON.stringify([title, isPublic, drafts]) !== initialState;
  const drawingDraft = drafts.find((draft) => draft.key === drawingKey);

  function updateDraft(key: number, field: GameMode, text: string) {
    // Nouveau tableau, et nouvel objet pour la seule question modifiée
    setDrafts((prev) => prev.map((draft) => (draft.key === key ? { ...draft, [field]: text } : draft)));
  }

  function addDraft() {
    const key = Math.max(...drafts.map((draft) => draft.key)) + 1;
    setDrafts((prev) => [...prev, emptyDraft(key)]);
    setAddedKey(key);
    // On attend que la nouvelle carte soit affichée pour défiler jusqu'à elle
    setTimeout(() => scrollRef.current?.scrollToEnd(), 100);
  }

  function removeDraft(key: number) {
    setDrafts((prev) => prev.filter((draft) => draft.key !== key));
  }

  function cancel() {
    if (isSaving) return;
    if (!isDirty) {
      router.back();
      return;
    }
    Alert.alert('Abandonner ?', 'Tes modifications seront perdues.', [
      { text: 'Continuer', style: 'cancel' },
      { text: 'Abandonner', style: 'destructive', onPress: () => router.back() },
    ]);
  }

  // Bouton retour d'Android : même confirmation que « Annuler ».
  // Sur iOS, le balayage de retour est désactivé pour cet écran (voir _layout.tsx).
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      cancel();
      return true;
    });
    return () => subscription.remove();
  });

  async function save() {
    if (isSaving) return;

    // Une carte restée entièrement vide est ignorée ; une carte à moitié remplie est une erreur
    const filled = drafts.filter((draft) => !isEmpty(draft));
    if (title.trim() === '' || filled.length === 0 || !filled.every(isComplete)) {
      setShowMissing(true);
      setError(
        title.trim() === ''
          ? 'Donne un titre à ton quiz.'
          : filled.length === 0
            ? 'Ajoute au moins une question.'
            : 'Complète les champs en rouge.',
      );
      return;
    }

    Keyboard.dismiss();
    setError(null);
    setIsSaving(true);
    try {
      await onSubmit({ title, isPublic, questions: filled });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Enregistrement impossible.');
      setIsSaving(false);
    }
  }

  return (
    <>
      <Screen scrollRef={scrollRef}>
        <Pressable className="self-start py-2" onPress={cancel} hitSlop={8}>
          <Text className="text-base font-semibold text-secondary">Annuler</Text>
        </Pressable>

        <ScreenTitle>{heading}</ScreenTitle>

        <TextInput
          className={`rounded-xl border-2 bg-base-100 px-4 py-3 text-lg text-base-content ${
            showMissing && title.trim() === '' ? 'border-error' : 'border-base-content/20'
          }`}
          value={title}
          onChangeText={setTitle}
          placeholder="Titre du quiz"
          placeholderTextColor="#ffffff66"
          maxLength={255}
        />

        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-1">
            <Text className="text-base font-bold text-base-content">Quiz public</Text>
            <Text className="text-sm text-base-content/60">Visible par tous dans Communauté</Text>
          </View>
          <Switch
            value={isPublic}
            onValueChange={setIsPublic}
            trackColor={{ true: '#7c3aed', false: '#15191e' }}
          />
        </View>

        <View className="gap-3">
          <SectionTitle>Questions</SectionTitle>
          {drafts.map((draft, index) => (
            <QuestionEditor
              key={draft.key}
              number={index + 1}
              question={draft}
              showMissing={showMissing && (!isEmpty(draft) || drafts.every(isEmpty))}
              autoFocus={draft.key === addedKey}
              onChange={(field, text) => updateDraft(draft.key, field, text)}
              onOpenDrawPad={() => {
                Keyboard.dismiss();
                setDrawingKey(draft.key);
              }}
              onRemove={drafts.length > 1 ? () => removeDraft(draft.key) : undefined}
              // Sur la dernière carte, « suivant » enchaîne sur une nouvelle question
              onSubmitLast={index === drafts.length - 1 && isComplete(draft) ? addDraft : Keyboard.dismiss}
            />
          ))}

          <Pressable
            className="flex-row items-center justify-center gap-2 rounded-xl border-2 border-base-content/20 py-3"
            onPress={addDraft}
          >
            <Ionicons name="add" size={22} color="#ffffff" />
            <Text className="text-base font-bold text-base-content">Ajouter une question</Text>
          </Pressable>
        </View>

        {error && <Text className="text-center text-error">{error}</Text>}

        <Pressable
          className={`items-center rounded-xl py-4 ${isSaving ? 'bg-primary/40' : 'bg-primary'}`}
          onPress={save}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-lg font-bold text-primary-content">Enregistrer</Text>
          )}
        </Pressable>
      </Screen>

      {/* Une seule zone de dessin pour tout l'écran, branchée sur la question choisie */}
      <KanjiDrawModal
        visible={drawingDraft !== undefined}
        value={drawingDraft?.kanji ?? ''}
        onChangeValue={(text) => drawingKey !== null && updateDraft(drawingKey, 'kanji', text)}
        onClose={() => setDrawingKey(null)}
      />
    </>
  );
}
