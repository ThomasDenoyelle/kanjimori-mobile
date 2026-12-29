import { fetchMe, login, logout, Me, restoreSession } from '@/lib/api/auth';
import { onSessionExpired } from '@/lib/api/client';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

type AuthStatus = 'loading' | 'signedIn' | 'signedOut';

type AuthContextValue = {
  status: AuthStatus;
  user: Me | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

// Un contexte rend une valeur accessible à tous les composants qu'il entoure,
// sans la passer de parent en enfant à chaque niveau.
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<Me | null>(null);

  // useEffect : du code à lancer APRÈS l'affichage, ici une seule fois au démarrage ([])
  useEffect(() => {
    let cancelled = false;

    async function restore() {
      const restored = await restoreSession();
      if (cancelled) return;
      if (restored) {
        try {
          setUser(await fetchMe());
        } catch {
          // Le profil n'est pas indispensable pour jouer
        }
        setStatus('signedIn');
      } else {
        setStatus('signedOut');
      }
    }
    restore();

    // Si le refresh token est refusé en cours de route, retour à l'écran de connexion
    const unsubscribe = onSessionExpired(() => {
      setUser(null);
      setStatus('signedOut');
    });

    // Fonction de nettoyage : appelée quand le composant disparaît
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string) {
    await login(email, password);
    try {
      setUser(await fetchMe());
    } catch {
      setUser(null);
    }
    setStatus('signedIn');
  }

  async function signOut() {
    await logout();
    setUser(null);
    setStatus('signedOut');
  }

  return (
    <AuthContext.Provider value={{ status, user, signIn, signOut }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth() doit être utilisé à l’intérieur de <AuthProvider>.');
  }
  return context;
}
