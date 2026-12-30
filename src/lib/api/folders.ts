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

/** Contenu du formulaire de dossier. */
export type FolderInput = {
  title: string;
  description: string;
  isPublic: boolean;
  quizIds: number[];
};

// API Platform désigne une relation par son adresse (IRI), pas par son id
const quizIri = (id: number) => `/api/quizzes/${id}`;

function serializeFolder({ title, description, isPublic, quizIds }: FolderInput) {
  return {
    title: title.trim(),
    description: description.trim() || null,
    // Ignoré par Symfony pour un sous-dossier, qui suit toujours son parent
    isPublic,
    quizzes: quizIds.map(quizIri),
  };
}

function patchFolder(id: number, body: object): Promise<Folder> {
  return apiFetch<Folder>(`/folders/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/merge-patch+json' },
    body: JSON.stringify(body),
  });
}

export function createFolder(input: FolderInput, parentId?: number | string): Promise<Folder> {
  return apiFetch<Folder>('/folders', {
    method: 'POST',
    body: JSON.stringify({
      ...serializeFolder(input),
      ...(parentId ? { parent: `/api/folders/${parentId}` } : {}),
    }),
  });
}

export function updateFolder(id: number, input: FolderInput): Promise<Folder> {
  return patchFolder(id, serializeFolder(input));
}

/** Range un quiz dans un dossier, sans toucher à ceux qui y sont déjà. */
export async function addQuizToFolder(folderId: number | string, quizId: number): Promise<void> {
  const folder = await fetchFolder(folderId);
  const ids = (folder.quizzes ?? []).map((quiz) => quiz.id);
  await patchFolder(folder.id, { quizzes: [...ids, quizId].map(quizIri) });
}

/** Supprime le dossier et ses sous-dossiers. Les quiz sont gardés. */
export function deleteFolder(id: number): Promise<void> {
  return apiFetch<void>(`/folders/${id}`, { method: 'DELETE' });
}
