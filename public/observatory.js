'use strict';
(function(){
const C=299792.458,AU=149597870.7, cache=new Map();let last=null, busy=false;
const sources={
gw:{url:()=> 'https://gwosc.org/api/v2/events?format=json&pagesize=12',home:'https://gwosc.org/api/'},
gwv:{url:()=> 'https://gwosc.org/api/v2/event-versions?format=json&include-default-parameters=true&lastver=true&pagesize=12',home:'https://gwosc.org/api/'},
gwr:{url:()=> 'https://gwosc.org/api/v2/runs?format=json&pagesize=12',home:'https://gwosc.org/api/'},
neows:{url:()=> '/api/nasa/neo',home:'https://api.nasa.gov/'},
nasaasset:{url:q=>'https://images-api.nasa.gov/asset/'+encodeURIComponent(q),home:'https://images.nasa.gov/'},
nasa:{url:q=>'https://images-api.nasa.gov/search?'+new URLSearchParams({q,media_type:'image',page_size:'10'}),home:'https://images.nasa.gov/'},
crossref:{url:q=>'https://api.crossref.org/works?'+new URLSearchParams({query:q,rows:'10',select:'DOI,title,published,container-title,type'}),home:'https://www.crossref.org/documentation/retrieve-metadata/rest-api/'},
crossdoi:{url:q=>'https://api.crossref.org/works/'+encodeURIComponent(q),home:'https://search.crossref.org/'},
datadoi:{url:q=>'https://api.datacite.org/dois/'+encodeURIComponent(q),home:'https://commons.datacite.org/'},
datacite:{url:q=>'https://api.datacite.org/dois?'+new URLSearchParams({query:q,'page[size]':'10'}),home:'https://commons.datacite.org/'},
github:{url:()=> 'https://api.github.com/repos/astroautomata/PySR',home:'https://github.com/astroautomata/PySR'},
mean:{url:()=> '/data/desi-dr2-mean.txt',home:'https://github.com/CobayaSampler/bao_data/blob/bb0c1c9009dc76d1391300e169e8df38fd1096db/desi_bao_dr2/desi_gaussian_bao_ALL_GCcomb_mean.txt',local:true},
cov:{url:()=> '/data/desi-dr2-cov.txt',home:'https://github.com/CobayaSampler/bao_data/blob/bb0c1c9009dc76d1391300e169e8df38fd1096db/desi_bao_dr2/desi_gaussian_bao_ALL_GCcomb_cov.txt',local:true}
};
function blackHole(m){if(!Number.isFinite(m)||m<1||m>1e11)throw Error('Enter 1–100 billion solar masses.');const r=2*6.67430e-11*1.98847e30*m/(299792458**2)/1000;return [r,r*1.5,r*3,2*r/C];}
function safeUrl(v){try{const u=new URL(v);return u.protocol==='https:'?u.href:null}catch{return null}}
function rowsFor(key,data){
if(key==='gw'||key==='gwv'||key==='gwr'){if(!Array.isArray(data.results))throw Error('Unexpected GWOSC schema');return data.results.map(x=>[x.name||x.event_name||x.id||'Record',JSON.stringify(x).slice(0,600),safeUrl(x.detail_url||x.url)||'https://gwosc.org/eventapi/html/']);}
if(key==='neows'){if(!Array.isArray(data.objects))throw Error('Unexpected NASA feed schema');return data.objects.map(o=>[o.name||'Asteroid','UTC '+data.date+' • miss distance '+(o.miss_distance_km===null?'unknown':Number(o.miss_distance_km).toLocaleString('en-US')+' km')+' • potentially hazardous classification: '+(o.potentially_hazardous?'yes':'no')+' (not an impact prediction)', 'https://cneos.jpl.nasa.gov/']);}
if(key==='nasaasset'){if(!Array.isArray(data.collection?.items))throw Error('Unexpected NASA asset schema');return data.collection.items.map(x=>[String(x.href||'Asset'), 'NASA asset manifest entry',safeUrl(x.href)]);}
if(key==='crossdoi')return rowsFor('crossref',{message:{items:[data.message]}});
if(key==='datadoi')return rowsFor('datacite',{data:[data.data]});
if(key==='nasa'){if(!Array.isArray(data.collection?.items))throw Error('Unexpected NASA schema');return data.collection.items.map(x=>{const d=x.data?.[0]||{};return [d.title||'NASA record',String(d.date_created||'')+' • '+String(d.center||'')+' • '+String(d.description||'').slice(0,220),d.nasa_id?'https://images.nasa.gov/details/'+encodeURIComponent(d.nasa_id):'https://images.nasa.gov/'];});}
if(key==='crossref'){if(!Array.isArray(data.message?.items))throw Error('Unexpected Crossref schema');return data.message.items.map(x=>[x.title?.[0]||x.DOI||'Untitled',String(x['container-title']?.[0]||'')+' • '+String(x.published?.['date-parts']?.[0]?.join('-')||'')+' • '+String(x.type||''),x.DOI?'https://doi.org/'+x.DOI:null]);}
if(key==='datacite'){if(!Array.isArray(data.data))throw Error('Unexpected DataCite schema');return data.data.map(x=>{const a=x.attributes||{};return [a.titles?.[0]?.title||a.doi||'Untitled',String(a.publisher||'')+' • '+String(a.publicationYear||'')+' • '+String(a.types?.resourceTypeGeneral||''),a.doi?'https://doi.org/'+a.doi:null]});}
if(key==='github'){if(!data.full_name)throw Error('Unexpected GitHub schema');return [[data.full_name,String(data.description||'')+' • '+data.stargazers_count+' stars • '+String(data.license?.spdx_id||'Licence not listed')+' • updated '+String(data.updated_at||''),data.html_url]];}
return [];
}

// Plain-language readings of calculator outputs. Every reference length is a
// defined or published value: marathon 42.195 km (World Athletics rules);
// Earth mean diameter 12,742 km (NASA Earth fact sheet, mean radius 6,371.0 km);
// mean Earth-Moon distance 384,400 km (NASA Moon fact sheet); Sun diameter
// 1,391,400 km (IAU 2015 nominal solar radius 695,700 km); 1 au (IAU 2012).
const REFS=[[42.195,'the length of a marathon (42.195 km)'],[12742,"Earth's diameter (12,742 km)"],[384400,'the average Earth–Moon distance (384,400 km)'],[1391400,"the Sun's diameter (1.39 million km)"],[AU,'the Earth–Sun distance (1 au, 149.6 million km)']];
function sig(x){return Number(x.toPrecision(3)).toLocaleString('en-US')}
function km(x){return x>=1e9?sig(x/1e9)+' billion km':x>=1e6?sig(x/1e6)+' million km':Number(x.toFixed(x<100?1:0)).toLocaleString('en-US')+' km'}
function explainHorizon(r){const d=2*r;let ref=REFS[0];for(const q of REFS)if(d>=q[0])ref=q;const ratio=d/ref[0],cmp=ratio<1?'about '+Math.round(ratio*100)+'% of '+ref[1]:ratio<1.1?'about the same as '+ref[1]:'about '+sig(ratio)+' times '+ref[1];return 'The event horizon of this black hole is '+km(d)+' across: '+cmp+'. In this non-rotating model, nothing that crosses the horizon, not even light, comes back out.'}
function explainSolar(points){const sun=points.find(x=>x.body==='Sun'),near=points.filter(x=>!['Sun','Moon'].includes(x.body)).sort((a,b)=>a.au-b.au)[0];const t=s=>{const m=Math.floor(s/60),r=Math.round(s-60*m);return m?m+' min '+r+' s':r+' s'};return 'On this date, sunlight took '+t(sun.au*AU/C)+' to reach Earth. The nearest planet was '+near.body+', '+km(near.au*AU)+' away, so the light you would see from it left '+t(near.au*AU/C)+' earlier.'}
function explainChi(x,n,p,cut){const chance=p<1e-12?'would almost never happen by chance':p>=.01?'would happen by chance about '+(p*100).toFixed(p>=.1?0:1)+'% of the time':'would happen by chance about 1 time in '+sig(1/p);return 'If your model and its stated errors were correct, a chi-square of '+x+' or larger with '+n+' degrees of freedom '+chance+'. It is '+(x>cut?'above':'below')+' the 95% reference threshold. This is not the probability that the model is true.'}
function explainData(shown,total,name){return 'Showing '+shown+(total>shown?' of '+total:'')+' record'+(total===1?'':'s')+' from '+name+', exactly as the provider returned them. COSMOS has not checked or reviewed these records.'}
function cosmicJourney(distance,unit,percent){
  const factors={km:1,au:149597870.7,ly:9460730472580.8};
  if(!Object.hasOwn(factors,unit)||!Number.isFinite(distance)||distance<=0||distance>1e12||!Number.isFinite(percent)||percent<=0||percent>=100)throw Error('Choose a positive distance up to one trillion units and a speed strictly between 0 and 100 percent of light speed.');
  const km=distance*factors[unit],beta=percent/100,lightSeconds=km/C,earthSeconds=lightSeconds/beta,gamma=1/Math.sqrt((1-beta)*(1+beta));
  return {km,beta,lightSeconds,earthSeconds,shipSeconds:earthSeconds/gamma,gamma};
}
function missionDuration(seconds){const units=[[31557600,'years'],[86400,'days'],[3600,'hours'],[60,'minutes'],[1,'seconds']];const [scale,label]=units.find(([n])=>seconds>=n)||units[4];return (seconds/scale).toLocaleString('en-US',{maximumSignificantDigits:5})+' '+label}
if(typeof module==='object'&&module.exports){module.exports={cosmicJourney,missionDuration,sources,blackHole,rowsFor,safeUrl,explainHorizon,explainSolar,explainChi,explainData};return}
const $=id=>document.getElementById(id),fmt=x=>Number(x).toLocaleString('en-US',{maximumFractionDigits:3});
function el(tag,txt){const n=document.createElement(tag);if(txt!==undefined)n.textContent=String(txt);return n}
function displayRows(key,data){const root=$('results');root.replaceChildren();if(sources[key].local){root.append(el('pre',data));return}
const rows=rowsFor(key,data);if(!rows.length){root.append(el('p','No records returned.'));return}for(const [title,desc,url] of rows.slice(0,12)){const d=el('article');d.className='result';const href=safeUrl(url);if(href){const a=el('a',title);a.href=href;a.target='_blank';a.rel='noopener noreferrer';d.append(a)}else d.append(el('strong',title));d.append(el('p',desc));root.append(d)}const note=el('p',explainData(Math.min(12,rows.length),rows.length,$('source').selectedOptions[0].textContent));note.className='explain';root.append(note)}
function sourceChanged(){$('sourceLink').href=sources[$('source').value].home;$('topic').disabled=!['nasa','nasaasset','crossref','crossdoi','datacite','datadoi'].includes($('source').value);$('results').replaceChildren();$('download').disabled=true;last=null;$('network').textContent='Ready — select Retrieve data.'}
async function retrieve(){if(busy)return;busy=true;$('fetch').disabled=true;$('source').disabled=true;$('download').disabled=true;last=null;$('results').replaceChildren();const key=$('source').value,s=sources[key],q=$('topic').value.trim().slice(0,100)||'cosmology',url=s.url(q);$('network').textContent='Retrieving from '+s.home+' …';const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
try{let item=cache.get(url),cached=!!item&&Date.now()-item.time<600000;if(!cached){const response=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('HTTP '+response.status);const raw=await response.text();if(raw.length>2000000)throw Error('Response exceeds safety limit');item={data:s.local?raw:JSON.parse(raw),time:Date.now(),url};}displayRows(key,item.data);cache.set(url,item);if(cache.size>24)cache.delete(cache.keys().next().value);last={source:key,url,retrieved_at:new Date(item.time).toISOString(),response:item.data};$('download').disabled=false;$('network').textContent=(s.local?'Bundled source snapshot':cached?'Cached response':'Live response')+' • retrieved '+last.retrieved_at;}
catch(e){$('network').textContent='Source unavailable ('+String(e.message).slice(0,140)+'). Use Open original source, try later, or select bundled DESI data.';}
finally{clearTimeout(timer);busy=false;$('fetch').disabled=false;$('source').disabled=false;}}
function dl(id,pairs){const r=$(id);r.replaceChildren();for(const [k,v] of pairs)r.append(el('dt',k),el('dd',v))}
function calcBh(){try{const [r,p,i,t]=blackHole(Number($('mass').value));dl('bhResults',[['Schwarzschild radius (km)',fmt(r)],['Photon sphere radius (km)',fmt(p)],['ISCO radius (km)',fmt(i)],['Horizon diameter light-crossing time (s)',fmt(t)]]);$('bhExplain').textContent=explainHorizon(r);}catch(e){dl('bhResults',[['Error',e.message]]);$('bhExplain').textContent=''}}
function stats(){try{const x=Number($('stat').value),n=Number($('df').value);if(!Number.isFinite(x)||x<0||x>1e6||!Number.isInteger(n)||n<1||n>10000)throw Error('Enter a valid nonnegative statistic and integer degrees of freedom.');if(!window.jStat)throw Error('Statistics library unavailable');const p=Math.max(0,1-window.jStat.chisquare.cdf(x,n)),cut=window.jStat.chisquare.inv(.95,n);if(!Number.isFinite(p)||!Number.isFinite(cut))throw Error('Numerical limit reached');dl('statResults',[['Upper-tail p',p<1e-12?'Below numerical resolution':p.toPrecision(5)],['95% reference threshold',fmt(cut)],['Degrees of freedom',n]]);$('statExplain').textContent=explainChi(x,n,p,cut);}catch(e){dl('statResults',[['Error',e.message]]);$('statExplain').textContent=''}}
function solar(){const tbody=$('solarRows');tbody.replaceChildren();$('solarExplain').textContent='';const cv=$('sky'),ctx=cv.getContext('2d');if(ctx)ctx.clearRect(0,0,cv.width,cv.height);try{const date=new Date($('epoch').value+'T00:00:00Z');if(!Number.isFinite(+date)||date.getUTCFullYear()<1900||date.getUTCFullYear()>2100)throw Error('Choose a date between 1900 and 2100.');if(!window.Astronomy)throw Error('Astronomy library unavailable');const bodies=['Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune'];const points=bodies.map(body=>{const v=window.Astronomy.GeoVector(body,date,true);const au=Math.hypot(v.x,v.y,v.z);if(!Number.isFinite(au))throw Error('Invalid vector');return {body,v,au}});for(const {body,au} of points){const tr=el('tr');for(const s of [body,au.toFixed(6),fmt(au*AU),fmt(au*AU/C)])tr.append(el('td',s));tbody.append(tr)}$('solarExplain').textContent=explainSolar(points);if(ctx){const cx=cv.width/2,cy=cv.height/2;ctx.fillStyle='#64e0f5';ctx.beginPath();ctx.arc(cx,cy,5,0,2*Math.PI);ctx.fill();ctx.font='12px system-ui';ctx.fillText('Earth',cx+8,cy+5);for(const {body,v,au} of points){const r=25+Math.log1p(au*1000)/Math.log1p(40*1000)*135,ang=Math.atan2(v.y,v.x),x=cx+r*Math.cos(ang),y=cy-r*Math.sin(ang);ctx.strokeStyle='#263955';ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle=body==='Sun'?'#ffd18e':'#b6c7e0';ctx.beginPath();ctx.arc(x,y,body==='Sun'?6:3,0,2*Math.PI);ctx.fill();ctx.fillText(body,x+6,y-5)}}$('solarStatus').textContent='Computed locally for '+date.toISOString().slice(0,10)+' UTC.';}catch(e){$('solarStatus').textContent=e.message}}
$('source').addEventListener('change',sourceChanged);$('fetch').addEventListener('click',retrieve);$('download').addEventListener('click',()=>{if(!last)return;const u=URL.createObjectURL(new Blob([JSON.stringify(last,null,2)],{type:'application/json'})),a=el('a');a.href=u;a.download='cosmos-'+last.source+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)});$('epoch').value=new Date().toISOString().slice(0,10);$('ephemeris').addEventListener('click',solar);$('bhCalc').addEventListener('click',calcBh);document.querySelectorAll('.preset').forEach(b=>b.addEventListener('click',()=>{$('mass').value=b.dataset.mass;calcBh()}));$('statCalc').addEventListener('click',stats);sourceChanged();solar();calcBh();stats();
function renderMission(){
 const root=$('missionResults');root.replaceChildren();$('missionBars').replaceChildren();$('missionExport').disabled=true;missionLast=null;
 try{
 const distance=Number($('missionDistance').value),unit=$('missionUnit').value,percent=Number($('missionSpeed').value),r=cosmicJourney(distance,unit,percent);
 for(const [name,val] of [['Distance',r.km.toLocaleString('en-US',{maximumSignificantDigits:6})+' km'],['Light travel time',missionDuration(r.lightSeconds)],['Earth-frame journey',missionDuration(r.earthSeconds)],['Traveller proper time',missionDuration(r.shipSeconds)],['Lorentz factor',r.gamma.toFixed(5)]])root.append(el('dt',name),el('dd',val));
 for(const [label,seconds] of [['Light signal',r.lightSeconds],['Earth-frame clock',r.earthSeconds],['Traveller clock',r.shipSeconds]]){const row=el('div');row.className='mission-bar';row.append(el('span',label));const meter=el('progress');meter.max=r.earthSeconds;meter.value=seconds;meter.setAttribute('aria-label',label);row.append(meter,el('span',missionDuration(seconds)));$('missionBars').append(row)}
 $('missionStatus').textContent='Idealized one-way journey at '+percent+'% of light speed. No acceleration, gravity, cosmic expansion or energy costs included.';
 missionLast={model:'Special relativity, inertial flat spacetime',distance,unit,percent,...r};$('missionExport').disabled=false;
 }catch(e){$('missionStatus').textContent=e.message}
}
let missionLast=null;
$('missionRun').addEventListener('click',renderMission);
document.querySelectorAll('[data-mission-distance]').forEach(b=>b.addEventListener('click',()=>{$('missionDistance').value=b.dataset.missionDistance;$('missionUnit').value=b.dataset.missionUnit;renderMission()}));
$('missionExport').addEventListener('click',()=>{if(!missionLast)return;const u=URL.createObjectURL(new Blob([JSON.stringify(missionLast,null,2)],{type:'application/json'})),a=el('a');a.href=u;a.download='cosmos-mission.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)});
renderMission();
})();
