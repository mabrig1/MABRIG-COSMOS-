// Regenerates the social preview cards (public/og/*.png, 1200x630) and
// public/apple-touch-icon.png (180x180) from SVG sources written to design/og/.
// Development tool only: needs Playwright with Chromium. Not part of the
// served site and not run by CI. Usage: node design/render-og.mjs
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const engine = require('../research/engine.js');
const {chromium} = require('playwright');

const W = 1200, H = 630;
const BG = '#080e1b', CYAN = '#59d8f6', GOLD = '#ffc375', INK = '#eef3ff', MUTED = '#9babc4';
const FONT = "Inter, 'DejaVu Sans', system-ui, sans-serif";

function stars(n, seed, box = [0, 0, W, H]) {
  let s = seed, out = '';
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const x = box[0] + rnd() * box[2], y = box[1] + rnd() * box[3], r = rnd() * 1.4 + .3;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(.25 + rnd() * .6).toFixed(2)}"/>`;
  }
  return out;
}

function frame(inner, {tag, title, sub}) {
  const titleLines = title.map((t, i) => `<text x="72" y="${232 + i * 74}" font-size="64" font-weight="800" fill="${INK}">${t}</text>`).join('');
  const subY = 232 + title.length * 74 + 4;
  const subLines = sub.map((t, i) => `<text x="72" y="${subY + i * 36}" font-size="26" fill="${MUTED}">${t}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${FONT}">
<defs><radialGradient id="glow" cx=".85" cy="0" r=".9"><stop stop-color="#1f2449"/><stop offset="1" stop-color="${BG}"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#glow)"/>${stars(90, 7)}
${inner}
<text x="72" y="120" font-size="22" font-weight="600" letter-spacing="5" fill="${CYAN}">${tag}</text>
${titleLines}${subLines}
<text x="72" y="566" font-size="24" font-weight="700" fill="${INK}">MABRIG COSMOS</text>
<text x="290" y="566" font-size="22" fill="${MUTED}">cosmos.mabrigkorie.org</text>
</svg>`;
}

// 0. Front door: the site's own Milky Way scene.
function home() {
  const scene = read('public/universe-scenes/milky-way.svg').replace(/^<svg /, '<svg x="604" y="135" width="560" height="315" ');
  const inner = `<rect x="600" y="131" width="568" height="323" rx="16" fill="none" stroke="#2b3953" stroke-width="2"/>${scene}`;
  return frame(inner, {tag: 'SEE IT · UNDERSTAND IT · RESEARCH IT', title: ['Where are you', 'in the universe?'], sub: ['Animated scenes, plain-language tools', 'and an open lab on real data.']});
}

// 1. Lab: growth curves computed by research/engine.js at the page defaults.
function lab() {
  const r = engine.experiment({h0: 67.4, om: .315, w: -1, rd: 147.1}, .2, 2, .025).grid;
  const x0 = 700, x1 = 1140, y0 = 470, y1 = 170, lo = .26, hi = .52;
  const X = z => x0 + (z / 2.5) * (x1 - x0), Y = v => y0 - (v - lo) / (hi - lo) * (y0 - y1);
  const path = k => r.map((q, i) => `${i ? 'L' : 'M'}${X(q.z).toFixed(1)} ${Y(q[k]).toFixed(1)}`).join(' ');
  const inner = `<rect x="676" y="130" width="488" height="390" rx="18" fill="#111c2e" stroke="#2b3953"/>
<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="#34415d"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="#34415d"/>
<path d="${path('base')}" fill="none" stroke="${CYAN}" stroke-width="5"/>
<path d="${path('alt')}" fill="none" stroke="${GOLD}" stroke-width="5" stroke-dasharray="14 9"/>
<text x="${x0}" y="160" font-size="20" fill="${INK}" font-weight="700">Growth of structure, fσ₈(z)</text>
<text x="${x0}" y="500" font-size="17" fill="${MUTED}">redshift 0 → 2.5 · same expansion history</text>
<circle cx="726" cy="${y0 - 64}" r="6" fill="${CYAN}"/><text x="740" y="${y0 - 58}" font-size="17" fill="${INK}">General relativity</text>
<line x1="718" y1="${y0 - 34}" x2="734" y2="${y0 - 34}" stroke="${GOLD}" stroke-width="4" stroke-dasharray="6 4"/><text x="740" y="${y0 - 28}" font-size="17" fill="${INK}">Modified growth (ε = 0.2)</text>`;
  return frame(inner, {tag: 'COSMOLOGY LAB · DESI DR2', title: ['Same expansion.', 'Different growth?'], sub: ['Test two model universes against all', '13 DESI DR2 BAO measurements.']});
}

// 2. Observatory: schematic black hole and a few orbits.
function observatory() {
  const inner = `<g transform="translate(920 300)">
<ellipse rx="230" ry="58" fill="none" stroke="#e99a48" stroke-width="20" opacity=".9"/>
<circle r="150" fill="none" stroke="${CYAN}" stroke-width="3" stroke-dasharray="10 12"/>
<circle r="100" fill="#000" stroke="#ffd88c" stroke-width="4"/>
<path d="M-230 0 A230 58 0 0 0 230 0" fill="none" stroke="#e99a48" stroke-width="20" opacity=".9"/>
<text y="190" text-anchor="middle" font-size="18" fill="${MUTED}">Schwarzschild radius · photon sphere · ISCO</text></g>`;
  return frame(inner, {tag: 'OPEN OBSERVATORY', title: ['How big is a', 'black hole?'], sub: ['Event horizons, planet positions on any', 'date, and open science data.']});
}

// 3. Explore: the site's own observable-universe scene, scaled into the card.
function explore() {
  const scene = read('public/universe-scenes/observable-universe.svg').replace(/^<svg /, '<svg x="604" y="135" width="560" height="315" ');
  const inner = `<rect x="600" y="131" width="568" height="323" rx="16" fill="none" stroke="#2b3953" stroke-width="2"/>${scene}`;
  return frame(inner, {tag: 'UNIVERSE ENGINE · 10 SCENES', title: ['How far can', 'you see?'], sub: ['From Earth and the Moon to the edge', 'of the observable universe.']});
}

// 4. Space: stylised Sun with a flare loop, Earth and passing asteroids.
function space() {
  const inner = `<defs><radialGradient id="sun"><stop stop-color="#fff9ce"/><stop offset=".6" stop-color="#ffb72e"/><stop offset="1" stop-color="#e6531d"/></radialGradient>
<radialGradient id="earth" cx=".35" cy=".3"><stop stop-color="#b3f3ff"/><stop offset=".55" stop-color="#2365ae"/><stop offset="1" stop-color="#06152e"/></radialGradient></defs>
<circle cx="1060" cy="300" r="250" fill="url(#sun)"/>
<path d="M836 190 C 690 110, 660 300, 812 318" fill="none" stroke="#ffd27a" stroke-width="10" opacity=".85"/>
<path d="M816 360 C 720 360, 720 470, 846 440" fill="none" stroke="#ff9a3d" stroke-width="7" opacity=".7"/>
<circle cx="640" cy="420" r="34" fill="url(#earth)"/>
<circle cx="600" cy="170" r="5" fill="#c9b79c"/><circle cx="660" cy="140" r="3.5" fill="#c9b79c"/><circle cx="560" cy="250" r="4" fill="#c9b79c"/>`;
  return frame(inner, {tag: 'LIVE SPACE DATA · NASA', title: ['What did the Sun', 'do today?'], sub: ['Solar flares, coronal mass ejections,', 'asteroids and Earth from space.']});
}

const cards = {index: home(), lab: lab(), observatory: observatory(), explore: explore(), space: space()};
mkdirSync(new URL('design/og/', root), {recursive: true});
mkdirSync(new URL('public/og/', root), {recursive: true});
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: W, height: H}, deviceScaleFactor: 1});
for (const [name, svg] of Object.entries(cards)) {
  writeFileSync(new URL(`design/og/${name}.svg`, root), svg + '\n');
  await page.setContent(`<html><body style="margin:0;background:${BG}">${svg}</body></html>`);
  await page.screenshot({path: new URL(`public/og/${name}.png`, root).pathname, clip: {x: 0, y: 0, width: W, height: H}});
}
const icon = read('public/favicon.svg').replace('<svg ', '<svg width="180" height="180" ');
await page.setViewportSize({width: 180, height: 180});
await page.setContent(`<html><body style="margin:0;background:${BG}">${icon}</body></html>`);
await page.screenshot({path: new URL('public/apple-touch-icon.png', root).pathname, clip: {x: 0, y: 0, width: 180, height: 180}});
await browser.close();
console.log('Rendered', Object.keys(cards).map(n => `og/${n}.png`).join(', '), 'and apple-touch-icon.png');
