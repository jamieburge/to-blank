# To-Blank

Lists of things to watch, read, play, eat, or anything else. An installable web app for iOS, Android and desktop.

React + Vite, hosted on GitHub Pages. Firebase (free Spark plan) handles accounts and sync.
Series come from TVmaze, films from TMDB, books from Open Library.

## Run it

```
npm install
npm run dev
```

It works straight away, saving to the browser. The steps below turn on film search, accounts and hosting.

## 1. Film search (TMDB)

1. Make a free account at https://www.themoviedb.org and request an API key under Settings > API. It is free for non-commercial use.
2. Paste the **API Key** (not the Read Access Token) into `tmdbKey` in `src/config.ts`.

The key is visible to anyone who inspects the site. It only reads public film data, and you can replace it at any time.

## 2. Accounts and sync (Firebase)

1. At https://console.firebase.google.com create a project on the free Spark plan. No card is needed, and Analytics can stay off.
2. **Authentication > Sign-in method**: enable **Google** and **Email/Password**.
3. **Firestore Database**: create a database in **production mode**, in a region near you.
4. **Firestore Database > Rules**: replace what's there with the contents of `firestore.rules`, then Publish.
   Do not skip this. These rules are what keep each person's lists private.
5. **Project settings > Your apps > Web**: register an app and copy `apiKey`, `authDomain`, `projectId` and `appId` into `src/config.ts`.
   These are identifiers, not secrets, so they are fine in a public repo.

## 3. Hosting (GitHub Pages)

1. Push this folder to a GitHub repo with a `main` branch. On a free GitHub plan the repo has to be public.
2. In the repo: **Settings > Pages > Source: GitHub Actions**.
3. Each push to `main` now tests, builds and publishes to `https://<username>.github.io/<repo>/`.
4. In Firebase: **Authentication > Settings > Authorised domains**, add `<username>.github.io`.

To install it: on iPhone use Safari's Share > Add to Home Screen. On Android use Chrome's menu > Install app.

## Tests

```
npm test              # logic
npm run emulators     # local Firebase, needs Java. Leave running for the two below
npm run test:rules    # security rules
npm run dev:emulator  # the app with accounts, against local Firebase
```
