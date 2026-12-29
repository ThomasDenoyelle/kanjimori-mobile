import { Answers, GameMode, Kanji } from '@/types/kanji';
import { apiFetch } from './client';

/** Une question d'un quiz, telle que renvoyée par l'API (mêmes champs que Kanji, plus l'id). */
export type Question = Kanji & { id: number };

export type Quiz = {
  id: number;
  title: string;
  isPublic: boolean;
  createdAt: string;
  author: { id: number; firstname: string | null; lastname: string | null } | null;
  questions: Question[];
};

/** Résultat d'une question pendant une session. */
export type QuestionResult = {
  question: Kanji;
  answers: Answers;
  isCorrect: boolean;
};

// Collection JSON-LD d'API Platform. Selon la config, la liste est dans « member » ou « hydra:member ».
type Collection<T> = {
  member?: T[];
  'hydra:member'?: T[];
};

export async function fetchQuizzes(): Promise<Quiz[]> {
  const data = await apiFetch<Collection<Quiz>>('/quizzes');
  return data.member ?? data['hydra:member'] ?? [];
}

export function fetchQuiz(id: number | string): Promise<Quiz> {
  return apiFetch<Quiz>(`/quizzes/${id}`);
}

/**
 * Enregistre une tentative, au même format que le site :
 * mode « mode_kanji » / « mode_reading » / « mode_translation »,
 * et les réponses données à null pour le champ affiché au recto.
 */
export function saveQuizAttempt(quizId: number, mode: GameMode, results: QuestionResult[]): Promise<unknown> {
  const given = (result: QuestionResult, field: GameMode) =>
    field === mode ? null : (result.answers[field] ?? '').trim();

  return apiFetch('/quiz_attempts', {
    method: 'POST',
    body: JSON.stringify({
      quiz: `/api/quizzes/${quizId}`,
      mode: `mode_${mode}`,
      score: results.filter((result) => result.isCorrect).length,
      maxScore: results.length,
      answerAttempts: results.map((result) => ({
        isCorrect: result.isCorrect,
        askedKanji: result.question.kanji,
        askedReading: result.question.reading,
        askedTranslation: result.question.translation,
        givenKanji: given(result, 'kanji'),
        givenReading: given(result, 'reading'),
        givenTranslation: given(result, 'translation'),
      })),
    }),
  });
}
