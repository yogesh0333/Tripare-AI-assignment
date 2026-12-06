# Decisions

- AsyncStorage is appropriate for a single small 283-record cache and avoids database migration overhead.
- A Context and reducer own catalogue data and sync status across routes. Ephemeral filter inputs remain screen-local.
- Page requests retry with exponential backoff. Cached data remains visible on errors.
- FlatList uses a small render window. The nested traits and image metadata, rather than the record count, drive row payload cost, so list rows render only summary content and one thumbnail.
- The startup index holds one preview URL and the fields needed for search, filtering, and list rendering. Full detail and gallery metadata stay on disk until requested. Fresh cached starts skip the first network refresh to reduce work while the list appears.
- Browsing uses a 20 MiB image cache. The app uses the thumbnail when available, with larger variants reserved as fallbacks. Users who want all images offline can save the full catalogue or one breed into a separate 512 MiB store. Downloads are explicit because even small previews can add up across the catalogue.
