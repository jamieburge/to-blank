import type { Item, List, Priority, Progress, ProgressKind, Status } from './types'

export const COLOURS = ['#6d5bd0', '#d9482b', '#14805e', '#1f6fc4', '#b3358a', '#a8660a']

export const BUILT_IN: List[] = [
  { id: 'series', name: 'Series', verb: 'watch', colour: COLOURS[0], source: 'series', progress: 'episodes', createdAt: 0 },
  { id: 'movies', name: 'Movies', verb: 'watch', colour: COLOURS[1], source: 'movie', progress: 'percent', createdAt: 0 },
  { id: 'books', name: 'Books', verb: 'read', colour: COLOURS[2], source: 'book', progress: 'pages', createdAt: 0 },
]

export const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 3, label: 'High' }, { value: 2, label: 'Medium' }, { value: 1, label: 'Low' },
]
export const priorityLabel = (p: Priority) => PRIORITIES.find((x) => x.value === p)!.label

export const STATUSES: Status[] = ['todo', 'doing', 'done', 'dropped']
export const statusLabel = (s: Status, list: List) =>
  ({ todo: `To ${list.verb}`, doing: 'In progress', done: 'Finished', dropped: 'Gave up' })[s]

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

/** How far through, 0-100, or null when the totals aren't known. */
export function percentDone(p: Progress, kind: ProgressKind): number | null {
  if (kind === 'percent') return clamp(p.percent ?? 0, 0, 100)
  if (kind === 'pages') return p.pages ? clamp(Math.round(((p.page ?? 0) / p.pages) * 100), 0, 100) : null
  if (kind === 'episodes') {
    const seasons = p.seasons ?? []
    const total = sum(seasons)
    if (!total) return null
    const s = (p.season ?? 1) - 1
    const seen = sum(seasons.slice(0, s)) + Math.min(p.episode ?? 0, seasons[s] ?? 0)
    return clamp(Math.round((seen / total) * 100), 0, 100)
  }
  return null
}

export function progressLabel(p: Progress, kind: ProgressKind): string {
  if (kind === 'episodes') return `S${p.season ?? 1} E${p.episode ?? 0}`
  if (kind === 'pages') return p.pages ? `Page ${p.page ?? 0} of ${p.pages}` : `Page ${p.page ?? 0}`
  if (kind === 'percent') return `${p.percent ?? 0}%`
  return ''
}

/** Move one episode on, rolling into the next season when one ends. */
export function nextEpisode(p: Progress): Progress {
  const season = p.season ?? 1
  const episode = p.episode ?? 0
  const inSeason = p.seasons?.[season - 1]
  if (inSeason && episode >= inSeason)
    return p.seasons![season] ? { ...p, season: season + 1, episode: 1 } : p
  return { ...p, season, episode: episode + 1 }
}

/** Set a status and keep the finish date in step with it. */
export function withStatus(item: Item, status: Status, now = Date.now()): Item {
  return { ...item, status, finishedAt: status === 'done' ? item.finishedAt ?? now : null }
}

export const isSettled = (i: Item) => i.status === 'done' || i.status === 'dropped'

export type Sort = 'priority' | 'newest' | 'oldest' | 'title' | 'year'
export const SORTS: { value: Sort; label: string }[] = [
  { value: 'priority', label: 'Priority' },
  { value: 'newest', label: 'Newest added' },
  { value: 'oldest', label: 'Oldest added' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'year', label: 'Release year' },
]

export interface Filters {
  text: string
  status: Status | 'all'
  priority: Priority | 0
  genre: string
  recommendedBy: string
  sort: Sort
}
export const NO_FILTERS: Filters = { text: '', status: 'all', priority: 0, genre: '', recommendedBy: '', sort: 'priority' }

export function applyFilters(items: Item[], f: Filters): Item[] {
  const q = f.text.trim().toLowerCase()
  const byNewest = (a: Item, b: Item) => b.addedAt - a.addedAt
  const order: Record<Sort, (a: Item, b: Item) => number> = {
    priority: (a, b) => b.priority - a.priority || byNewest(a, b),
    newest: byNewest,
    oldest: (a, b) => a.addedAt - b.addedAt,
    title: (a, b) => a.title.localeCompare(b.title),
    year: (a, b) => (Number(b.year) || 0) - (Number(a.year) || 0) || a.title.localeCompare(b.title),
  }
  return items
    .filter((i) =>
      (f.status === 'all' || i.status === f.status) &&
      (!f.priority || i.priority === f.priority) &&
      (!f.genre || i.genres.includes(f.genre)) &&
      (!f.recommendedBy || i.recommendedBy.trim() === f.recommendedBy) &&
      (!q || [i.title, i.creator, i.why, i.recommendedBy].some((t) => t.toLowerCase().includes(q))))
    // Finished and given-up things always sit below what's still to come.
    .sort((a, b) => Number(isSettled(a)) - Number(isSettled(b)) || order[f.sort](a, b))
}

export function newItem(listId: string, part: Partial<Item> = {}): Item {
  return {
    title: '', creator: '', year: '', image: '', description: '', genres: [],
    status: 'todo', priority: 2, why: '', recommendedBy: '', progress: {}, finishedAt: null,
    ...part, id: crypto.randomUUID(), listId, addedAt: Date.now(),
  }
}

/** Only allow web images, so a pasted link can't be anything else. */
export const safeImage = (url: string) => (/^https:\/\//i.test(url.trim()) ? url.trim() : '')
