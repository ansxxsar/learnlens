import type { ProgrammingLanguage } from "../types";

// Unsubmitted code, kept so a reload or leaving the page does not lose it.
// sessionStorage, not localStorage: a student's code must not outlive the tab
// on a shared computer, and sign-out clears it too (clearAllDrafts).
const PREFIX = "learnlens:draft:";

export interface CodeDraft {
  code: string;
  language: ProgrammingLanguage;
  savedAt: string;
}

const keyFor = (courseId: number, assignmentId: number) =>
  `${PREFIX}${courseId}:${assignmentId}`;

// Storage can be missing or throw (private windows, blocked site data); the
// editor then simply works without drafts.
export const readDraft = (
  courseId: number,
  assignmentId: number,
): CodeDraft | null => {
  try {
    const raw = window.sessionStorage.getItem(keyFor(courseId, assignmentId));
    if (!raw) return null;
    const draft = JSON.parse(raw) as Partial<CodeDraft>;
    return typeof draft.code === "string" &&
      typeof draft.language === "string" &&
      typeof draft.savedAt === "string"
      ? (draft as CodeDraft)
      : null;
  } catch {
    return null;
  }
};

export const saveDraft = (
  courseId: number,
  assignmentId: number,
  draft: Omit<CodeDraft, "savedAt">,
): void => {
  try {
    window.sessionStorage.setItem(
      keyFor(courseId, assignmentId),
      JSON.stringify({ ...draft, savedAt: new Date().toISOString() }),
    );
  } catch {
    // Full or blocked storage: the draft is just not kept.
  }
};

export const removeDraft = (courseId: number, assignmentId: number): void => {
  try {
    window.sessionStorage.removeItem(keyFor(courseId, assignmentId));
  } catch {
    // Nothing to remove.
  }
};

export const clearAllDrafts = (): void => {
  try {
    const storage = window.sessionStorage;
    for (let index = storage.length - 1; index >= 0; index -= 1) {
      const key = storage.key(index);
      if (key?.startsWith(PREFIX)) storage.removeItem(key);
    }
  } catch {
    // Nothing to clear.
  }
};
