import type { CreatorPlatform } from '@/types'

export type Video = { platform: CreatorPlatform; embedUrl: string }

/** Player URL for a TikTok, Reel or YouTube link; null when it can only be opened externally (e.g. vm.tiktok.com). */
export function parseVideo(raw: string): Video | null {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www|m)\./, '')

  if (host === 'tiktok.com') {
    const id = url.pathname.match(/\/(?:video|v)\/(\d+)/)?.[1]
    return id ? { platform: 'tiktok', embedUrl: `https://www.tiktok.com/player/v1/${id}?autoplay=1` } : null
  }
  if (host === 'instagram.com') {
    const id = url.pathname.match(/\/(?:reels?|p)\/([\w-]+)/)?.[1]
    return id ? { platform: 'instagram', embedUrl: `https://www.instagram.com/reel/${id}/embed` } : null
  }
  if (host === 'youtube.com' || host === 'youtu.be') {
    const id =
      host === 'youtu.be'
        ? url.pathname.match(/^\/([\w-]+)/)?.[1]
        : (url.pathname.match(/^\/(?:shorts|embed)\/([\w-]+)/)?.[1] ?? url.searchParams.get('v')?.match(/^[\w-]+$/)?.[0])
    return id ? { platform: 'youtube', embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1` } : null
  }
  return null
}
