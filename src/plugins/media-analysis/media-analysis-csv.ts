import uniqueId from '../../utils/unique-id.ts';
import { validate } from '../../domain/validation.ts';
import { chapterSchema } from './media-analysis-utils.ts';
import { csvToObjects, objectsToCsv } from '../../utils/csv-utils.ts';
import type { Chapter } from './media-analysis-utils.ts';

export function exportChaptersToCsv(chapters: Chapter[]) {
  return objectsToCsv(chapters, ['startPosition', 'title', 'color', 'text']);
}

export async function importChaptersFromCsv(csvStringOrFile: string | File) {
  const data = await csvToObjects(csvStringOrFile);

  const chapters: Chapter[] = [];

  let lastStartPosition = -1;
  for (let index = 0; index < data.length; index += 1) {
    const row = data[index];
    const chapter = {
      key: uniqueId.create(),
      startPosition: Number(row.startPosition),
      color: String(row.color),
      title: String(row.title),
      text: String(row.text)
    };

    validate(chapter, chapterSchema);

    if (index === 0 && chapter.startPosition !== 0) {
      throw new Error('First chapter has to start at position 0');
    }

    if (chapter.startPosition <= lastStartPosition) {
      throw new Error('Invalid start position');
    }

    lastStartPosition = chapter.startPosition;
    chapters.push(chapter);
  }

  if (!chapters.length) {
    throw new Error('There has to be at least one chapter');
  }

  return chapters;
}
