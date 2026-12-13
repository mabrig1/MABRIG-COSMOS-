# Observatory v0.2
Production domain supplied by owner: https://cosmos.mabrigkorie.org. Static Cloudflare deployment unchanged. No npm install, credentials, server runtime or bindings.

## Vendored code
- Astronomy Engine: https://github.com/cosinekitty/astronomy/tree/865d3da7d8112bbc7911238052c6af4aaf877181 (browser bundle and MIT licence)
- jStat: https://github.com/jstat/jstat/tree/e3b9787b3b1a2541927be619ae223d135cea602a (browser bundle and MIT licence)
- DESI DR2 means and covariance: https://github.com/CobayaSampler/bao_data/tree/bb0c1c9009dc76d1391300e169e8df38fd1096db/desi_bao_dr2 (unchanged public source data; cite DESI https://arxiv.org/abs/2503.14738 and Cobaya mirror). Original lab is unchanged.

## Network interfaces
GWOSC v2 events, event versions and observing runs; NASA Images search and asset manifest; Crossref works search and DOI lookup; DataCite DOI search and exact DOI lookup; GitHub public PySR repository metadata. All are public read endpoints, invoked by user click only. 12-second timeout, in-memory 10-minute cache, bounded query and result display, safe text rendering, HTTPS-only result links and JSON export with provenance. Local DESI raw means and covariance remain available without upstream network. No proxy, no automatic polling, no secrets, no JPL embedding. NASA Exoplanet Archive, MAST, JPL, arXiv and NASA LAMBDA remain portal links only.
Provider docs: https://gwosc.org/api/ ; https://images.nasa.gov/ ; https://www.crossref.org/documentation/retrieve-metadata/rest-api/ ; https://support.datacite.org/docs/rest-api ; https://docs.github.com/en/rest/using-the-rest-api/using-cors-and-jsonp-to-make-cross-origin-requests .

## Validation
Run node scripts/check.mjs and node scripts/check-observatory.mjs from repository root. Network checks must be performed on the deployed preview with browser devtools. Public providers may return 429, CORS failures, schema changes or outages; no claim of live endpoint validation. Original lab remains independent. No new scientific discovery claimed. PySR, CLASS, CAMB, EinsteinPy, Astropy and Cobaya are links/roadmap, not installed native engines.
