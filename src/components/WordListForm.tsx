import KanjiDrawModal from '@/components/KanjiDrawModal';
import Screen, { ScreenTitle, SectionTitle } from '@/components/Screen';
import TextImportModal from '@/components/TextImportModal';
import WordEditor, { WordDraft } from '@/components/WordEditor';
import { ALL_FIELDS } from '@/constants/game';
import { useConfirmLeave } from '@/hooks/use-confirm-leave';
import { GameMode, Kanji } from '@/types/kanji';
import { plural } from '@/utils/format';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ComponentRef, ReactNode, useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

/** Mot envoyé à l'API. Sans id, il est nouveau. */
export type WordInput = Kanji & { id?: number };

type WordListFormProps = {
  heading: string;
  /** Textes propres au quiz ou à la fiche. */
  texts: {
    titlePlaceholder: string;
    titleMissing: string;
    /** Titre de la liste : « Questions », « Mots ». */
    section: string;
    /** Numérotation des cartes : « Question », « Mot ». */
    item: string;
    addItem: string;
    noItem: string;
    incompleteItem: string;
  };
  initialTitle?: string;
  initialWords?: WordInput[];
  /** Champs qui empêchent d'enregistrer ce mot (liste vide si tout va bien). */
  findMissingFields: (word: Kanji) => GameMode[];
  /** Réglages affichés sous le titre, gérés par le parent. */
  children?: ReactNode;
  /** Vrai si un réglage du parent a changé. */
  isExtraDirty?: boolean;
  /** Enregistre puis quitte l'écran. Une erreur levée ici s'affiche dans le formulaire. */
  onSubmit: (title: string, words: WordInput[]) => Promise<void>;
};

const emptyDraft = (key: number): WordDraft => ({ key, kanji: '', reading: '', translation: '' });

// Deux mots de même kanji et même lecture sont des doublons
const wordKey = (word: Kanji) => `${word.kanji.trim()}|${word.reading.trim()}`;

const isEmpty = (word: Kanji) => ALL_FIELDS.every((field) => word[field].trim() === '');

function initialDrafts(words: WordInput[]): WordDraft[] {
  if (words.length === 0) return [emptyDraft(0)];
  return words.map(({ id, kanji, reading, translation }, index) => ({ key: index, id, kanji, reading, translation }));
}

