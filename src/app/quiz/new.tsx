import BackLink from '@/components/BackLink';
import QuizForm from '@/components/QuizForm';
import Screen from '@/components/Screen';
import { useApiData } from '@/hooks/use-api-data';
import { addQuizToFolder } from '@/lib/api/folders';
import { createQuiz, QuizInput } from '@/lib/api/quizzes';
import { fetchSheet, SheetItem } from '@/lib/api/sheets';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Alert } from 'react-native';

export default function NewQuizScreen() {
  // ?folder=12 : dossier où ranger le quiz, quand on crée depuis un dossier
  // ?sheet=12 : fiche à convertir en quiz
  const { folder: folderId, sheet: sheetId } = useLocalSearchParams<{ folder?: string; sheet?: string }>();

  async function create(input: QuizInput) {
    const quiz = await createQuiz(input);
    if (folderId) {
      try {
        await addQuizToFolder(folderId, quiz.id);
      } catch {
        // Le quiz existe déjà : relancer l'enregistrement en créerait un deuxième
        Alert.alert('Quiz créé, mais pas rangé', 'Tu le trouveras dans ta bibliothèque. Ajoute-le en modifiant le dossier.');
      }
    }
    // replace : « Retour » depuis le quiz mène à l'écran précédent, pas à ce formulaire
    router.replace(`/quiz/${quiz.id}`);
  }

  if (sheetId) {
    return <QuizFromSheet sheetId={sheetId} onSubmit={create} />;
  }
  return <QuizForm heading="Nouveau quiz" onSubmit={create} />;
}

type QuizFromSheetProps = {
  sheetId: string;
  onSubmit: (input: QuizInput) => Promise<void>;
};

/** Formulaire prérempli avec les mots d'une fiche. La fiche n'est pas modifiée. */
function QuizFromSheet({ sheetId, onSubmit }: QuizFromSheetProps) {
  const load = useCallback(() => fetchSheet(sheetId), [sheetId]);
  const { data: sheet, error, refresh } = useApiData(load);

  if (!sheet) {
    return (
      <Screen isLoading error={error} onRefresh={refresh}>
        <BackLink />
      </Screen>
    );
  }

  return (
    <QuizForm
      heading="Nouveau quiz"
      quiz={{ title: sheet.title, questions: sheet.items.map(toQuestion) }}
      onSubmit={onSubmit}
    />
  );
}

// Sans l'id : c'est celui du mot dans la fiche, pas celui d'une question
function toQuestion({ kanji, reading, translation }: SheetItem) {
  return {
    // Un quiz a besoin des trois champs : un mot sans kanji (コーヒー) s'affiche tel qu'il se lit
    kanji: kanji || reading || '',
    reading: reading ?? '',
    translation: translation ?? '',
  };
}
