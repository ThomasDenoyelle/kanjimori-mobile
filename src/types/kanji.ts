export type Kanji = {
  kanji: string;
  reading: string;
  translation: string;
};

export type GameMode = 'kanji' | 'reading' | 'translation';

/** Réponses tapées par l'utilisateur, par champ. */
export type Answers = Partial<Record<GameMode, string>>;
