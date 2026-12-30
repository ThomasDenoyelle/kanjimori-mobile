import * as SecureStore from 'expo-secure-store';

// Le refresh token est rangé dans le trousseau d'iOS / le Keystore d'Android :
// chiffré, propre à l'appli, et conservé quand on la ferme.
// L'access token, lui, reste uniquement en mémoire (client.ts).
const REFRESH_TOKEN_KEY = 'kanjimori.refresh_token';
const USER_KEY = 'kanjimori.user';

export const tokenStorage = {
  getRefreshToken: () => SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  setRefreshToken: (token: string) => SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token),
  deleteRefreshToken: () => SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  /** Dernier profil connu (JSON), pour ouvrir l'appli sans attendre le réseau. */
  getUser: () => SecureStore.getItemAsync(USER_KEY),
  setUser: (json: string) => SecureStore.setItemAsync(USER_KEY, json),
  deleteUser: () => SecureStore.deleteItemAsync(USER_KEY),
};
