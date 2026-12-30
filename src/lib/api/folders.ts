import { apiFetch } from './client';
import { fetchAll } from './collection';
import { Author, QuizSummaryData } from './quizzes';

/** Un dossier. Comme sur le site, un dossier public est une « classe ». */
export type Folder = {
  id: number;
  title: string;
  description?: string | null;
  isPublic: boolean;
  author?: Author | null;
  quizzes?: QuizSummaryData[];
  members?: Author[];
  /** Absent pour un dossier à la racine. */
  parent?: unknown;
  children?: Folder[];
};

/** Tous les dossiers visibles : les miens, ceux dont je suis membre, et les publics. */
const fetchVisibleFolders = () => fetchAll<Folder>('/folders');

/** Mes dossiers à la racine (les sous-dossiers s'ouvrent depuis leur parent). */
export async function fetchMyFolders(userId: number): Promise<Folder[]> {
  const folders = await fetchVisibleFolders();
  return folders.filter((folder) => folder.author?.id === userId && !folder.parent);
}

/** Les classes que j'ai rejointes. */
export async function fetchJoinedClasses(userId: number): Promise<Folder[]> {
  const folders = await fetchVisibleFolders();
  return folders.filter(
    (folder) => folder.isPublic && folder.members?.some((member) => member.id === userId),
  );
}

export function fetchFolder(id: number | string): Promise<Folder> {
  return apiFetch<Folder>(`/folders/${id}`);
}
