# Decisions

- AsyncStorage is appropriate for a single small 283-record cache and avoids database migration overhead.
- A Context and reducer own catalogue data and sync status across routes. Ephemeral filter inputs remain screen-local.
- Page requests retry with exponential backoff. Cached data remains visible on errors.
- FlatList uses a small render window. The nested traits and image metadata, rather than the record count, drive row payload cost, so list rows render only summary content and one thumbnail.
- List thumbnails and viewed gallery images are downloaded on demand into an app-owned 20 MiB cache. Oldest modified files are evicted after a download; the OS may also remove cache files. Users can explicitly save a breed's available images in separate persistent storage (up to 512 MiB). Unseen or evicted images for other breeds may be unavailable offline.
