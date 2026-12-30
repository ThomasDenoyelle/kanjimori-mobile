import { Kanji } from '@/types/kanji';
import { ApiError, apiFetch } from './client';

/** Même limite que Symfony (TextAnalysis). */
export const MAX_TEXT_LENGTH = 2000;

// L'analyse d'un long texte peut prendre du temps sur le Raspberry Pi
const TIMEOUT_MS = 30_000;

/** Extrait les mots d'un texte japonais, avec leur lecture et leur traduction. */
export async function analyzeText(text: string): Promise<Kanji[]> {
  try {
    const { words } = await apiFetch<{ words: Kanji[] }>('/text_analyses', {
      method: 'POST',
      body: JSON.stringify({ text }),
      timeoutMs: TIMEOUT_MS,
    });
    return words;
  } catch (e) {
    // En production, Symfony masque le détail des erreurs 5xx
    if (e instanceof ApiError && e.status === 503) {
      throw new Error("Le service d'analyse ne répond pas. Réessaie dans un instant.");
    }
    throw e;
  }
}
