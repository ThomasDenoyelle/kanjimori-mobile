/**
 * Reconnaissance de kanjis dessinés à la main, indépendante de l'ordre et du nombre de traits.
 *
 * Portage en TypeScript de la partie « calcul » de Kanji Canvas :
 *   https://github.com/asdfjkl/kanjicanvas
 *   Copyright (c) 2019 Dominik Klein — licence MIT (voir LICENSE-kanjicanvas.txt).
 *
 * Seul l'algorithme est repris : la capture du dessin (le <canvas> du navigateur)
 * est remplacée par le composant natif KanjiDrawPad. L'algorithme suit le code
 * d'origine, avec les mêmes formules et les mêmes constantes.
 *
 * Principe :
 *  1. normaliser le dessin (taille et position, « moment normalization ») ;
 *  2. rééchantillonner chaque trait à intervalle régulier ;
 *  3. classement grossier : comparer les extrémités des traits à tous les modèles ;
 *  4. classement fin : comparer les traits en entier aux 100 meilleurs candidats.
 */

/** Un point [x, y]. */
export type Point = [number, number];
/** Un trait = la suite des points parcourus par le doigt. */
export type Stroke = Point[];
/** Un dessin = la liste de ses traits. */
export type Pattern = Stroke[];
/** Un modèle de référence : [caractère, nombre de traits, traits]. */
export type RefPattern = [string, number, Pattern];

type DistanceMetric = (a: Stroke | undefined, b: Stroke | undefined) => number;

const SIZE = 256;
const FEATURE_INTERVAL = 20;
const FINE_CANDIDATES = 100;

/* ---------- Normalisation ---------- */

function bounds(pattern: Pattern) {
  let xMin = SIZE;
  let xMax = 0;
  let yMin = SIZE;
  let yMax = 0;
  for (const stroke of pattern) {
    for (const [x, y] of stroke) {
      if (x < xMin) xMin = x;
      if (x > xMax) xMax = x;
      if (y < yMin) yMin = y;
      if (y > yMax) yMax = y;
    }
  }
  return { width: Math.abs(xMax - xMin), height: Math.abs(yMax - yMin) };
}

/** Rapport d'aspect « adouci » (aspect ratio adaptive normalization). */
function aran(width: number, height: number): number {
  const r1 = height > width ? width / height : height / width;
  return Math.sqrt(Math.sin((Math.PI / 2) * r1));
}

function momentNormalize(pattern: Pattern): Pattern {
  const { width, height } = bounds(pattern);
  const r2 = aran(width, height);

  let aranWidth = SIZE;
  let aranHeight = SIZE;
  if (height > width) {
    aranWidth = r2 * SIZE;
  } else {
    aranHeight = r2 * SIZE;
  }
  const xOffset = (SIZE - aranWidth) / 2;
  const yOffset = (SIZE - aranHeight) / 2;

  // Moments d'ordre 0 et 1 : nombre de points et centre de gravité
  let m00 = 0;
  let m10 = 0;
  let m01 = 0;
  for (const stroke of pattern) {
    m00 += stroke.length;
    for (const [x, y] of stroke) {
      m10 += x;
      m01 += y;
    }
  }
  const xc = m10 / m00;
  const yc = m01 / m00;

  // Moments centrés d'ordre 2 : dispersion autour du centre
  let mu20 = 0;
  let mu02 = 0;
  for (const stroke of pattern) {
    for (const [x, y] of stroke) {
      mu20 += (x - xc) * (x - xc);
      mu02 += (y - yc) * (y - yc);
    }
  }

  const alpha = aranWidth / (4 * Math.sqrt(mu20 / m00)) || 0;
  const beta = aranHeight / (4 * Math.sqrt(mu02 / m00)) || 0;

  return pattern.map((stroke) =>
    stroke.map(([x, y]): Point => [
      alpha * (x - xc) + aranWidth / 2 + xOffset,
      beta * (y - yc) + aranHeight / 2 + yOffset,
    ]),
  );
}

/* ---------- Extraction des points caractéristiques ---------- */

function euclid(a: Point, b: Point): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return Math.sqrt(dx * dx + dy * dy);
}

/** Garde un point tous les `interval` px environ le long de chaque trait. */
function extractFeatures(pattern: Pattern, interval: number): Pattern {
  return pattern.map((stroke) => {
    const extracted: Stroke = [];
    let dist = 0;
    for (let j = 0; j < stroke.length; j++) {
      if (j === 0) {
        extracted.push(stroke[0]);
      } else {
        dist += euclid(stroke[j - 1], stroke[j]);
      }
      if (dist >= interval && j > 1) {
        dist -= interval;
        extracted.push(stroke[j]);
      }
    }
    if (extracted.length === 1) {
      extracted.push(stroke[stroke.length - 1]);
    } else if (dist > 0.75 * interval) {
      extracted.push(stroke[stroke.length - 1]);
    }
    return extracted;
  });
}

/* ---------- Distances entre traits ---------- */

