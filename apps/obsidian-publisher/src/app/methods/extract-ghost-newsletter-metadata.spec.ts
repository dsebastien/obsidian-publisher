import { extractGhostNewsletterMetadata } from './extract-ghost-newsletter-metadata';

describe('extractGhostNewsletterMetadata', () => {
  it('extracts trimmed slug, segment, and boolean newsletterOnly flag', () => {
    expect(
      extractGhostNewsletterMetadata(' weekly-digest ', ' status:free ', true)
    ).toEqual({
      ghostNewsletterSlug: 'weekly-digest',
      ghostNewsletterSegment: 'status:free',
      ghostNewsletterOnly: true,
    });
  });

  it('handles defaults and missing or empty values', () => {
    expect(extractGhostNewsletterMetadata(undefined, null, undefined)).toEqual({
      ghostNewsletterSlug: undefined,
      ghostNewsletterSegment: undefined,
      ghostNewsletterOnly: false,
    });

    expect(extractGhostNewsletterMetadata('  ', '', false)).toEqual({
      ghostNewsletterSlug: undefined,
      ghostNewsletterSegment: undefined,
      ghostNewsletterOnly: false,
    });
  });

  it('parses string boolean values safely', () => {
    expect(extractGhostNewsletterMetadata('news', undefined, 'true')).toEqual({
      ghostNewsletterSlug: 'news',
      ghostNewsletterSegment: undefined,
      ghostNewsletterOnly: true,
    });

    expect(extractGhostNewsletterMetadata('news', undefined, 'false')).toEqual({
      ghostNewsletterSlug: 'news',
      ghostNewsletterSegment: undefined,
      ghostNewsletterOnly: false,
    });

    expect(extractGhostNewsletterMetadata(123, 456, 1)).toEqual({
      ghostNewsletterSlug: undefined,
      ghostNewsletterSegment: undefined,
      ghostNewsletterOnly: false,
    });
  });
});
