import '../global.css';

import { AuthProvider, useAuth } from '@/contexts/auth-context';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

// L'écran de démarrage reste affiché tant que la police n'est pas chargée
// et qu'on ne sait pas si l'utilisateur est connecté
SplashScreen.preventAutoHideAsync();

// Thème des composants natifs de navigation : fond base-200, pour éviter un flash blanc
const NAVIGATION_THEME = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: '#191e24', primary: '#7c3aed' },
};

export default function RootLayout() {
  return (
    <AuthProvider>
      {/* Heure et batterie en blanc, lisibles sur notre fond sombre */}
      <StatusBar style="light" />
      <ThemeProvider value={NAVIGATION_THEME}>
        <RootNavigator />
      </ThemeProvider>
    </AuthProvider>
  );
}

function RootNavigator() {
  const { status } = useAuth();
  // La clé est le nom utilisé par --font-jp dans global.css
  const [fontsLoaded, fontError] = useFonts({
    NotoSansJP_500Medium: require('@/assets/fonts/NotoSansJP_500Medium.ttf'),
  });

  // Si la police échoue, on affiche quand même l'appli avec celle du système
  const isReady = status !== 'loading' && (fontsLoaded || fontError !== null);

  useEffect(() => {
    if (isReady) {
      SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  const isSignedIn = status === 'signedIn';

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        // Fond des écrans pendant les transitions (= base-200), pour éviter un flash blanc
        contentStyle: { backgroundColor: '#191e24' },
      }}
    >
      {/* Écrans accessibles seulement connecté : sinon, redirection vers login */}
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="(tabs)" />
        {/* Hors des onglets : ces écrans passent par-dessus la barre */}
        <Stack.Screen name="folder/[id]" />
        <Stack.Screen name="sheet/[id]" />
        <Stack.Screen name="credits" />
        <Stack.Screen name="edit-account" options={{ gestureEnabled: false }} />
        <Stack.Screen name="delete-account" />
        <Stack.Screen name="quiz/[id]" />
        {/* Pas de retour par balayage : il ferait perdre la saisie sans prévenir */}
        <Stack.Screen name="quiz/new" options={{ gestureEnabled: false }} />
        <Stack.Screen name="quiz/edit/[id]" options={{ gestureEnabled: false }} />
        <Stack.Screen name="sheet/new" options={{ gestureEnabled: false }} />
        <Stack.Screen name="sheet/edit/[id]" options={{ gestureEnabled: false }} />
        <Stack.Screen name="folder/new" options={{ gestureEnabled: false }} />
        <Stack.Screen name="folder/edit/[id]" options={{ gestureEnabled: false }} />
      </Stack.Protected>

      {/* Et l'inverse : une fois connecté, ces écrans ne sont plus accessibles */}
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>
    </Stack>
  );
}
