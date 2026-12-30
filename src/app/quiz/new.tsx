import QuizForm from '@/components/QuizForm';
import { addQuizToFolder } from '@/lib/api/folders';
import { createQuiz, QuizInput } from '@/lib/api/quizzes';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

export default function NewQuizScreen() {
  // ?folder=12 : dossier où ranger le quiz, quand on crée depuis un dossier
  const { folder: folderId } = useLocalSearchParams<{ folder?: string }>();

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

  return <QuizForm heading="Nouveau quiz" onSubmit={create} />;
}
