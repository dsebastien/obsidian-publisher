import { buildGhostPostQueryParams } from './build-ghost-post-query-params';

describe('buildGhostPostQueryParams', () => {
  it('includes source=html only when no newsletter slug is set', () => {
    expect(
      buildGhostPostQueryParams({
        status: 'published',
        ghostNewsletterSlug: undefined,
        ghostNewsletterSegment: 'status:free',
      })
    ).toEqual({ source: 'html' });
  });

  it('includes newsletter and optional email_segment when published or scheduled', () => {
    expect(
      buildGhostPostQueryParams({
        status: 'published',
        ghostNewsletterSlug: 'weekly-digest',
        ghostNewsletterSegment: 'status:free',
      })
    ).toEqual({
      source: 'html',
      newsletter: 'weekly-digest',
      email_segment: 'status:free',
    });

    expect(
      buildGhostPostQueryParams({
        status: 'scheduled',
        ghostNewsletterSlug: ' weekly-digest ',
        ghostNewsletterSegment: '  ',
      })
    ).toEqual({
      source: 'html',
      newsletter: 'weekly-digest',
    });
  });

  it('omits newsletter params when status is draft', () => {
    expect(
      buildGhostPostQueryParams({
        status: 'draft',
        ghostNewsletterSlug: 'weekly-digest',
        ghostNewsletterSegment: 'status:free',
      })
    ).toEqual({ source: 'html' });
  });
});
