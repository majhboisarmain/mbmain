/**
 * Ensures user-supplied external links only permit http/https (or site-relative '/') schemes,
 * blocking javascript:/data:/vbscript: XSS vectors.
 */
export function safeExternalUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = String(url).trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}
