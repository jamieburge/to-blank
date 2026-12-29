import type { Data, Item, List } from './types'

/** Where data lives. The app is the same whether that is this browser or an account. */
export interface Store {
  subscribe(onData: (d: Data) => void, onError: (message: string) => void): () => void
  saveItem(i: Item): void
  deleteItem(id: string): void
  saveList(l: List): void
  deleteList(id: string, itemIds: string[]): void
}

const KEY = 'to-blank'
export function readLocal(): Data {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? '')
    return { lists: d.lists ?? [], items: d.items ?? [] }
  } catch { return { lists: [], items: [] } }
}
export const clearLocal = () => localStorage.removeItem(KEY)

const upsert = <T extends { id: string }>(all: T[], one: T) =>
  all.some((x) => x.id === one.id) ? all.map((x) => (x.id === one.id ? one : x)) : [...all, one]

export function localStore(): Store {
  let emit = (_: Data) => {}
  let fail = (_: string) => {}
  const change = (fn: (d: Data) => Data) => {
    const next = fn(readLocal())
    try { localStorage.setItem(KEY, JSON.stringify(next)); emit(next) }
    catch { fail("Couldn't save. This browser's storage is full or turned off.") }
  }
  return {
    subscribe(onData, onError) {
      emit = onData; fail = onError
      const other = (e: StorageEvent) => { if (e.key === KEY) onData(readLocal()) }
      addEventListener('storage', other)
      onData(readLocal())
      return () => { removeEventListener('storage', other); emit = () => {}; fail = () => {} }
    },
    saveItem: (i) => change((d) => ({ ...d, items: upsert(d.items, i) })),
    deleteItem: (id) => change((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) })),
    saveList: (l) => change((d) => ({ ...d, lists: upsert(d.lists, l) })),
    deleteList: (id) => change((d) => ({ lists: d.lists.filter((l) => l.id !== id), items: d.items.filter((i) => i.listId !== id) })),
  }
}
