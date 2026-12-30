import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

type Options = {
  /** Recharger à chaque retour sur l'écran, et pas seulement la première fois. */
  reloadOnFocus?: boolean;
};

/**
 * Charge des données de l'API pour un écran : chargement, erreur et rechargement manuel.
 * `fetcher` doit être stable : une fonction importée, ou entourée de useCallback.
 */
export function useApiData<T>(fetcher: () => Promise<T>, { reloadOnFocus = false }: Options = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const hasLoaded = useRef(false);

  const load = useCallback(async () => {
    try {
      setData(await fetcher());
      setError(null);
      hasLoaded.current = true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chargement impossible.');
    }
  }, [fetcher]);

  useFocusEffect(
    useCallback(() => {
      if (reloadOnFocus || !hasLoaded.current) {
        load();
      }
    }, [load, reloadOnFocus]),
  );

  async function refresh() {
    setIsRefreshing(true);
    await load();
    setIsRefreshing(false);
  }

  return { data, error, isRefreshing, refresh };
}
