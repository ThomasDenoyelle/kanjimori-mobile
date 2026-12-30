import QuizForm from '@/components/QuizForm';
import { createQuiz, QuizInput } from '@/lib/api/quizzes';
import { router } from 'expo-router';

export default function NewQuizScreen() {
  async function create(input: QuizInput) {
    const quiz = await createQuiz(input);
    // replace : « Retour » depuis le quiz mène à la bibliothèque, pas à ce formulaire
    router.replace(`/quiz/${quiz.id}`);
  }

  return <QuizForm heading="Nouveau quiz" onSubmit={create} />;
}
