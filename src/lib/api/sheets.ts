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
