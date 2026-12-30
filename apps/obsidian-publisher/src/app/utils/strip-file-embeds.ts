import type { EmbedCache } from 'obsidian';
import { IMAGE_REGEX, MARKDOWN_EXTENSION } from '../constants';
import { isValidUrl } from './is-valid-url';

/** Omit local file attachments from the published copy until uploads are supported. */
export const stripFileEmbeds = (
  content: string,
  embeds: EmbedCache[]
): string => {
  const attachments = embeds.filter(({ link }) => {
    if (isValidUrl(link) || link.startsWith('//')) return false;

    const path = link.split(/[?#]/, 1)[0];
    const extension = path.match(/\.([^./]+)$/)?.[1].toLowerCase();
    return (
      extension && extension !== MARKDOWN_EXTENSION && !path.match(IMAGE_REGEX)
    );
  });

  // Only remove ranges identified by Obsidian. The same text may occur in code.
  let result = '';
  let cursor = 0;
  attachments.sort((a, b) => a.position.start.offset - b.position.start.offset);
  for (const { original, position } of attachments) {
    const start = position.start.offset;
    const end = position.end.offset;
    // The metadata cache may predate the latest edit.
    if (start < cursor || content.slice(start, end) !== original) continue;
    result += content.slice(cursor, start);
    cursor = end;
  }
  return result + content.slice(cursor);
};
