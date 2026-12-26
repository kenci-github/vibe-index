'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

const RETURN_URL_KEY = 'vibe-return-url'

/** Records the list the visitor is on, so BackLink can return to it. */
export function rememberReturnUrl(url: string) {
  try {
    sessionStorage.setItem(RETURN_URL_KEY, url)
  } catch {
    // storage blocked — Back falls to the unfiltered feed
  }
}

/** Returns to the list the visitor came from: Saved, or the feed with its search and filters. */
export default function BackLink({ className, children }: { className?: string; children?: React.ReactNode }) {
  const router = useRouter()

  function handleClick(e: React.MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    let url: string | null = null
    try {
      url = sessionStorage.getItem(RETURN_URL_KEY)
    } catch {
      // storage blocked — follow the plain link
    }
    if (!url || (url !== '/saved' && !url.startsWith('/?'))) return
    e.preventDefault()
    router.push(url)
  }

  return (
    <Link href="/" onClick={handleClick} aria-label={children ? undefined : 'Back to places'} className={className}>
      <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
      {children}
    </Link>
  )
}
