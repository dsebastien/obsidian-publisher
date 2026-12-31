/**
 * Parsed Ghost newsletter metadata extracted from note front matter
 */
export interface GhostNewsletterMetadata {
  ghostNewsletterSlug?: string;
  ghostNewsletterSegment?: string;
  ghostNewsletterOnly: boolean;
}

const parseOptionalNonEmptyString = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const parseBooleanFlag = (value: unknown): boolean => {
  if (value === true) {
    return true;
  }

  if (typeof value === 'string') {
    return value.trim().toLowerCase() === 'true';
  }

  return false;
};

/**
 * Extract and normalize Ghost newsletter metadata from raw front matter values
 */
export const extractGhostNewsletterMetadata = (
  newsletterSlugRaw: unknown,
  newsletterSegmentRaw: unknown,
  newsletterOnlyRaw: unknown
): GhostNewsletterMetadata => ({
  ghostNewsletterSlug: parseOptionalNonEmptyString(newsletterSlugRaw),
  ghostNewsletterSegment: parseOptionalNonEmptyString(newsletterSegmentRaw),
  ghostNewsletterOnly: parseBooleanFlag(newsletterOnlyRaw),
});
