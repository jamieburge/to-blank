import { useEffect, useRef, useState, type ReactNode } from 'react'
import { percentDone, PRIORITIES, progressLabel, safeImage, STATUSES, statusLabel, withStatus, nextEpisode } from './logic'
import type { Item, List, Progress } from './types'

const PATHS = {
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5',
  filter: 'M4 7h16M7 12h10M10 17h4',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4',
}
export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
)

export function Sheet({ title, tall, onClose, children }: { title: string; tall?: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
    // showModal focuses the first button, so move on to the field that matters, if there is one.
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  }, [])
  return (
    <dialog ref={ref} className={tall ? 'sheet tall' : 'sheet'} aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="sheet-body">
        <header className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export function Choice<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void
}) {
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div>
        {options.map((o) => (
          <button type="button" key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
      </div>
    </fieldset>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

export function Cover({ item }: { item: Pick<Item, 'title' | 'image'> }) {
  const src = safeImage(item.image)
  const [broken, setBroken] = useState('')
  return (
    <span className="cover">
      {src && broken !== src
        ? <img src={src} alt="" loading="lazy" onError={() => setBroken(src)} />
        : <span className="cover-blank" aria-hidden="true">{item.title || '____'}</span>}
    </span>
  )
}

export function Bar({ item, list }: { item: Item; list: List }) {
  if (list.progress === 'none') return null
  const pct = percentDone(item.progress, list.progress)
  const text = progressLabel(item.progress, list.progress)
  return (
    <span className="progress">
      {pct !== null && (
        <span className="bar" role="progressbar" aria-label={`${item.title} progress`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${pct}%` }} />
        </span>
      )}
      <span className="progress-text"><span>{text}</span>{pct !== null && list.progress !== 'percent' && <span>{pct}%</span>}</span>
    </span>
  )
}

function NumberField({ label, value, min = 0, max = 99999, onChange }: { label: string; value?: number; min?: number; max?: number; onChange: (n?: number) => void }) {
  // While typing, show exactly what was typed, so the box can be emptied. The saved value comes back on leaving it.
  const [text, setText] = useState<string | null>(null)
  return (
    <Field label={label}>
      <input type="number" inputMode="numeric" min={min} max={max} value={text ?? value ?? ''}
        onFocus={(e) => e.target.select()}
        onBlur={() => setText(null)}
        onChange={(e) => {
          const v = e.target.value
          setText(v)
          onChange(v === '' ? undefined : Math.min(max, Math.max(min, Math.floor(Number(v) || 0))))
        }} />
    </Field>
  )
}

export type Edit = (fn: (i: Item) => Item) => void

export function StatusFields({ item, list, edit }: { item: Item; list: List; edit: Edit }) {
  const p = item.progress
  const set = (progress: Partial<Progress>) => edit((i) => ({ ...i, progress: { ...i.progress, ...progress } }))
  const pct = percentDone(p, list.progress)
  return (
    <>
      <Choice label="Status" value={item.status} options={STATUSES.map((s) => ({ value: s, label: statusLabel(s, list) }))}
        onChange={(s) => edit((i) => withStatus(i, s))} />
      {item.status === 'doing' && list.progress !== 'none' && (
        <section className="panel">
          <h3>Where you're up to</h3>
          <Bar item={item} list={list} />
          {list.progress === 'episodes' && (
            <>
              <div className="row">
                <NumberField label="Season" min={1} max={200} value={p.season ?? 1} onChange={(season) => set({ season })} />
                <NumberField label="Last episode watched" value={p.episode ?? 0} onChange={(episode) => set({ episode })} />
              </div>
              <button type="button" className="btn" disabled={pct === 100} onClick={() => edit((i) => ({ ...i, progress: nextEpisode(i.progress) }))}>Watched the next one</button>
              <SeasonCounts seasons={p.seasons ?? []} onChange={(seasons) => set({ seasons })} />
            </>
          )}
          {list.progress === 'pages' && (
            <div className="row">
              <NumberField label="Page" value={p.page} onChange={(page) => set({ page })} />
              <NumberField label="Total pages" value={p.pages} onChange={(pages) => set({ pages })} />
            </div>
          )}
          {list.progress === 'percent' && (
            <input type="range" min={0} max={100} step={5} aria-label="Percent done" value={p.percent ?? 0} onChange={(e) => set({ percent: Number(e.target.value) })} />
          )}
          {pct === 100 && <button type="button" className="btn primary" onClick={() => edit((i) => withStatus(i, 'done'))}>Mark as finished</button>}
        </section>
      )}
    </>
  )
}

function SeasonCounts({ seasons, onChange }: { seasons: number[]; onChange: (s: number[]) => void }) {
  const [text, setText] = useState(seasons.join(', '))
  return (
    <Field label="Episodes in each season" hint="Separate seasons with commas. This sets the length of the progress bar.">
      <input value={text} placeholder="10, 8, 12" maxLength={400}
        onChange={(e) => { setText(e.target.value); onChange((e.target.value.match(/\d+/g) ?? []).map(Number).filter(Boolean).slice(0, 200)) }} />
    </Field>
  )
}

export function WhyFields({ item, edit, people }: { item: Item; edit: Edit; people: string[] }) {
  return (
    <section className="panel">
      <h3>Why it's on the list</h3>
      <Choice label="Priority" value={item.priority} options={PRIORITIES} onChange={(priority) => edit((i) => ({ ...i, priority }))} />
      <Field label="Recommended by">
        <input value={item.recommendedBy} list="people" maxLength={200} placeholder="A friend, a podcast…" onChange={(e) => edit((i) => ({ ...i, recommendedBy: e.target.value }))} />
      </Field>
      <datalist id="people">{people.map((p) => <option key={p} value={p} />)}</datalist>
      <Field label="Notes">
        <textarea rows={3} value={item.why} maxLength={5000} placeholder="What made you want to add it?" onChange={(e) => edit((i) => ({ ...i, why: e.target.value }))} />
      </Field>
    </section>
  )
}

const CREATOR = { series: 'Channel or service', movie: 'Director', book: 'Author', none: 'By, or where' }
export function DetailFields({ item, list, edit }: { item: Item; list: List; edit: Edit }) {
  const [genres, setGenres] = useState(item.genres.join(', '))
  const text = (key: 'title' | 'creator' | 'year' | 'image', max: number) => ({
    value: item[key], maxLength: max,
    onChange: (e: { target: { value: string } }) => edit((i) => ({ ...i, [key]: e.target.value })),
  })
  return (
    <>
      <Field label="Title"><input {...text('title', 300)} required /></Field>
      <div className="row">
        <Field label={CREATOR[list.source]}><input {...text('creator', 300)} /></Field>
        {list.source !== 'none' && <Field label="Year"><input {...text('year', 4)} inputMode="numeric" /></Field>}
      </div>
      <Field label={list.source === 'none' ? 'Tags' : 'Genres'} hint="Separate with commas">
        <input value={genres} maxLength={300} onChange={(e) => {
          setGenres(e.target.value)
          const list = [...new Set(e.target.value.split(',').map((g) => g.trim()).filter(Boolean))]
          edit((i) => ({ ...i, genres: list }))
        }} />
      </Field>
      <Field label="Picture link" hint={item.image && !safeImage(item.image) ? 'The link needs to start with https://' : undefined}>
        <input {...text('image', 2000)} type="url" placeholder="https://" />
      </Field>
    </>
  )
}
