'use client'

import { useState } from 'react'
import Link from 'next/link'
import CitySelector from '@/components/filters/CitySelector'
import type { City, Country } from '@/types'

interface SubmitFormProps {
  cities: (City & { country: Country })[]
}

const inputClass =
  'min-h-[52px] w-full rounded-xl border border-border bg-white px-4 py-3 text-base text-foreground placeholder:text-warm-gray-mid transition-colors aria-[invalid=true]:border-red-700'
const labelClass = 'mb-2 block text-[15px] font-semibold'
const hintClass = 'font-normal text-warm-gray-mid'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const SOCIAL_HOST_RE = /(^|\.)(tiktok\.com|instagram\.com|youtube\.com)$|^youtu\.be$/

function parseUrl(raw: string): URL | null {
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null
  } catch {
    return null
  }
}

// In page order, so the first invalid field can take focus
const FIELDS = ['placeName', 'cityId', 'bookingUrl', 'socialUrl', 'email'] as const
type Field = (typeof FIELDS)[number]

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return <p id={`${id}-error`} className="mt-1.5 text-sm text-red-700">{message}</p>
}

export default function SubmitForm({ cities }: SubmitFormProps) {
  const [placeName, setPlaceName] = useState('')
  const [cityId, setCityId] = useState<string | null>(null)
  const [vibeDescription, setVibeDescription] = useState('')
  const [bookingUrl, setBookingUrl] = useState('')
  const [socialUrl, setSocialUrl] = useState('')
  const [email, setEmail] = useState('')
  const [honeypot, setHoneypot] = useState('')

  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [serverError, setServerError] = useState<string | null>(null)

  function validate(): Partial<Record<Field, string>> {
    const errs: Partial<Record<Field, string>> = {}
    if (!placeName.trim()) errs.placeName = 'Add the name of the place'
    if (!cityId) errs.cityId = 'Choose a city'
    if (bookingUrl.trim() && !parseUrl(bookingUrl.trim())) errs.bookingUrl = 'Use a full link, starting with https://'
    if (socialUrl.trim() && !SOCIAL_HOST_RE.test(parseUrl(socialUrl.trim())?.hostname ?? '')) {
      errs.socialUrl = 'Use a full TikTok, Instagram or YouTube link'
    }
    if (!EMAIL_RE.test(email.trim())) errs.email = 'Add an email address, like you@example.com'
    return errs
  }

  function clearError(field: Field) {
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const errorProps = (field: Field) => ({
    id: field,
    'aria-invalid': !!errors[field],
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const errs = validate()
    setErrors(errs)
    const firstInvalid = FIELDS.find((f) => errs[f])
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus()
      return
    }

    setStatus('loading')
    setServerError(null)

    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          place_name: placeName.trim(),
          city_id: cityId,
          vibe_description: vibeDescription.trim() || null,
          booking_url: bookingUrl.trim() || null,
          social_url: socialUrl.trim() || null,
          submitter_email: email.trim(),
          website: honeypot, // honeypot field
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setServerError(data.error ?? 'Something went wrong. Please try again.')
        setStatus('error')
        return
      }

      setStatus('success')
    } catch {
      setServerError('Something went wrong. Please try again.')
      setStatus('error')
    }
  }

  if (status === 'success') {
    return (
      <div role="status" className="mx-auto max-w-xl px-4 pb-28 pt-24">
        <h1 className="font-display text-[42px] font-semibold leading-tight">Thanks for the tip</h1>
        <p className="mt-3 text-lg text-warm-gray-mid">
          We&apos;ll review {placeName.trim()} and add it to the index if it has the right vibe.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex min-h-[52px] items-center rounded-full bg-accent-ink px-7 text-base font-semibold text-white transition-colors hover:bg-foreground"
        >
          Back to discover
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-28 pt-8 lg:pt-14">
      <h1 className="font-display text-[42px] font-semibold leading-none tracking-[-0.02em] lg:text-[56px]">Submit a place</h1>
      <p className="mt-3 text-base text-warm-gray-mid lg:text-lg">Know somewhere worth discovering?</p>

      <form onSubmit={handleSubmit} noValidate className="mt-9 space-y-6">
        {/* Honeypot — invisible to humans, filled by bots */}
        <div className="hidden" aria-hidden="true">
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
        </div>

        <div>
          <label htmlFor="placeName" className={labelClass}>Place name</label>
          <input
            {...errorProps('placeName')}
            type="text"
            required
            value={placeName}
            onChange={(e) => { setPlaceName(e.target.value); clearError('placeName') }}
            placeholder="e.g. Cafe du Monde"
            className={inputClass}
            maxLength={100}
          />
          <FieldError id="placeName" message={errors.placeName} />
        </div>

        <div>
          <label htmlFor="cityId" className={labelClass}>City</label>
          <CitySelector
            id="cityId"
            describedBy={errors.cityId ? 'cityId-error' : undefined}
            placeholder="Choose a city"
            cities={cities}
            selectedCityId={cityId}
            onSelect={(id) => { setCityId(id); clearError('cityId') }}
          />
          <FieldError id="cityId" message={errors.cityId} />
        </div>

        <div>
          <label htmlFor="vibe" className={labelClass}>What&apos;s the vibe? <span className={hintClass}>(optional)</span></label>
          <textarea
            id="vibe"
            rows={4}
            value={vibeDescription}
            onChange={(e) => setVibeDescription(e.target.value)}
            placeholder="Describe the atmosphere, who it's for, what makes it special…"
            maxLength={500}
            className={`${inputClass} resize-none`}
          />
        </div>

        <div>
          <label htmlFor="bookingUrl" className={labelClass}>Booking or website link <span className={hintClass}>(optional)</span></label>
          <input
            {...errorProps('bookingUrl')}
            type="url"
            value={bookingUrl}
            onChange={(e) => { setBookingUrl(e.target.value); clearError('bookingUrl') }}
            placeholder="https://"
            className={inputClass}
          />
          <FieldError id="bookingUrl" message={errors.bookingUrl} />
        </div>

        <div>
          <label htmlFor="socialUrl" className={labelClass}>TikTok, Instagram or YouTube link <span className={hintClass}>(optional)</span></label>
          <input
            {...errorProps('socialUrl')}
            type="url"
            value={socialUrl}
            onChange={(e) => { setSocialUrl(e.target.value); clearError('socialUrl') }}
            placeholder="https://"
            className={inputClass}
          />
          <FieldError id="socialUrl" message={errors.socialUrl} />
        </div>

        <div>
          <label htmlFor="email" className={labelClass}>Your email</label>
          <input
            {...errorProps('email')}
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); clearError('email') }}
            placeholder="We'll let you know when it goes live"
            className={inputClass}
            maxLength={200}
          />
          <FieldError id="email" message={errors.email} />
        </div>

        {serverError && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-[15px] text-red-800">{serverError}</p>
        )}

        <button
          type="submit"
          disabled={status === 'loading'}
          className="min-h-[52px] w-full rounded-full bg-accent-ink text-base font-semibold text-white transition-colors hover:bg-foreground disabled:opacity-60"
        >
          {status === 'loading' ? 'Submitting…' : 'Submit place'}
        </button>
      </form>
    </div>
  )
}
