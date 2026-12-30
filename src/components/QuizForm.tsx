import WordListForm from '@/components/WordListForm';
import { ALL_FIELDS } from '@/constants/game';
import { QuizInput } from '@/lib/api/quizzes';
import { Kanji } from '@/types/kanji';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

const TEXTS = {
  titlePlaceholder: 'Titre du quiz',
  titleMissing: 'Donne un titre à ton quiz.',
  section: 'Questions',
  item: 'Question',
  addItem: 'Ajouter une question',
  noItem: 'Ajoute au moins une question.',
  incompleteItem: 'Complète les champs en rouge.',
};

// Pour jouer, une question a besoin de ses trois champs
const findMissingFields = (word: Kanji) => ALL_FIELDS.filter((field) => word[field].trim() === '');

type QuizFormProps = {
  heading: string;
  /** Valeurs de départ : le quiz à modifier, ou une création préremplie. */
  quiz?: Partial<QuizInput>;
  /** Enregistre puis quitte l'écran. Une erreur levée ici s'affiche dans le formulaire. */
  onSubmit: (input: QuizInput) => Promise<void>;
};

/** Formulaire partagé par la création et la modification d'un quiz. */
export default function QuizForm({ heading, quiz, onSubmit }: QuizFormProps) {
  const [initialIsPublic] = useState(quiz?.isPublic ?? false);
  const [isPublic, setIsPublic] = useState(initialIsPublic);

  return (
    <WordListForm
      heading={heading}
      texts={TEXTS}
      initialTitle={quiz?.title}
      initialWords={quiz?.questions}
      findMissingFields={findMissingFields}
      isExtraDirty={isPublic !== initialIsPublic}
      onSubmit={(title, questions) => onSubmit({ title, isPublic, questions })}
    >
      <View className="flex-row items-center justify-between gap-4">
        <View className="flex-1">
          <Text className="text-base font-bold text-base-content">Quiz public</Text>
          <Text className="text-sm text-base-content/60">Visible par tous dans Communauté</Text>
        </View>
        <Switch value={isPublic} onValueChange={setIsPublic} trackColor={{ true: '#7c3aed', false: '#15191e' }} />
      </View>
    </WordListForm>
  );
}
