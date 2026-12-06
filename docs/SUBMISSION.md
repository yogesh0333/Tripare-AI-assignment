# Submission status

The project contains the required source, `.env.example`, README, architecture, decisions, and performance notes. Run `nvm use && npm install && npm run verify` before submission.

Before submitting, capture release-build profiler and memory screenshots; validate the complete iOS and Android flows; and measure cached time to interactive, sustained scrolling FPS and peak memory on release builds. Existing Samsung measurements are documented in `PERFORMANCE.md` and exceed the stated memory target; they must not be represented as a pass. Filter, traits, gallery, offline, and dark screenshots were captured in Android Expo Go; a light list was also captured on the iOS simulator.

Images are loaded on demand by default. The Gallery offers an explicit per-breed offline download with a 512 MiB persistent storage cap; unseen or evicted images of other breeds may still need a network connection.

No Git remote is configured in this workspace. Choose a repository and visibility before publishing. Review the working tree and any environment files before committing or pushing.
