import {
  AccountInput,
  fetchMe,
  login,
  logout,
  Me,
  patchAccount,
  readStoredSession,
  removeAccount,
} from '@/lib/api/auth';
import { clearTokens, onSessionExpired } from '@/lib/api/client';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';

type AuthStatus = 'loading' | 'signedIn' | 'signedOut';

type AuthContextValue = {
  status: AuthStatus;
  user: Me | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Recharge le profil depuis l'API. */
  refreshUser: () => Promise<Me>;
  updateAccount: (input: AccountInput) => Promise<void>;
  deleteAccount: () => Promise<void>;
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
      // Trousseau illisible (rare) : on repart de l'écran de connexion
      const session = await readStoredSession().catch(() => null);
      if (cancelled) return;
      if (!session) {
        setStatus('signedOut');
        return;
      }

      // On ouvre l'appli tout de suite, même hors-ligne, avec le dernier profil connu…
      setUser(session.user);
      setStatus('signedIn');
      // … puis on le met à jour en arrière-plan
      try {
        const me = await fetchMe();
        if (!cancelled) setUser(me);
      } catch {
        // Hors-ligne : on garde le profil enregistré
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

  const refreshUser = useCallback(async () => {
    const me = await fetchMe();
    setUser(me);
    return me;
  }, []);

  async function updateAccount(input: AccountInput) {
    const { id, email } = user ?? (await fetchMe());
    await patchAccount(id, input);

    // Un nouvel email ou mot de passe annule tous les jetons, y compris le nôtre :
    // on se reconnecte aussitôt avec les nouveaux identifiants, sans que ça se voie
    if (input.email || input.plainPassword) {
      try {
        await login(input.email ?? email, input.plainPassword ?? input.currentPassword ?? '');
      } catch {
        await clearTokens();
        setUser(null);
        setStatus('signedOut');
        Alert.alert('Compte modifié', 'Reconnecte-toi avec tes nouveaux identifiants.');
        return;
      }
    }

    try {
      await refreshUser();
    } catch {
      // Déjà enregistré côté serveur : le profil se mettra à jour au prochain chargement
    }
  }

  async function deleteAccount() {
    const { id } = user ?? (await fetchMe());
    await removeAccount(id);
    setUser(null);
    setStatus('signedOut');
  }

  return (
    <AuthContext.Provider value={{ status, user, signIn, signOut, refreshUser, updateAccount, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth() doit être utilisé à l’intérieur de <AuthProvider>.');
  }
  return context;
}
