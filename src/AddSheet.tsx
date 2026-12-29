import { useEffect, useState } from 'react'
import { newItem } from './logic'
import { canSearch, search, type Result } from './search'
import { Cover, DetailFields, Sheet, StatusFields, WhyFields, type Edit } from './ui'
import type { Item, List } from './types'

const NOUN = { series: 'series', movie: 'movie', book: 'book', none: '' }

export function AddSheet({ list, items, people, onAdd, onClose }: {
  list: List; items: Item[]; people: string[]; onAdd: (i: Item) => void; onClose: () => void
}) {
  const searchable = canSearch(list.source)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Result[] | null>(null)
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle')
  const [picking, setPicking] = useState('')
  const [draft, setDraft] = useState<Item | null>(searchable ? null : () => newItem(list.id))
  const [manual, setManual] = useState(!searchable)

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) { setResults(null); setState('idle'); return }
    const abort = new AbortController()
    setState('busy')
    const t = setTimeout(() => {
      search(list.source, q, abort.signal)
        .then((r) => { setResults(r); setState('idle') })
        .catch(() => { if (!abort.signal.aborted) { setResults(null); setState('error') } })
    }, 350)
    return () => { clearTimeout(t); abort.abort() }
  }, [query, list.source])

  const pick = async (r: Result) => {
    setPicking(r.key)
    const part = await r.load()
    setDraft(newItem(list.id, { ...part, description: (part.description ?? '').slice(0, 5000) }))
    setPicking('')
  }
  const typeIn = () => { setDraft(newItem(list.id, { title: query.trim() })); setManual(true) }
  const edit: Edit = (fn) => setDraft((d) => d && fn(d))
  const owned = (title: string) => items.some((i) => i.title.toLowerCase() === title.toLowerCase())
  const title = `Add to ${list.name}`

  if (draft) return (
    <Sheet title={title} tall onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (draft.title.trim()) onAdd({ ...draft, title: draft.title.trim(), addedAt: Date.now() }) }}>
        {manual ? (
          <>
            {list.source === 'movie' && !searchable && <p className="muted">Film search isn't set up yet, so type the details in.</p>}
            <DetailFields item={draft} list={list} edit={edit} />
          </>
        ) : (
          <div className="intro">
            <Cover item={draft} />
            <div>
              <h3>{draft.title}</h3>
              <p className="muted">{[draft.creator, draft.year].filter(Boolean).join(' · ')}</p>
              <button type="button" className="link" onClick={() => setDraft(null)}>Pick a different one</button>
            </div>
          </div>
        )}
        {draft.title && owned(draft.title) && <p className="notice">There's already something called this on the list.</p>}
        <WhyFields item={draft} edit={edit} people={people} />
        <StatusFields item={draft} list={list} edit={edit} />
        <button className="btn primary sticky" disabled={!draft.title.trim()}>Add to list</button>
      </form>
    </Sheet>
  )

  return (
    <Sheet title={title} tall onClose={onClose}>
      <input type="search" className="big-input" data-autofocus aria-label={`Search for a ${NOUN[list.source]}`} placeholder={`Search for a ${NOUN[list.source]}`}
        value={query} onChange={(e) => setQuery(e.target.value)} />
      <div aria-live="polite">
        {state === 'busy' && <p className="muted">Searching…</p>}
        {state === 'error' && <p className="notice">Search isn't responding. Try again, or type it in yourself.</p>}
        {state === 'idle' && results?.length === 0 && <p className="muted">Nothing found for “{query.trim()}”.</p>}
      </div>
      <ul className="results">
        {results?.map((r) => (
          <li key={r.key}>
            <button onClick={() => pick(r)} disabled={Boolean(picking)}>
              <Cover item={r} />
              <span><b>{r.title}</b><span className="muted">{picking === r.key ? 'Getting details…' : r.detail}</span>{owned(r.title) && <span className="tag">On your list</span>}</span>
            </button>
          </li>
        ))}
      </ul>
      <button className="btn" onClick={typeIn}>Type it in myself</button>
    </Sheet>
  )
}
