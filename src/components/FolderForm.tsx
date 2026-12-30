import Screen, { EmptyText, RetryButton, ScreenTitle, SectionTitle } from '@/components/Screen';
import { useAuth } from '@/contexts/auth-context';
import { useApiData } from '@/hooks/use-api-data';
import { useConfirmLeave } from '@/hooks/use-confirm-leave';
import { fetchMe } from '@/lib/api/auth';
import { Folder, FolderInput } from '@/lib/api/folders';
import { fetchMyQuizzes, QuizSummaryData } from '@/lib/api/quizzes';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, Switch, Text, TextInput, View } from 'react-native';

type FolderFormProps = {
  heading: string;
  /** Dossier à modifier. Absent pour une création. */
  folder?: Folder;
  /** Un sous-dossier suit la visibilité de son parent : pas de réglage à afficher. */
  isSubfolder: boolean;
  /** Enregistre puis quitte l'écran. Une erreur levée ici s'affiche dans le formulaire. */
  onSubmit: (input: FolderInput) => Promise<void>;
};

/** Formulaire partagé par la création et la modification d'un dossier. */
export default function FolderForm({ heading, folder, isSubfolder, onSubmit }: FolderFormProps) {
  const { user } = useAuth();
  const [title, setTitle] = useState(folder?.title ?? '');
  const [description, setDescription] = useState(folder?.description ?? '');
  const [isPublic, setIsPublic] = useState(folder?.isPublic ?? false);
  const [quizIds, setQuizIds] = useState<number[]>(() => (folder?.quizzes ?? []).map((quiz) => quiz.id));
  const [showMissing, setShowMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchQuizzes = useCallback(async () => {
    const { id } = user ?? (await fetchMe());
    return fetchMyQuizzes(id);
  }, [user]);
  const { data: myQuizzes, error: quizzesError, refresh } = useApiData(fetchQuizzes);

  // Mes quiz, plus ceux d'autres auteurs déjà rangés ici : sinon on ne pourrait pas les retirer
  const choices: QuizSummaryData[] = [...(myQuizzes ?? [])];
  for (const quiz of folder?.quizzes ?? []) {
    if (!choices.some((choice) => choice.id === quiz.id)) choices.push(quiz);
  }

  const [initialState] = useState(() => JSON.stringify([title, description, isPublic, quizIds]));
  const isDirty = JSON.stringify([title, description, isPublic, quizIds]) !== initialState;
  const cancel = useConfirmLeave({ isDirty, isSaving });

  const memberCount = folder?.members?.length ?? 0;

  function toggleQuiz(id: number) {
    setQuizIds((prev) => (prev.includes(id) ? prev.filter((quizId) => quizId !== id) : [...prev, id]));
  }

  async function save() {
    if (title.trim() === '') {
      setShowMissing(true);
      setError('Donne un titre à ton dossier.');
      return;
    }
    Keyboard.dismiss();
    setError(null);
    setIsSaving(true);
    try {
      await onSubmit({ title, description, isPublic, quizIds });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Enregistrement impossible.');
      setIsSaving(false);
    }
  }

  return (
    <Screen>
      <Pressable className="self-start py-2" onPress={cancel} hitSlop={8}>
        <Text className="text-base font-semibold text-secondary">Annuler</Text>
      </Pressable>

      <ScreenTitle>{heading}</ScreenTitle>

      <View className="gap-3">
        <TextInput
          className={`rounded-xl border-2 bg-base-100 px-4 py-3 text-lg text-base-content ${
            showMissing && title.trim() === '' ? 'border-error' : 'border-base-content/20'
          }`}
          value={title}
          onChangeText={setTitle}
          placeholder="Titre du dossier"
          placeholderTextColor="#ffffff66"
          maxLength={255}
        />
        <TextInput
          className="min-h-24 rounded-xl border-2 border-base-content/20 bg-base-100 px-4 py-3 text-base text-base-content"
          value={description}
          onChangeText={setDescription}
          placeholder="Description (facultatif)"
          placeholderTextColor="#ffffff66"
          multiline
          textAlignVertical="top"
        />
      </View>

      {!isSubfolder && (
        <View className="gap-2">
          <View className="flex-row items-center justify-between gap-4">
            <View className="flex-1">
              <Text className="text-base font-bold text-base-content">Partager comme classe</Text>
              <Text className="text-sm text-base-content/60">
                Tous les utilisateurs pourront voir ce dossier et ses quiz, même privés
              </Text>
            </View>
            <Switch
              value={isPublic}
              onValueChange={setIsPublic}
              trackColor={{ true: '#7c3aed', false: '#15191e' }}
            />
          </View>
          {folder?.isPublic && !isPublic && memberCount > 0 && (
            <Text className="text-sm text-warning">
              En redevenant privée, la classe perdra {memberCount > 1 ? `ses ${memberCount} membres` : 'son membre'}.
            </Text>
          )}
        </View>
      )}

      <View className="gap-3">
        <SectionTitle>Quiz du dossier</SectionTitle>
        {choices.map((quiz) => (
          <QuizChoice
            key={quiz.id}
            title={quiz.title}
            isSelected={quizIds.includes(quiz.id)}
            onPress={() => toggleQuiz(quiz.id)}
          />
        ))}
        {!myQuizzes && !quizzesError && <ActivityIndicator color="#a78bfa" />}
        {myQuizzes && choices.length === 0 && <EmptyText>Tu n’as pas encore de quiz à ranger.</EmptyText>}
        {!myQuizzes && quizzesError && (
          <View className="items-center gap-3">
            <Text className="text-center text-error">{quizzesError}</Text>
            <RetryButton onPress={refresh} />
          </View>
        )}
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
  );
}

function QuizChoice({ title, isSelected, onPress }: { title: string; isSelected: boolean; onPress: () => void }) {
  return (
    <Pressable
      className={`flex-row items-center gap-3 rounded-xl border-2 px-4 py-3 ${
        isSelected ? 'border-primary bg-primary-container' : 'border-base-content/20'
      }`}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isSelected }}
    >
      <Ionicons
        name={isSelected ? 'checkbox' : 'square-outline'}
        size={22}
        color={isSelected ? '#a78bfa' : '#9ca3af'}
      />
      <Text className="flex-1 text-base text-base-content" numberOfLines={2}>
        {title}
      </Text>
    </Pressable>
  );
}
