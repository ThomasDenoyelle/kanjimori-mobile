import { Answers, GameMode, Kanji } from '@/types/kanji';
import { apiFetch } from './client';
import { fetchAll, fetchPage } from './collection';

/** Une question d'un quiz, telle que renvoyée par l'API (mêmes champs que Kanji, plus l'id). */
export type Question = Kanji & { id: number };

export type Author = {
  id: number;
  firstname?: string | null;
  lastname?: string | null;
};

export type Quiz = {
  id: number;
  title: string;
  isPublic: boolean;
  createdAt: string;
  author: Author | null;
  questions: Question[];
};

/** Quiz dans une liste : dans un dossier, l'API ne donne que l'id et le titre. */
export type QuizSummaryData = Pick<Quiz, 'id' | 'title'> & Partial<Quiz>;

/** Une partie jouée, sur le site ou dans l'appli. */
export type QuizAttempt = {
  id: number;
  score: number;
  maxScore: number;
  mode: string;
  createdAt: string;
  quiz: { id: number; title: string };
  answerAttempts: unknown[];
};

/** Résultat d'une question pendant une session. */
export type QuestionResult = {
  question: Kanji;
  answers: Answers;
  isCorrect: boolean;
};

export function fetchMyQuizzes(userId: number): Promise<Quiz[]> {
  return fetchAll<Quiz>(`/quizzes?author=${userId}`);
}

/** Les quiz publics des autres utilisateurs. */
export async function fetchPublicQuizzes(userId: number): Promise<Quiz[]> {
  const quizzes = await fetchAll<Quiz>('/quizzes?isPublic=true');
  return quizzes.filter((quiz) => quiz.author?.id !== userId);
}

/** Les dernières parties terminées, de la plus récente à la plus ancienne. */
export async function fetchRecentAttempts(): Promise<QuizAttempt[]> {
  // La première page suffit : Symfony trie les parties par date décroissante
  const { items } = await fetchPage<QuizAttempt>('/quiz_attempts');
  return items
    .filter((attempt) => attempt.answerAttempts.length >= attempt.maxScore)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Contenu du formulaire. Une question sans id est nouvelle. */
export type QuizInput = {
  title: string;
  isPublic: boolean;
  questions: (Kanji & { id?: number })[];
};

function serializeQuiz({ title, isPublic, questions }: QuizInput): string {
  return JSON.stringify({
    title: title.trim(),
    isPublic,
    questions: questions.map(({ id, kanji, reading, translation }) => ({
      id, // JSON.stringify retire la clé si elle vaut undefined
      kanji: kanji.trim(),
      reading: reading.trim(),
      translation: translation.trim(),
    })),
  });
}

/** Crée un quiz avec ses questions, en une seule requête. L'auteur est ajouté par Symfony. */
export function createQuiz(input: QuizInput): Promise<Quiz> {
  return apiFetch<Quiz>('/quizzes', { method: 'POST', body: serializeQuiz(input) });
}

/**
 * Modifie un quiz. L'id de chaque question permet à Symfony de la mettre à jour
 * sans toucher à l'historique ; les questions absentes de la liste sont supprimées.
 */
export function updateQuiz(quizId: number, input: QuizInput): Promise<Quiz> {
  return apiFetch<Quiz>(`/quizzes/${quizId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/merge-patch+json' },
    body: serializeQuiz(input),
  });
}

export function deleteQuiz(quizId: number): Promise<void> {
  return apiFetch<void>(`/quizzes/${quizId}`, { method: 'DELETE' });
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
