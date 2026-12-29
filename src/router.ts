import { useSyncExternalStore } from 'react'

// Hash routes: they work on GitHub Pages, and make the phone's back button close sheets.
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())
addEventListener('popstate', notify)

export const useRoute = () =>
  useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => location.hash)
    .replace(/^#\/?/, '').split('/').map(decodeURIComponent)

export function go(path: string, replace = false) {
  const url = `#/${path}`
  if (replace) history.replaceState(history.state, '', url)
  else history.pushState({ inner: true }, '', url)
  notify()
}

/** Close a sheet: step back if we opened it, otherwise go to what's behind it. */
export function close(fallback: string) {
  if (history.state?.inner) history.back()
  else go(fallback, true)
}
