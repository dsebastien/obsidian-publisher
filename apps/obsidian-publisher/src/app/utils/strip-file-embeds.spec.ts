import type { EmbedCache } from 'obsidian';
import { stripFileEmbeds } from './strip-file-embeds';

const embed = (original: string, link: string, offset = 0): EmbedCache => ({
  original,
  link,
  position: {
    start: { line: 0, col: offset, offset },
    end: {
      line: 0,
      col: offset + original.length,
      offset: offset + original.length,
    },
  },
});

describe('Strip file embeds', () => {
  it('removes local wiki and Markdown attachments using their original offsets', () => {
    const pdf = '![[report.pdf#page=2|Report]]';
    const audio = '![audio](files/clip.mp3)';
    const text = `A${pdf}B${audio}C${pdf}D`;
    const embeds = [
      embed(pdf, 'report.pdf#page=2', text.lastIndexOf(pdf)),
      embed(audio, 'files/clip.mp3', text.indexOf(audio)),
      embed(pdf, 'report.pdf#page=2', text.indexOf(pdf)),
    ];
    expect(stripFileEmbeds(text, embeds)).toBe('ABCD');
  });

  it('leaves identical text outside the cached embed alone', () => {
    const pdf = '![[report.pdf]]';
    const text = `Example: \`${pdf}\` ${pdf}`;
    expect(
      stripFileEmbeds(text, [embed(pdf, 'report.pdf', text.lastIndexOf(pdf))])
    ).toBe(`Example: \`${pdf}\` `);
  });

  it.each([
    'photo.PNG',
    'note.md',
    'Note#Heading',
    'https://example.org/file.pdf',
  ])('preserves %s', (link) => {
    const text = `![[${link}]]`;
    expect(stripFileEmbeds(text, [embed(text, link)])).toBe(text);
  });

  it('ignores stale offsets', () => {
    const text = 'Edited ![[file.pdf]]';
    expect(stripFileEmbeds(text, [embed('![[file.pdf]]', 'file.pdf')])).toBe(
      text
    );
  });

  it('checks the extension of the attachment, not its parent folder', () => {
    const link = 'archive.jpg/notes.pdf';
    const text = `![[${link}]]`;
    expect(stripFileEmbeds(text, [embed(text, link)])).toBe('');
  });
});
