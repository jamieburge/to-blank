import { describe, expect, it } from 'vitest'
import { applyFilters, newItem, nextEpisode, NO_FILTERS, percentDone, safeImage, withStatus } from './logic'

describe('progress', () => {
  it('counts earlier seasons', () => {
    expect(percentDone({ season: 2, episode: 5, seasons: [10, 10] }, 'episodes')).toBe(75)
  })
  it('is unknown without totals', () => {
    expect(percentDone({ season: 2, episode: 5 }, 'episodes')).toBeNull()
    expect(percentDone({ page: 50 }, 'pages')).toBeNull()
  })
  it('never passes 100', () => {
    expect(percentDone({ page: 900, pages: 300 }, 'pages')).toBe(100)
    expect(percentDone({ season: 9, episode: 5, seasons: [10] }, 'episodes')).toBe(100)
  })
  it('rolls into the next season and stops at the end', () => {
    expect(nextEpisode({ season: 1, episode: 9, seasons: [9, 10] })).toMatchObject({ season: 2, episode: 1 })
    const end = { season: 2, episode: 10, seasons: [9, 10] }
    expect(nextEpisode(end)).toEqual(end)
    expect(nextEpisode({})).toMatchObject({ season: 1, episode: 1 })
  })
})

describe('status', () => {
  it('sets, keeps and clears the finish date', () => {
    const done = withStatus(newItem('books'), 'done', 100)
    expect(done.finishedAt).toBe(100)
    expect(withStatus(done, 'done', 200).finishedAt).toBe(100)
    expect(withStatus(done, 'doing').finishedAt).toBeNull()
  })
})

describe('filters', () => {
  const mk = (title: string, priority: 1 | 2 | 3, addedAt: number, extra = {}) => ({ ...newItem('x', { title, priority, ...extra }), addedAt })
  const items = [mk('B', 1, 3), mk('A', 3, 1, { recommendedBy: 'Sam', genres: ['Drama'] }), mk('C', 3, 2, { status: 'doing' })]
  const titles = (f: object) => applyFilters(items, { ...NO_FILTERS, ...f }).map((i) => i.title).join('')
  it('sorts', () => {
    expect(titles({})).toBe('CAB')
    expect(titles({ sort: 'newest' })).toBe('BCA')
    expect(titles({ sort: 'oldest' })).toBe('ACB')
    expect(titles({ sort: 'title' })).toBe('ABC')
  })
  it('keeps finished things last', () => {
    const done = mk('Z', 3, 9, { status: 'done' })
    expect(applyFilters([done, ...items], NO_FILTERS).at(-1)).toBe(done)
  })
  it('filters', () => {
    expect(titles({ priority: 3 })).toBe('CA')
    expect(titles({ status: 'doing' })).toBe('C')
    expect(titles({ genre: 'Drama' })).toBe('A')
    expect(titles({ text: 'sam' })).toBe('A')
    expect(titles({ recommendedBy: 'Sam' })).toBe('A')
  })
})

it('only accepts https images', () => {
  expect(safeImage(' https://a.b/c.jpg ')).toBe('https://a.b/c.jpg')
  expect(safeImage('javascript:alert(1)')).toBe('')
})
