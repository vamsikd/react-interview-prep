import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import {
  QuestionCategory,
  QuestionItem,
  SYLLABUS_AREAS,
  UNIQUE_SETS,
} from '../data/parseQuestions';
import { MasteryStatus } from '../hooks/useStudyProgress';
import { MarkdownRenderer } from './MarkdownRenderer';

interface StudyBankViewProps {
  questions: QuestionItem[];
  selectedId: number;
  onSelectId: (id: number) => void;
  statusById: Record<number, MasteryStatus>;
  bookmarkedIds: number[];
  notesById: Record<number, string>;
  onSetStatus: (id: number, status: MasteryStatus) => void;
  onToggleBookmark: (id: number) => void;
  onSetNote: (id: number, note: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

type FilterMode = 'all' | 'unreviewed' | 'review' | 'bookmarked' | 'mastered';

export const StudyBankView: React.FC<StudyBankViewProps> = ({
  questions,
  selectedId,
  onSelectId,
  statusById,
  bookmarkedIds,
  notesById,
  onSetStatus,
  onToggleBookmark,
  onSetNote,
  isDark,
  onToggleTheme,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | QuestionCategory>('all');
  const [setFilter, setSetFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<FilterMode>('all');
  const [hideAnswer, setHideAnswer] = useState(false);
  const [mobileListOpen, setMobileListOpen] = useState(false);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return questions.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (setFilter !== 'all' && item.setId !== setFilter) return false;

      const status = statusById[item.id] ?? 'unreviewed';
      const isBookmarked = bookmarkedIds.includes(item.id);
      if (statusFilter === 'unreviewed' && status !== 'unreviewed') return false;
      if (statusFilter === 'review' && status !== 'review') return false;
      if (statusFilter === 'mastered' && status !== 'mastered') return false;
      if (statusFilter === 'bookmarked' && !isBookmarked) return false;

      if (q) {
        const matchesId = String(item.id) === q || `q${item.id}` === q;
        const matchesTitle = item.rawTitle.toLowerCase().includes(q);
        const matchesCategory = item.category.toLowerCase().includes(q);
        const matchesBody = item.verbalMarkdown.toLowerCase().includes(q);
        return matchesId || matchesTitle || matchesCategory || matchesBody;
      }
      return true;
    });
  }, [questions, searchQuery, categoryFilter, setFilter, statusFilter, statusById, bookmarkedIds]);

  const activeQuestion = useMemo(() => {
    return (
      filteredQuestions.find((q) => q.id === selectedId) ??
      filteredQuestions[0] ??
      questions.find((q) => q.id === selectedId) ??
      questions[0]
    );
  }, [filteredQuestions, questions, selectedId]);

  const activeIndexInFiltered = useMemo(() => {
    if (!activeQuestion) return -1;
    return filteredQuestions.findIndex((q) => q.id === activeQuestion.id);
  }, [filteredQuestions, activeQuestion]);

  const goPrev = () => {
    if (activeIndexInFiltered > 0) {
      onSelectId(filteredQuestions[activeIndexInFiltered - 1].id);
    }
  };

