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
  await tokenStorage.deleteRefreshToken();
}

async function doRefresh(): Promise<string | null> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) {
    return null;
  }

  let response: Response;
  try {
    response = await fetchWithTimeout(`${API_URL}/token/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...MOBILE_CLIENT_HEADERS },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  } catch {
    // Pas de réseau : on garde le refresh token, il resservira plus tard
    return null;
  }

  if (!response.ok) {
    // Refresh token expiré, révoqué ou déjà utilisé : la session est finie
    if (response.status === 401) {
      await clearTokens();
    }
    return null;
  }

  const data = (await response.json()) as TokenResponse;
  await storeTokens(data);
  return data.token;
}

/** Demande un nouvel access token. Renvoie null si la session ne peut pas être renouvelée. */
export function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

type ApiRequestInit = Omit<RequestInit, 'headers'> & {
  headers?: Record<string, string>;
};

/**
 * fetch() vers l'API, avec le token. Si l'access token a expiré (401),
 * on le renouvelle une fois puis on rejoue la requête.
 */
export async function apiFetch<T>(path: string, init: ApiRequestInit = {}): Promise<T> {
  const send = (token: string | null) =>
    fetchWithTimeout(`${API_URL}${path}`, {
      ...init,
      headers: {
        Accept: 'application/ld+json',
        ...(init.body ? { 'Content-Type': 'application/ld+json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });

  let response = await send(accessToken ?? (await refreshAccessToken()));

  if (response.status === 401) {
    const newToken = await refreshAccessToken();
    if (!newToken) {
      sessionExpiredListeners.forEach((listener) => listener());
      throw new ApiError(401, 'Ta session a expiré, reconnecte-toi.');
    }
    response = await send(newToken);
  }

  if (!response.ok) {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      // Réponse sans JSON
    }
    const detail =
      typeof body === 'object' && body !== null && 'detail' in body ? String(body.detail) : null;
    throw new ApiError(response.status, detail ?? `Erreur ${response.status}`, body);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
