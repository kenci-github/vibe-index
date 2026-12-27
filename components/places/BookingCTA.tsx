'use client'

import { MessageCircle, CalendarCheck, Scissors, ExternalLink, Phone, Instagram } from 'lucide-react'
import { logEvent } from '@/lib/analytics/events'
import { instagramUrl } from '@/lib/validation'

interface BookingCTAProps {
  bookingUrl: string | null
  ctaType: string | null
  placeId: string
  placeName: string
}

export default function BookingCTA({ bookingUrl, ctaType, placeId, placeName }: BookingCTAProps) {
  if (!bookingUrl || !ctaType) return null

  const configs: Record<string, { href: string; label: string; icon: React.ReactNode; external: boolean }> = {
    whatsapp: {
      href: `https://wa.me/${bookingUrl}?text=Hi%2C+I+found+${encodeURIComponent(placeName)}+on+Vibe+Index`,
      label: 'Message on WhatsApp',
      icon: <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />,
      external: true,
    },
    opentable: {
      href: bookingUrl,
      label: 'Reserve on OpenTable',
      icon: <CalendarCheck className="h-[18px] w-[18px]" aria-hidden="true" />,
      external: true,
    },
    fresha: {
      href: bookingUrl,
      label: 'Book on Fresha',
      icon: <Scissors className="h-[18px] w-[18px]" aria-hidden="true" />,
      external: true,
    },
    website: {
      href: bookingUrl,
      label: 'Visit website',
      icon: <ExternalLink className="h-[18px] w-[18px]" aria-hidden="true" />,
      external: true,
    },
    phone: {
      href: `tel:${bookingUrl}`,
      label: 'Call to book',
      icon: <Phone className="h-[18px] w-[18px]" aria-hidden="true" />,
      external: false,
    },
    instagram: {
      href: instagramUrl(bookingUrl),
      label: 'DM on Instagram',
      icon: <Instagram className="h-[18px] w-[18px]" aria-hidden="true" />,
      external: true,
    },
  }

  const config = configs[ctaType]
  if (!config) return null

  return (
    <a
      href={config.href}
      {...(config.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      onClick={() => logEvent({ event_type: 'booking_cta_tapped', place_id: placeId, cta_type: ctaType })}
      className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full bg-accent-ink px-7 text-base font-semibold text-white transition-colors hover:bg-foreground"
    >
      {config.icon}
      {config.label}
    </a>
  )
}
