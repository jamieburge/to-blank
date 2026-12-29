import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { AddSheet } from './AddSheet'
import { ItemSheet } from './ItemSheet'
import { ListSheet } from './ListSheet'
import { clearLocal, readLocal } from './local'
import { applyFilters, BUILT_IN, isSettled, NO_FILTERS, PRIORITIES, priorityLabel, SORTS, STATUSES, statusLabel, type Filters } from './logic'
import { usePrefs } from './prefs'
import { close, go, useRoute } from './router'
import { SettingsSheet } from './SettingsSheet'
import type { Item, List } from './types'
import { Bar, Choice, Cover, Field, Icon } from './ui'
import { useStore } from './useStore'

const unique = (all: string[]) => [...new Set(all.map((s) => s.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b))

export function App() {
  const [prefs, setPrefs] = usePrefs()
  const { cloud, user, data, error, clearError, store } = useStore()
  const [route, sub, id] = useRoute()
  const [filters, setFilters] = useState<Filters>({ ...NO_FILTERS, sort: prefs.sort })
  const [showFilters, setShowFilters] = useState(false)
  const [guest, setGuest] = useState(readLocal)
  const [moving, setMoving] = useState<'' | 'busy' | 'error'>('')

  const lists = useMemo(() => [...BUILT_IN, ...(data?.lists ?? []).toSorted((a, b) => a.createdAt - b.createdAt)], [data])
  const all = data?.items ?? []
  // Settings and the list editor open over whichever list was showing last.
  const wanted = route === 'l' ? sub : prefs.lastList
  const list = lists.find((l) => l.id === wanted) ?? lists[0]
  const home = `l/${encodeURIComponent(list.id)}`

  useEffect(() => { if (data && list.id !== prefs.lastList) setPrefs({ lastList: list.id }) })
  useEffect(() => { setFilters((f) => ({ ...NO_FILTERS, sort: f.sort })) }, [list.id])
  useEffect(() => { setGuest(readLocal()); setMoving('') }, [user?.uid])

  const items = useMemo(() => all.filter((i) => i.listId === list.id), [all, list.id])
  const shown = useMemo(() => applyFilters(items, filters), [items, filters])
  const genres = useMemo(() => unique(items.flatMap((i) => i.genres)), [items])
  const people = useMemo(() => unique(all.map((i) => i.recommendedBy)), [all])
  const set = (p: Partial<Filters>) => { setFilters((f) => ({ ...f, ...p })); if (p.sort) setPrefs({ sort: p.sort }) }
  const extra = [filters.priority, filters.genre, filters.recommendedBy].filter(Boolean).length

  const back = () => close(home)
  const open = route === 'l' && sub === list.id && id ? id : ''
  const current = open && open !== 'add' ? items.find((i) => i.id === open) : undefined
  const editing = route === 'edit-list' ? data?.lists.find((l) => l.id === sub) : undefined
  const listCount = editing ? all.filter((i) => i.listId === editing.id).length : 0

  const move = async () => {
    setMoving('busy')
    try { await cloud!.importData(user!.uid, guest); clearLocal(); setGuest(readLocal()); setMoving('') }
    catch { setMoving('error') }
  }

  return (
    <div className="app" style={{ '--accent': list.colour } as CSSProperties}>
      <header className="top">
        <h1>To <span className="blank">{list.verb}</span></h1>
        <button className="icon-btn" aria-label="Settings" onClick={() => go('settings')}><Icon name="gear" /></button>
      </header>

      <nav className="tabs" aria-label="Lists">
        {lists.map((l) => (
          <button key={l.id} aria-current={l.id === list.id ? 'page' : undefined} style={{ '--accent': l.colour } as CSSProperties}
            onClick={() => go(`l/${encodeURIComponent(l.id)}`, true)}>{l.name}</button>
        ))}
        <button className="new" onClick={() => go('new-list')}><Icon name="plus" /> New list</button>
      </nav>

      {error && <p className="banner" role="alert">{error} <button className="link" onClick={clearError}>Dismiss</button></p>}
      {user && guest.items.length + guest.lists.length > 0 && (
        <p className="banner">
          {moving === 'error' ? "That didn't work, and nothing was removed from this device. " : 'You made lists on this device before signing in. '}
          <button className="link" disabled={moving === 'busy'} onClick={move}>{moving === 'busy' ? 'Moving…' : 'Move them to my account'}</button>
        </p>
      )}

      <main>
        {items.length > 0 && (
          <div className="tools">
            <label className="search"><Icon name="search" /><input type="search" aria-label={`Search ${list.name}`} placeholder={`Search ${list.name.toLowerCase()}`} value={filters.text} onChange={(e) => set({ text: e.target.value })} /></label>
            <button className="btn" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}><Icon name="filter" /> Filter{extra > 0 && ` (${extra})`}</button>
            <div className="chips" role="group" aria-label="Status">
              {(['all', ...STATUSES] as const).map((s) => (
                <button key={s} aria-pressed={filters.status === s} onClick={() => set({ status: s })}>
                  {s === 'all' ? 'All' : statusLabel(s, list)} <span>{s === 'all' ? items.length : items.filter((i) => i.status === s).length}</span>
                </button>
              ))}
            </div>
            {showFilters && (
              <div className="panel filters">
                <Field label="Sort by"><select value={filters.sort} onChange={(e) => set({ sort: e.target.value as Filters['sort'] })}>{SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></Field>
                {genres.length > 0 && <Field label={list.source === 'none' ? 'Tag' : 'Genre'}><select value={filters.genre} onChange={(e) => set({ genre: e.target.value })}><option value="">Any</option>{genres.map((g) => <option key={g}>{g}</option>)}</select></Field>}
                {people.length > 0 && <Field label="Recommended by"><select value={filters.recommendedBy} onChange={(e) => set({ recommendedBy: e.target.value })}><option value="">Anyone</option>{people.map((g) => <option key={g}>{g}</option>)}</select></Field>}
                <Choice label="Priority" value={filters.priority} options={[{ value: 0, label: 'Any' }, ...PRIORITIES]} onChange={(priority) => set({ priority })} />
              </div>
            )}
          </div>
        )}

        {!data ? <p className="empty muted" role="status">{error ? '' : 'Loading your lists…'}</p>
          : items.length === 0 ? (
            <div className="empty">
              <h2>Nothing to {list.verb} yet</h2>
              <p className="muted">Add the first thing you've been meaning to {list.verb}.</p>
              <button className="btn primary" onClick={() => go(`${home}/add`)}>Add to {list.name}</button>
            </div>
          ) : shown.length === 0 ? (
            <div className="empty">
              <p>Nothing matches those filters.</p>
              <button className="btn" onClick={() => set({ ...NO_FILTERS, sort: filters.sort })}>Clear filters</button>
            </div>
          ) : (
            <ul className={prefs.layout}>
              {shown.map((i) => <li key={i.id}><Tile item={i} list={list} onOpen={() => go(`${home}/${i.id}`)} /></li>)}
            </ul>
          )}
        {data?.lists.some((l) => l.id === list.id) && <button className="link edit-list" onClick={() => go(`edit-list/${encodeURIComponent(list.id)}`)}>Edit this list</button>}
      </main>

      {items.length > 0 && <button className="add" onClick={() => go(`${home}/add`)}><Icon name="plus" /> Add</button>}

      {data && open === 'add' && <AddSheet key={list.id} list={list} items={items} people={people} onClose={back} onAdd={(i) => { store.current?.saveItem(i); back() }} />}
      {current && <ItemSheet key={current.id} item={current} list={list} people={people} onClose={back}
        onSave={(i) => store.current?.saveItem(i)} onDelete={() => { store.current?.deleteItem(current.id); back() }} />}
      {data && route === 'settings' && <SettingsSheet prefs={prefs} setPrefs={setPrefs} data={data} cloud={cloud} user={user} onClose={back} />}
      {data && route === 'new-list' && <ListSheet count={0} onClose={back} onDelete={back} onSave={(l) => { store.current?.saveList(l); go(`l/${l.id}`, true) }} />}
      {editing && <ListSheet key={editing.id} list={editing} count={listCount} onClose={back} onSave={(l) => { store.current?.saveList(l); back() }}
        onDelete={() => { store.current?.deleteList(editing.id, all.filter((i) => i.listId === editing.id).map((i) => i.id)); go('l/series', true) }} />}
    </div>
  )
}

function Tile({ item, list, onOpen }: { item: Item; list: List; onOpen: () => void }) {
  return (
    <button className={`tile${isSettled(item) ? ' settled' : ''}`} onClick={onOpen}>
      <Cover item={item} />
      <span className="tile-text">
        <b>{item.title}</b>
        <span className="muted">{[item.creator, item.year].filter(Boolean).join(' · ')}</span>
        {item.status === 'doing' && <Bar item={item} list={list} />}
        {isSettled(item) ? <span className="tag">{statusLabel(item.status, list)}</span>
          : <span className={`tag p${item.priority}`}>{priorityLabel(item.priority)} priority</span>}
      </span>
    </button>
  )
}
