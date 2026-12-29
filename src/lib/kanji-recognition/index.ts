import { Pattern, recognize, RefPattern } from './recognize';

export type { Pattern, Point, Stroke } from './recognize';

// Les modèles de référence (≈ 1,5 Mo) ne sont chargés qu'au premier appel,
// pour ne pas ralentir le démarrage de l'appli si on ne dessine jamais.
let refPatterns: RefPattern[] | null = null;

function loadRefPatterns(): RefPattern[] {
  if (!refPatterns) {
    refPatterns = require('./ref-patterns.json') as RefPattern[];
  }
  return refPatterns;
}

/**
 * Renvoie les kanjis (ou kanas) les plus proches du dessin, du plus probable au moins probable.
 * Le calcul est synchrone et peut prendre quelques centaines de ms sur un téléphone.
 */
export function recognizeKanji(strokes: Pattern, maxResults = 5): string[] {
  return recognize(strokes, loadRefPatterns(), maxResults);
}
