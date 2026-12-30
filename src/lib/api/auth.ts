import { apiFetch, ApiError, clearTokens, errorMessage, MOBILE_CLIENT_HEADERS, storeTokens } from './client';
import { API_URL } from './config';
import { fetchWithTimeout } from './http';
import { tokenStorage } from './token-storage';

/** Profil renvoyé par GET /api/me. */
export type Me = {
  id: number;
  email: string;
  firstname: string | null;
  lastname: string | null;
  /** Nom du fichier, absent si l'utilisateur n'a pas d'avatar. */
  avatar?: string | null;
  createdAt: string;
};

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
  ...MOBILE_CLIENT_HEADERS,
};

export async function login(email: string, password: string): Promise<void> {
  let response: Response;
  try {
    response = await fetchWithTimeout(`${API_URL}/login_check`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ email: email.trim(), password }),
    });
  } catch {
    throw new Error(`Impossible de joindre le serveur (${API_URL}).`);
  }

  if (response.status === 401) {
    throw new ApiError(401, 'Email ou mot de passe incorrect.');
  }
  if (!response.ok) {
    throw new ApiError(response.status, `Erreur ${response.status} lors de la connexion.`);
  }

  const data = (await response.json()) as { token?: string; refresh_token?: string };
  if (!data.token || !data.refresh_token) {
    // Arrive si le MobileRefreshTokenSubscriber n'est pas actif côté Symfony
    throw new Error('Réponse de connexion incomplète : refresh token absent.');
  }
  await storeTokens({ token: data.token, refresh_token: data.refresh_token });
}

/** Longueur minimale d'un mot de passe, vérifiée aussi par Symfony. */
export const MIN_PASSWORD_LENGTH = 8;

export type RegistrationInput = {
  firstname: string;
  lastname: string;
  email: string;
  plainPassword: string;
};

/** Crée un compte. Il faut ensuite se connecter avec login(). */
export async function register(input: RegistrationInput): Promise<void> {
  // Pas apiFetch : à ce stade, on n'a pas de token
  const response = await fetchWithTimeout(`${API_URL}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/ld+json', Accept: 'application/ld+json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => undefined);
    throw new ApiError(response.status, errorMessage(body) ?? `Erreur ${response.status} lors de l'inscription.`, body);
  }
}

export async function logout(): Promise<void> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (refreshToken) {
    try {
      // Invalide le refresh token en base : il ne pourra plus servir
      await fetchWithTimeout(`${API_URL}/token/invalidate`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
    } catch {
      // Hors-ligne : on déconnecte quand même l'appli
    }
  }
  await clearTokens();
}

/**
 * Session enregistrée sur le téléphone, ou null s'il n'y en a pas. Aucun appel réseau :
 * le premier appel à l'API demandera un access token, et déconnectera si la session est finie.
 */
export async function readStoredSession(): Promise<{ user: Me | null } | null> {
  if (!(await tokenStorage.getRefreshToken())) return null;
  const json = await tokenStorage.getUser();
  return { user: json ? (JSON.parse(json) as Me) : null };
}

export async function fetchMe(): Promise<Me> {
  const me = await apiFetch<Me>('/me');
  await tokenStorage.setUser(JSON.stringify(me));
  return me;
}

/** Champs modifiables du compte. Un champ absent n'est pas modifié. */
export type AccountInput = {
  firstname?: string;
  lastname?: string;
  email?: string;
  plainPassword?: string;
  /** Obligatoire avec email ou plainPassword. */
  currentPassword?: string;
};

export function patchAccount(userId: number, input: AccountInput): Promise<unknown> {
  return apiFetch(`/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/merge-patch+json' },
    body: JSON.stringify(input),
  });
}

export async function removeAccount(userId: number): Promise<void> {
  await apiFetch<void>(`/users/${userId}`, { method: 'DELETE' });
  // Symfony a déjà révoqué les jetons : il reste à les oublier ici
  await clearTokens();
}
