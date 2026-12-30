const TIMEOUT_MS = 10_000;

/**
 * fetch() avec un délai maximal. Sans lui, une adresse injoignable laisse la requête
 * en attente très longtemps, et l'écran semble charger à l'infini.
 */
export async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch {
    // Pas de réseau, serveur éteint ou délai dépassé
    throw new Error('Impossible de joindre le serveur. Vérifie ta connexion.');
  } finally {
    clearTimeout(timer);
  }
}
