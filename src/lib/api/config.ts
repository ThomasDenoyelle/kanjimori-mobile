import Constants from 'expo-constants';

// Port HTTP du Symfony local (nginx, docker-compose.yaml du dépôt kanji)
const LOCAL_API_PORT = 8080;

function resolveApiUrl(): string {
  // 1. Adresse explicite : obligatoire pour une appli compilée, facultative en dev.
  // Les variables EXPO_PUBLIC_* finissent dans l'appli : n'y mets jamais de secret.
  const explicitUrl = process.env.EXPO_PUBLIC_API_URL;
  if (explicitUrl) {
    return explicitUrl.replace(/\/$/, '');
  }

  // 2. En dev : le téléphone a chargé l'appli depuis Metro (ex. « 192.168.1.118:8081 »).
  // Symfony tourne sur le même Mac, donc on reprend cette IP, même si elle change.
  const metroHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (__DEV__ && metroHost) {
    return `http://${metroHost}:${LOCAL_API_PORT}/api`;
  }

  throw new Error("Adresse de l'API inconnue : définis EXPO_PUBLIC_API_URL (voir .env.example).");
}

/** URL de base de l'API, sans slash final (ex. http://192.168.1.118:8080/api). */
export const API_URL = resolveApiUrl();

/** Adresse du site, servi par le même Symfony. */
export const SITE_URL = API_URL.replace(/\/api$/, '');

/** Dossier public des avatars (voir vich_uploader.yaml côté Symfony). */
export const AVATARS_URL = `${SITE_URL}/uploads/avatars`;
