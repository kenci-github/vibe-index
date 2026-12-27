const SESSION_KEY = 'vibe-session-id'

export function getSessionId(): string {
  try {
    let id = localStorage.getItem(SESSION_KEY)
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    // storage blocked: analytics must never break the page
    return 'anonymous'
  }
}
