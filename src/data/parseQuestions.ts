import todosRaw from '../../TODOs.md?raw';

export type QuestionCategory =
  | 'React 18+ & TypeScript'
  | 'Hooks'
  | 'Modern JS & CSS'
  | 'Enterprise Libraries'
  | 'Coding Challenges'
  | 'Modern SPA Patterns'
  | 'Performance'
  | 'SaaS Scenarios';

export type QuestionKind =
  | 'Core Concept'
  | 'Tricky Question'
  | 'Coding Challenge'
  | 'Real-world Scenario';

export interface QuestionItem {
  id: number;
  title: string;
  rawTitle: string;
  setId: string;
  setLabel: string;
  setOrder: number;
  sourceFile: string;
  category: QuestionCategory;
  kind: QuestionKind;
  fullMarkdown: string;
  verbalMarkdown: string;
  codeSectionMarkdown: string;
  hasCodeSnippet: boolean;
  wordCount: number;
  estimatedMinutes: number;
}

export interface TodoEntry {
  text: string;
  done: boolean;
  section: 'Tasks' | 'Doubts';
}

export interface SyllabusArea {
  category: QuestionCategory;
  targetWeight: number;
  description: string;
}

export const SYLLABUS_AREAS: SyllabusArea[] = [
  {
    category: 'React 18+ & TypeScript',
    targetWeight: 30,
    description: 'Concurrent rendering, React 19 actions, RSC, hydration, advanced TypeScript & type narrowing.',
  },
  {
    category: 'Hooks',
    targetWeight: 10,
    description: 'useEffect pitfalls, useMemo/useCallback, useLayoutEffect, useId, useTransition, useReducer & custom hooks.',
  },
  {
    category: 'Modern JS & CSS',
    targetWeight: 10,
    description: 'Event loop, modern array utilities, browser storage, Shadow DOM, CSS units & Tailwind conventions.',
  },
  {
    category: 'Enterprise Libraries',
    targetWeight: 10,
    description: 'TanStack Router, TanStack Query, TanStack Table, Redux Toolkit, React Hook Form + Zod, Axios.',
  },
  {
    category: 'Coding Challenges',
    targetWeight: 10,
    description: 'Hands-on custom hooks, utility functions, Tabs, TreeView, Infinite Scroll & Toast systems.',
  },
  {
    category: 'Modern SPA Patterns',
    targetWeight: 10,
    description: 'Component design, secure RBAC routing, XSS/CSRF mitigation, API layers, state architecture, logging & testing.',
  },
  {
    category: 'Performance',
    targetWeight: 10,
    description: 'Memoization, code splitting, tree shaking, virtualized grids, cost of abstraction & bundle sizing.',
  },
  {
    category: 'SaaS Scenarios',
    targetWeight: 10,
    description: 'Dashboard diagnostics, real-time chat, customizable widgets, multi-step wizards & non-blocking CSV export.',
  },
];

const rawQaModules = import.meta.glob<string>('../../ques-and-answers-*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function detectKind(title: string): QuestionKind {
  const lower = title.toLowerCase();
  if (lower.includes('coding challenge:')) return 'Coding Challenge';
  if (lower.includes('tricky question:')) return 'Tricky Question';
  if (lower.includes('real-world scenario:') || lower.startsWith('scenario:')) {
    return 'Real-world Scenario';
  }
  return 'Core Concept';
}

function cleanDisplayTitle(rawTitle: string): string {
  return rawTitle
    .replace(/^(Coding Challenge|Tricky Question|Real-world Scenario|Scenario):\s*/i, '')
    .trim();
}

