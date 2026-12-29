export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Any subdomain, because share links use vm., vt., m. and others
const SOCIAL_HOST_RE = /(^|\.)(tiktok\.com|instagram\.com|youtube\.com|youtu\.be)$/

export const MAX_URL_LENGTH = 2000

/** Links get rendered as buttons once approved, so anything but http(s), like javascript:, is rejected. */
export function parseUrl(raw: string): URL | null {
  if (raw.length > MAX_URL_LENGTH) return null
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null
  } catch {
    return null
  }
}

/** Accepts a handle, with or without the @, or a full profile link. */
export function instagramUrl(value: string): string {
  return parseUrl(value)?.href ?? `https://instagram.com/${value.replace(/^@/, '')}`
}

export function isSocialUrl(raw: string): boolean {
  return SOCIAL_HOST_RE.test(parseUrl(raw)?.hostname ?? '')
}
