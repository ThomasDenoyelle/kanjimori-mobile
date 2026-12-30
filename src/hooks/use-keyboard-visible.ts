import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/** Indique si le clavier est ouvert, pour adapter la mise en page. */
export function useKeyboardVisible(): boolean {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // iOS prévient avant l'animation du clavier, Android seulement après
    const isIos = Platform.OS === 'ios';
    const show = Keyboard.addListener(isIos ? 'keyboardWillShow' : 'keyboardDidShow', () => setIsVisible(true));
    const hide = Keyboard.addListener(isIos ? 'keyboardWillHide' : 'keyboardDidHide', () => setIsVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return isVisible;
}
