const ORIGIN='https://enterryena.github.io';
export default {async fetch(req,env){
 const origin=req.headers.get('Origin'),headers={'Access-Control-Allow-Origin':ORIGIN,'Vary':'Origin','Content-Type':'application/json','Cache-Control':'no-store'};
 const send=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(origin!==ORIGIN)return send({error:'forbidden'},403);
 if(req.method!=='GET')return send({error:'method'},405);
 const u=new URL(req.url);if(u.pathname!='/images')return send({error:'not_found'},404);
 const q=(u.searchParams.get('q')||'').trim(),page=Number(u.searchParams.get('page')||1);
 if(!q||q.length>160||!Number.isInteger(page)||page<1||page>10)return send({error:'query'},400);
 if(!env.NAVER_CLIENT_ID||!env.NAVER_CLIENT_SECRET)return send({error:'not_configured'},503);
 // Require a configured rate limiter; fail closed to avoid uncontrolled quota usage.
 if(!env.SEARCH_LIMITER)return send({error:'rate_limiter_required'},503);
 const limit=await env.SEARCH_LIMITER.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'});if(!limit.success)return send({error:'rate_limit'},429);
 const api=new URL('https://naverapihub.apigw.ntruss.com/search/v1/image');
 api.search=new URLSearchParams({query:q,display:'20',start:String((page-1)*20+1),sort:'sim',format:'json'});
 try{const r=await fetch(api,{headers:{'X-NCP-APIGW-API-KEY-ID':env.NAVER_CLIENT_ID,'X-NCP-APIGW-API-KEY':env.NAVER_CLIENT_SECRET},signal:AbortSignal.timeout(10000)});if(!r.ok)return send({error:'upstream',status:r.status},502);const d=await r.json();return send({items:(d.items||[]).map(x=>({title:String(x.title||'').replace(/<[^>]*>/g,''),link:x.link,thumbnail:x.thumbnail})),more:page<10&&Number(d.total)>page*20})}catch{return send({error:'upstream'},502)}
}};
