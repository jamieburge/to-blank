import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, getAuth, GoogleAuthProvider, onAuthStateChanged,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, type User,
} from 'firebase/auth'
import {
  clearIndexedDbPersistence, collection, connectFirestoreEmulator, deleteDoc, doc, getDocsFromServer, initializeFirestore, onSnapshot,
  persistentLocalCache, persistentMultipleTabManager, setDoc, terminate, waitForPendingWrites, writeBatch, type DocumentReference,
} from 'firebase/firestore'
import { firebaseConfig } from './config'
import type { Store } from './local'
import type { Data, Item, List } from './types'

const emulated = import.meta.env.DEV && import.meta.env.VITE_EMULATOR === '1'
const app = initializeApp(emulated ? { apiKey: 'demo', projectId: 'demo-to-blank' } : firebaseConfig)
const auth = getAuth(app)
const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})
if (emulated) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

export type { User }

// Set when someone signs out, and cleared once this device's copy of their lists is gone.
// If the wipe is interrupted, or another tab has the data open, the next start finishes it.
const WIPE = 'to-blank-wipe'
async function wipe() {
  try {
    await clearIndexedDbPersistence(db)
    await caches?.delete('covers')
    localStorage.removeItem(WIPE)
  } catch { /* still flagged, so it is tried again next time */ }
}

export function watchUser(cb: (u: User | null) => void) {
  let stop = () => {}
  let stopped = false
  const start = () => {
    if (stopped) return
    stop = onAuthStateChanged(auth, async (u) => {
      if (u || !localStorage.getItem(WIPE)) return cb(u)
      await terminate(db)
      await wipe()
      location.reload()
    })
  }
  if (localStorage.getItem(WIPE)) wipe().then(start)
  else start()
  return () => { stopped = true; stop() }
}
export const google = () => signInWithPopup(auth, new GoogleAuthProvider())
export const signIn = (e: string, p: string) => signInWithEmailAndPassword(auth, e, p)
export const signUp = (e: string, p: string) => createUserWithEmailAndPassword(auth, e, p)
export const resetPassword = (e: string) => sendPasswordResetEmail(auth, e)
export async function leave() {
  // Signing out wipes this device, so make sure everything has reached the account first.
  const synced = await Promise.race([
    waitForPendingWrites(db).then(() => true),
    new Promise<boolean>((r) => setTimeout(r, 6000, false)),
  ])
  if (!synced) throw Object.assign(new Error(), { code: 'app/not-synced' })
  localStorage.setItem(WIPE, '1')
  await signOut(auth)
}

const col = (uid: string, name: 'lists' | 'items') => collection(db, 'users', uid, name)

/** Firestore batches hold at most 500 writes. */
async function inBatches<T>(rows: T[], add: (b: ReturnType<typeof writeBatch>, row: T) => void) {
  for (let i = 0; i < rows.length; i += 400) {
    const b = writeBatch(db)
    rows.slice(i, i + 400).forEach((r) => add(b, r))
    await b.commit()
  }
}

export async function importData(uid: string, d: Data) {
  const rows: { ref: DocumentReference; data: List | Item }[] = [
    ...d.lists.map((data) => ({ ref: doc(col(uid, 'lists'), data.id), data })),
    ...d.items.map((data) => ({ ref: doc(col(uid, 'items'), data.id), data })),
  ]
  await inBatches(rows, (b, r) => b.set(r.ref, r.data))
}

/** Deletes everything stored for the signed-in person, then the account itself. */
export async function deleteAccount() {
  const user = auth.currentUser
  if (!user) return
  // Firebase refuses to delete an account after an old sign-in. Check first, so data isn't wiped and the account left.
  const signedInAt = Date.parse(user.metadata.lastSignInTime ?? '')
  if (!(Date.now() - signedInAt < 4 * 60_000)) throw Object.assign(new Error(), { code: 'auth/requires-recent-login' })
  for (const name of ['items', 'lists'] as const) {
    const all = await getDocsFromServer(col(user.uid, name))
    await inBatches(all.docs, (b, d) => b.delete(d.ref))
  }
  localStorage.setItem(WIPE, '1')
  await deleteUser(user).catch((e) => { localStorage.removeItem(WIPE); throw e })
}

export function cloudStore(uid: string): Store {
  let fail = (_: string) => {}
  // Writes apply locally at once and sync when online, so nothing waits on them.
  const run = (p: Promise<unknown>) => { p.catch(() => fail("That change couldn't be saved to your account.")) }
  return {
    subscribe(onData, onError) {
      fail = onError
      let lists: List[] | null = null
      let items: Item[] | null = null
      const send = () => { if (lists && items) onData({ lists, items }) }
      const err = () => onError("Couldn't load your lists. Check your connection and reload.")
      const a = onSnapshot(col(uid, 'lists'), (s) => { lists = s.docs.map((d) => d.data() as List); send() }, err)
      const b = onSnapshot(col(uid, 'items'), (s) => { items = s.docs.map((d) => d.data() as Item); send() }, err)
      return () => { a(); b(); fail = () => {} }
    },
    saveItem: (i) => run(setDoc(doc(col(uid, 'items'), i.id), i)),
    deleteItem: (id) => run(deleteDoc(doc(col(uid, 'items'), id))),
    saveList: (l) => run(setDoc(doc(col(uid, 'lists'), l.id), l)),
    deleteList: (id, itemIds) => run((async () => {
      await inBatches(itemIds, (b, i) => b.delete(doc(col(uid, 'items'), i)))
      await deleteDoc(doc(col(uid, 'lists'), id))
    })()),
  }
}
