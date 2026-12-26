'use client'

import Image from 'next/image'
import { useState } from 'react'

interface PlaceImageProps {
  src: string | null
  alt: string
  /** Set as type when there is no usable photo. */
  name: string
  priority?: boolean
  sizes?: string
  className?: string
}

export default function PlaceImage({ src, alt, name, priority, sizes, className }: PlaceImageProps) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div aria-hidden="true" className="flex h-full w-full items-center justify-center bg-[#EBD3C4] p-5">
        <span className="line-clamp-3 text-balance text-center font-display text-3xl font-medium italic leading-tight text-accent-ink">
          {name}
        </span>
      </div>
    )
  }

  return (
    <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={className} onError={() => setFailed(true)} />
  )
}
