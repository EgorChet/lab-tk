// Аудит соответствия дизайн-системе. Запуск (из корня сайта, после `npm run build`):
//   npx serve -l 4173 dist &            # или `npm run preview`
//   npm i --no-save playwright && npx playwright install chromium
//   node scripts/ds-audit.mjs [baseUrl=http://127.0.0.1:4173] [страниц на раздел=3]
// Проверяет на мобильном (390px) и десктопе (1440px): горизонтальный скролл, зоны нажатия < 44px,
// текст < 12px, контраст текста AA (на градиенте — по худшему цвету) и рамок полей 3:1, поля ввода < 16px, битые/растянутые картинки, наложения, h1/title/description.
// Код выхода 1 — есть замечания или страница не открылась. «?» — фон-картинка: контраст посмотреть глазами, на код выхода не влияет.
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
function routes(dir){const out=[];(function w(d,rel){for(const f of fs.readdirSync(d,{withFileTypes:true})){if(f.isDirectory()){if(/^(assets|img|images|fonts|video|_)/.test(f.name)&&rel==='')continue;w(path.join(d,f.name),rel+'/'+f.name)}else if(f.name==='index.html')out.push(rel||'/')}})(dir,'');return out}
function sample(list,cap){
 // keep structure: group by first segment, cap groups with many routes
 const g={};for(const r of list){const k=r.split('/')[1]||'';(g[k]??=[]).push(r)}
 return Object.values(g).flatMap(a=>a.slice(0,cap))}

const pageFn=(mob)=>{
 const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0}
 const sel=e=>{let s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;else if(e.className&&typeof e.className==='string')s+='.'+e.className.trim().split(/\s+/).slice(0,2).join('.');return s}
 const res={overflow:[],tap:[],tiny:[],overlap:[],contrast:[],'?':[],imgs:[],inputs:[],misc:[]}
 const W=innerWidth
 if(document.documentElement.scrollWidth>W+1){res.misc.push('page scrollWidth '+document.documentElement.scrollWidth+' > '+W)
  for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>W+2&&vis(e)&&!e.closest('[aria-hidden=true]')&&getComputedStyle(e).position!=='fixed'){let anc=e.parentElement,clip=false;while(anc&&anc!==document.body){const o=getComputedStyle(anc).overflowX;if(o!=='visible'){clip=true;break}anc=anc.parentElement}if(!clip&&res.overflow.length<6)res.overflow.push(sel(e)+' right='+Math.round(r.right))}}}
 // tap targets
 for(const e of document.querySelectorAll('a[href],button,[role=button],input:not([type=hidden]),select,textarea,summary')){if(!vis(e))continue;const r=e.getBoundingClientRect();if(r.right<0)continue // «К содержимому» видна только в фокусе
  const inline=(e.matches('input[type=checkbox],input[type=radio]')&&e.closest('label'))||e.tagName==='A'&&getComputedStyle(e).display==='inline'&&e.closest('p,li,span,small,dd');
  if(mob&&!inline&&(r.height<43.5||r.width<43.5)&&res.tap.length<12)res.tap.push(sel(e)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' "'+(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,20)+'"')}
 // tiny text + contrast
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const seen=new Set()
 const parse=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[ ,\/]+/).map(Number);return {r:p[0],g:p[1],b:p[2],a:p[3]??1}}
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)}
 const over=(c,b)=>({r:c.r*c.a+b.r*(1-c.a),g:c.g*c.a+b.g*(1-c.a),b:c.b*c.a+b.b*(1-c.a),a:1})
 // все возможные цвета фона под элементом: у градиента — каждая его точка; null — фон-картинка, посчитать нельзя
 const bgOf=e=>{const layers=[];for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x),c=parse(s.backgroundColor)
   if(s.backgroundImage!=='none'){if(/url\(/.test(s.backgroundImage))return null;layers.push((s.backgroundImage.match(/rgba?\([^)]+\)/g)||[]).map(parse))}
   if(c&&c.a>0){layers.push([c]);if(c.a>=1)break}}
  let out=[{r:255,g:255,b:255,a:1}];for(const l of layers.reverse())if(l.length)out=l.flatMap(c=>out.map(b=>over(c,b)));return out}
 const ratio=(x,y)=>{const a=lum(x),b=lum(y);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}
 const worst=(c,bgs)=>Math.min(...bgs.map(b=>ratio(over(c,b),b)))
 let n;while(n=walker.nextNode()){const t=n.nodeValue.trim();if(t.length<2)continue;const e=n.parentElement;if(!e||seen.has(e)||!vis(e)||e.closest('script,style,noscript,svg'))continue;seen.add(e)
  const s=getComputedStyle(e),fs=parseFloat(s.fontSize)
  if(fs<12&&res.tiny.length<8)res.tiny.push(sel(e)+' '+fs+'px "'+t.slice(0,18)+'"')
  const fg=parse(s.color),bg=bgOf(e),label=' '+fs+'px "'+t.slice(0,18)+'"'
  if(!bg){if(res['?'].length<8)res['?'].push(sel(e)+label);continue}
  const large=fs>=24||(fs>=18.66&&+s.fontWeight>=700),cr=fg?worst(fg,bg):21
  if(cr<(large?3:4.5)&&res.contrast.length<8)res.contrast.push(sel(e)+' '+cr.toFixed(2)+label)}
 // рамка поля должна быть видна: не меньше 3:1 к фону вокруг
 for(const e of document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea')){if(!vis(e)||e.closest('[aria-hidden=true]'))continue
  const s=getComputedStyle(e),bg=bgOf(e.parentElement),c=parse(s.borderTopColor);if(bg&&c&&parseFloat(s.borderTopWidth)>0){const cr=worst(c,bg);if(cr<3&&res.contrast.length<8)res.contrast.push('рамка '+sel(e)+' '+cr.toFixed(2))}}
 // overlaps among text-ish/controls
 const fixed=e=>{for(let x=e;x&&x!==document.body;x=x.parentElement)if(getComputedStyle(x).position==='fixed')return true;return false};const cand=[...document.querySelectorAll('h1,h2,h3,h4,p,a[href],button,label,input,select,textarea,li>span,small,figcaption')].filter(e=>vis(e)&&!fixed(e)&&!e.closest('details:not([open])')&&!e.closest('[aria-hidden=true]')&&e.getBoundingClientRect().height>8)
 const rects=cand.map(e=>({e,r:e.getBoundingClientRect()}))
 for(let i=0;i<rects.length&&res.overlap.length<8;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i],b=rects[j];if(a.e.contains(b.e)||b.e.contains(a.e))continue
  const ix=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left),iy=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);if(ix<=2||iy<=2)continue
  const inter=ix*iy,small=Math.min(a.r.width*a.r.height,b.r.width*b.r.height);if(inter/small>.25){const pa=getComputedStyle(a.e).position,pb=getComputedStyle(b.e).position;res.overlap.push(sel(a.e)+' x '+sel(b.e)+' '+Math.round(inter/small*100)+'% @y'+Math.round(a.r.top+scrollY));break}}
 // images
 for(const im of document.images){if(!vis(im))continue;const r=im.getBoundingClientRect();if(im.complete&&im.naturalWidth===0&&res.imgs.length<6)res.imgs.push('BROKEN '+im.src.slice(-40));else if(im.naturalWidth&&r.width>im.naturalWidth*1.6&&r.width>120&&res.imgs.length<6)res.imgs.push('UPSCALED '+im.src.slice(-30)+' '+im.naturalWidth+'->'+Math.round(r.width));if(!im.hasAttribute('alt')&&res.imgs.length<6)res.imgs.push('NOALT '+im.src.slice(-30))}
 // inputs font size
 if(mob)for(const i of document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea')){if(vis(i)&&parseFloat(getComputedStyle(i).fontSize)<16)res.inputs.push(sel(i)+' '+getComputedStyle(i).fontSize)}
 // h1
 const h1=[...document.querySelectorAll('h1')].filter(vis).length;if(h1!==1)res.misc.push('h1 count '+h1)
 if(!document.title)res.misc.push('no title');if(!document.querySelector('meta[name=description]'))res.misc.push('no meta description')
 if(!document.documentElement.lang)res.misc.push('no lang')
 return res}

