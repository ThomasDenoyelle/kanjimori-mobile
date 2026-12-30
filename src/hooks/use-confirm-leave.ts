import { router } from 'expo-router';
import { useEffect } from 'react';
import { Alert, BackHandler } from 'react-native';

/**
 * Pour un formulaire : renvoie la fonction du bouton « Annuler », qui demande confirmation
 * si des modifications seraient perdues. Le bouton retour d'Android fait pareil.
 * Sur iOS, le balayage de retour est désactivé dans _layout.tsx.
 */
export function useConfirmLeave({ isDirty, isSaving }: { isDirty: boolean; isSaving: boolean }) {
  function leave() {
    if (isSaving) return;
    if (!isDirty) {
      router.back();
      return;
    }
    Alert.alert('Abandonner ?', 'Tes modifications seront perdues.', [
      { text: 'Continuer', style: 'cancel' },
      { text: 'Abandonner', style: 'destructive', onPress: () => router.back() },
    ]);
  }

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      leave();
      return true;
    });
    return () => subscription.remove();
  });

  return leave;
}
