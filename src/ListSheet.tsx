import { useState } from 'react'
import { COLOURS } from './logic'
import { Choice, Field, Sheet } from './ui'
import type { List, ProgressKind } from './types'

const IDEAS = [['play', 'Games'], ['eat', 'Food'], ['visit', 'Places'], ['listen to', 'Albums'], ['cook', 'Recipes']]

export function ListSheet({ list, count, onSave, onDelete, onClose }: {
  list?: List; count: number; onSave: (l: List) => void; onDelete: () => void; onClose: () => void
}) {
  const [draft, setDraft] = useState<List>(() => list ?? {
    id: crypto.randomUUID(), name: '', verb: '', colour: COLOURS[3], source: 'none', progress: 'none', createdAt: Date.now(),
  })
  const [sure, setSure] = useState(false)
  const set = (p: Partial<List>) => setDraft((d) => ({ ...d, ...p }))
  const ready = draft.verb.trim() && draft.name.trim()
  return (
    <Sheet title={list ? 'Edit list' : 'New list'} onClose={onClose}>
      <form style={{ '--accent': draft.colour } as React.CSSProperties}
        onSubmit={(e) => { e.preventDefault(); if (ready) onSave({ ...draft, verb: draft.verb.trim(), name: draft.name.trim() }) }}>
        <label className="fill-in">To <input value={draft.verb} maxLength={20} data-autofocus aria-label="Fill in the blank: to what?" autoCapitalize="none"
          onChange={(e) => set({ verb: e.target.value })} /></label>
        {!list && (
          <div className="ideas">
            {IDEAS.map(([verb, name]) => <button type="button" key={verb} onClick={() => set({ verb, name, progress: verb === 'play' ? 'percent' : 'none' })}>{verb}</button>)}
          </div>
        )}
        <Field label="List name"><input value={draft.name} maxLength={40} placeholder="Games" onChange={(e) => set({ name: e.target.value })} /></Field>
        <Choice<ProgressKind> label="Track progress" value={draft.progress} onChange={(progress) => set({ progress })}
          options={[{ value: 'none', label: 'No' }, { value: 'percent', label: 'Percent' }, { value: 'pages', label: 'Pages' }, { value: 'episodes', label: 'Episodes' }]} />
        <fieldset className="choice">
          <legend>Colour</legend>
          <div className="swatches">
            {COLOURS.map((c, i) => <button type="button" key={c} style={{ background: c }} aria-label={`Colour ${i + 1}`} aria-pressed={c === draft.colour} onClick={() => set({ colour: c })} />)}
          </div>
        </fieldset>
        <button className="btn primary" disabled={!ready}>{list ? 'Save list' : 'Create list'}</button>
      </form>
      {list && (
        <button className="btn danger" onClick={() => (sure ? onDelete() : setSure(true))}>
          {sure ? `Tap again to delete ${count === 1 ? 'it and 1 item' : `it and ${count} items`}` : 'Delete list'}
        </button>
      )}
    </Sheet>
  )
}