const base=(process.argv[2]||'http://127.0.0.1:4173').replace(/\/$/,'');const cap=+process.argv[3]||3
const VP=[{n:'m',w:390,h:844,mob:true},{n:'d',w:1440,h:900,mob:false}]
const list=sample(routes(path.resolve('dist')),cap)
const browser=await chromium.launch();const agg={};let pages=0,fatal=0
for(const vp of VP){const ctx=await browser.newContext({viewport:{width:vp.w,height:vp.h},isMobile:vp.mob,hasTouch:vp.mob})
 for(const r of list){const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push('pageerror '+e.message.slice(0,80)));p.on('requestfailed',q=>errs.push('reqfail '+q.url().slice(-50)))
  try{await p.goto(base+r,{waitUntil:'networkidle',timeout:30000});await p.waitForTimeout(2200)
   await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}scrollTo(0,0)});await p.waitForTimeout(300)
   const res=await p.evaluate(pageFn,vp.mob);res.errs=errs.slice(0,3);pages++
   for(const [k,arr] of Object.entries(res))for(const it of arr){const key=k+'|'+vp.n+'|'+it.replace(/ @y\d+/,'').replace(/\d+/g,'N');(agg[key]??={n:0,ex:it,pages:[]}).n++;agg[key].pages.push(r)}}catch(e){fatal++;console.log('FATAL',r,vp.n,String(e).slice(0,80))}
  await p.close()}
 await ctx.close()}
await browser.close()
console.log(`ds-audit: проверено ${pages} из ${list.length*VP.length} (страниц ${list.length}, ширин ${VP.length})`)
const rows=Object.entries(agg).sort((a,b)=>b[1].n-a[1].n)
if(!rows.length&&!fatal)console.log('OK: замечаний нет')
for(const [k,v] of rows.slice(0,40))console.log(` [${k.split('|').slice(0,2).join('/')}] x${v.n} ${v.ex}  (${[...new Set(v.pages)].slice(0,2).join(', ')})`)
process.exit(fatal||rows.some(([k])=>!k.startsWith('?'))?1:0)
