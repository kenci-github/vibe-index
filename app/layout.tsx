import type { Metadata, Viewport } from 'next'
import BottomNav from '@/components/layout/BottomNav'
import TopNav from '@/components/layout/TopNav'
import ServiceWorkerRegistration from '@/components/layout/ServiceWorkerRegistration'
import { fontVariables } from './fonts'
import './globals.css'

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://vibeindex.app'

export const metadata: Metadata = {
  title: 'Vibe Index',
  description: 'Discover amazing places by vibe, not category. Find your next date spot, solo hang, or group outing by mood — not by star rating.',
  metadataBase: new URL(BASE_URL),
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Vibe',
  },
  openGraph: {
    type: 'website',
    siteName: 'Vibe Index',
    title: 'Vibe Index',
    description: 'Discover amazing places by vibe, not category.',
    url: BASE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vibe Index',
    description: 'Discover amazing places by vibe, not category.',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FAF9F7',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-screen bg-background font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-foreground focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-background"
        >
          Skip to content
        </a>
        <TopNav />
        <main id="main">{children}</main>
        <BottomNav />
        <ServiceWorkerRegistration />
      </body>
    </html>
  )
}
