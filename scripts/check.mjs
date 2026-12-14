import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import vm from 'node:vm';
const read = name => readFileSync(new URL('../'+name, import.meta.url),'utf8');
const html=read('public/index.html');
const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script);
new vm.Script(script);
assert.ok(script.includes(read('research/engine.js').trim()),'Inline physics engine must match tested source');
const hash=createHash('sha256').update(script).digest('base64');
assert.ok(read('public/_headers').includes("'sha256-"+hash+"'"),'CSP script hash must match');
assert.ok(!/<script[^>]+src\s*=|<link[^>]+rel=["']stylesheet/i.test(html),'No external runtime dependencies');
assert.equal(JSON.parse(read('public/health.json')).api_required,false);
const require=createRequire(import.meta.url), engine=require('../research/engine.js');
const p={h0:67.4,om:.315,w:-1,rd:147.1};
const a=engine.experiment(p,0,2,.025), b=engine.experiment(p,.2,2,.025);
assert.ok(a.grid.every(x=>x.score===0));
assert.equal(a.chi,b.chi);
assert.ok(b.grid.every(x=>Number.isFinite(x.H)&&x.alt>x.base));
assert.ok(Math.abs(a.chi-28.78)<.02);
assert.equal(JSON.parse(read('public/validation.json')).status,'PASS');
assert.equal(read('public/validation.json'),read('research/validation.json'));
const allowed=new Set(['index.html','404.html','_headers','health.json','validation.json','observatory.html','observatory.css','observatory.js','vendor','data','explore.html','explore.css','explore.js','universe-scenes','space.html','space.css','space.js','favicon.svg','apple-touch-icon.png','og','robots.txt','sitemap.xml']);
for(const f of readdirSync(new URL('../public/',import.meta.url))){assert.ok(allowed.has(f),'Unexpected published file: '+f);assert.ok(statSync(new URL('../public/'+f,import.meta.url)).size<25*1024*1024);}
console.log('PASS: asset layout, syntax, engine parity, CSP hash, offline dependencies, null control, BAO invariance, finite growth, validation parity, public asset allowlist.');

assert.ok(read('public/_headers').includes("style-src 'self' 'unsafe-inline'"),'Same-origin CSS must be permitted');
assert.ok(read('public/space.html').includes('id="motion"'));
new vm.Script(read('public/space.js'));

// Discoverability: head metadata, social cards, robots.txt and sitemap.xml.
const site='https://cosmos.mabrigkorie.org';
const pages={'index.html':'/','observatory.html':'/observatory.html','explore.html':'/explore.html','space.html':'/space.html'};
const png=name=>{const b=readFileSync(new URL('../public/'+name,import.meta.url));assert.equal(b.toString('latin1',1,4),'PNG',name+' must be a PNG');return [b.readUInt32BE(16),b.readUInt32BE(20)];};
const meta=(h,attr,key)=>h.match(new RegExp('<meta '+attr+'="'+key.replace(/[.:]/g,'\\$&')+'" content="([^"]*)">'))?.[1];
const seen={description:new Set(),title:new Set()};
for(const [file,path] of Object.entries(pages)){
  const h=read('public/'+file), url=site+path, name=file.replace('.html','');
  const title=h.match(/<title>([^<]*)<\/title>/)?.[1];assert.ok(title&&!seen.title.has(title),file+': unique <title> required');seen.title.add(title);
  const d=meta(h,'name','description');assert.ok(d&&d.length>=140&&d.length<=160&&!seen.description.has(d),file+': unique 140-160 character meta description required');seen.description.add(d);
  assert.ok(h.includes('<link rel="canonical" href="'+url+'">'),file+': canonical link');
  assert.equal(meta(h,'property','og:url'),url,file+': og:url');
  for(const k of ['og:title','og:description','og:type','og:site_name'])assert.ok(meta(h,'property',k),file+': '+k);
  for(const k of ['twitter:title','twitter:description'])assert.ok(meta(h,'name',k),file+': '+k);
  assert.equal(meta(h,'name','twitter:card'),'summary_large_image');
  const img=site+'/og/'+name+'.png';assert.equal(meta(h,'property','og:image'),img,file+': og:image');assert.equal(meta(h,'name','twitter:image'),img,file+': twitter:image');
  assert.deepEqual(png('og/'+name+'.png'),[1200,630],file+': social card must be 1200x630');
  assert.ok(h.includes('<link rel="icon" href="/favicon.svg" type="image/svg+xml">'),file+': icon link');
  assert.equal(meta(h,'name','theme-color'),'#080e1b');
}
assert.deepEqual(readdirSync(new URL('../public/og/',import.meta.url)).sort(),Object.keys(pages).map(f=>f.replace('.html','.png')).sort(),'public/og holds exactly one card per page');
assert.deepEqual(png('apple-touch-icon.png'),[180,180]);
assert.ok(read('public/favicon.svg').startsWith('<svg ')&&!/<script|https?:\/\/(?!www.w3.org)/i.test(read('public/favicon.svg')));
// JSON-LD is a data block: valid JSON, and the physics script stays the first bare <script>.
const ld=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];assert.equal(ld.length,1,'index.html carries one JSON-LD block');
const ldj=JSON.parse(ld[0][1]);assert.equal(ldj['@type'],'SoftwareApplication');assert.equal(ldj.author.identifier,'https://orcid.org/0009-0003-5826-0606');
const robots=read('public/robots.txt');assert.ok(/^User-agent: \*$/m.test(robots)&&/^Allow: \/$/m.test(robots));assert.ok(robots.includes('Sitemap: '+site+'/sitemap.xml'));
// sitemap.xml: well-formed (declaration, balanced tags, no stray text) and lists exactly the published pages.
const sm=read('public/sitemap.xml');assert.ok(sm.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
const stack=[];for(const m of sm.replace(/^<\?xml[^>]*\?>/,'').matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>|([^<]+)/g)){
  if(m[4]!==undefined){assert.ok(!/[<>&]/.test(m[4]),'sitemap text must be escaped');if(m[4].trim())assert.ok(stack.length>1,'text outside an element');continue;}
  if(m[3])continue;if(m[1])assert.equal(stack.pop(),m[2],'sitemap tags must nest');else stack.push(m[2]);}
assert.equal(stack.length,0,'sitemap tags must balance');assert.ok(sm.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
assert.deepEqual([...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]).sort(),Object.values(pages).map(p=>site+p).sort(),'sitemap lists exactly the published pages');
console.log('PASS: per-page titles, descriptions, canonical, Open Graph and Twitter cards, 1200x630 covers, icons, JSON-LD, robots.txt and well-formed sitemap.');
