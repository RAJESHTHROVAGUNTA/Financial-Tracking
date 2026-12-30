---
name: verify-app
description: Runs every FinTrack check (API tests, client tests, build and browser workflow). Use before committing or when asked whether the app works.
---

1. Run these at the same time, because they do not depend on each other:
   - `npm test --prefix server`
   - `npm test --prefix client`
   - `npm run build --prefix client`
2. When the build succeeds, run `npm run e2e`. It needs Chrome or Edge and refreshes `docs/screenshots`.
3. If the MongoDB download is slow, set `MONGOMS_SYSTEM_BINARY` to an installed `mongod`.
4. Report the result of each check. Include the output of any failure, and never describe a skipped check as passed.
