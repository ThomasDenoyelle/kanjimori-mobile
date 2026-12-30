import { freshAuthHeaders } from '@/lib/api/client';
import { API_URL } from '@/lib/api/config';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// Fabriquer le PDF, avec ses polices japonaises, est long pour le Raspberry Pi
const TIMEOUT_MS = 60_000;

/**
 * Télécharge le PDF d'une fiche, puis ouvre le menu de partage du téléphone
 * (enregistrer, imprimer, envoyer…).
 */
export async function shareSheetPdf(sheet: { id: number; title: string }): Promise<void> {
  const headers = await freshAuthHeaders();

  // Le nom du fichier est celui que verra le destinataire, sans les caractères interdits
  const name = sheet.title.replace(/[\\/:*?"<>|%#]/g, '-').slice(0, 80);
  // Dossier temporaire : le système le vide quand il manque de place
  const destination = new File(Paths.cache, `${name}.pdf`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let uri: string;
  try {
    const file = await File.downloadFileAsync(`${API_URL}/vocabulary_sheets/${sheet.id}/pdf`, destination, {
      headers,
      idempotent: true, // remplace le PDF d'un export précédent
      signal: controller.signal,
    });
    uri = file.uri;
  } catch {
    // Les erreurs du module natif sont techniques et en anglais
    throw new Error('Le PDF n’a pas pu être téléchargé. Réessaie dans un instant.');
  } finally {
    clearTimeout(timer);
  }

  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}
