const mockPublishToGhost = jest.fn();

jest.mock(
  'obsidian',
  () => ({
    FileSystemAdapter: class {},
    Notice: jest.fn(),
    getLinkpath: (link: string) => link,
    parseFrontMatterEntry: (
      frontmatter: Record<string, unknown> | null,
      key: string
    ) => (frontmatter ? frontmatter[key] ?? null : null),
    parseFrontMatterStringArray: () => null,
    parseFrontMatterTags: () => null,
  }),
  { virtual: true }
);

jest.mock('./publish-posts-to-ghost', () => ({
  publishToGhost: mockPublishToGhost,
}));

jest.mock('../constants', () => {
  const actual = jest.requireActual('../constants');
  return {
    ...actual,
    DEBUG_TRACE_PUBLISHING_PREPARATION: false,
    DEBUG_TRACE_PUBLISHING_RESULTS_HANDLING: false,
  };
});

import { publishPosts } from './publish-posts';
import { OPublisherSettings } from '../types';

describe('publishPosts Ghost newsletter frontmatter parsing', () => {
  beforeEach(() => {
    mockPublishToGhost.mockReset();
  });

  it('passes newsletter frontmatter fields from notes to publishToGhost', async () => {
    let resolvePublished!: () => void;
    const publishedDone = new Promise<void>((resolve) => {
      resolvePublished = resolve;
    });

    mockPublishToGhost.mockImplementation(async () => {
      resolvePublished();
      return new Map();
    });

    const mockFile = {
      basename: 'Newsletter Issue',
      name: 'Newsletter Issue.md',
      path: 'Newsletter Issue.md',
    };

    const frontmatter = {
      opublisher_status: 'published',
      opublisher_slug: 'newsletter-issue',
      opublisher_ghost_newsletter_slug: 'weekly-digest',
      opublisher_ghost_newsletter_segment: 'status:free',
      opublisher_ghost_newsletter_only: true,
    };

    const mockVault = {
      getMarkdownFiles: () => [mockFile],
      read: async () =>
        '---\nopublisher_status: published\nopublisher_slug: newsletter-issue\n---\nHello',
      readBinary: async () => new ArrayBuffer(0),
      modify: async () => undefined,
      adapter: {},
    };

    const mockMetadataCache = {
      getFileCache: () => ({
        frontmatter,
        embeds: [],
        links: [],
      }),
    };

    const settings: OPublisherSettings = {
      automaticPublication: false,
      ghostSettings: {
        enabled: true,
        apiUrl: 'https://ghost.example.com',
        baseUrl: 'https://blog.example.com',
        adminToken:
          '0123456789abcdef01234567:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      },
      cloudinarySettings: {
        enabled: false,
        cloudName: '',
        apiKey: '',
        apiSecret: '',
      },
    };

    void publishPosts(mockVault as never, mockMetadataCache as never, settings);

    await publishedDone;

    expect(mockPublishToGhost).toHaveBeenCalledTimes(1);
    const [posts] = mockPublishToGhost.mock.calls[0];
    expect(posts).toHaveLength(1);
    expect(posts[0].metadata).toEqual({
      excerpt: '',
      slug: 'newsletter-issue',
      tags: [],
      status: 'published',
      ghostNewsletterSlug: 'weekly-digest',
      ghostNewsletterSegment: 'status:free',
      ghostNewsletterOnly: true,
    });
  });
});
