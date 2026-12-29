import '../global.css';

import { AuthProvider, useAuth } from '@/contexts/auth-context';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

// L'écran de démarrage reste affiché tant qu'on ne sait pas si l'utilisateur est connecté
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <AuthProvider>
      {/* Heure et batterie en blanc, lisibles sur notre fond sombre */}
      <StatusBar style="light" />
      <RootNavigator />
    </AuthProvider>
  );
}

function RootNavigator() {
  const { status } = useAuth();

  useEffect(() => {
    if (status !== 'loading') {
      SplashScreen.hideAsync();
    }
  }, [status]);

  if (status === 'loading') {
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
        <Stack.Screen name="index" />
        <Stack.Screen name="quiz/[id]" />
      </Stack.Protected>

      {/* Et l'inverse : une fois connecté, l'écran de connexion n'est plus accessible */}
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}
