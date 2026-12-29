import { useEffect, useRef, useState } from 'react'
import type { User } from './cloud'
import { cloudEnabled } from './config'
import { localStore, type Store } from './local'
import type { Data } from './types'

export type Cloud = typeof import('./cloud')

/** Picks the store: the signed-in account if there is one, otherwise this browser. */
export function useStore() {
  const [cloud, setCloud] = useState<Cloud | null>(null)
  const [user, setUser] = useState<User | null | undefined>(cloudEnabled ? undefined : null)
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const store = useRef<Store | null>(null)

  useEffect(() => {
    if (!cloudEnabled) return
    let stop = () => {}
    let gone = false
    import('./cloud')
      .then((c) => { if (!gone) { setCloud(c); stop = c.watchUser(setUser) } })
      .catch(() => { setUser(null); setError("Couldn't load accounts. Showing what's on this device.") })
    return () => { gone = true; stop() }
  }, [])

  const uid = user === undefined ? undefined : user?.uid ?? null
  useEffect(() => {
    if (uid === undefined) return
    const s = uid && cloud ? cloud.cloudStore(uid) : localStore()
    store.current = s
    setData(null)
    setError('')
    return s.subscribe(setData, setError)
  }, [uid, cloud])

  return { cloud, user: user ?? null, data, error, clearError: () => setError(''), store }
}
