// Needs the emulators running: npm run emulators
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collectionGroup, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { BUILT_IN, newItem } from '../src/logic'

let env: RulesTestEnvironment
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-to-blank-rules',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  })
})
afterAll(() => env?.cleanup())

const item = { ...newItem('books', { title: 'Dune' }), id: 'one' }
const db = (uid?: string) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore() as any
const at = (d: any, id = 'one') => doc(d, 'users/ann/items', id)

it('lets the owner write, read and delete', async () => {
  await assertSucceeds(setDoc(at(db('ann')), item))
  expect((await assertSucceeds(getDoc(at(db('ann'))))).data().title).toBe('Dune')
  await assertSucceeds(setDoc(doc(db('ann'), 'users/ann/lists/x'), { ...BUILT_IN[0], id: 'x' }))
  await assertSucceeds(deleteDoc(at(db('ann'))))
})
it('keeps everyone else out', async () => {
  for (const d of [db('bob'), db()]) {
    await assertFails(getDoc(at(d)))
    await assertFails(setDoc(at(d), item))
    await assertFails(deleteDoc(at(d)))
    await assertFails(getDocs(collectionGroup(d, 'items')))
  }
})
it('rejects malformed data', async () => {
  await assertFails(setDoc(at(db('ann')), { ...item, extra: 1 }))
  await assertFails(setDoc(at(db('ann')), { ...item, priority: 9 }))
  await assertFails(setDoc(at(db('ann')), { ...item, title: 'x'.repeat(301) }))
  await assertFails(setDoc(at(db('ann'), 'two'), item))
  await assertFails(setDoc(doc(db('ann'), 'users/ann/other/x'), { a: 1 }))
})
