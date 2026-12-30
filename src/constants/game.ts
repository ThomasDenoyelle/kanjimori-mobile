import { GameMode } from '@/types/kanji';

/** Libellé de chaque champ, affiché sur la carte et dans l'en-tête de la session. */
export const FIELD_LABELS: Record<GameMode, string> = {
  kanji: 'Kanji',
  reading: 'Lecture',
  translation: 'Traduction',
};

export const ALL_FIELDS: GameMode[] = ['kanji', 'reading', 'translation'];

// Police de chaque champ : japonaise pour le kanji et la lecture, système pour le français
export const FIELD_FONTS: Record<GameMode, string> = {
  kanji: 'font-jp',
  reading: 'font-jp',
  translation: 'font-bold',
};
