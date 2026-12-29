import { tmdbKey } from './config'
import type { Item, Source } from './types'

export interface Result { key: string; title: string; detail: string; image: string; load: () => Promise<Partial<Item>> }

export const canSearch = (s: Source) => s === 'series' || s === 'book' || (s === 'movie' && Boolean(tmdbKey))

async function get(url: string, signal?: AbortSignal) {
  const r = await fetch(url, { signal })
  if (!r.ok) throw new Error(`Search failed (${r.status})`)
  return r.json()
}
const plain = (html: string | null) => new DOMParser().parseFromString(html ?? '', 'text/html').body.textContent?.trim() ?? ''
const https = (u?: string) => (u ?? '').replace(/^http:/, 'https:')
const join = (...a: (string | undefined)[]) => a.filter(Boolean).join(' · ')

async function series(q: string, signal: AbortSignal): Promise<Result[]> {
  const rows: any[] = await get(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`, signal)
  return rows.map(({ show: s }) => {
    const year = s.premiered?.slice(0, 4) ?? ''
    const channel = s.webChannel?.name ?? s.network?.name ?? ''
    const image = https(s.image?.medium)
    return {
      key: String(s.id), title: s.name, detail: join(year, channel), image,
      load: async () => {
        // Specials and unannounced seasons have no episode count, so they are left out.
        const seasons: any[] = await get(`https://api.tvmaze.com/shows/${s.id}/seasons`).catch(() => [])
        return {
          title: s.name, creator: channel, year, image, description: plain(s.summary), genres: s.genres ?? [],
          progress: { seasons: seasons.map((x) => x.episodeOrder).filter(Boolean) },
        }
      },
    }
  })
}

async function movies(q: string, signal: AbortSignal): Promise<Result[]> {
  const base = 'https://api.themoviedb.org/3'
  const { results } = await get(`${base}/search/movie?api_key=${tmdbKey}&query=${encodeURIComponent(q)}`, signal)
  return results.slice(0, 12).map((m: any) => {
    const year = m.release_date?.slice(0, 4) ?? ''
    const image = m.poster_path ? `https://image.tmdb.org/t/p/w342${m.poster_path}` : ''
    return {
      key: String(m.id), title: m.title, detail: year, image,
      load: async () => {
        const d = await get(`${base}/movie/${m.id}?api_key=${tmdbKey}&append_to_response=credits`).catch(() => null)
        return {
          title: m.title, year, image, description: m.overview ?? '',
          creator: d?.credits?.crew?.find((c: any) => c.job === 'Director')?.name ?? '',
          genres: d?.genres?.map((g: any) => g.name) ?? [],
        }
      },
    }
  })
}

const BOOK_GENRES = ['Fantasy', 'Science fiction', 'Mystery', 'Thriller', 'Horror', 'Romance', 'Historical fiction', 'Biography', 'History', 'Poetry', 'Humor', 'Philosophy', 'Science', 'Psychology', 'Graphic novels']

async function books(q: string, signal: AbortSignal): Promise<Result[]> {
  const fields = 'key,title,author_name,cover_i,first_publish_year,number_of_pages_median,subject'
  const { docs } = await get(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=12&fields=${fields}`, signal)
  return docs.map((b: any) => {
    const year = String(b.first_publish_year ?? '')
    const creator = b.author_name?.[0] ?? ''
    const image = b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : ''
    return {
      key: b.key, title: b.title, detail: join(creator, year), image,
      load: async () => {
        const work = await get(`https://openlibrary.org${b.key}.json`).catch(() => null)
        const d = work?.description
        // Open Library subjects are messy, so only keep ones that are real genres.
        const subjects = new Set((b.subject ?? []).map((s: string) => s.toLowerCase()))
        return {
          title: b.title, creator, year, image,
          description: (typeof d === 'string' ? d : d?.value ?? '').split(/\n-{3,}|\(\[source/i)[0].trim(),
          genres: BOOK_GENRES.filter((g) => subjects.has(g.toLowerCase())),
          progress: b.number_of_pages_median ? { pages: b.number_of_pages_median } : {},
        }
      },
    }
  })
}

export function search(source: Source, q: string, signal: AbortSignal): Promise<Result[]> {
  if (source === 'series') return series(q, signal)
  if (source === 'movie') return movies(q, signal)
  if (source === 'book') return books(q, signal)
  return Promise.resolve([])
}
