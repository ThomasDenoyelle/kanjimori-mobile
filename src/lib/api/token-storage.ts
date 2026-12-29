import * as SecureStore from 'expo-secure-store';

// Le refresh token est rangé dans le trousseau d'iOS / le Keystore d'Android :
// chiffré, propre à l'appli, et conservé quand on la ferme.
// L'access token, lui, reste uniquement en mémoire (client.ts).
const REFRESH_TOKEN_KEY = 'kanjimori.refresh_token';

export const tokenStorage = {
  getRefreshToken: () => SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  setRefreshToken: (token: string) => SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token),
  deleteRefreshToken: () => SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
};
