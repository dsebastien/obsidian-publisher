const mockRequest = jest.fn();

jest.mock(
  'obsidian',
  () => ({
    Notice: jest.fn(),
    request: mockRequest,
  }),
  { virtual: true }
);

jest.mock('../constants', () => {
  const actual = jest.requireActual('../constants');
  return {
    ...actual,
    DEBUG_SKIP_GHOST_PUBLISH_ACTION: false,
    DEBUG_TRACE_GHOST_PUBLISHING: false,
    DEBUG_TRACE_HTTP_REQUESTS_TO_GHOST: false,
    DELAY_BETWEEN_ACTIONS: 0,
  };
});

import { publishToGhost } from './publish-posts-to-ghost';
import { OPublisherRawPost } from '../types';
import { OPublisherGhostSettings } from '../types/opublisher-ghost-settings.intf';

const VALID_TEST_ADMIN_TOKEN =
  '0123456789abcdef01234567:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

const ghostSettings: OPublisherGhostSettings = {
  enabled: true,
  apiUrl: 'https://ghost.example.com',
  baseUrl: 'https://blog.example.com',
  adminToken: VALID_TEST_ADMIN_TOKEN,
};

const createRawPost = (
  overrides: Partial<OPublisherRawPost> = {},
  metadataOverrides: Partial<OPublisherRawPost['metadata']> = {}
): OPublisherRawPost =>
  ({
    title: 'Newsletter Post',
    content: 'Hello subscribers',
    frontMatter: {
      position: {
        start: { line: 0, col: 0, offset: 0 },
        end: { line: 0, col: 0, offset: 0 },
      },
    },
    metadata: {
      slug: 'newsletter-post',
      status: 'published',
      tags: [],
      excerpt: 'Summary',
      ...metadataOverrides,
    },
    publishAction: 'publish',
    filePath: 'newsletter-post.md',
    file: {} as OPublisherRawPost['file'],
    embeds: new Map(),
    linksToMap: [],
    ...overrides,
  } as OPublisherRawPost);

describe('publishToGhost newsletter targeting', () => {
  beforeEach(() => {
    mockRequest.mockReset();
  });

  it('creates draft then updates with newsletter, email_segment, and email_only for new published posts', async () => {
    mockRequest
      .mockResolvedValueOnce(
        JSON.stringify({
          posts: [
            {
              id: 'ghost-post-1',
              url: 'https://blog.example.com/newsletter-post/',
              updated_at: '2026-01-01T00:00:00.000Z',
              title: 'Newsletter Post',
            },
          ],
        })
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          posts: [
            {
              id: 'ghost-post-1',
              url: 'https://blog.example.com/newsletter-post/',
              updated_at: '2026-01-01T00:00:01.000Z',
              title: 'Newsletter Post',
            },
          ],
        })
      );

    const results = await publishToGhost(
      [
        createRawPost(
          {},
          {
            ghostNewsletterSlug: 'weekly-digest',
            ghostNewsletterSegment: 'status:free',
            ghostNewsletterOnly: true,
          }
        ),
      ],
      ghostSettings
    );

    expect(mockRequest).toHaveBeenCalledTimes(2);

    const firstCall = mockRequest.mock.calls[0][0];
    expect(firstCall.method).toBe('POST');
    expect(firstCall.url).toBe(
      'https://ghost.example.com/ghost/api/admin/posts/?source=html'
    );
    const firstPayload = JSON.parse(firstCall.body);
    expect(firstPayload.posts[0].status).toBe('draft');
    expect(firstPayload.posts[0].email_only).toBe(true);

    const secondCall = mockRequest.mock.calls[1][0];
    expect(secondCall.method).toBe('PUT');
    expect(secondCall.url).toBe(
      'https://ghost.example.com/ghost/api/admin/posts/ghost-post-1/?source=html&newsletter=weekly-digest&email_segment=status%3Afree'
    );
    const secondPayload = JSON.parse(secondCall.body);
    expect(secondPayload.posts[0].status).toBe('published');
    expect(secondPayload.posts[0].email_only).toBe(true);
    expect(secondPayload.posts[0].updated_at).toBe('2026-01-01T00:00:00.000Z');

    expect(results.get('newsletter-post')).toEqual({
      id: 'ghost-post-1',
      url: 'https://blog.example.com/newsletter-post/',
      updated_at: '2026-01-01T00:00:01.000Z',
    });
  });

  it('passes newsletter and email_segment query params when updating an existing post', async () => {
    mockRequest.mockResolvedValueOnce(
      JSON.stringify({
        posts: [
          {
            id: 'ghost-post-2',
            url: 'https://blog.example.com/updated-post/',
            updated_at: '2026-01-02T00:00:00.000Z',
            title: 'Newsletter Post',
          },
        ],
      })
    );

    await publishToGhost(
      [
        createRawPost(
          {
            id: 'ghost-post-2',
            updated_at: '2026-01-01T00:00:00.000Z',
            publishAction: 'update',
          },
          {
            slug: 'updated-post',
            status: 'scheduled',
            ghostNewsletterSlug: 'paid-newsletter',
            ghostNewsletterSegment: 'status:-free',
            ghostNewsletterOnly: false,
          }
        ),
      ],
      ghostSettings
    );

    expect(mockRequest).toHaveBeenCalledTimes(1);
    const call = mockRequest.mock.calls[0][0];
    expect(call.method).toBe('PUT');
    expect(call.url).toBe(
      'https://ghost.example.com/ghost/api/admin/posts/ghost-post-2/?source=html&newsletter=paid-newsletter&email_segment=status%3A-free'
    );
    const payload = JSON.parse(call.body);
    expect(payload.posts[0].email_only).toBe(false);
  });

  it('does not attach newsletter query params when post status is draft or newsletter slug is unset', async () => {
    mockRequest.mockResolvedValue(
      JSON.stringify({
        posts: [
          {
            id: 'ghost-post-3',
            url: 'https://blog.example.com/draft-post/',
            updated_at: '2026-01-03T00:00:00.000Z',
            title: 'Newsletter Post',
          },
        ],
      })
    );

    await publishToGhost(
      [
        createRawPost(
          {},
          {
            slug: 'draft-post',
            status: 'draft',
            ghostNewsletterSlug: 'weekly-digest',
            ghostNewsletterSegment: 'status:free',
          }
        ),
        createRawPost(
          {},
          {
            slug: 'regular-post',
            status: 'published',
            ghostNewsletterSegment: 'status:free',
          }
        ),
      ],
      ghostSettings
    );

    expect(mockRequest).toHaveBeenCalledTimes(2);
    expect(mockRequest.mock.calls[0][0].method).toBe('POST');
    expect(mockRequest.mock.calls[0][0].url).toBe(
      'https://ghost.example.com/ghost/api/admin/posts/?source=html'
    );
    expect(mockRequest.mock.calls[1][0].method).toBe('POST');
    expect(mockRequest.mock.calls[1][0].url).toBe(
      'https://ghost.example.com/ghost/api/admin/posts/?source=html'
    );
  });
});
