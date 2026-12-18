import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Play,
  Sun,
  X,
} from 'lucide-react';
import { LessonItem } from '../data/parseLessons';
import { QuestionItem } from '../data/parseQuestions';
import { MasteryStatus } from '../hooks/useStudyProgress';
import { MarkdownRenderer } from './MarkdownRenderer';

interface LessonsViewProps {
  lessons: LessonItem[];
  questions: QuestionItem[];
  selectedLessonId: string;
  onSelectLessonId: (id: string) => void;
  completedLessonIds: string[];
  onToggleLessonCompleted: (id: string) => void;
  statusById: Record<number, MasteryStatus>;
  onOpenQuestion: (questionId: number) => void;
  onPracticeLesson: (lesson: LessonItem) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export const LessonsView: React.FC<LessonsViewProps> = ({
  lessons,
  questions,
  selectedLessonId,
  onSelectLessonId,
  completedLessonIds,
  onToggleLessonCompleted,
  statusById,
  onOpenQuestion,
  onPracticeLesson,
  isDark,
  onToggleTheme,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const questionMap = useMemo(() => {
    const map = new Map<number, QuestionItem>();
    for (const q of questions) map.set(q.id, q);
    return map;
  }, [questions]);

  const activeIndex = useMemo(() => {
    const idx = lessons.findIndex((l) => l.id === selectedLessonId);
    return idx >= 0 ? idx : 0;
  }, [lessons, selectedLessonId]);

  const activeLesson = lessons[activeIndex];
  const mainScrollRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeLesson?.id]);

  const linkedQuestions = useMemo(() => {
    if (!activeLesson) return [];
    return activeLesson.relatedQuestionIds
      .map((id) => questionMap.get(id))
      .filter((item): item is QuestionItem => Boolean(item));
  }, [activeLesson, questionMap]);

  const linkedMasteredCount = useMemo(
    () => linkedQuestions.filter((q) => statusById[q.id] === 'mastered').length,
    [linkedQuestions, statusById],
  );

  const isLessonRead = activeLesson ? completedLessonIds.includes(activeLesson.id) : false;

  const trackGroups = useMemo(() => {
    const fundamentals = lessons.filter((l) => l.track === 'fundamentals');
    const ecosystem = lessons.filter((l) => l.track === 'ecosystem');
    return [
      {
        key: 'fundamentals' as const,
        label: 'Part 1 · React 19.2 Fundamentals',
        items: fundamentals,
      },
      {
        key: 'ecosystem' as const,
        label: 'Part 2 · Ecosystem Libraries',
        items: ecosystem,
      },
    ].filter((g) => g.items.length > 0);
  }, [lessons]);

  const validCompletedCount = useMemo(() => {
    const activeIds = new Set(lessons.map((l) => l.id));
    return completedLessonIds.filter((id) => activeIds.has(id)).length;
  }, [lessons, completedLessonIds]);

