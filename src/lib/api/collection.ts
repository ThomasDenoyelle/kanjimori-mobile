import { apiFetch } from './client';

// Collection JSON-LD d'API Platform. Selon la config, les clés ont ou non le préfixe « hydra: ».
type Collection<T> = {
  member?: T[];
  'hydra:member'?: T[];
  view?: { next?: string };
  'hydra:view'?: { 'hydra:next'?: string };
};

type Page<T> = { items: T[]; hasNext: boolean };

export async function fetchPage<T>(path: string, page = 1): Promise<Page<T>> {
  const separator = path.includes('?') ? '&' : '?';
  const data = await apiFetch<Collection<T>>(`${path}${separator}page=${page}`);
  return {
    items: data.member ?? data['hydra:member'] ?? [],
    hasNext: Boolean(data.view?.next ?? data['hydra:view']?.['hydra:next']),
  };
}

/** API Platform renvoie 30 éléments par page : on enchaîne les pages jusqu'à la dernière. */
export async function fetchAll<T>(path: string): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; ; page++) {
    const { items, hasNext } = await fetchPage<T>(path, page);
    all.push(...items);
    if (!hasNext || items.length === 0) return all;
  }
}
