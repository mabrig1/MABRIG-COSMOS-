# Architecture decisions

- Publish only public/. Keep repository source, notebooks, secrets and scientific binaries outside public assets. No framework build or runtime dependencies.
- Keep browser mathematics independent of server services; move expensive sweeps into browser Web Workers with bounded workloads.
- Separate optional API Worker, with script entrypoint, from static hosting. Exact-origin CORS, schema validation, authentication for writes, rate limits, fixed upstream allowlist, timeouts, bounded retries and spend caps. Missing secrets disable only the affected endpoint. Never expose credentials in browser.
- D1 for metadata and job states; R2 for datasets and result artifacts with provenance and hashes; KV optional cache. None required for v0.1.
- Run native CLASS/CAMB, Julia/PySR and SciPy outside Cloudflare HTTP runtime in pinned research environments. Start with manual result imports from local runs or Kaggle/Colab; do not assume free notebook runtimes are always available.
- AI candidates must pass symbolic grammar, dimensional and physical constraints, independent solver validation and blinded observational tests. Never execute raw AI-generated code.
- Integrate DESI, Pantheon+, growth RSD, Planck, GWOSC and literature APIs incrementally with provenance and offline fallback. Only DESI BAO is included now.
- Validate static preview, response headers, browser smoke tests and 404 before attaching production hostname. Keep a known-good release for rollback.
