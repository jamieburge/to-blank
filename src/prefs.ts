import { useEffect, useState } from 'react'
import type { Sort } from './logic'

export interface Prefs { layout: 'grid' | 'list'; theme: 'system' | 'light' | 'dark'; sort: Sort; lastList: string }
const DEFAULTS: Prefs = { layout: 'grid', theme: 'system', sort: 'priority', lastList: 'series' }
const KEY = 'to-blank-prefs'

export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(() => {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return DEFAULTS }
  })
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* preferences just won't be remembered */ }
    const root = document.documentElement
    if (prefs.theme === 'system') delete root.dataset.theme
    else root.dataset.theme = prefs.theme
    const paint = () => document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.body).backgroundColor)
    paint()
    const dark = matchMedia('(prefers-color-scheme: dark)')
    dark.addEventListener('change', paint)
    return () => dark.removeEventListener('change', paint)
  }, [prefs])
  return [prefs, (p: Partial<Prefs>) => setPrefs((old) => ({ ...old, ...p }))] as const
}