/** Distance entre les extrémités de deux traits (début + fin). */
const endPointDistance: DistanceMetric = (s1, s2) => {
  const l1 = s1?.length ?? 0;
  const l2 = s2?.length ?? 0;
  if (!s1 || !s2 || l1 === 0 || l2 === 0) return 0;
  return (
    Math.abs(s1[0][0] - s2[0][0]) +
    Math.abs(s1[0][1] - s2[0][1]) +
    Math.abs(s1[l1 - 1][0] - s2[l2 - 1][0]) +
    Math.abs(s1[l1 - 1][1] - s2[l2 - 1][1])
  );
};

/** Distance point à point sur la longueur du plus court, pondérée par l'écart de longueur. */
const initialDistance: DistanceMetric = (s1, s2) => {
  const a = s1 as Stroke;
  const b = s2 as Stroke;
  const lmin = Math.min(a.length, b.length);
  const lmax = Math.max(a.length, b.length);
  let dist = 0;
  for (let i = 0; i < lmin; i++) {
    dist += Math.abs(a[i][0] - b[i][0]) + Math.abs(a[i][1] - b[i][1]);
  }
  return dist * (lmax / lmin);
};

/** Trie deux éléments par longueur : [le plus long, le plus court, n, m] avec n >= m. */
function largerAndSize<T>(p1: T[] | undefined, p2: T[] | undefined) {
  const l1 = p1?.length ?? 0;
  const l2 = p2?.length ?? 0;
  if (l1 < l2) {
    return { k1: p2 as T[], k2: p1 as T[], n: l2, m: l1 };
  }
  return { k1: p1 as T[], k2: p2 as T[], n: l1, m: l2 };
}

/** Distance entre deux traits entiers, en alignant les points proportionnellement. */
const wholeWholeDistance: DistanceMetric = (s1, s2) => {
  const { k1, k2, n, m } = largerAndSize(s1, s2);
  let dist = 0;
  for (let i = 0; i < m; i++) {
    const j = Math.trunc(Math.trunc(n / m) * i);
    dist += Math.abs(k1[j][0] - k2[i][0]) + Math.abs(k1[j][1] - k2[i][1]);
  }
  return Math.trunc(dist / m);
};

/* ---------- Appariement des traits (stroke map) ---------- */

/** Appariement initial glouton : chaque trait du plus court va au trait libre le plus proche. */
function initStrokeMap(p1: Pattern, p2: Pattern, metric: DistanceMetric): number[] {
  const { k1, k2, n, m } = largerAndSize(p1, p2);
  const map = new Array<number>(n).fill(-1);
  const free = new Array<boolean>(n).fill(true);
  for (let i = 0; i < m; i++) {
    let minDist = 10000000;
    let minJ = -1;
    for (let j = 0; j < n; j++) {
      if (free[j]) {
        const d = metric(k1[j], k2[i]);
        if (d < minDist) {
          minDist = d;
          minJ = j;
        }
      }
    }
    free[minJ] = false;
    map[minJ] = i;
  }
  return map;
}

/** Améliore l'appariement par échanges successifs (3 passes). */
function getMap(p1: Pattern, p2: Pattern, metric: DistanceMetric): number[] {
  const { k1, k2 } = largerAndSize(p1, p2);
  const map = initStrokeMap(k1, k2, metric);
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < map.length; i++) {
      if (map[i] === -1) continue;
      let dii = metric(k1[i], k2[map[i]]);
      for (let j = 0; j < map.length; j++) {
        // map[i] peut changer dans la boucle : on revérifie
        if (map[i] === -1) continue;
        if (map[j] !== -1) {
          const djj = metric(k1[j], k2[map[j]]);
          const dij = metric(k1[j], k2[map[i]]);
          const dji = metric(k1[i], k2[map[j]]);
          if (dji + dij < dii + djj) {
            const mapJ = map[j];
            map[j] = map[i];
            map[i] = mapJ;
            dii = dij;
          }
        } else {
          const dij = metric(k1[j], k2[map[i]]);
          if (dij < dii) {
            map[j] = map[i];
            map[i] = -1;
            dii = dij;
          }
        }
      }
    }
  }
  return map;
}

/** Complète l'appariement : les traits non appariés sont rattachés à un voisin (traits fusionnés). */
function completeMap(p1: Pattern, p2: Pattern, metric: DistanceMetric, map: number[]): number[] {
  const { k1, k2 } = largerAndSize(p1, p2);
  if (!map.includes(-1)) return map;

  // Fin du tableau
  let lastUnassigned = map.length;
  let mapLastTo = -1;
  for (let i = map.length - 1; i >= 0; i--) {
    if (map[i] === -1) {
      lastUnassigned = i;
    } else {
      mapLastTo = map[i];
      break;
    }
  }
  for (let i = lastUnassigned; i < map.length; i++) map[i] = mapLastTo;

  // Début du tableau
  let firstUnassigned = -1;
  let mapFirstTo = -1;
  for (let i = 0; i < map.length; i++) {
    if (map[i] === -1) {
      firstUnassigned = i;
    } else {
      mapFirstTo = map[i];
      break;
    }
  }
  for (let i = 0; i <= firstUnassigned; i++) map[i] = mapFirstTo;

  // Trous au milieu : on cherche le meilleur endroit où « couper »
  for (let i = 0; i < map.length; i++) {
    if (i + 1 < map.length && map[i + 1] === -1) {
      const start = i;
      let stop = i + 1;
      while (stop < map.length && map[stop] === -1) stop++;

      let div = start;
      let maxDist = 1000000;
      for (let j = start; j < stop; j++) {
        let strokeAB = k1[start];
        for (let t = start + 1; t <= j; t++) strokeAB = strokeAB.concat(k1[t]);
        let strokeBC = k1[j + 1];
        for (let t = j + 2; t <= stop; t++) strokeBC = strokeBC.concat(k1[t]);

        const dAB = metric(strokeAB, k2[map[start]]);
        const dBC = metric(strokeBC, k2[map[stop]]);
        if (dAB + dBC < maxDist) {
          div = j;
          maxDist = dAB + dBC;
        }
      }
      for (let j = start; j <= div; j++) map[j] = map[start];
      for (let j = div + 1; j < stop; j++) map[j] = map[stop];
    }
  }
  return map;
}

