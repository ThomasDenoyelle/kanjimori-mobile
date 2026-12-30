import { Folder } from '@/lib/api/folders';
import { QuizSummaryData } from '@/lib/api/quizzes';
import { SheetSummary } from '@/lib/api/sheets';
import { formatDate, plural } from '@/utils/format';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

type ListRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
};

/** Ligne touchable commune aux quiz, dossiers, fiches et parties jouées. */
export default function ListRow({ icon, title, subtitle, onPress }: ListRowProps) {
  return (
    <Pressable
      className="flex-row items-center gap-4 rounded-2xl bg-primary-container p-4"
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      onPress={onPress}
    >
      <Ionicons name={icon} size={24} color="#a78bfa" />
      <View className="flex-1 gap-1">
        <Text className="text-lg font-bold text-primary-container-content" numberOfLines={2}>
          {title}
        </Text>
        {!!subtitle && <Text className="text-sm text-primary-container-content/60">{subtitle}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={20} color="#a78bfa" />
    </Pressable>
  );
}

export function QuizRow({ quiz, showAuthor = false }: { quiz: QuizSummaryData; showAuthor?: boolean }) {
  // Les quiz rangés dans un dossier arrivent sans leurs questions ni leur auteur
  const details = [
    quiz.questions && plural(quiz.questions.length, 'question'),
    showAuthor && quiz.author?.firstname && `par ${quiz.author.firstname}`,
    !showAuthor && quiz.isPublic && 'public',
  ].filter(Boolean);

  return (
    <ListRow
      icon="albums-outline"
      title={quiz.title}
      subtitle={details.join(' · ')}
      onPress={() => router.push(`/quiz/${quiz.id}`)}
    />
  );
}

export function FolderRow({ folder, showAuthor = false }: { folder: Folder; showAuthor?: boolean }) {
  const details = [
    folder.isPublic && !showAuthor && 'Classe',
    `${folder.quizzes?.length ?? 0} quiz`,
    folder.children?.length ? plural(folder.children.length, 'sous-dossier') : null,
    showAuthor && folder.author?.firstname && `par ${folder.author.firstname}`,
  ].filter(Boolean);

  return (
    <ListRow
      icon={folder.isPublic ? 'people-outline' : 'folder-outline'}
      title={folder.title}
      subtitle={details.join(' · ')}
      onPress={() => router.push(`/folder/${folder.id}`)}
    />
  );
}

export function SheetRow({ sheet }: { sheet: SheetSummary }) {
  return (
    <ListRow
      icon="book-outline"
      title={sheet.title}
      subtitle={`${plural(sheet.itemsCount, 'mot')} · ${formatDate(sheet.createdAt)}`}
      onPress={() => router.push(`/sheet/${sheet.id}`)}
    />
  );
}
