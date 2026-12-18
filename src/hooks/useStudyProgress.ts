import { useCallback, useEffect, useState } from 'react';

export type MasteryStatus = 'unreviewed' | 'review' | 'mastered';

export interface StudyProgressState {
  statusById: Record<number, MasteryStatus>;
  bookmarkedIds: number[];
  notesById: Record<number, string>;
  scratchpadById: Record<number, string>;
  completedLessonIds: string[];
  theme: 'light' | 'dark';
}

const STORAGE_KEY = 'senior-fe-interview-prep-v1';

const DEFAULT_STATE: StudyProgressState = {
  statusById: {},
  bookmarkedIds: [],
  notesById: {},
  scratchpadById: {},
  completedLessonIds: [],
  theme: 'light',
};

function readInitialState(): StudyProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StudyProgressState>;
    return {
      statusById: parsed.statusById ?? {},
      bookmarkedIds: Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds : [],
      notesById: parsed.notesById ?? {},
      scratchpadById: parsed.scratchpadById ?? {},
      completedLessonIds: Array.isArray(parsed.completedLessonIds)
        ? parsed.completedLessonIds
        : [],
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useStudyProgress() {
  const [state, setState] = useState<StudyProgressState>(readInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in private contexts
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const setStatus = useCallback((id: number, status: MasteryStatus) => {
    setState((prev) => ({
      ...prev,
      statusById: {
        ...prev.statusById,
        [id]: status,
      },
    }));
  }, []);

  const toggleMastered = useCallback((id: number) => {
    setState((prev) => {
      const current = prev.statusById[id] ?? 'unreviewed';
      const next: MasteryStatus = current === 'mastered' ? 'unreviewed' : 'mastered';
      return {
        ...prev,
        statusById: {
          ...prev.statusById,
          [id]: next,
        },
      };
    });
  }, []);

  const toggleBookmark = useCallback((id: number) => {
    setState((prev) => {
      const exists = prev.bookmarkedIds.includes(id);
      return {
        ...prev,
        bookmarkedIds: exists
          ? prev.bookmarkedIds.filter((item) => item !== id)
          : [...prev.bookmarkedIds, id],
      };
    });
  }, []);

  const setNote = useCallback((id: number, note: string) => {
    setState((prev) => ({
      ...prev,
      notesById: {
        ...prev.notesById,
        [id]: note,
      },
    }));
  }, []);

  const setScratchpad = useCallback((id: number, code: string) => {
    setState((prev) => ({
      ...prev,
      scratchpadById: {
        ...prev.scratchpadById,
        [id]: code,
      },
    }));
  }, []);

  const toggleLessonCompleted = useCallback((lessonId: string) => {
    setState((prev) => {
      const exists = prev.completedLessonIds.includes(lessonId);
      return {
        ...prev,
        completedLessonIds: exists
          ? prev.completedLessonIds.filter((id) => id !== lessonId)
          : [...prev.completedLessonIds, lessonId],
      };
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setState((prev) => ({
      ...DEFAULT_STATE,
      theme: prev.theme,
    }));
  }, []);

  return {
    state,
    setStatus,
    toggleMastered,
    toggleBookmark,
    setNote,
    setScratchpad,
    toggleLessonCompleted,
    toggleTheme,
    resetProgress,
  };
}
