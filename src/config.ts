/**
 * Paste your own values here. See README.md for where to find them.
 *
 * Everything in this file ends up in the public website. That is expected for
 * Firebase web config: firestore.rules is what protects people's data.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyDmBZFPZrcYfGZTY2JMa1d6Mnd4-7dO7oE',
  authDomain: 'to-blank.firebaseapp.com',
  projectId: 'to-blank',
  appId: '1:98308378519:web:eb443e63def6984ffebed2',
}

/** Free TMDB "API Key" (v3), used to search for films. */
export const tmdbKey: string = '61c48014f700c868d4d80650a8e8e38b'

/** Accounts switch on once the values above are filled in (or when testing against the local emulator). */
export const cloudEnabled =
  Boolean(firebaseConfig.apiKey && firebaseConfig.projectId) || (import.meta.env.DEV && import.meta.env.VITE_EMULATOR === '1')
