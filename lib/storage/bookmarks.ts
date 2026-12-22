import { useMemo, useSyncExternalStore } from 'react'

const STORAGE_KEY = 'vibe_bookmarks'
export const CITY_STORAGE_KEY = 'vibe-index-city'

// 'storage' only fires in other tabs, so writes in this tab announce themselves
const CHANGE_EVENT = 'vibe-storage'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // storage blocked or full — the change is dropped
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

function parseIds(raw: string | null): string[] {
  try {
    const ids: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function getBookmarkIds(): string[] {
  return parseIds(read(STORAGE_KEY))
}

/** Returns whether the place is saved after the toggle. */
export function toggleBookmark(id: string): boolean {
  const ids = getBookmarkIds()
  write(STORAGE_KEY, JSON.stringify(ids.includes(id) ? ids.filter((b) => b !== id) : [...ids, id]))
  return getBookmarkIds().includes(id)
}

export function useBookmarkIds(): string[] {
  const raw = useSyncExternalStore(subscribe, () => read(STORAGE_KEY), () => null)
  return useMemo(() => parseIds(raw), [raw])
}

export function useSavedCityId(): string | null {
  return useSyncExternalStore(subscribe, () => read(CITY_STORAGE_KEY), () => null)
}

export function saveCityId(id: string | null) {
  write(CITY_STORAGE_KEY, id)
}