/** Titre et liste de mots : base commune des formulaires de quiz et de fiche. */
export default function WordListForm({
  heading,
  texts,
  initialTitle = '',
  initialWords = [],
  findMissingFields,
  children,
  isExtraDirty = false,
  onSubmit,
}: WordListFormProps) {
  const [title, setTitle] = useState(initialTitle);
  const [drafts, setDrafts] = useState<WordDraft[]>(() => initialDrafts(initialWords));
  // Dernier mot ajouté : c'est lui qui reçoit le curseur
  const [addedKey, setAddedKey] = useState<number | null>(null);
  // Mot dont la zone de dessin est ouverte
  const [drawingKey, setDrawingKey] = useState<number | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [showMissing, setShowMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const nextKey = useRef(drafts.length);

  // Version de départ, pour savoir si quelque chose a changé
  const [initialState] = useState(() => JSON.stringify([title, drafts]));
  const isDirty = isExtraDirty || JSON.stringify([title, drafts]) !== initialState;
  const cancel = useConfirmLeave({ isDirty, isSaving });
  const drawingDraft = drafts.find((draft) => draft.key === drawingKey);

  // useCallback : ces fonctions restent les mêmes d'un rendu à l'autre (voir WordEditor)
  const updateDraft = useCallback((key: number, field: GameMode, text: string) => {
    // Nouveau tableau, et nouvel objet pour le seul mot modifié
    setDrafts((prev) => prev.map((draft) => (draft.key === key ? { ...draft, [field]: text } : draft)));
  }, []);

  const addDraft = useCallback(() => {
    const key = nextKey.current++;
    setDrafts((prev) => [...prev, emptyDraft(key)]);
    setAddedKey(key);
    // On attend que la nouvelle carte soit affichée pour défiler jusqu'à elle
    setTimeout(() => scrollRef.current?.scrollToEnd(), 100);
  }, []);

  const removeDraft = useCallback((key: number) => {
    setDrafts((prev) => prev.filter((draft) => draft.key !== key));
  }, []);

  const openDrawPad = useCallback((key: number) => {
    Keyboard.dismiss();
    setDrawingKey(key);
  }, []);

  /** Ajoute les mots extraits d'un texte, sans ceux qui sont déjà dans la liste. */
  function importWords(words: Kanji[]) {
    const filled = drafts.filter((draft) => !isEmpty(draft));
    const known = new Set(filled.map(wordKey));
    const added: WordDraft[] = [];
    for (const { kanji, reading, translation } of words) {
      const word = { kanji, reading, translation };
      if (isEmpty(word) || known.has(wordKey(word))) continue;
      known.add(wordKey(word));
      added.push({ ...word, key: nextKey.current++ });
    }

    if (added.length > 0) setDrafts([...filled, ...added]);
    // Aucune carte ne prend le curseur : le clavier cacherait les mots à relire
    setAddedKey(null);
    setImportMessage(
      added.length > 0
        ? `${plural(added.length, 'mot')} ajouté${added.length > 1 ? 's' : ''}. Relis-les avant d’enregistrer.`
        : 'Tous les mots de ce texte sont déjà dans la liste.',
    );
    setIsImporting(false);
  }

  function findError(filled: WordDraft[]): string | null {
    if (title.trim() === '') return texts.titleMissing;
    if (filled.length === 0) return texts.noItem;
    if (filled.some((draft) => findMissingFields(draft).length > 0)) return texts.incompleteItem;
    return null;
  }

  async function save() {
    if (isSaving) return;

    // Une carte restée entièrement vide est ignorée ; une carte incomplète est une erreur
    const filled = drafts.filter((draft) => !isEmpty(draft));
    const problem = findError(filled);
    setError(problem);
    setShowMissing(problem !== null);
    if (problem) return;

    Keyboard.dismiss();
    setIsSaving(true);
    try {
      await onSubmit(
        title.trim(),
        filled.map(({ id, kanji, reading, translation }) => ({
          id,
          kanji: kanji.trim(),
          reading: reading.trim(),
          translation: translation.trim(),
        })),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Enregistrement impossible.');
      setIsSaving(false);
    }
  }

  const areAllEmpty = drafts.every(isEmpty);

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
          placeholder={texts.titlePlaceholder}
          placeholderTextColor="#ffffff66"
          maxLength={255}
        />

        {children}

        <View className="gap-2">
          <Pressable
            className="flex-row items-center justify-center gap-2 rounded-xl border-2 border-primary py-3"
            onPress={() => {
              Keyboard.dismiss();
              setIsImporting(true);
            }}
            accessibilityRole="button"
          >
            <Ionicons name="document-text-outline" size={22} color="#a78bfa" />
            <Text className="text-base font-bold text-base-content">Remplir depuis un texte japonais</Text>
          </Pressable>
          {importMessage && <Text className="text-center text-sm text-success">{importMessage}</Text>}
        </View>

        <View className="gap-3">
          <SectionTitle>{texts.section}</SectionTitle>
          {drafts.map((draft, index) => {
            const missing = findMissingFields(draft);
            const isLast = index === drafts.length - 1;
            const isInvalid = showMissing && missing.length > 0 && (!isEmpty(draft) || areAllEmpty);
            return (
              <WordEditor
                key={draft.key}
                label={`${texts.item} ${index + 1}`}
                draft={draft}
                missingFields={isInvalid ? missing : undefined}
                autoFocus={draft.key === addedKey}
                onChange={updateDraft}
                onOpenDrawPad={openDrawPad}
                onRemove={drafts.length > 1 ? removeDraft : undefined}
                // Sur la dernière carte, « suivant » enchaîne sur une nouvelle
                onSubmitLast={isLast && missing.length === 0 ? addDraft : Keyboard.dismiss}
              />
            );
          })}

          <Pressable
            className="flex-row items-center justify-center gap-2 rounded-xl border-2 border-base-content/20 py-3"
            onPress={addDraft}
          >
            <Ionicons name="add" size={22} color="#ffffff" />
            <Text className="text-base font-bold text-base-content">{texts.addItem}</Text>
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

      {/* Une seule zone de dessin pour tout l'écran, branchée sur le mot choisi */}
      <KanjiDrawModal
        visible={drawingDraft !== undefined}
        value={drawingDraft?.kanji ?? ''}
        onChangeValue={(text) => drawingKey !== null && updateDraft(drawingKey, 'kanji', text)}
        onClose={() => setDrawingKey(null)}
      />

      <TextImportModal visible={isImporting} onWords={importWords} onClose={() => setIsImporting(false)} />
    </>
  );
}
