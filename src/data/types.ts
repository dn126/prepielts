import type {
  CategoryRow,
  LessonRow,
  MockTestRow,
  PassageRow,
  QuestionRow,
  Section,
  WordListRow,
  WritingTaskRow,
} from '../content/schema';
import type { Attempt, Essay, EssayInput, Favorite, NewAttempt, Profile, ProfilePatch } from './schema';

export interface SearchHit {
  kind: 'lesson' | 'passage' | 'task';
  section: Section;
  id: string;
  title: string;
  subtitle: string;
  href: string;
  score: number;
  /** lessons: their category, so the UI can show its title in the current language */
  categoryId?: string;
}

/** Read-only learning content. Same interface for Supabase and demo (bundled JSON). */
export interface ContentRepo {
  categories(section?: Section): Promise<CategoryRow[]>;
  category(id: string): Promise<CategoryRow | null>;
  lessons(categoryId: string): Promise<LessonRow[]>;
  lesson(slug: string): Promise<LessonRow | null>;
  lessonsByIds(ids: string[]): Promise<LessonRow[]>;
  questions(filter: { lessonId: string } | { categoryId: string } | { passageId: string }): Promise<QuestionRow[]>;
  randomQuestions(n: number): Promise<QuestionRow[]>;
  passages(opts?: { includeMock?: boolean }): Promise<PassageRow[]>;
  passage(slug: string): Promise<PassageRow | null>;
  writingTasks(task?: 'task1' | 'task2'): Promise<WritingTaskRow[]>;
  writingTask(id: string): Promise<WritingTaskRow | null>;
  wordLists(): Promise<WordListRow[]>;
  mockTest(id?: string): Promise<MockTestRow | null>;
  search(query: string): Promise<SearchHit[]>;
}

/** Data of the current user (or guest). */
export interface UserRepo {
  readonly kind: 'guest' | 'demo' | 'supabase';
  getProfile(): Promise<Profile | null>;
  updateProfile(patch: ProfilePatch): Promise<Profile | null>;
  favorites(): Promise<Favorite[]>;
  setFavorite(lessonId: string, on: boolean): Promise<void>;
  attempts(): Promise<Attempt[]>;
  addAttempt(a: NewAttempt): Promise<Attempt>;
  essays(): Promise<Essay[]>;
  essay(id: string): Promise<Essay | null>;
  saveEssay(e: EssayInput): Promise<Essay>;
  deleteEssay(id: string): Promise<void>;
}

export interface AuthUser {
  id: string;
  email: string;
  display_name: string | null;
}

export type AuthErrorCode =
  | 'invalid_email'
  | 'weak_password'
  | 'email_taken'
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'rate_limited'
  | 'network'
  | 'unknown';

export class AuthError extends Error {
  constructor(
    public code: AuthErrorCode,
    message: string = code,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export interface SignUpInput {
  email: string;
  password: string;
  displayName?: string;
  uiLang?: 'kk' | 'ru';
}

export interface AuthService {
  readonly mode: 'demo' | 'supabase';
  getUser(): Promise<AuthUser | null>;
  onChange(cb: (user: AuthUser | null) => void): () => void;
  /** needsConfirmation: Supabase sent a confirmation email; user is not signed in yet */
  signUp(input: SignUpInput): Promise<{ user: AuthUser | null; needsConfirmation: boolean }>;
  signIn(input: { email: string; password: string }): Promise<AuthUser>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  /** Sets a new password for the signed-in user (also after following a reset link). */
  updatePassword(password: string): Promise<void>;
  deleteAccount(): Promise<void>;
}

export class DataError extends Error {
  constructor(
    message: string,
    public offline = false,
  ) {
    super(message);
    this.name = 'DataError';
  }
}
