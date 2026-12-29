/**
 * Renvoie une copie mélangée du tableau (mélange de Fisher-Yates).
 * Le tableau d'origine n'est pas modifié.
 *
 * Principe : on parcourt le tableau de la fin vers le début, et on échange
 * chaque case avec une case tirée au hasard parmi celles qui restent (elle incluse).
 * Chaque ordre possible a ainsi exactement la même probabilité.
 */
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
