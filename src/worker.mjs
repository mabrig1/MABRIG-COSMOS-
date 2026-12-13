const JSON_HEADERS={"Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Cache-Control":"no-store"};
function json(body,status=200){return new Response(JSON.stringify(body),{status,headers:JSON_HEADERS});}
function safeNumber(v){if(v===null||v===undefined||v==="")return null;const n=Number(v);return Number.isFinite(n)?n:null;}
export function normalize(data,day){
 const rows=data?.near_earth_objects?.[day];
 if(!Array.isArray(rows))throw new Error("Invalid NASA response");
 return {source:"NASA NeoWs",date:day,count:rows.length,objects:rows.slice(0,100).map(o=>{
 const approach=(o.close_approach_data||[]).find(a=>a.close_approach_date===day)||{};
 return {name:String(o.name||"Unnamed").slice(0,150),id:String(o.id||"").slice(0,40),diameter_min_m:safeNumber(o.estimated_diameter?.meters?.estimated_diameter_min),diameter_max_m:safeNumber(o.estimated_diameter?.meters?.estimated_diameter_max),miss_distance_km:safeNumber(approach.miss_distance?.kilometers),relative_velocity_km_s:safeNumber(approach.relative_velocity?.kilometers_per_second),potentially_hazardous:o.is_potentially_hazardous_asteroid===true};
 })};
}
export async function handle(request,env,ctx,fetcher=fetch,cache=globalThis.caches?.default){
 const url=new URL(request.url),path=url.pathname;
 if(path!=="/api"&&!path.startsWith("/api/"))return env.ASSETS.fetch(request);
 if(request.method!=="GET")return json({error:"Method not allowed"},405);
 // Ignore incidental browser/link tracking parameters. Never forward any client query.
// Explicitly reject credential-like query names to discourage keys in URLs.
for(const name of url.searchParams.keys()){
 if(/^(?:api[-_]?key|nasa[-_]?api[-_]?key|key|token|access[-_]?token|authorization|secret)$/i.test(name))return json({error:"Do not put credentials in URLs. Configure the Cloudflare secret instead."},400);
}
 const key=typeof env.NASA_API_KEY==="string"?env.NASA_API_KEY.trim():"";
 if(path==="/api/status")return json({status:"ok",version:"0.3.2",nasa_configured:!!key});
 if(path!=="/api/nasa/neo")return json({error:"Unknown API route"},404);
 if(!key)return json({error:"NASA_API_KEY is not configured in Cloudflare."},503);
 const day=new Date().toISOString().slice(0,10);
 const cacheKey=new Request(url.origin+"/api/nasa/neo?cache_day="+day,{method:"GET"});
 if(cache){try{const hit=await cache.match(cacheKey);if(hit)return hit;}catch{}}
 const upstream=new URL("https://api.nasa.gov/neo/rest/v1/feed");
 upstream.searchParams.set("start_date",day);upstream.searchParams.set("end_date",day);upstream.searchParams.set("api_key",key);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{
  const res=await fetcher(upstream.toString(),{signal:controller.signal,redirect:"error",headers:{Accept:"application/json"}});
  if(!res.ok)return json({error:"NASA service unavailable or quota reached.",upstream_status:res.status},502);
  const raw=await res.text();if(raw.length>2000000)return json({error:"NASA response exceeds limit"},502);
  const body=normalize(JSON.parse(raw),day);
  const out=new Response(JSON.stringify(body),{headers:{...JSON_HEADERS,"Cache-Control":"public, max-age=900, s-maxage=3600"}});
  if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(cacheKey,out.clone()).catch(()=>{}));
  return out;
 }catch{return json({error:"NASA request failed. Try again later."},502);}
 finally{clearTimeout(timer);}
}
export default {fetch(request,env,ctx){return handle(request,env,ctx);}};