function classifyCategory(id: number, rawTitle: string, kind: QuestionKind): QuestionCategory {
  if (kind === 'Coding Challenge') return 'Coding Challenges';

  const t = rawTitle.toLowerCase();

  if (
    t.includes('saas') ||
    t.includes('real-world scenario') ||
    t.includes('multi-step form') ||
    t.includes('wizard') ||
    t.includes('real-time chat') ||
    t.includes('custom dashboards') ||
    t.includes('csv file') ||
    t.includes('money-transfer') ||
    t.includes('financial ledger')
  ) {
    return 'SaaS Scenarios';
  }

  if (
    t.includes('tanstack') ||
    t.includes('react query') ||
    t.includes('redux') ||
    t.includes('react-hook-form') ||
    t.includes('zod') ||
    t.includes('axios') ||
    t.includes('tanstack router') ||
    t.includes('push` and `replace') ||
    t.includes('shadcn')
  ) {
    return 'Enterprise Libraries';
  }

  if (
    t.includes('performance') ||
    t.includes('slow to load') ||
    t.includes('react.lazy') ||
    t.includes('tree shaking') ||
    t.includes('cost of abstraction') ||
    t.includes('data grid') ||
    t.includes('islands architecture') ||
    t.includes('react compiler')
  ) {
    return 'Performance';
  }

  if (
    t.includes('usememo') ||
    t.includes('usecallback') ||
    t.includes('useeffect') ||
    t.includes('uselayouteffect') ||
    t.includes('useimperativehandle') ||
    t.includes('useid') ||
    t.includes('usereducer') ||
    t.includes('usetransition') ||
    t.includes('usesyncexternalstore') ||
    t.includes('usedeferredvalue') ||
    t.includes('test a custom hook') ||
    t.includes('forwardref')
  ) {
    return 'Hooks';
  }

  if (
    t.includes('security') ||
    t.includes('secure routing') ||
    t.includes('api call design') ||
    t.includes('logging and tracing') ||
    t.includes('state management design') ||
    t.includes('component design') ||
    t.includes('atomic design') ||
    t.includes('unit testing') ||
    t.includes('accessibility') ||
    t.includes('a11y') ||
    t.includes('error boundaries')
  ) {
    return 'Modern SPA Patterns';
  }

  if (
    t.includes('rem`, `em`') ||
    t.includes('tailwind') ||
    t.includes('array functions') ||
    t.includes('localstorage') ||
    t.includes('event loop') ||
    t.includes('shadow dom')
  ) {
    return 'Modern JS & CSS';
  }

  // Fallback by specific known IDs or default to React 18+ & TypeScript
  if (id === 36) return 'Modern SPA Patterns';
  return 'React 18+ & TypeScript';
}

function splitVerbalAndCode(markdown: string): {
  verbalMarkdown: string;
  codeSectionMarkdown: string;
  hasCodeSnippet: boolean;
} {
  const cleaned = markdown.replace(/\n---\s*$/, '').trim();
  const codeHeaderRegex =
    /\n(?=\*\*(?:Supporting Code Snippet|Code Snippet|Solution|Supporting Code|Implementation)[^*]*\*\*:?)/i;

  const match = codeHeaderRegex.exec(cleaned);
  if (match && match.index !== undefined) {
    const verbal = cleaned.slice(0, match.index).trim();
    const codeSec = cleaned.slice(match.index).trim();
    return {
      verbalMarkdown: verbal,
      codeSectionMarkdown: codeSec,
      hasCodeSnippet: /```/.test(codeSec) || /```/.test(verbal),
    };
  }

  // Fallback: split before the first fenced code block if present
  const fenceIdx = cleaned.indexOf('\n```');
  if (fenceIdx !== -1) {
    return {
      verbalMarkdown: cleaned.slice(0, fenceIdx).trim(),
      codeSectionMarkdown: cleaned.slice(fenceIdx).trim(),
      hasCodeSnippet: true,
    };
  }

  return {
    verbalMarkdown: cleaned,
    codeSectionMarkdown: '',
    hasCodeSnippet: false,
  };
}

