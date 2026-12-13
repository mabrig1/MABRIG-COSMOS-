import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');
const s=JSON.parse(read('universe-scenes/scenes.json'));assert.equal(s.length,10);assert.equal(new Set(s.map(x=>x.id)).size,10);
for(const x of s){const svg=read('universe-scenes/'+x.id+'.svg');assert.ok(svg.startsWith('<svg '));assert.ok(svg.endsWith('</svg>'));assert.ok(!/<script|<foreignObject|https?:\/\/(?!www.w3.org)/i.test(svg));}
new vm.Script(read('explore.js'));assert.ok(read('index.html').includes('/explore.html'));assert.ok(read('explore.css').includes('prefers-reduced-motion'));assert.equal((read('universe-scenes/dark-energy.svg').match(/class="expand-point"/g)||[]).length,16);
console.log('PASS: 10 distinct self-contained SVGs, scene catalog, JS syntax, navigation, reduced motion and expansion points. Browser smoke test still required.');