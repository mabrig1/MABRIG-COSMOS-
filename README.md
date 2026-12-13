# MABRIG COSMOS — Cloudflare static-first starter

Production target: https://cosmos.mabrigkorie.org (owner supplied; live deployment not verified by this session). Scientific prototype v0.1. No npm dependencies, secrets, database, external runtime APIs or framework compilation required.

## Deploy with Cloudflare Pages
Workers & Pages > Create > Pages > Connect to Git. Select mabrig1/MABRIG-COSMOS- and main. Framework preset None; root repository root; build command blank (or exit 0 if required); output directory public. No environment variables. Verify pages.dev before adding cosmos.mabrigkorie.org under Custom domains. Ensure the .com zone, not .org.

## Alternative: Workers Static Assets
Use the supplied wrangler.jsonc. No script entrypoint, bindings or production route required. Run npx wrangler@4 deploy --dry-run then npx wrangler@4 deploy from repository root, with Cloudflare authentication and a compatible Wrangler release. For Workers Builds choose no custom build command and deploy command npx wrangler@4 deploy. Pin a tested exact Wrangler version before CI automation. Add the custom domain after verifying workers.dev. Do not connect the same hostname to both hosting options.

## Verification
Run node scripts/check.mjs using Node 22. Serve public with python -m http.server 8080 --directory public. Independent scientific check: cd research && python validate.py (NumPy, SciPy and Node required locally only). Never install scientific dependencies in the Cloudflare build. Review any regenerated validation report before copying to public. Verify /, /health.json, /validation.json, missing route, controls, fit and CSV export on preview. Roll back to a known good version on failure.

See docs/ARCHITECTURE.md and research/README.md. No live deployment or new scientific law claimed.

## Observatory v0.2
Open `/observatory.html`. See docs/OBSERVATORY.md for APIs, upstream commits and checks.

## Explore the Universe Engine v0.3
Open `/explore.html` for ten local animated SVG illustrations. Run `node scripts/check-explore.mjs`. Motion controls, optional automatic tour, and selectable expansion observer. Educational illustrations, not research-grade simulations. No build changes or external assets.

## Optional NASA secret — Workers v0.3.1
Existing Workers deploy command remains unchanged. A small module Worker now handles only /api and /api/*; all existing static assets stay in public/. No new packages. After successful deployment, Settings > Variables and Secrets > Add > Secret > NASA_API_KEY > Deploy. Do not put the value in GitHub, browser code, vars or chat. `/api/status` returns only configured/not configured; `/api/nasa/neo` retrieves today's UTC asteroid feed with an allowlisted upstream and sanitized response. Missing key returns 503 without affecting the rest of COSMOS. No arbitrary URL or query forwarding. Edge cache is per location and is not a global quota guarantee; set Cloudflare rate limiting if public traffic warrants it. Run `node scripts/check-worker.mjs`. This update is for Workers, not Pages Functions. Live deployment/API access still needs verification.

### v0.3.2 API link compatibility
Incidental client query parameters are ignored; credentials in URL parameters are rejected. NASA requests use only the configured secret and fixed UTC day. Cache identity remains independent of client query strings.

## Live Space Intelligence v0.4
Open /space.html. Existing authenticated NeoWs route unchanged except version. Eight new public endpoints under /api/space/: apod, epic, cme, flr, gst, sep, ips, hss. APOD uses NASA Science date-specific WordPress API with previous-day fallback on 404, not archived legacy API. DONKI direct CCMC seven UTC date window; EPIC latest available collection. No key sent to these public sources. Request-on-demand, independent errors, edge caching, bounded output, no upstream client-query forwarding. APOD external media limited to approved NASA hosts, source links for other media. Run node scripts/check-space.mjs; live NASA connectivity not guaranteed. No forecast or impact warning claims.
Sources: https://api.nasa.gov/ ; https://ccmc.gsfc.nasa.gov/tools/DONKI/ ; https://epic.gsfc.nasa.gov/about/api .
