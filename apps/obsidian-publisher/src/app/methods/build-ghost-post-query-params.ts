import { OPublisherPostMetadata } from '../types';

export interface GhostPostQueryParams extends Record<string, string> {
  source: string;
}

/**
 * Build query parameters for Ghost Admin API post requests.
 * Newsletter targeting applies only when publishing or scheduling with a newsletter slug.
 */
export const buildGhostPostQueryParams = (
  metadata: Pick<
    OPublisherPostMetadata,
    'status' | 'ghostNewsletterSlug' | 'ghostNewsletterSegment'
  >
): GhostPostQueryParams => {
  const queryParams: GhostPostQueryParams = {
    source: 'html',
  };

  const newsletterSlug = metadata.ghostNewsletterSlug?.trim();
  if (metadata.status === 'draft' || !newsletterSlug) {
    return queryParams;
  }

  queryParams.newsletter = newsletterSlug;

  const newsletterSegment = metadata.ghostNewsletterSegment?.trim();
  if (newsletterSegment) {
    queryParams.email_segment = newsletterSegment;
  }

  return queryParams;
};
