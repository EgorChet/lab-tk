self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(clients.claim()))
const HOOK='<script>window.__e=[];addEventListener("error",e=>__e.push("ERR "+(e.message||(e.target&&(e.target.src||e.target.href)))),true);addEventListener("unhandledrejection",e=>__e.push("REJ "+e.reason));for(const k of ["error","warn"]){const o=console[k];console[k]=(...a)=>{__e.push(k+" "+a.join(" ").slice(0,160));o(...a)}}</script>'
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),root=new URL('./',self.location).pathname
 if(u.origin!==location.origin||!u.pathname.startsWith(root)||e.request.mode!=='navigate')return
 const rel=u.pathname.slice(root.length);if(/^h-/.test(rel))return
 e.respondWith((async()=>{const get=async p=>{const r=await fetch(root+p);return r.ok?r:null}
  const ok=await get((rel&&!rel.endsWith('/')?rel+'/':rel)+'index.html'),r=ok||await get('404.html')
  return new Response((await r.text()).replace('<head>','<head>'+HOOK),{status:ok?200:404,headers:{'content-type':'text/html; charset=utf-8'}})})())})
