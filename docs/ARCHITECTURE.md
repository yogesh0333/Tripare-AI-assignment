# Architecture

The list reads a compact index from AsyncStorage before checking the network. Its entries hold the summary, search and filter fields, and one thumbnail reference per breed. The full versioned snapshot retains breeds and groups by ID and supplies offline detail, traits, and gallery metadata. Detail refreshes are stored separately by ID. Existing installations build the index from their saved snapshot on first launch after upgrading.

```mermaid
flowchart LR
    API[Dog API pages and groups] --> Sync[Catalogue sync]
    NetInfo --> Sync
    Sync --> Snapshot[Full snapshot]
    Sync --> Index[Compact list index]
    Index --> State[Context and reducer]
    State --> List[Breed list]
    Snapshot --> Detail[Details and gallery]
    Snapshot --> Download[Save all photos]
    Detail --> Download
    Download --> Photos[Persistent previews]
    Photos --> List
    Photos --> Detail
```

The client fetches up to three pages concurrently and publishes a snapshot after all pages succeed. NetInfo starts a sync on reconnect. A cached snapshot from the past hour skips the initial startup refresh, and manual sync remains available. Sync failures keep the last complete snapshot visible.

Browsing uses a 20 MiB cache that evicts old files. Users can save all previews from the catalogue or save one breed from its gallery. Both actions share a 512 MiB persistent budget, reuse files from the browsing cache, and retry only the previews still missing. Expo Router generates typed routes and the catalogue, detail, and gallery each have an error boundary.
