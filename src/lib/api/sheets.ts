import { Kanji } from '@/types/kanji';
import { apiFetch } from './client';
import { fetchAll } from './collection';

/** Un mot d'une fiche. Un champ laissé vide sur le site peut manquer. */
export type SheetItem = {
  id: number;
  kanji?: string | null;
  reading?: string | null;
  translation?: string | null;
};

/** Fiche dans la liste : l'API donne le nombre de mots, pas les mots. */
export type SheetSummary = {
  id: number;
  title: string;
  createdAt: string;
  itemsCount: number;
};

export type Sheet = {
  id: number;
  title: string;
  createdAt: string;
  items: SheetItem[];
};

/** Mes fiches, de la plus récente à la plus ancienne. Symfony ne renvoie que les miennes. */
export function fetchMySheets(): Promise<SheetSummary[]> {
  return fetchAll<SheetSummary>('/vocabulary_sheets');
}

export async function fetchSheet(id: number | string): Promise<Sheet> {
  const sheet = await apiFetch<Sheet>(`/vocabulary_sheets/${id}`);
  // La base ne garantit aucun ordre : on remet les mots dans leur ordre d'ajout
  return { ...sheet, items: [...sheet.items].sort((a, b) => a.id - b.id) };
}

/** Contenu du formulaire. Un mot sans id est nouveau. */
export type SheetInput = {
  title: string;
  items: (Kanji & { id?: number })[];
};

function serializeSheet({ title, items }: SheetInput): string {
  return JSON.stringify({
    title,
    items: items.map(({ id, kanji, reading, translation }) => ({
      id, // JSON.stringify retire la clé si elle vaut undefined
      kanji: kanji || null,
      reading: reading || null,
      translation: translation || null,
    })),
  });
}

/** Crée une fiche avec ses mots, en une seule requête. L'auteur est ajouté par Symfony. */
export function createSheet(input: SheetInput): Promise<Sheet> {
  return apiFetch<Sheet>('/vocabulary_sheets', { method: 'POST', body: serializeSheet(input) });
}

/** Modifie une fiche. Les mots absents de la liste sont supprimés. */
export function updateSheet(id: number, input: SheetInput): Promise<Sheet> {
  return apiFetch<Sheet>(`/vocabulary_sheets/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/merge-patch+json' },
    body: serializeSheet(input),
  });
}

export function deleteSheet(id: number): Promise<void> {
  return apiFetch<void>(`/vocabulary_sheets/${id}`, { method: 'DELETE' });
}
