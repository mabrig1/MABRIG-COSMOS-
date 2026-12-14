# Design sources

Development-only sources for generated images. Nothing here is served.

- `build-index.py` writes `public/index.html`, the front door, inlining the Milky Way scene verbatim. Edit the script, not the generated page.
- `render-og.mjs` builds the five 1200x630 social preview cards (`public/og/*.png`) and `public/apple-touch-icon.png` from SVG. Its SVG output is kept in `design/og/` for review. The lab card's two growth curves are computed by `research/engine.js` at the page defaults (epsilon = 0.2, s = 2), so the picture traces to the tested code. The explore card embeds the site's own `observable-universe.svg` scene. No third-party imagery.
- `public/favicon.svg` is hand-written and is its own source.

Regenerate (requires Playwright with Chromium, and Pillow for palette compression):

    node design/render-og.mjs
    python3 -c "from PIL import Image
    for n in ['index','lab','observatory','explore','space']:
        p=f'public/og/{n}.png'; im=Image.open(p).convert('RGB')
        im.quantize(palette=im.quantize(256, method=Image.Quantize.FASTOCTREE), dither=Image.Dither.FLOYDSTEINBERG).save(p, optimize=True)"

Then run `node scripts/check.mjs`, which asserts every card is a 1200x630 PNG.
