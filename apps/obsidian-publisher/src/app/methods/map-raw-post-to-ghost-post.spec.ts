import { mapRawPostToGhostPost } from './map-raw-post-to-ghost-post';
import { OPublisherRawPost } from '../types';

const createMockRawPost = (
  overrides: Partial<OPublisherRawPost['metadata']> = {}
): OPublisherRawPost =>
  ({
    title: 'Test Post',
    content: 'Hello world',
    frontMatter: {
      position: {
        start: { line: 0, col: 0, offset: 0 },
        end: { line: 0, col: 0, offset: 0 },
      },
    },
    metadata: {
      slug: 'test-post',
      status: 'published',
      tags: ['test'],
      excerpt: 'Summary',
      ...overrides,
    },
    publishAction: 'publish',
    filePath: 'test-post.md',
    file: {} as OPublisherRawPost['file'],
    embeds: new Map(),
    linksToMap: [],
  } as OPublisherRawPost);

describe('mapRawPostToGhostPost', () => {
  it('should default email_only to false when ghostNewsletterOnly is unset or false', () => {
    const defaultGhostPost = mapRawPostToGhostPost(
      createMockRawPost(),
      '<p>Hello world</p>'
    );
    expect(defaultGhostPost.email_only).toBe(false);

    const explicitFalseGhostPost = mapRawPostToGhostPost(
      createMockRawPost({ ghostNewsletterOnly: false }),
      '<p>Hello world</p>'
    );
    expect(explicitFalseGhostPost.email_only).toBe(false);
  });

  it('should set email_only to true when ghostNewsletterOnly is true', () => {
    const ghostPost = mapRawPostToGhostPost(
      createMockRawPost({ ghostNewsletterOnly: true }),
      '<p>Hello world</p>'
    );
    expect(ghostPost.email_only).toBe(true);
  });
});
