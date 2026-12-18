import React, { useState } from 'react';
import { ALL_QUESTIONS } from './data/parseQuestions';
import { ALL_LESSONS, type LessonItem } from './data/parseLessons';
import { useStudyProgress } from './hooks/useStudyProgress';
import { LessonsView } from './components/LessonsView';
import { StudyBankView } from './components/StudyBankView';
import { FlashcardDrillView, type LessonDrillScope } from './components/FlashcardDrillView';
import { ChallengesWorkbenchView } from './components/ChallengesWorkbenchView';
import { RoadmapView } from './components/RoadmapView';

type ActiveTab = 'lessons' | 'bank' | 'flashcards' | 'challenges' | 'roadmap';

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'lessons', label: 'Lessons' },
  { id: 'bank', label: 'Study Bank' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'challenges', label: 'Challenges' },
  { id: 'roadmap', label: 'Roadmap' },
];

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('lessons');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    ALL_LESSONS[0]?.id ?? '',
  );
  const [selectedQuestionId, setSelectedQuestionId] = useState<number>(
    ALL_QUESTIONS[0]?.id ?? 1,
  );
  const [lessonDrillScope, setLessonDrillScope] = useState<LessonDrillScope | null>(null);

  const {
    state,
    setStatus,
    toggleBookmark,
    setNote,
    setScratchpad,
    toggleLessonCompleted,
    toggleTheme,
    resetProgress,
  } = useStudyProgress();

  const isDark = state.theme === 'dark';

  const handleJumpToQuestion = (id: number) => {
    setSelectedQuestionId(id);
    setActiveTab('bank');
  };

  const handlePracticeLesson = (lesson: LessonItem) => {
    setLessonDrillScope({
      id: lesson.id,
      title: lesson.title,
      questionIds: lesson.relatedQuestionIds,
    });
    setActiveTab('flashcards');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 flex h-[57px] items-center justify-between gap-8 border-b border-slate-200 bg-white px-5 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('lessons')}
          className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          Prep Studio
        </button>

        {/* Zone 2: 5 clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 overflow-x-auto sm:gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'flashcards') {
                    setLessonDrillScope(null);
                  }
                  setActiveTab(item.id);
                }}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-slate-900 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-600 dark:bg-sky-500" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'flashcards') {
                setActiveTab('bank');
              } else {
                setLessonDrillScope(null);
                setActiveTab('flashcards');
              }
            }}
            className="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0"
          >
            {activeTab === 'flashcards' ? 'Browse Bank' : 'Start Practice'}
          </button>
        </div>
      </header>

      {/* Main Workspace View */}
      {activeTab === 'lessons' && (
        <LessonsView
          lessons={ALL_LESSONS}
          questions={ALL_QUESTIONS}
          selectedLessonId={selectedLessonId}
          onSelectLessonId={setSelectedLessonId}
          completedLessonIds={state.completedLessonIds}
          onToggleLessonCompleted={toggleLessonCompleted}
          statusById={state.statusById}
          onOpenQuestion={handleJumpToQuestion}
          onPracticeLesson={handlePracticeLesson}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      )}

      {activeTab === 'bank' && (
        <StudyBankView
          questions={ALL_QUESTIONS}
          selectedId={selectedQuestionId}
          onSelectId={setSelectedQuestionId}
          statusById={state.statusById}
          bookmarkedIds={state.bookmarkedIds}
          notesById={state.notesById}
          onSetStatus={setStatus}
          onToggleBookmark={toggleBookmark}
          onSetNote={setNote}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      )}

      {activeTab === 'flashcards' && (
        <FlashcardDrillView
          questions={ALL_QUESTIONS}
          statusById={state.statusById}
          bookmarkedIds={state.bookmarkedIds}
          onSetStatus={setStatus}
          onToggleBookmark={toggleBookmark}
          lessonScope={lessonDrillScope}
          onClearLessonScope={() => setLessonDrillScope(null)}
          isDark={isDark}
        />
      )}

      {activeTab === 'challenges' && (
        <ChallengesWorkbenchView
          questions={ALL_QUESTIONS}
          statusById={state.statusById}
          scratchpadById={state.scratchpadById}
          onSetStatus={setStatus}
          onSetScratchpad={setScratchpad}
          isDark={isDark}
        />
      )}

      {activeTab === 'roadmap' && (
        <RoadmapView
          questions={ALL_QUESTIONS}
          statusById={state.statusById}
          bookmarkedIds={state.bookmarkedIds}
          onJumpToQuestion={handleJumpToQuestion}
          onResetProgress={resetProgress}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      )}
    </div>
  );
};

export default App;
