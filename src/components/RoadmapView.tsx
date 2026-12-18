import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Moon, RotateCcw, Sun } from 'lucide-react';
import {
  loadTodoEntries,
  QuestionCategory,
  QuestionItem,
  SYLLABUS_AREAS,
} from '../data/parseQuestions';
import { MasteryStatus } from '../hooks/useStudyProgress';

interface RoadmapViewProps {
  questions: QuestionItem[];
  statusById: Record<number, MasteryStatus>;
  bookmarkedIds: number[];
  onJumpToQuestion: (id: number) => void;
  onResetProgress: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  questions,
  statusById,
  bookmarkedIds,
  onJumpToQuestion,
  onResetProgress,
  isDark,
  onToggleTheme,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const todoData = useMemo(() => loadTodoEntries(), []);

  const stats = useMemo(() => {
    let mastered = 0;
    let review = 0;
    let challengesTotal = 0;
    let challengesMastered = 0;

    for (const q of questions) {
      const s = statusById[q.id];
      if (s === 'mastered') mastered++;
      if (s === 'review') review++;
      if (q.kind === 'Coding Challenge') {
        challengesTotal++;
        if (s === 'mastered') challengesMastered++;
      }
    }

    return {
      total: questions.length,
      mastered,
      review,
      bookmarked: bookmarkedIds.length,
      challengesTotal,
      challengesMastered,
    };
  }, [questions, statusById, bookmarkedIds]);

  const areaBreakdown = useMemo(() => {
    return SYLLABUS_AREAS.map((area) => {
      const areaQuestions = questions.filter((q) => q.category === area.category);
      const masteredCount = areaQuestions.filter((q) => statusById[q.id] === 'mastered').length;
      const reviewCount = areaQuestions.filter((q) => statusById[q.id] === 'review').length;
      const firstUnmastered =
        areaQuestions.find((q) => statusById[q.id] !== 'mastered') ?? areaQuestions[0];
      const pct =
        areaQuestions.length > 0 ? Math.round((masteredCount / areaQuestions.length) * 100) : 0;

      return {
        ...area,
        total: areaQuestions.length,
        masteredCount,
        reviewCount,
        pct,
        nextQuestionId: firstUnmastered?.id ?? 1,
      };
    });
  }, [questions, statusById]);

  const flaggedQuestions = useMemo(
    () => questions.filter((q) => statusById[q.id] === 'review'),
    [questions, statusById],
  );

  return (
    <div className="min-h-[calc(100vh-57px)] bg-slate-50 px-5 py-8 sm:px-8 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Page Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Senior Frontend Study Roadmap
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Coverage across your {questions.length}-question enterprise React 18/19.2, TypeScript,
              and SaaS architecture curriculum.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{isDark ? 'Light Theme' : 'Dark Theme'}</span>
            </button>

            {confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap shrink-0"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Progress</span>
              </button>
            )}
          </div>
        </div>

        {/* 4-Column Metric Strip */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Questions Mastered
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {stats.mastered}{' '}
              <span className="text-sm font-normal text-slate-400">/ {stats.total}</span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Flagged for Review
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {stats.review}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Bookmarked Topics
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {stats.bookmarked}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Coding Challenges
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {stats.challengesMastered}{' '}
              <span className="text-sm font-normal text-slate-400">/ {stats.challengesTotal}</span>
            </p>
          </div>
        </section>

        {/* Syllabus Breakdown Table */}
        <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Syllabus Coverage by Domain
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Target weights from GEMINI.md
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-6 py-3">Syllabus Area</th>
                  <th className="px-4 py-3 text-right">Target Weight</th>
                  <th className="px-4 py-3 text-right">Questions</th>
                  <th className="px-4 py-3 text-right">Mastered</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {areaBreakdown.map((row: {
                  category: QuestionCategory;
                  targetWeight: number;
                  description: string;
                  total: number;
                  masteredCount: number;
                  reviewCount: number;
                  pct: number;
                  nextQuestionId: number;
                }) => (
                  <tr
                    key={row.category}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {row.category}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {row.description}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                      {row.targetWeight}%
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                      {row.total}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-sky-600 dark:bg-sky-500"
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>
                        <span className="w-12 text-right font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                          {row.masteredCount}/{row.total}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => onJumpToQuestion(row.nextQuestionId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 whitespace-nowrap"
                      >
                        <span>Study</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom 2-Column Section: Flagged Queue & Workspace TODOs */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-stretch">
          {/* Flagged for Review */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Questions Flagged for Review
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Items you marked as &ldquo;Needs Review&rdquo; while reading or rehearsing.
            </p>

            {flaggedQuestions.length === 0 ? (
              <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                No questions flagged yet. Mark tricky questions as &ldquo;Needs Review&rdquo; in
                the Study Bank or Flashcards to build a targeted revision queue.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {flaggedQuestions.map((q) => (
                  <li key={q.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                        <span className="mr-2 font-mono text-xs text-slate-400 tabular-nums">
                          Q{String(q.id).padStart(2, '0')}
                        </span>
                        {q.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {q.category} · {q.setLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJumpToQuestion(q.id)}
                      className="text-xs font-medium text-sky-600 hover:underline dark:text-sky-400 whitespace-nowrap shrink-0"
                    >
                      Open
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Repository TODOs.md */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Preparation Log (TODOs.md)
              </h2>
              {todoData.date && (
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {todoData.date}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Parsed directly from your repository&apos;s TODOs.md checklist.
            </p>

            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {todoData.entries.map((entry, idx) => (
                <li key={idx} className="flex items-start gap-3 py-2.5 text-sm">
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      entry.done
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {entry.done && <Check className="h-3 w-3" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={
                        entry.done
                          ? 'text-slate-500 line-through dark:text-slate-400'
                          : 'font-medium text-slate-800 dark:text-slate-200'
                      }
                    >
                      {entry.text}
                    </p>
                    <p className="text-[11.5px] text-slate-400 dark:text-slate-500">
                      {entry.section}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