/** Distance totale entre deux dessins, selon un appariement donné. */
function computeDistance(p1: Pattern, p2: Pattern, metric: DistanceMetric, map: number[]): number {
  const { k1, k2, n } = largerAndSize(p1, p2);
  let dist = 0;
  let idx = 0;
  while (idx < n) {
    const stroke = k2[map[idx]];
    const start = idx;
    let stop = start + 1;
    while (stop < map.length && map[stop] === map[idx]) stop++;
    let concat = k1[start];
    for (let t = start + 1; t < stop; t++) concat = concat.concat(k1[t]);
    dist += metric(stroke, concat);
    idx = stop;
  }
  return dist;
}

/** Comme computeDistance, en pondérant les traits fusionnés par leur longueur. */
function computeWholeDistanceWeighted(p1: Pattern, p2: Pattern, map: number[]): number {
  const { k1, k2, n } = largerAndSize(p1, p2);
  let dist = 0;
  let idx = 0;
  while (idx < n) {
    const stroke = k2[map[idx]];
    const start = idx;
    let stop = start + 1;
    while (stop < map.length && map[stop] === map[idx]) stop++;
    let concat = k1[start];
    for (let t = start + 1; t < stop; t++) concat = concat.concat(k1[t]);

    let d = wholeWholeDistance(stroke, concat);
    if (stop > start + 1) {
      let mm = stroke?.length ?? 0;
      let nn = concat.length;
      if (nn < mm) [nn, mm] = [mm, nn];
      d *= nn / mm;
    }
    dist += d;
    idx = stop;
  }
  return dist;
}

/* ---------- Classification ---------- */

/** Un nombre de traits « compatible » : entre -2 et +1 par rapport au modèle. */
function strokeCountMatches(inputLength: number, refLength: number): boolean {
  return inputLength < refLength + 2 && inputLength > refLength - 3;
}

function coarseClassification(input: Pattern, refs: RefPattern[]): [number, number][] {
  const candidates: [number, number][] = [];
  for (let i = 0; i < refs.length; i++) {
    const [, refLength, refPattern] = refs[i];
    if (!strokeCountMatches(input.length, refLength)) continue;
    let map = getMap(refPattern, input, endPointDistance);
    map = completeMap(refPattern, input, endPointDistance, map);
    const dist = computeDistance(refPattern, input, endPointDistance, map);
    let m = refLength;
    let n = refPattern.length;
    if (n < m) [n, m] = [m, n];
    candidates.push([i, dist * (m / n)]);
  }
  return candidates.sort((a, b) => a[1] - b[1]);
}

function fineClassification(
  input: Pattern,
  coarse: [number, number][],
  refs: RefPattern[],
): [number, number][] {
  const candidates: [number, number][] = [];
  for (let i = 0; i < Math.min(coarse.length, FINE_CANDIDATES); i++) {
    const index = coarse[i][0];
    const [, refLength, refPattern] = refs[index];
    if (!strokeCountMatches(input.length, refLength)) continue;
    let map = getMap(refPattern, input, initialDistance);
    map = completeMap(refPattern, input, wholeWholeDistance, map);
    const m = Math.min(refPattern.length, input.length);
    candidates.push([index, computeWholeDistanceWeighted(refPattern, input, map) / m]);
  }
  return candidates.sort((a, b) => a[1] - b[1]);
}

/**
 * Reconnaît un dessin et renvoie les caractères les plus probables, du meilleur au moins bon.
 * Les coordonnées peuvent être à n'importe quelle échelle : le dessin est normalisé.
 */
export function recognize(strokes: Pattern, refs: RefPattern[], maxResults = 10): string[] {
  // Les traits réduits à un seul point (simple toucher) ne portent pas d'information
  const pattern = strokes.filter((stroke) => stroke.length > 1);
  if (pattern.length === 0) return [];

  const features = extractFeatures(momentNormalize(pattern), FEATURE_INTERVAL);
  const coarse = coarseClassification(features, refs);
  const fine = fineClassification(features, coarse, refs);
  return fine.slice(0, maxResults).map(([index]) => refs[index][0]);
}
