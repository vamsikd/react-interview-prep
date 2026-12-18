import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Eye,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipForward,
} from 'lucide-react';
import { QuestionCategory, QuestionItem, SYLLABUS_AREAS } from '../data/parseQuestions';
import { MasteryStatus } from '../hooks/useStudyProgress';
import { MarkdownRenderer } from './MarkdownRenderer';

export interface LessonDrillScope {
  id: string;
  title: string;
  questionIds: number[];
}

interface FlashcardDrillViewProps {
  questions: QuestionItem[];
  statusById: Record<number, MasteryStatus>;
  bookmarkedIds: number[];
  onSetStatus: (id: number, status: MasteryStatus) => void;
  onToggleBookmark: (id: number) => void;
  lessonScope?: LessonDrillScope | null;
  onClearLessonScope?: () => void;
  isDark: boolean;
}

type DeckPreset = 'all' | 'unmastered' | 'review' | 'bookmarked' | 'tricky' | QuestionCategory;

const DEFAULT_SECONDS = 180; // 3-minute verbal answer benchmark

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FlashcardDrillView: React.FC<FlashcardDrillViewProps> = ({
  questions,
  statusById,
  bookmarkedIds,
  onSetStatus,
  onToggleBookmark,
  lessonScope,
  onClearLessonScope,
  isDark,
}) => {
  const [deckPreset, setDeckPreset] = useState<DeckPreset>('unmastered');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  // 3-minute speaking rehearsal timer
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);

  const deck = useMemo(() => {
    const filtered = lessonScope
      ? lessonScope.questionIds
          .map((id) => questions.find((q) => q.id === id))
          .filter((item): item is QuestionItem => Boolean(item))
      : questions.filter((q) => {
          if (deckPreset === 'all') return true;
          if (deckPreset === 'unmastered') return statusById[q.id] !== 'mastered';
          if (deckPreset === 'review') return statusById[q.id] === 'review';
          if (deckPreset === 'bookmarked') return bookmarkedIds.includes(q.id);
          if (deckPreset === 'tricky') return q.kind === 'Tricky Question';
          return q.category === deckPreset;
        });

    if (shuffleSeed === 0) return filtered;

    // Deterministic shuffle using seed so state remains predictable
    const copy = [...filtered];
    let s = shuffleSeed;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const j = s % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [questions, deckPreset, statusById, bookmarkedIds, shuffleSeed, lessonScope]);

  const safeIndex = deck.length > 0 ? Math.min(cardIndex, deck.length - 1) : 0;
  const currentCard = deck[safeIndex];

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const resetCardState = () => {
    setRevealed(false);
    setTimerRunning(false);
    setSecondsLeft(DEFAULT_SECONDS);
  };

  const handleAdvance = () => {
    resetCardState();
    if (deck.length > 1) {
      setCardIndex((prev) => (prev + 1) % deck.length);
    }
  };

  const handleAssess = (status: MasteryStatus) => {
    if (!currentCard) return;
    onSetStatus(currentCard.id, status);
    resetCardState();
    if (deckPreset === 'unmastered' && status === 'mastered') {
      // Deck shrinks by 1, keep same index bounded
      setCardIndex((prev) => Math.min(prev, Math.max(0, deck.length - 2)));
    } else if (deck.length > 1) {
      setCardIndex((prev) => (prev + 1) % deck.length);
    }
  };

  const handlePresetChange = (next: DeckPreset) => {
    setDeckPreset(next);
    setCardIndex(0);
    resetCardState();
  };

  const handleShuffle = () => {
    setShuffleSeed((prev) => prev + 1);
    setCardIndex(0);
    resetCardState();
  };

  const isBookmarked = currentCard ? bookmarkedIds.includes(currentCard.id) : false;

  return (
    <div className="min-h-[calc(100vh-57px)] bg-slate-50 px-5 py-8 sm:px-8 dark:bg-slate-950">
      <div className="mx-auto max-w-4xl">
        {/* Controls Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Verbal Interview Rehearsal
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Practice delivering structured 3-minute answers aloud before checking the reference guide.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {lessonScope ? (
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  Lesson Deck: {lessonScope.title}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearLessonScope?.();
                    setCardIndex(0);
                    resetCardState();
                  }}
                  className="font-medium text-sky-600 hover:underline dark:text-sky-400 whitespace-nowrap"
                >
                  All decks
                </button>
              </div>
            ) : (
              <select
                value={deckPreset}
                onChange={(e) => handlePresetChange(e.target.value as DeckPreset)}
                aria-label="Select drill deck"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-sky-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="unmastered">Unmastered Queue</option>
                <option value="all">All {questions.length} Questions</option>
                <option value="review">Flagged for Review</option>
                <option value="bookmarked">Bookmarked</option>
                <option value="tricky">Tricky Questions</option>
                <optgroup label="By Syllabus Area">
                  {SYLLABUS_AREAS.map((a) => (
                    <option key={a.category} value={a.category}>
                      {a.category}
                    </option>
                  ))}
                </optgroup>
              </select>
            )}

            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Shuffle</span>
            </button>
          </div>
        </div>

        {/* Empty Deck State */}
        {!currentCard ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              No cards in this deck
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
              You have completed or cleared all questions matching this filter. Switch to another
              syllabus area or practice the full {questions.length}-question bank.
            </p>
            <button
              type="button"
              onClick={() => handlePresetChange('all')}
              className="mt-5 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 whitespace-nowrap shrink-0"
            >
              Practice All {questions.length} Questions
            </button>
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            {/* Card Metadata & Speaking Timer Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  Card {safeIndex + 1} / {deck.length}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Q{String(currentCard.id).padStart(2, '0')}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentCard.category}</span>
                <span aria-hidden="true">·</span>
                <span>{currentCard.kind}</span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`font-mono text-sm font-medium tabular-nums ${
                    secondsLeft === 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {formatClock(secondsLeft)}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((prev) => !prev)}
                  aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{timerRunning ? 'Pause' : 'Start'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(DEFAULT_SECONDS);
                  }}
                  aria-label="Reset timer"
                  className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleBookmark(currentCard.id)}
                  aria-label="Bookmark question"
                  className={`rounded-md p-1.5 transition-colors ${
                    isBookmarked
                      ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                      : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>

            {/* Prompt Area */}
            <div className="px-6 py-8 sm:px-8">
              <h2 className="text-balance text-xl font-semibold leading-snug tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
                {currentCard.title}
              </h2>

              {!revealed ? (
                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 dark:border-slate-800">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Structure your response: core concept, architectural trade-offs, and a concrete
                    production example.
                  </p>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleAdvance}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      <span>Skip</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRevealed(true);
                        setTimerRunning(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Reveal Reference Answer</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
                  <MarkdownRenderer content={currentCard.fullMarkdown} isDark={isDark} />

                  {/* Self-assessment bar */}
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 dark:border-slate-800">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      How solid was your verbal explanation?
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAssess('review')}
                        className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70 whitespace-nowrap shrink-0"
                      >
                        Needs Review
                      </button>
                      <button
                        type="button"
                        onClick={handleAdvance}
                        className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                      >
                        Keep Practicing
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAssess('mastered')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Mastered & Next</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
