# Submission status

The project contains the required source, `.env.example`, README, architecture, decisions, and performance notes. Run `nvm use && npm install && npm run verify` before submission.

The iOS 26.0 simulator ran the clean-install Maestro smoke flow on release `a3593738-59f3-436c-9f46-17fe741b9345`. Search, detail tabs, the gallery, per-breed photo saving, and back navigation passed. On the Android emulator, release `d1d48983-9742-466a-89d8-5615d2d954aa` passed manual checks for traits, the gallery, and saving a breed's photos. The saved gallery displayed after a process restart with no active network. The full catalogue download has not been verified to completion on this release.

The Samsung baseline ran the complete 283-breed list above 60 fps and accepted a cached-start interaction in 1.58 seconds. The profiling screenshots are linked in the README. The baseline exceeded the 150 MB memory limit, and a repeat on the compact-index release remains pending.

Images are loaded on demand by default. The catalogue offers an explicit full preview download, and the Gallery offers a per-breed download. Both share the 512 MiB persistent storage cap.

The assignment is pushed to the private repository `yogesh0333/Tripare-AI-assignment`. Confirm that the intended reviewer has access before submitting the link.
