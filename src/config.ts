/**
 * Paste your own values here. See README.md for where to find them.
 *
 * Everything in this file ends up in the public website. That is expected for
 * Firebase web config: firestore.rules is what protects people's data.
 */
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: '',
}

/** Free TMDB "API Key" (v3), used to search for films. */
export const tmdbKey: string = ''

/** Accounts switch on once the values above are filled in (or when testing against the local emulator). */
export const cloudEnabled =
  Boolean(firebaseConfig.apiKey && firebaseConfig.projectId) || (import.meta.env.DEV && import.meta.env.VITE_EMULATOR === '1')
