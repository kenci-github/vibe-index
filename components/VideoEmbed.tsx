'use client'

import { useState } from 'react'
import { ExternalLink, Play } from 'lucide-react'
import PlaceImage from '@/components/places/PlaceImage'
import { logEvent } from '@/lib/analytics/events'
import { parseVideo } from '@/lib/video'

interface VideoEmbedProps {
  url: string
  thumbnail: string | null
  placeId: string
  placeName: string
}

export default function VideoEmbed({ url, thumbnail, placeId, placeName }: VideoEmbedProps) {
  const [playing, setPlaying] = useState(false)
  const embedUrl = parseVideo(url)

  function handlePlay() {
    setPlaying(true)
    logEvent({ event_type: 'video_played', place_id: placeId, metadata: { url } })
  }

  const discClass = 'flex min-h-14 items-center gap-2.5 rounded-full bg-white px-6 text-[15px] font-semibold text-foreground'

  return (
    <div className="relative mx-auto aspect-[9/16] w-full max-w-[400px] overflow-hidden rounded-2xl bg-foreground">
      {playing && embedUrl ? (
        <iframe
          src={embedUrl}
          title={`Video of ${placeName}`}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <>
          <PlaceImage src={thumbnail} alt="" name={placeName} sizes="400px" className="object-cover" />
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            {embedUrl ? (
              <button type="button" onClick={handlePlay} className={discClass}>
                <Play className="h-5 w-5 fill-accent text-accent" aria-hidden="true" />
                Play video
              </button>
            ) : (
              <a href={url} target="_blank" rel="noopener noreferrer" className={discClass}>
                <ExternalLink className="h-5 w-5 text-accent" aria-hidden="true" />
                Watch the video
              </a>
            )}
          </div>
        </>
      )}
    </div>
  )
}
