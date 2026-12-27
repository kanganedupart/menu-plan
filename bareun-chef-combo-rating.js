/* Read-only chef display. Never writes menu state, votes, or headcounts. */
(function(scope){
 'use strict';
 function signature(names,slot){
  const core=(names||[]).map(n=>String(n||'').normalize('NFC').trim()).filter(Boolean).filter(n=>!['후식','기본'].includes(slot(n)));
  return core.length?JSON.stringify(core.sort()):'';
 }
 function buildIndex(rows,settings,slot,today){
  const map=new Map(),seen=new Set();
  for(const r of rows||[]){
   if(!r.current||r.date>today||!Array.isArray(r.menus))continue;
   const identity=r.date+'|'+r.meal;if(seen.has(identity))continue;seen.add(identity);
   const people=settings?.['people__'+r.date+'__'+r.meal],likes=r.likes;
   if(!Number.isSafeInteger(people)||people<=0||!Number.isSafeInteger(likes)||likes<0||likes>people)continue;
   const key=signature(r.menus,slot);if(!key)continue;
   const a=map.get(key)||{likes:0,people:0,meals:0};a.likes+=likes;a.people+=people;a.meals++;map.set(key,a);
  }
  for(const[key,a]of map){if(!a.likes){map.delete(key);continue;}a.rate=a.likes/a.people*100;a.label=a.rate>=20?'인기':a.rate>=5?'보통':'점검';}
  return map;
 }
 if(typeof module==='object'&&module.exports){module.exports={signature,buildIndex};return;}
 if(location.hostname!=='kanganedupart.github.io'&&!['localhost','127.0.0.1'].includes(location.hostname))return;
 const API='https://bareun-meal-likes.web.app/api/staff/results?all=1';
 const COUNTS='https://menu-plan-f01f7-default-rtdb.firebaseio.com/menuplan/_order/cost_v2/settings.json?'+new URLSearchParams({orderBy:JSON.stringify('$key'),startAt:JSON.stringify('people__'),endAt:JSON.stringify('people__\uf8ff')});
 let index=new Map(),sourceRows=[],sourceCounts={},flight=false,lastFetch=0,queued=false,observer=null;
 const style=document.createElement('style');style.textContent='.chef-combo-rating{display:table;margin:4px 0 0 auto;padding:1px 5px;border-radius:5px;font-size:10px;font-weight:500;line-height:1.5;white-space:nowrap;background:#f2f4f7;color:#637084;pointer-events:none}.chef-combo-rating[data-rating="인기"]{background:#fff7e5;color:#8a6825}.chef-combo-rating[data-rating="보통"]{background:#eef3fa;color:#426c9e}@media print{.chef-combo-rating{display:none!important}}';document.head.appendChild(style);
 function knownSlot(n){try{const manual=typeof userSlotOfName==='function'?userSlotOfName(n):'';if(manual)return manual;if(typeof MENU!=='undefined'&&MENU[n])return slotOf(n);if(['흰밥','쌀밥','김치','후식'].includes(n))return n==='후식'?'후식':'기본';return '';}catch{return '';}}
 function observe(){observer.observe(document.getElementById('weeks'),{childList:true,subtree:true});const sheet=document.getElementById('shBody');if(sheet)observer.observe(sheet,{childList:true,subtree:true});}
 function draw(){
  queued=false;if(!observer)return;index=buildIndex(sourceRows,sourceCounts,knownSlot,new Date(Date.now()+32400000).toISOString().slice(0,10));observer.disconnect();
  try{
   const cards=[...document.querySelectorAll('#weeks .cell[data-date][data-meal]'),...document.querySelectorAll('#shBody .alt2')];
   for(const card of cards){
    const old=card.querySelector(':scope > .chef-combo-rating');
    const names=card.matches('.cell')?[...card.querySelectorAll(':scope > .mn,:scope > .it')].map(e=>e.textContent.trim()):[...card.querySelectorAll('.altl')].map(e=>e.textContent.trim());
    const rating=index.get(signature(names,knownSlot));
    if(!rating){old?.remove();continue;}
    const badge=old||document.createElement('span');badge.className='chef-combo-rating';badge.dataset.rating=rating.label;badge.textContent=rating.label==='인기'?'★ 인기':rating.label;badge.title='조리장 참고 · 이전 조합 평균 좋아요율 '+(Math.round(rating.rate*10)/10)+'%';badge.setAttribute('aria-label',badge.title);if(!old)card.appendChild(badge);
   }
  }finally{observe();}
 }
 function schedule(){if(queued)return;queued=true;requestAnimationFrame(draw);}
 async function refresh(force=false){
  if(document.hidden||flight||(!force&&Date.now()-lastFetch<60000))return;flight=true;lastFetch=Date.now();
  try{const responses=await Promise.all([fetch(API,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)}),fetch(COUNTS,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)})]);if(responses.some(r=>!r.ok))throw Error('connection');const [result,counts]=await Promise.all(responses.map(r=>r.json()));sourceRows=result.rows||[];sourceCounts=counts||{};index=buildIndex(sourceRows,sourceCounts,knownSlot,new Date(Date.now()+32400000).toISOString().slice(0,10));schedule();}catch{sourceRows=[];sourceCounts={};index=new Map();schedule();}finally{flight=false;}
 }
 function start(){if(!document.getElementById('weeks'))return;observer=new MutationObserver(schedule);observe();refresh(true);setInterval(()=>refresh(),60000);window.addEventListener('focus',()=>refresh());document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(true)});window.addEventListener('online',()=>refresh(true));window.addEventListener('offline',()=>{sourceRows=[];sourceCounts={};index=new Map();schedule()});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(globalThis);
