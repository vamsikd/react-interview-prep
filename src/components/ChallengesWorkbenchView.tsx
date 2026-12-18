import React, { useMemo, useState } from 'react';
import { Check, Copy, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { QuestionItem } from '../data/parseQuestions';
import { MasteryStatus } from '../hooks/useStudyProgress';
import { MarkdownRenderer } from './MarkdownRenderer';

interface ChallengesWorkbenchViewProps {
  questions: QuestionItem[];
  statusById: Record<number, MasteryStatus>;
  scratchpadById: Record<number, string>;
  onSetStatus: (id: number, status: MasteryStatus) => void;
  onSetScratchpad: (id: number, code: string) => void;
  isDark: boolean;
}

export const ChallengesWorkbenchView: React.FC<ChallengesWorkbenchViewProps> = ({
  questions,
  statusById,
  scratchpadById,
  onSetStatus,
  onSetScratchpad,
  isDark,
}) => {
  const challenges = useMemo(
    () => questions.filter((q) => q.kind === 'Coding Challenge'),
    [questions],
  );

  const [selectedId, setSelectedId] = useState<number>(challenges[0]?.id ?? 20);
  const [showSolution, setShowSolution] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const active = useMemo(
    () => challenges.find((c) => c.id === selectedId) ?? challenges[0],
    [challenges, selectedId],
  );

  if (!active) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        No coding challenges found in the question files.
      </div>
    );
  }

  const draft = scratchpadById[active.id] ?? '';
  const isMastered = statusById[active.id] === 'mastered';

  const handleSelectChallenge = (id: number) => {
    setSelectedId(id);
    setShowSolution(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = draft.slice(0, start) + '  ' + draft.slice(end);
      onSetScratchpad(active.id, updated);
      window.requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopiedDraft(true);
      window.setTimeout(() => setCopiedDraft(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-[calc(100vh-57px)] bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto max-w-[1440px] px-5 py-6 sm:px-8">
        {/* Challenge Selector Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Coding Challenges Workbench
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Draft your React & TypeScript implementation from scratch, then compare against the
              reference solution.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
            {challenges.filter((c) => statusById[c.id] === 'mastered').length} of{' '}
            {challenges.length} completed
          </span>
        </div>

        {/* Horizontal Challenge Selector */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
          {challenges.map((c) => {
            const selected = c.id === active.id;
            const done = statusById[c.id] === 'mastered';
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectChallenge(c.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selected
                    ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-500 dark:bg-sky-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span className="font-mono tabular-nums opacity-80">
                  Q{String(c.id).padStart(2, '0')}
                </span>
                <span className="max-w-[190px] truncate">{c.title}</span>
                {done && (
                  <Check
                    className={`h-3.5 w-3.5 ${
                      selected ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Split Coding Stage */}
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-stretch">
          {/* Left: Prompt + Scratchpad Editor */}
          <div className="flex flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 p-5 dark:border-slate-800">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                    Challenge Q{active.id}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{active.setLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSetStatus(active.id, isMastered ? 'unreviewed' : 'mastered')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isMastered
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{isMastered ? 'Mastered' : 'Mark Solved'}</span>
                </button>
              </div>
              <h2 className="mt-2.5 text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
                {active.title}
              </h2>
            </div>

            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <span className="font-mono">scratchpad.tsx</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyDraft}
                  disabled={!draft.trim()}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {copiedDraft ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedDraft ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetScratchpad(active.id, '')}
                  disabled={!draft.trim()}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            <textarea
              value={draft}
              onChange={(e) => onSetScratchpad(active.id, e.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              placeholder={`// Write your TypeScript / React solution for Q${active.id} here...\n// Press Tab to indent. Your draft is saved automatically.`}
              className="min-h-[420px] flex-1 resize-y bg-transparent p-5 font-mono text-[13px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-200 dark:placeholder:text-slate-600"
            />
          </div>

          {/* Right: Reference Explanation & Solution */}
          <div className="flex flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Reference Solution & Explanation
              </span>
              <button
                type="button"
                onClick={() => setShowSolution((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0"
              >
                {showSolution ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{showSolution ? 'Hide Solution' : 'Reveal Solution'}</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {showSolution ? (
                <MarkdownRenderer content={active.fullMarkdown} isDark={isDark} />
              ) : (
                <div className="flex h-full min-h-[380px] flex-col items-center justify-center text-center">
                  <p className="text-base font-medium text-slate-900 dark:text-slate-100">
                    Reference implementation hidden
                  </p>
                  <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                    Sketch out types, edge cases, cleanup logic, and memoization in the scratchpad
                    first, then reveal the solution to compare.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowSolution(true)}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-700 whitespace-nowrap shrink-0"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Reveal Reference Solution</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