  const goNext = () => {
    if (activeIndexInFiltered >= 0 && activeIndexInFiltered < filteredQuestions.length - 1) {
      onSelectId(filteredQuestions[activeIndexInFiltered + 1].id);
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const masteredCount = useMemo(
    () => questions.filter((q) => statusById[q.id] === 'mastered').length,
    [questions, statusById],
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'all' ||
    setFilter !== 'all' ||
    statusFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setSetFilter('all');
    setStatusFilter('all');
  };

  const activeStatus: MasteryStatus = activeQuestion
    ? (statusById[activeQuestion.id] ?? 'unreviewed')
    : 'unreviewed';
  const activeBookmarked = activeQuestion ? bookmarkedIds.includes(activeQuestion.id) : false;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      {/* Search & Filters */}
      <div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${questions.length} questions & answers...`}
            aria-label="Search interview questions"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500 dark:focus:bg-slate-900"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | QuestionCategory)}
            aria-label="Filter by topic"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-sky-600 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
          >
            <option value="all">All Topics</option>
            {SYLLABUS_AREAS.map((area) => (
              <option key={area.category} value={area.category}>
                {area.category}
              </option>
            ))}
          </select>

          <select
            value={setFilter}
            onChange={(e) => setSetFilter(e.target.value)}
            aria-label="Filter by question set"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-sky-600 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
          >
            <option value="all">All Sets (1–{questions.length})</option>
            {UNIQUE_SETS.map((s) => (
              <option key={s.setId} value={s.setId}>
                {s.setLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'unreviewed', label: 'Unread' },
              { id: 'bookmarked', label: 'Saved' },
              { id: 'mastered', label: 'Done' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">
            Showing {filteredQuestions.length} of {questions.length}
          </span>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="font-medium text-sky-600 hover:underline dark:text-sky-400"
            >
              Reset filters
            </button>
          ) : (
            <span className="tabular-nums">{masteredCount} mastered</span>
          )}
        </div>
      </div>

      {/* Question Index List */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
        {filteredQuestions.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              No matching questions
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try a different keyword or clear the active filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear Filters</span>
            </button>
          </div>
        ) : (
          filteredQuestions.map((item) => {
            const isSelected = activeQuestion?.id === item.id;
            const status = statusById[item.id] ?? 'unreviewed';
            const isBookmarked = bookmarkedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectId(item.id);
                  setMobileListOpen(false);
                }}
                className={`group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                  isSelected
                    ? 'bg-sky-50/80 dark:bg-sky-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <span
                  className={`mt-0.5 font-mono text-xs tabular-nums shrink-0 ${
                    isSelected
                      ? 'font-semibold text-sky-700 dark:text-sky-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {String(item.id).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={`line-clamp-2 text-[13.5px] leading-snug ${
                      isSelected
                        ? 'font-semibold text-slate-900 dark:text-slate-100'
                        : 'font-medium text-slate-700 group-hover:text-slate-900 dark:text-slate-300 dark:group-hover:text-slate-100'
                    }`}
                  >
                    {item.title}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">{item.category}</span>
                    {item.kind !== 'Core Concept' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{item.kind}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="mt-0.5 flex items-center gap-1 shrink-0">
                  {isBookmarked && (
                    <Bookmark className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  )}
                  {status === 'mastered' && (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Sidebar Utility Footer */}
      <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span className="tabular-nums">
          {Math.round((masteredCount / Math.max(1, questions.length)) * 100)}% complete
        </span>
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 whitespace-nowrap shrink-0"
        >
          {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Desktop Sidebar */}
      <aside className="hidden w-80 shrink-0 border-r border-slate-200 lg:block dark:border-slate-800">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileListOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileListOpen(false)}
          />
          <div className="relative z-10 flex w-80 max-w-[85vw] flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Question Index
              </span>
              <button
                type="button"
                onClick={() => setMobileListOpen(false)}
                aria-label="Close question index"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{sidebarContent}</div>
          </div>
        </div>
      )}

      {/* Reading Canvas */}
      <main className="flex-1 overflow-y-auto">
        {activeQuestion ? (
          <div className="mx-auto max-w-4xl px-5 py-6 sm:px-8 sm:py-8">
            {/* Mobile index trigger + prev/next strip */}
            <div className="mb-6 flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileListOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 whitespace-nowrap shrink-0"
                >
                  <Menu className="h-3.5 w-3.5" />
                  <span>Questions</span>
                </button>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-medium text-slate-700 tabular-nums dark:text-slate-300">
                    Question {String(activeQuestion.id).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeQuestion.setLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeQuestion.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeQuestion.kind}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{activeQuestion.estimatedMinutes} min answer</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={activeIndexInFiltered <= 0}
                  aria-label="Previous question"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Prev</span>
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={
                    activeIndexInFiltered === -1 ||
                    activeIndexInFiltered >= filteredQuestions.length - 1
                  }
                  aria-label="Next question"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Question Header */}
            <h1 className="text-balance text-2xl font-semibold leading-snug tracking-tight text-slate-900 sm:text-[26px] dark:text-slate-100">
              {activeQuestion.title}
            </h1>

            {/* Study Action Controls */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onSetStatus(
                    activeQuestion.id,
                    activeStatus === 'mastered' ? 'unreviewed' : 'mastered',
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeStatus === 'mastered'
                    ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 dark:border-emerald-500 dark:bg-emerald-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                <span>{activeStatus === 'mastered' ? 'Mastered' : 'Mark Mastered'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onSetStatus(
                    activeQuestion.id,
                    activeStatus === 'review' ? 'unreviewed' : 'review',
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeStatus === 'review'
                    ? 'border-amber-600 bg-amber-50 text-amber-800 dark:border-amber-500/60 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <span>{activeStatus === 'review' ? 'Flagged for Review' : 'Needs Review'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleBookmark(activeQuestion.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeBookmarked
                    ? 'border-amber-500/60 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${activeBookmarked ? 'fill-current' : ''}`} />
                <span>{activeBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
              </button>

              <button
                type="button"
                onClick={() => setHideAnswer((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {hideAnswer ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                <span>{hideAnswer ? 'Reveal Answer' : 'Hide for Active Recall'}</span>
              </button>
            </div>

            {/* Answer Surface */}
            <article className="mt-7 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              {hideAnswer ? (
                <div className="py-12 text-center">
                  <p className="text-base font-medium text-slate-900 dark:text-slate-100">
                    Answer hidden for active recall
                  </p>
                  <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
                    Outline your 3–4 minute verbal explanation and key trade-offs aloud, then reveal
                    the reference answer to compare.
                  </p>
                  <button
                    type="button"
                    onClick={() => setHideAnswer(false)}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0"
                  >
                    <Eye className="h-4 w-4" />
                    <span>Reveal Reference Answer</span>
                  </button>
                </div>
              ) : (
                <MarkdownRenderer content={activeQuestion.fullMarkdown} isDark={isDark} />
              )}
            </article>

            {/* Personal Study Notes */}
            <section className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <label
                  htmlFor={`note-${activeQuestion.id}`}
                  className="text-sm font-semibold text-slate-900 dark:text-slate-100"
                >
                  Personal Interview Notes
                </label>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Saved locally · Source: {activeQuestion.sourceFile}
                </span>
              </div>
              <textarea
                id={`note-${activeQuestion.id}`}
                rows={3}
                value={notesById[activeQuestion.id] ?? ''}
                onChange={(e) => onSetNote(activeQuestion.id, e.target.value)}
                placeholder="Jot down real-world examples from your enterprise/banking projects to anchor this answer..."
                className="mt-2.5 w-full rounded-lg border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500 dark:focus:border-sky-500"
              />
            </section>
          </div>
        ) : null}
      </main>
    </div>
  );
};