  const nextLesson = activeIndex < lessons.length - 1 ? lessons[activeIndex + 1] : null;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      <div className="border-b border-slate-200 px-4 py-4 dark:border-slate-800">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Zero-to-Hero Syllabus
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          One concept at a time — from plain HTML to enterprise libraries.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto">
        {trackGroups.map((group) => {
          const groupCompleted = group.items.filter((l) =>
            completedLessonIds.includes(l.id),
          ).length;

          return (
            <div key={group.key} className="border-b border-slate-200 last:border-b-0 dark:border-slate-800">
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-slate-50/95 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-900/95 dark:text-slate-400">
                <span>{group.label}</span>
                <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">
                  {groupCompleted}/{group.items.length}
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {group.items.map((lesson) => {
                  const isSelected = activeLesson?.id === lesson.id;
                  const completed = completedLessonIds.includes(lesson.id);
                  const qCount = lesson.relatedQuestionIds.length;

                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => {
                        onSelectLessonId(lesson.id);
                        setMobileMenuOpen(false);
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
                        {String(lesson.order).padStart(2, '0')}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[13px] leading-snug ${
                            isSelected
                              ? 'font-semibold text-slate-900 dark:text-slate-100'
                              : 'font-medium text-slate-700 group-hover:text-slate-900 dark:text-slate-300 dark:group-hover:text-slate-100'
                          }`}
                        >
                          {lesson.title}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="tabular-nums">{lesson.readMinutes} min</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{qCount} Q&amp;As</span>
                        </div>
                      </div>

                      {completed && (
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span className="tabular-nums">
          {validCompletedCount} / {lessons.length} read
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

  if (!activeLesson) return null;

  const activeTrackLabel =
    activeLesson.track === 'fundamentals'
      ? 'Part 1 · React 19.2 Fundamentals'
      : 'Part 2 · Ecosystem Libraries';

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Desktop Syllabus Sidebar */}
      <aside className="hidden w-80 shrink-0 border-r border-slate-200 lg:block dark:border-slate-800">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-80 max-w-[85vw] flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Zero-to-Hero Syllabus
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close lessons menu"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{sidebarContent}</div>
          </div>
        </div>
      )}

      {/* Main Lesson Reading Canvas */}
      <main ref={mainScrollRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-5 py-6 sm:px-8 sm:py-8">
          {/* Top Metadata & Prev/Next Row */}
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 whitespace-nowrap shrink-0"
              >
                <Menu className="h-3.5 w-3.5" />
                <span>Lessons</span>
              </button>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                  Lesson {String(activeLesson.order).padStart(2, '0')}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeTrackLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{activeLesson.area}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{activeLesson.readMinutes} min</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {linkedMasteredCount}/{linkedQuestions.length} Q&amp;As mastered
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={activeIndex <= 0}
                onClick={() => onSelectLessonId(lessons[activeIndex - 1].id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Prev</span>
              </button>
              <button
                type="button"
                disabled={activeIndex >= lessons.length - 1}
                onClick={() => onSelectLessonId(lessons[activeIndex + 1].id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Lesson Title & Actions */}
          <h1 className="text-balance text-2xl font-semibold leading-snug tracking-tight text-slate-900 sm:text-[28px] dark:text-slate-100">
            {activeLesson.title}
          </h1>
          {activeLesson.subtitle && (
            <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
              {activeLesson.subtitle}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onPracticeLesson(activeLesson)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Drill {linkedQuestions.length} Linked Q&amp;As</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleLessonCompleted(activeLesson.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isLessonRead
                  ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{isLessonRead ? 'Lesson Completed' : 'Mark Lesson Done'}</span>
            </button>

            {linkedQuestions[0] && (
              <button
                type="button"
                onClick={() => onOpenQuestion(linkedQuestions[0].id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Jump to First Q&amp;A</span>
              </button>
            )}
          </div>

          {/* Lesson Guide Content */}
          <article className="mt-7 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <MarkdownRenderer content={activeLesson.markdown} isDark={isDark} />
          </article>

          {/* Continue to Next Lesson Bar */}
          {nextLesson && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Up Next · Lesson {String(nextLesson.order).padStart(2, '0')}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {nextLesson.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isLessonRead) onToggleLessonCompleted(activeLesson.id);
                  onSelectLessonId(nextLesson.id);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:border-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white whitespace-nowrap shrink-0"
              >
                <span>Continue to Lesson {String(nextLesson.order).padStart(2, '0')}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Linked Q&A Practice List */}
          <section className="mt-6 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Practice Related Interview Q&amp;As
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Click any question to review its verbal answer and code snippet in the Study Bank.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onPracticeLesson(activeLesson)}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline dark:text-sky-400 whitespace-nowrap shrink-0"
              >
                <span>Start Flashcard Drill</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {linkedQuestions.map((q) => {
                const mastered = statusById[q.id] === 'mastered';
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onOpenQuestion(q.id)}
                    className="group flex w-full items-center justify-between gap-4 px-6 py-3.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums shrink-0 dark:text-slate-500">
                        Q{String(q.id).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 group-hover:text-slate-950 dark:text-slate-200 dark:group-hover:text-white">
                          {q.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {q.setLabel} · {q.kind} · {q.estimatedMinutes} min
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {mastered && (
                        <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      )}
                      <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-600 dark:group-hover:text-sky-400" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
