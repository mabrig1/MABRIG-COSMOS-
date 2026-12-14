"""Builds public/index.html, the no-script front door, around the Milky Way
scene from public/universe-scenes/milky-way.svg (inlined verbatim so the page
makes no extra request). Run from the repository root: python3 design/build-index.py
scripts/check.mjs asserts the inlined scene still matches the scene file."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
scene = (ROOT / 'public/universe-scenes/milky-way.svg').read_text(encoding='utf-8').strip()
BASE = 'https://cosmos.mabrigkorie.org'
title = 'Where Are You in the Universe? | MABRIG COSMOS'
desc = 'See where Earth sits in the Milky Way, then travel to the cosmic horizon, work the numbers yourself, or test models against real DESI survey data.'
ogt = 'Where are you in the universe?'
ogd = 'See it, understand it, research it: animated scenes, plain-language calculators and an open cosmology lab on real data.'
assert 140 <= len(desc) <= 160, len(desc)
head = (f'<title>{title}</title><meta name="description" content="{desc}"><link rel="canonical" href="{BASE}/">'
        f'<meta property="og:type" content="website"><meta property="og:site_name" content="MABRIG COSMOS">'
        f'<meta property="og:title" content="{ogt}"><meta property="og:description" content="{ogd}">'
        f'<meta property="og:url" content="{BASE}/"><meta property="og:image" content="{BASE}/og/index.png">'
        f'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{ogt}">'
        f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{ogt}">'
        f'<meta name="twitter:description" content="{ogd}"><meta name="twitter:image" content="{BASE}/og/index.png">'
        f'<meta name="author" content="Mabrig Korie"><meta name="theme-color" content="#080e1b">'
        f'<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">'
        f'<link rel="alternate" type="application/rss+xml" title="MABRIG COSMOS: today in space" href="/api/space/feed.xml">')
css = """:root{color-scheme:dark;--bg:#080e1b;--panel:#111c2e;--line:#2b3953;--ink:#eef3ff;--muted:#a9b8cf;--cyan:#59d8f6;--gold:#ffc375}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 80% 0,#1f2449,transparent 45%),var(--bg);color:var(--ink);font:16px/1.6 system-ui,sans-serif}
a{color:var(--cyan)}.wrap{max-width:1120px;margin:auto;padding:20px 24px 32px}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.brand{font-weight:800;letter-spacing:.08em;text-decoration:none;color:var(--ink)}
.top nav{display:flex;gap:16px;flex-wrap:wrap}.top nav a{text-decoration:none}
h1{font-size:clamp(34px,6.2vw,68px);line-height:1.05;margin:28px 0 18px;max-width:14ch}
.scene{margin:0;border:1px solid var(--line);border-radius:18px;overflow:hidden;background:#030610}.scene svg{display:block;width:100%;height:auto}
.scene figcaption{padding:8px 14px;color:var(--muted);font-size:13px;border-top:1px solid var(--line)}
.scene .rotate-galaxy{transform-box:view-box;transform-origin:0 0;animation:spin 90s linear infinite}.scene .twinkle{animation:pulse 5s ease-in-out infinite alternate}
@keyframes spin{to{transform:rotate(360deg)}}@keyframes pulse{from{opacity:.55}to{opacity:1}}
@media(prefers-reduced-motion:reduce){.scene *{animation:none!important}}
.lede{font-size:clamp(17px,2.2vw,20px);max-width:62ch;margin:22px 0 26px;color:#d6deeb}
.doors{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.door{display:block;padding:20px;border:1px solid var(--line);border-radius:16px;background:var(--panel);text-decoration:none;color:var(--ink)}
.door:hover,.door:focus-visible{border-color:var(--cyan);outline:none}.door strong{display:block;font-size:19px;line-height:1.3;margin:6px 0}.door span{color:var(--muted)}
.k{display:block;font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--gold)}
.door .k{color:var(--gold)}.today{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:14px;padding:18px 20px;border:1px solid #3a5a74;border-radius:16px;background:#0e2233}
.today strong{display:block;font-size:18px}.today p{margin:0;color:var(--muted)}.today .go{font-weight:700;white-space:nowrap}
footer{margin-top:28px;color:var(--muted);font-size:14px}
@media(max-width:760px){.wrap{padding:14px}.doors{grid-template-columns:1fr}}"""
body = f"""<div class="wrap"><header class="top"><a class="brand" href="/">MABRIG COSMOS</a><nav aria-label="Main"><a href="/explore.html">See it</a><a href="/observatory.html">Understand it</a><a href="/lab.html">Research it</a><a href="/space.html">Today in space</a></nav></header>
<main><h1>Where are you in the universe?</h1>
<figure class="scene">{scene}<figcaption>The blue point marks the Sun's neighbourhood. Artist's schematic of the Milky Way, not a photograph.</figcaption></figure>
<p class="lede">Our Sun is one star in the Milky Way, about 26,000 light-years from its centre, and the Milky Way is one galaxy among many. Travel outward scene by scene, work through the numbers yourself, or test ideas about the universe against real survey data.</p>
<section class="doors" aria-label="Three ways in">
<a class="door" href="/explore.html"><span class="k">See it</span><strong>Journey from Earth to the cosmic horizon</strong><span>Ten animated scenes, each with the key number behind it.</span></a>
<a class="door" href="/observatory.html"><span class="k">Understand it</span><strong>Work the numbers yourself</strong><span>How big is a black hole? Where are the planets on your chosen date? Each answer explained in plain words.</span></a>
<a class="door" href="/lab.html"><span class="k">Research it</span><strong>Test two model universes on real data</strong><span>An open cosmology lab using 13 DESI DR2 measurements, with its methods and limits stated.</span></a>
</section>
<aside class="today" aria-label="Today in space"><div><span class="k">Updated daily</span><strong>What did the Sun do today?</strong><p>NASA solar flares, coronal mass ejections, near-Earth asteroids and the latest image of Earth from space.</p></div><div><a class="go" href="/space.html">Open today's space data →</a> · <a href="/api/space/feed.xml">RSS feed</a></div></aside></main>
<footer>Open educational and research tools. Illustrations are not telescope images, and no new physical law is claimed. · <a href="https://github.com/mabrig1/MABRIG-COSMOS-">Source code</a> (MIT) · Text and figures CC BY 4.0</footer></div>"""
html = f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">{head}<style>\n{css}\n</style></head><body>{body}</body></html>\n'
(ROOT / 'public/index.html').write_text(html, encoding='utf-8')
print('public/index.html', len(html.encode()), 'bytes')