function parseSingleFile(filePath: string, content: string): QuestionItem[] {
  const fileName = filePath.split('/').pop() ?? filePath;
  const rangeMatch = fileName.match(/ques-and-answers-(\d+)_(\d+)\.md/i);
  const startNum = rangeMatch ? Number(rangeMatch[1]) : 0;
  const endNum = rangeMatch ? Number(rangeMatch[2]) : 0;
  const setId = rangeMatch ? `${startNum}-${endNum}` : fileName;
  const setLabel = rangeMatch ? `Set ${startNum}–${endNum}` : fileName;

  const headingRegex = /^###\s+(\d+)\.\s+(.+)$/gm;
  const matches: { id: number; title: string; index: number; endIndex: number }[] = [];

  let m: RegExpExecArray | null;
  while ((m = headingRegex.exec(content)) !== null) {
    matches.push({
      id: Number(m[1]),
      title: m[2].trim(),
      index: m.index,
      endIndex: m.index + m[0].length,
    });
  }

  const items: QuestionItem[] = [];
  const seenIds = new Set<number>();

  for (let i = 0; i < matches.length; i++) {
    const curr = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].index : content.length;
    const rawBody = content.slice(curr.endIndex, nextStart).trim();

    // Skip duplicate consecutive headers with empty body (e.g. Q14 in 11_20)
    if (!rawBody || rawBody === '---') {
      continue;
    }

    if (seenIds.has(curr.id)) {
      continue;
    }
    seenIds.add(curr.id);

    const body = rawBody.replace(/\n---\s*$/, '').trim();
    const kind = detectKind(curr.title);
    const category = classifyCategory(curr.id, curr.title, kind);
    const { verbalMarkdown, codeSectionMarkdown, hasCodeSnippet } = splitVerbalAndCode(body);
    const plainWords = body
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[#*`_\[\]()>-]/g, ' ')
      .split(/\s+/)
      .filter(Boolean).length;
    const estimatedMinutes = Math.max(1, Math.min(6, Math.round(plainWords / 135)));

    items.push({
      id: curr.id,
      title: cleanDisplayTitle(curr.title),
      rawTitle: curr.title,
      setId,
      setLabel,
      setOrder: startNum,
      sourceFile: fileName,
      category,
      kind,
      fullMarkdown: body,
      verbalMarkdown,
      codeSectionMarkdown,
      hasCodeSnippet,
      wordCount: plainWords,
      estimatedMinutes,
    });
  }

  return items;
}

export function loadAllQuestions(): QuestionItem[] {
  const all: QuestionItem[] = [];
  for (const [path, raw] of Object.entries(rawQaModules)) {
    all.push(...parseSingleFile(path, raw));
  }
  return all.sort((a, b) => a.id - b.id);
}

export function loadTodoEntries(): { date: string; entries: TodoEntry[] } {
  const dateMatch = todosRaw.match(/##\s+Date:\s*(.+)/i);
  const date = dateMatch ? dateMatch[1].trim() : '';
  const entries: TodoEntry[] = [];
  let currentSection: 'Tasks' | 'Doubts' = 'Tasks';

  for (const line of todosRaw.split('\n')) {
    if (/^###\s+Tasks/i.test(line)) {
      currentSection = 'Tasks';
    } else if (/^###\s+Doubts/i.test(line)) {
      currentSection = 'Doubts';
    } else {
      const taskMatch = line.match(/^\s*-\s+\[([ xX])\]\s+(.+)$/);
      if (taskMatch) {
        entries.push({
          done: taskMatch[1].toLowerCase() === 'x',
          text: taskMatch[2].trim(),
          section: currentSection,
        });
      }
    }
  }

  return { date, entries };
}

export const ALL_QUESTIONS: QuestionItem[] = loadAllQuestions();
export const UNIQUE_SETS: { setId: string; setLabel: string; count: number }[] = (() => {
  const map = new Map<string, { setId: string; setLabel: string; setOrder: number; count: number }>();
  for (const q of ALL_QUESTIONS) {
    const existing = map.get(q.setId);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(q.setId, { setId: q.setId, setLabel: q.setLabel, setOrder: q.setOrder, count: 1 });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => a.setOrder - b.setOrder)
    .map(({ setId, setLabel, count }) => ({ setId, setLabel, count }));
})();
