import * as SecureStore from 'expo-secure-store';

export type LibraryView = 'quizzes' | 'folders' | 'sheets';

// Pas un secret : on réutilise expo-secure-store pour ne pas ajouter une dépendance
const KEY = 'kanjimori.library_view';

/** Dernière vue ouverte dans la Bibliothèque, retrouvée au lancement suivant. */
export function readLibraryView(): LibraryView {
  try {
    const view = SecureStore.getItem(KEY);
    return view === 'folders' || view === 'sheets' ? view : 'quizzes';
  } catch {
    return 'quizzes';
  }
}

export function saveLibraryView(view: LibraryView): void {
  // Un échec est sans conséquence : la Bibliothèque s'ouvrira sur les quiz
  SecureStore.setItemAsync(KEY, view).catch(() => {});
}
