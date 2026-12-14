const EVENTS=Object.freeze({cme:['CME','Coronal mass ejections'],flr:['FLR','Solar flares'],gst:['GST','Geomagnetic storms'],sep:['SEP','Solar energetic particles'],ips:['IPS','Interplanetary shocks'],hss:['HSS','High-speed streams']});
export const routes=['apod','epic',...Object.keys(EVENTS)];
const text=(x,n=250)=>typeof x==='string'?x.slice(0,n):'';
const plain=(x,n=250)=>text(x,n*2).replace(/<[^>]*>/g,'').slice(0,n);
const num=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
const day=d=>d.toISOString().slice(0,10);
const shift=(d,n)=>new Date(d.getTime()+n*86400000);
function nasaLink(v,hosts){try{const u=new URL(v);return u.protocol==='https:'&&hosts.includes(u.hostname)&&!u.username&&!u.password?u.origin+u.pathname:null}catch{return null}}
export function normalizeSpace(kind,data){
 if(kind==='apod'){
  const x=Array.isArray(data)?data[0]:data;
  if(!x||typeof x.title!=='string'||!/^\d{4}-\d{2}-\d{2}/.test(x.date||''))throw Error('APOD schema');
  return {source:'NASA Science APOD',title:plain(x.title),date:x.date.slice(0,10),media_type:text(x.media_type,20),credit:plain(x.copyright||x.credit,500),article:nasaLink(x.permalink||x.url,['science.nasa.gov','apod.nasa.gov'])||'https://science.nasa.gov/astronomy-picture-of-the-day/',image:nasaLink(x.hdurl||x.imageUrl,['assets.science.nasa.gov','apod.nasa.gov'])};
 }
 if(!Array.isArray(data))throw Error('Expected array');
 if(kind==='epic'){
  const records=data.filter(x=>/^\d{4}-\d{2}-\d{2}/.test(x?.date||'')&&/^epic_[a-z0-9_]+$/i.test(x?.image||'')).slice(0,30).map(x=>({date:text(x.date,30),caption:plain(x.caption,500),image:'https://epic.gsfc.nasa.gov/archive/natural/'+x.date.slice(0,10).replace(/-/g,'/')+'/jpg/'+x.image+'.jpg',latitude:num(x.centroid_coordinates?.lat),longitude:num(x.centroid_coordinates?.lon)}));
  if(data.length&&!records.length)throw Error('EPIC schema');
  return {source:'NASA DSCOVR EPIC',count:records.length,records};
 }
 if(!Object.hasOwn(EVENTS,kind))throw Error('Unknown type');
 const records=data.slice(0,100).map(x=>{
  if(!x||typeof x!=='object')throw Error('DONKI schema');
  const kp=Array.isArray(x.allKpIndex)?x.allKpIndex.map(y=>num(y.kpIndex)).filter(y=>y!==null):[];
  return {id:text(x.activityID||x.flrID||x.gstID||x.sepID||x.ipsID||x.hssID||x.cmeID),start:text(x.startTime||x.beginTime||x.eventTime),end:text(x.endTime),peak:text(x.peakTime),classification:text(x.classType,50),location:text(x.sourceLocation,80),max_kp:kp.length?Math.max(...kp):null,description:plain(x.note,700),link:nasaLink(x.link,['ccmc.gsfc.nasa.gov','kauai.ccmc.gsfc.nasa.gov'])};
 });
 return {source:'NASA CCMC DONKI',event_type:EVENTS[kind][0],count:data.length,records};
}
const j=(body,status=200,ttl=0)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':ttl?'public, max-age=300, s-maxage='+ttl:'no-store','Referrer-Policy':'no-referrer'}});
export async function handleSpace(kind,request,ctx,fetcher=fetch,cache=globalThis.caches?.default,now=new Date()){
 const end=day(now),start=day(shift(now,-6)),u=new URL(request.url);
 const cacheKey=new Request(u.origin+'/api/space/'+kind+'?day='+end);
 try{if(cache){const hit=await cache.match(cacheKey);if(hit)return hit}}catch{}
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);
 let stage='fetch';
 try{
  let upstream;
  if(kind==='apod')upstream='https://science.nasa.gov/wp-json/wp/v2/apod-basic/'+end.slice(2).replace(/-/g,'');
  else if(kind==='epic')upstream='https://epic.gsfc.nasa.gov/api/natural';
  else if(Object.hasOwn(EVENTS,kind))upstream='https://ccmc.gsfc.nasa.gov/DONKI-API/get/'+EVENTS[kind][0]+'?startDate='+start+'&endDate='+end;
  else return j({error:'Unknown source'},404);
  const opts={signal:c.signal,redirect:'error',headers:{Accept:'application/json'}};
  let res=await fetcher(upstream,opts);
  if(kind==='apod'&&res.status===404)res=await fetcher('https://science.nasa.gov/wp-json/wp/v2/apod-basic/'+day(shift(now,-1)).slice(2).replace(/-/g,''),opts);
  if(!res.ok)return j({error:'NASA source unavailable',upstream_status:res.status,code:res.status===429?'RATE_LIMIT':'UPSTREAM_HTTP'},502);
  stage='read';
  const raw=await res.text();if(raw.length>3000000)return j({error:'Response exceeds limit'},502);
  stage='schema';
  const data=normalizeSpace(kind,JSON.parse(raw));
  const out=j({...data,retrieved_at:now.toISOString(),...(Object.hasOwn(EVENTS,kind)?{start_date:start,end_date:end}:{})},200,kind==='epic'||kind==='apod'?3600:1800);
  try{if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(cacheKey,out.clone()).catch(()=>{}))}catch{}
  return out;
 }catch{return j({error:'NASA source could not be retrieved',code:c.signal.aborted?'TIMEOUT':stage==='schema'?'SCHEMA':'NETWORK'},502)}finally{clearTimeout(timer)}
}
// RSS 2.0 feed assembled from the existing normalised space routes. Each source
// is fetched through handleSpace (same allowlist, caching and sanitising); a
// failing source is skipped, and the feed fails only when every source fails.
const FEED_SOURCES=['apod','flr','cme','gst'];
const xml=s=>String(s).replace(/[<>&'"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&apos;','"':'&quot;'}[c]));
const rfc822=v=>{const d=new Date(v);return Number.isFinite(+d)?d.toUTCString():null};
const SITE='https://cosmos.mabrigkorie.org';
export function buildFeed(results,now=new Date()){
 const items=[];
 const add=(title,link,guid,date,description)=>items.push({title,link:link||SITE+'/space.html',guid,date:rfc822(date)?new Date(date):now,description});
 const a=results.apod;if(a)add('NASA Astronomy Picture of the Day: '+a.title,a.article,'apod-'+a.date,a.date+'T00:00:00Z',(a.credit?'Credit: '+a.credit+'. ':'')+'Image credit and usage terms remain with the owner.');
 for(const r of results.flr?.records||[])add('Solar flare'+(r.classification?' class '+r.classification:'')+(r.peak?', peak '+r.peak.replace('T',' ').replace('Z',' UTC'):''),r.link,'flr-'+r.id,r.peak||r.start,(r.location?'Source location '+r.location+'. ':'')+'Reported by NASA CCMC DONKI.');
 for(const r of results.cme?.records||[])add('Coronal mass ejection'+(r.start?', '+r.start.replace('T',' ').replace('Z',' UTC'):''),r.link,'cme-'+r.id,r.start,(r.description||'Reported by NASA CCMC DONKI.').slice(0,400));
 for(const r of results.gst?.records||[])add('Geomagnetic storm'+(r.max_kp!==null?', maximum Kp '+r.max_kp:''),r.link,'gst-'+r.id,r.start,'Reported by NASA CCMC DONKI.');
 items.sort((x,y)=>y.date-x.date);
 const body=items.slice(0,25).map(i=>`<item><title>${xml(i.title)}</title><link>${xml(i.link)}</link><guid isPermaLink="false">${xml(i.guid)}</guid><pubDate>${i.date.toUTCString()}</pubDate><description>${xml(i.description)}</description></item>`).join('');
 return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>MABRIG COSMOS: today in space</title><link>${SITE}/space.html</link><description>NASA picture of the day, solar flares, coronal mass ejections and geomagnetic storms from the last seven UTC days. Historical observations, not forecasts or warnings.</description><language>en</language><lastBuildDate>${now.toUTCString()}</lastBuildDate><ttl>60</ttl>${body}</channel></rss>\n`;
}
export async function handleFeed(request,ctx,fetcher=fetch,cache=globalThis.caches?.default,now=new Date()){
 const results={};let ok=0;
 await Promise.all(FEED_SOURCES.map(async k=>{try{const r=await handleSpace(k,request,ctx,fetcher,cache,now);if(r.status===200){results[k]=await r.json();ok++}}catch{}}));
 if(!ok)return j({error:'No NASA source could be retrieved for the feed',code:'FEED_UNAVAILABLE'},502);
 return new Response(buildFeed(results,now),{headers:{'Content-Type':'application/rss+xml; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=900, s-maxage=1800','Referrer-Policy':'no-referrer'}});
}
