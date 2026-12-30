import { API_URL } from './config';
import { fetchWithTimeout } from './http';
import { tokenStorage } from './token-storage';

/** Erreur renvoyée par l'API, avec son code HTTP. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
  }
}

/**
 * En-tête qui identifie l'appli mobile auprès de Symfony (MobileRefreshTokenSubscriber) :
 * le refresh token est alors renvoyé dans le JSON au lieu d'un cookie.
 */
export const MOBILE_CLIENT_HEADERS = { 'X-Client': 'mobile' } as const;

type TokenResponse = {
  token: string;
  refresh_token: string;
};

// Access token (15 min) : en mémoire uniquement, perdu quand l'appli est fermée.
let accessToken: string | null = null;

// Renouvellement en cours : partagé, pour n'en faire qu'un seul à la fois
// même si plusieurs requêtes reçoivent un 401 en même temps.
let refreshPromise: Promise<string | null> | null = null;

// Prévenus quand la session est définitivement perdue (refresh token refusé)
const sessionExpiredListeners = new Set<() => void>();

export function onSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

export async function storeTokens(data: TokenResponse): Promise<void> {
  accessToken = data.token;
  // Rotation : chaque refresh renvoie un nouveau refresh token, l'ancien ne marche plus
  await tokenStorage.setRefreshToken(data.refresh_token);
}

export async function clearTokens(): Promise<void> {
  accessToken = null;
  await Promise.all([tokenStorage.deleteRefreshToken(), tokenStorage.deleteUser()]);
}

async function doRefresh(): Promise<string | null> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) {
    return null;
  }

  // Sans réseau, l'erreur remonte telle quelle : le refresh token est gardé
  const response = await fetchWithTimeout(`${API_URL}/token/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...MOBILE_CLIENT_HEADERS },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  // Refresh token expiré, révoqué ou déjà utilisé : la session est finie
  if (response.status === 401) {
    await clearTokens();
    return null;
  }

  // Panne du serveur : la session n'y est pour rien, on la garde aussi
  if (!response.ok) {
    throw new ApiError(response.status, 'Le serveur a un problème. Réessaie dans un instant.');
  }

  const data = (await response.json()) as TokenResponse;
  await storeTokens(data);
  return data.token;
}

/**
 * Demande un nouvel access token. Deux échecs bien distincts :
 * - null : la session est finie, il faut se reconnecter ;
 * - erreur levée : serveur injoignable ou en panne, la session reste valable.
 */
function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

/** Comme refreshAccessToken, mais prévient l'appli si la session est finie. */
async function renewAccessToken(): Promise<string> {
  const token = await refreshAccessToken();
  if (!token) {
    sessionExpiredListeners.forEach((listener) => listener());
    throw new ApiError(401, 'Ta session a expiré, reconnecte-toi.');
  }
  return token;
}

/**
 * En-têtes pour un téléchargement fait par le système (expo-file-system), hors d'apiFetch.
 * Il ne peut pas rejouer la requête après un 401 : on part donc toujours d'un token neuf.
 */
export async function freshAuthHeaders(): Promise<Record<string, string>> {
  return { Authorization: `Bearer ${await renewAccessToken()}` };
}

/** Message lisible d'une erreur d'API Platform. */
export function errorMessage(body: unknown): string | undefined {
  const error = body as { detail?: string; violations?: { message: string }[] } | undefined;
  // Erreur de validation : « detail » commence par le nom technique du champ, pas « violations »
  return error?.violations?.[0]?.message ?? error?.detail;
}

type ApiRequestInit = Omit<RequestInit, 'headers'> & {
  headers?: Record<string, string>;
  /** Pour une requête plus longue que les autres (10 s par défaut). */
  timeoutMs?: number;
};

/**
 * fetch() vers l'API, avec le token. Si l'access token a expiré (401),
 * on le renouvelle une fois puis on rejoue la requête.
 */
export async function apiFetch<T>(path: string, { timeoutMs, ...init }: ApiRequestInit = {}): Promise<T> {
  const send = (token: string) =>
    fetchWithTimeout(
      `${API_URL}${path}`,
      {
        ...init,
        headers: {
          Accept: 'application/ld+json',
          ...(init.body ? { 'Content-Type': 'application/ld+json' } : {}),
          Authorization: `Bearer ${token}`,
          ...init.headers,
        },
      },
      timeoutMs,
    );

  let response = await send(accessToken ?? (await renewAccessToken()));

  if (response.status === 401) {
    response = await send(await renewAccessToken());
  }

  if (!response.ok) {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      // Réponse sans JSON
    }
    throw new ApiError(response.status, errorMessage(body) ?? `Erreur ${response.status}`, body);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
