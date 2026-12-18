export type LessonTrack = 'fundamentals' | 'ecosystem';

export interface LessonItem {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  track: LessonTrack;
  area: string;
  readMinutes: number;
  relatedQuestionIds: number[];
  markdown: string;
  sourceFile: string;
}

const rawLessonModules = import.meta.glob<string>('../../lessons/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: raw.trim() };
  }

  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const value = line.slice(colonIdx + 1).trim();
    if (key) meta[key] = value;
  }

  return { meta, body: match[2].trim() };
}

export function loadAllLessons(): LessonItem[] {
  const lessons: LessonItem[] = [];

  for (const [path, raw] of Object.entries(rawLessonModules)) {
    const fileName = path.split('/').pop() ?? path;
    const orderMatch = fileName.match(/^(\d+)-/);
    const order = orderMatch ? Number(orderMatch[1]) : 99;
    const id = fileName.replace(/\.md$/i, '');

    const { meta, body } = parseFrontmatter(raw);
    const track: LessonTrack = meta.track === 'ecosystem' ? 'ecosystem' : 'fundamentals';
    const relatedQuestionIds = (meta.relatedQuestions ?? '')
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);

    lessons.push({
      id,
      order,
      title: meta.title || id,
      subtitle: meta.subtitle || '',
      track,
      area: meta.area || 'Core Syllabus',
      readMinutes: Number(meta.readMinutes) || 6,
      relatedQuestionIds,
      markdown: body,
      sourceFile: `lessons/${fileName}`,
    });
  }

  return lessons.sort((a, b) => a.order - b.order);
}

export const ALL_LESSONS: LessonItem[] = loadAllLessons();
