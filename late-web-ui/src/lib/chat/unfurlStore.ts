import { create } from 'zustand'
import type { OgData } from './domain/types'
import { getSavedSession } from './services/auth-service'

type UnfurlStatus = 'loading' | 'done' | 'error'

interface UnfurlEntry {
  status: UnfurlStatus
  data?: OgData
}

interface UnfurlStore {
  cache: Record<string, UnfurlEntry>
  /** Kick off a fetch for `url` unless it is already loading/resolved. */
  ensure: (url: string, fetcher: (url: string) => Promise<OgData>) => void
  /** Seed the cache from a server-pushed og_data, skipping the fetch. */
  seed: (data: OgData) => void
}

// Per-URL debounce timers, kept outside the store's state since they
// are not something the UI ever needs to re-render on.
const debounceTimers = new Map<string, ReturnType<typeof setTimeout>>()
const DEBOUNCE_MS = 150

export const useUnfurlStore = create<UnfurlStore>((set, get) => ({
  cache: {},

  ensure: (url, fetcher) => {
    if (get().cache[url]) return
    set((state) => ({ cache: { ...state.cache, [url]: { status: 'loading' } } }))

    const existing = debounceTimers.get(url)
    if (existing) clearTimeout(existing)
    debounceTimers.set(
      url,
      setTimeout(() => {
        debounceTimers.delete(url)
        fetcher(url)
          .then((data) => {
            set((state) => ({
              cache: {
                ...state.cache,
                [url]: data.kind === 'error' ? { status: 'error' } : { status: 'done', data },
              },
            }))
          })
          .catch(() => {
            set((state) => ({ cache: { ...state.cache, [url]: { status: 'error' } } }))
          })
      }, DEBOUNCE_MS),
    )
  },

  seed: (data) => {
    if (get().cache[data.url]) return
    set((state) => ({ cache: { ...state.cache, [data.url]: { status: 'done', data } } }))
  },
}))

/**
 * Default fetcher: thin wrapper over the unfurl endpoint. There is no
 * shared ChatClient singleton reachable from here, so this reads the
 * saved session directly (same source ChatClient itself is seeded
 * from) to attach the Bearer token.
 */
export async function fetchUnfurl(url: string): Promise<OgData> {
  const session = getSavedSession<{ session_id: string }>()
  const headers: Record<string, string> = {}
  if (session?.session_id) headers.Authorization = `Bearer ${session.session_id}`

  const res = await fetch(`/api/chat/unfurl?url=${encodeURIComponent(url)}`, { headers })
  if (!res.ok) return { url, kind: 'error' }
  return res.json()
}
