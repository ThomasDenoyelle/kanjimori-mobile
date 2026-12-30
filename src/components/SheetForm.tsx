import WordListForm from '@/components/WordListForm';
import { Sheet, SheetInput } from '@/lib/api/sheets';
import { GameMode, Kanji } from '@/types/kanji';

const TEXTS = {
  titlePlaceholder: 'Titre de la fiche',
  titleMissing: 'Donne un titre à ta fiche.',
  section: 'Mots',
  item: 'Mot',
  addItem: 'Ajouter un mot',
  noItem: 'Ajoute au moins un mot.',
  incompleteItem: 'Chaque mot a besoin d’un kanji ou d’une lecture.',
};

// Une fiche est un pense-bête : un mot sans kanji (コーヒー) ou pas encore traduit est accepté
function findMissingFields(word: Kanji): GameMode[] {
  return word.kanji.trim() === '' && word.reading.trim() === '' ? ['kanji', 'reading'] : [];
}

type SheetFormProps = {
  heading: string;
  /** Fiche à modifier. Absente pour une création. */
  sheet?: Sheet;
  /** Enregistre puis quitte l'écran. Une erreur levée ici s'affiche dans le formulaire. */
  onSubmit: (input: SheetInput) => Promise<void>;
};

/** Formulaire partagé par la création et la modification d'une fiche. */
export default function SheetForm({ heading, sheet, onSubmit }: SheetFormProps) {
  return (
    <WordListForm
      heading={heading}
      texts={TEXTS}
      initialTitle={sheet?.title}
      initialWords={sheet?.items.map(({ id, kanji, reading, translation }) => ({
        id,
        kanji: kanji ?? '',
        reading: reading ?? '',
        translation: translation ?? '',
      }))}
      findMissingFields={findMissingFields}
      onSubmit={(title, items) => onSubmit({ title, items })}
    />
  );
}
