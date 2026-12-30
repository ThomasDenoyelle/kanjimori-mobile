import BackLink from '@/components/BackLink';
import QuizForm from '@/components/QuizForm';
import Screen from '@/components/Screen';
import { useApiData } from '@/hooks/use-api-data';
import { fetchQuiz, QuizInput, updateQuiz } from '@/lib/api/quizzes';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

export default function EditQuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => fetchQuiz(id), [id]);
  const { data: quiz, error } = useApiData(load);

  // Le formulaire lit ses valeurs de départ une seule fois : on attend d'avoir le quiz
  if (!quiz) {
    return (
      <Screen isLoading error={error}>
        <BackLink />
      </Screen>
    );
  }

  async function update(input: QuizInput) {
    await updateQuiz(Number(id), input);
    router.back();
  }

  return <QuizForm heading="Modifier le quiz" quiz={quiz} onSubmit={update} />;
}
