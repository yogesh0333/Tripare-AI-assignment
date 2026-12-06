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

The app loads a compact persisted list before syncing. Pages are fetched in bounded batches with exponential retries, and the previous cache remains available if any page fails. AsyncStorage keeps the full snapshot for offline details. A Context and reducer share catalogue and sync state across routes without a separate state library. System light and dark appearance is supported.

The 20 MiB image cache downloads previews as they are displayed. For full offline access, sync the catalogue and select **Save all breed photos offline**. The Gallery also offers a per-breed download. The offline store has a shared 512 MiB cap, and a retry continues with missing photos. Photo credits and source links remain in each gallery row.

## Performance and verification

Run `npm run verify` for tests, typechecking, and lint. The Samsung release presented 60 frames in every complete measured second with the display capped at 60 Hz. It used 262 MiB PSS after the test, above the 150 MB target. The production export contains 2,605,821 bytes of Android Hermes bytecode, 2,618,654 bytes of iOS Hermes bytecode, and 26,760 bytes of shared bundled assets. See [the performance report](docs/PERFORMANCE.md) for the build IDs, conditions, and other measurements.

## Screenshots

- [Android list](docs/screenshots/android-list.png)
- [Android dark appearance](docs/screenshots/android-list-dark.png)
- [Android filter](docs/screenshots/android-filter.png)
- [Android traits](docs/screenshots/android-traits.png)
- [Android gallery](docs/screenshots/android-gallery.png)
- [Android offline state](docs/screenshots/android-offline.png)

The gallery screenshot shows the Android release running offline. The other app screenshots were captured in Expo Go. Release profiling evidence is available in the [full-list trace screenshot](docs/profiling/android-full-list.jpg) and the [scroll memory screenshot](docs/profiling/android-scroll-memory.jpg).
