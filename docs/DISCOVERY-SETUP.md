# Local discovery — 8 November 2026

## Current working configuration

Discovery now uses the user's NextGIS Overpass endpoint. Its key is stored only in ignored `.env.local`; do not copy the full endpoint into documentation or logs. The worker was restarted with this configuration.

Live verification passed: Firebase authentication → search API → local worker → NextGIS → Firestore results → results API. A 20-result Abilene, Texas restaurant search passed geographic assertions for every result. A separate search in the user's browser completed and displayed 20 restaurants, including Blue Sky, Bonzai and Cypress Street Station. The temporary smoke-test account and workspace were removed.

The adapter now applies country, region and city area filters directly to business elements. Overpass silently ignores area-within-area filters; the previous query could mix different cities named Abilene. The corrected query was verified with real coordinates and covered by a regression test.

The historical diagnostics below explain the prior outage and are superseded by this working NextGIS configuration. Existing failed jobs remain in history; submit a new search to use the repaired flow.

The ignored `.env.local` now selects `https://overpass.private.coffee/api/interpreter` and `LOCAL_WORKER=true`. The operator explicitly permits commercial projects in its [terms](https://overpass.private.coffee/), checked on 7 November 2026. Queries use POST with a BusinessFinder User-Agent. Before public deployment, add a public project contact to that header.

The shared provider budget remains 100 requests/day and 2,000/month, including retries. The worker processes jobs sequentially; the existing provider gate also enforces request spacing. Results retain OpenStreetMap attribution and ODbL metadata. This community service has no availability guarantee.

Run these in separate terminals from the project directory:

```text
npm run dev -- --hostname 127.0.0.1 --port 4322
npm run worker:local
```

Use a shell without `NODE_ENV=production`. Local processing is intentionally disabled in production. `npm start` requires the production Cloud Tasks configuration even if `LOCAL_WORKER=true`. No billing or paid queue service has been enabled.

The local worker requires the `jobs.status` collection-group ascending index in `firestore.indexes.json`; this was provisioned in the configured Firebase project. Both processes must remain running for searches to complete. Open http://localhost:4322/dashboard/search and submit a city/category search.

## Live validation

Follow-up: the reported Abilene restaurant search was queued after a provider failure, not completed with zero matches. Its state input was `taxes`. The search form now offers a US state dropdown, and the results panel distinguishes queued/running/failed searches from a successful empty result. TypeScript and lint passed. Small independent queries to Private.coffee and the official public instance both timed out from this machine; no alternate endpoint was activated.

Further diagnostics confirmed successful DNS/TCP/TLS to Private.coffee but no response bytes within 25 seconds, even for an empty query. NextGIS is the proposed replacement; its host is reachable, but an account-owned Overpass key is required. Sign in at https://my.nextgis.com, then use Software and services → Overpass API → Create API key, per https://docs.nextgis.com/docs_ngcom/source/services.html#overpass. Store the provided full interpreter URL only in `.env.local`, restart the worker, and verify a real Abilene/Texas restaurant search before declaring discovery operational. No replacement key is configured yet.

Provider timeout, connection, authentication and rate-limit errors now survive the job retry/refund flow as safe messages without credential URLs or response bodies. All 46 automated tests passed, including new provider-failure and credit-refund coverage. Automated tests do not prove live provider availability.

The index reached READY. A real authenticated search was accepted by the app and picked up by the worker, but provider requests timed out; successful results remain unverified. The isolated test account and workspace were removed. On 8 November the local worker was restarted and the User-Agent was updated to identify the Firebase project URL. Anonymous diagnostic requests received HTTP 429 requesting identification; identified requests still timed out. The alternative VK Maps endpoint returned HTTP 504 and was not configured as a fallback. No paid services were activated.
