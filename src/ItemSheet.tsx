import { useEffect, useRef, useState } from 'react'
import { Cover, DetailFields, Sheet, StatusFields, WhyFields, type Edit } from './ui'
import type { Item, List } from './types'

export function ItemSheet({ item, list, people, onSave, onDelete, onClose }: {
  item: Item; list: List; people: string[]; onSave: (i: Item) => void; onDelete: () => void; onClose: () => void
}) {
  const [draft, setDraft] = useState(item)
  const [sure, setSure] = useState(false)
  const pending = useRef<Item | null>(null)
  const save = useRef(onSave)
  save.current = onSave

  // Edits save themselves shortly after typing stops, and always when the sheet closes.
  const flush = useRef(() => {
    const p = pending.current
    pending.current = null
    if (p) save.current({ ...p, title: p.title.trim() || item.title })
  }).current
  const edit: Edit = (fn) => setDraft((d) => (pending.current = fn(d)))
  useEffect(() => {
    const t = setTimeout(flush, 700)
    return () => clearTimeout(t)
  }, [draft, flush])
  useEffect(() => {
    addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', flush)
    return () => { removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', flush); flush() }
  }, [flush])

  const facts = [draft.creator, draft.year, ...draft.genres.slice(0, 3)].filter(Boolean).join(' · ')
  return (
    <Sheet title={draft.title || item.title} onClose={onClose}>
      <div className="intro">
        <Cover item={draft} />
        <div>
          {facts && <p className="muted">{facts}</p>}
          <p className="muted">Added {new Date(draft.addedAt).toLocaleDateString()}</p>
          {draft.finishedAt && <p className="muted">Finished {new Date(draft.finishedAt).toLocaleDateString()}</p>}
        </div>
      </div>
      {draft.description && <details className="about"><summary>About</summary><p>{draft.description}</p></details>}
      <StatusFields item={draft} list={list} edit={edit} />
      <WhyFields item={draft} edit={edit} people={people} />
      <details className="about"><summary>Edit details</summary><DetailFields item={draft} list={list} edit={edit} /></details>
      <button className="btn danger" onClick={() => { if (sure) { pending.current = null; onDelete() } else setSure(true) }}>
        {sure ? 'Tap again to delete for good' : `Delete from ${list.name}`}
      </button>
    </Sheet>
  )
}
