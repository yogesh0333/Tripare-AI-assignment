# Tripare Dog Explorer

Offline-first React Native (Expo + TypeScript) breed explorer powered by Dog API v2.

## Quick start

```bash
nvm use
npm install
cp .env.example .env
npm run ios # or npm run android
npm test
```

Node 22.13 or later is required. If `nvm use` reports that the version is missing, run `nvm install` first.

The first successful sync follows the API's pagination metadata, caches the catalogue in AsyncStorage, and makes breed information available without a network connection. Images are cached when displayed, subject to eviction; images never viewed may require a connection. Pull to refresh or Sync refreshes the cache when connected.

## Architecture

```mermaid
flowchart LR
  API[Dog API v2] -->|pages + retry| Sync
  Sync --> Cache[AsyncStorage]
  Cache --> UI[Virtualized FlatList]
  NetInfo --> Sync
```

See `docs/` for architecture, decisions, and performance notes.

The app loads the persisted catalogue before syncing. Pages are fetched in bounded batches with exponential retries, and the previous cache remains available if any page fails. The catalogue and sync status use Context and a reducer. Detail refreshes are stored separately; system light and dark appearance is supported.

The 20 MiB image cache downloads thumbnails and gallery images as they are rendered and evicts older files when needed. In a breed's Gallery, select **Save this breed’s images offline** while online to download its available thumbnail and gallery variants into separate, persistent storage, capped at 512 MiB. A failed download reports an error; retrying continues with images already saved. Other breeds are not downloaded automatically, so their unseen or evicted images may still need a connection.

## Performance and verification

Run `npm run verify` for tests, typechecking, and lint. Android Release build `eca696ed-a972-4399-bbb3-47bce1ab3383` was exercised on a Samsung SM-S948B. A short scroll sample reported 3 janky frames in 807, but is not a sustained FPS measurement. Point memory samples ranged from about 184 to 264 MiB PSS, above the 150 MB target. Android first-display times were 124–194 ms; time to interactive has not been established. The Android Hermes bundle export measured 2.6 MB. See [the detailed report](docs/PERFORMANCE.md) for methodology and limitations.

## Screenshots

- [Android list](docs/screenshots/android-list.png)
- [iOS list, light appearance](docs/screenshots/ios-list-light.png)
- [Android dark appearance](docs/screenshots/android-list-dark.png)
- [Android filter](docs/screenshots/android-filter.png)
- [Android traits](docs/screenshots/android-traits.png)
- [Android gallery](docs/screenshots/android-gallery.png)
- [Android offline state](docs/screenshots/android-offline.png)

The Android screenshots were captured in Expo Go and include its developer overlay. Profiler and memory screenshots are still to be captured on a release build.
