/* Student survey bridge. Read-only to menu state: no Firebase or save mutations. */
(function(){
 'use strict';
 const ORIGIN='https://bareun-meal-likes.angie02080925.chatgpt.site';
 const status=new Map(),flights=new Set();let scheduled=false;
 const style=document.createElement('style');style.textContent='.student-results-link{color:#e34250!important;font-size:20px!important;text-decoration:none;padding:5px 12px 5px 4px;border-right:1px solid #e1e7e6;margin-right:5px;line-height:1}.student-publish{border:1px solid #ccd6e3;background:white;color:#476484;border-radius:7px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer;margin-left:7px}.student-publish.published{background:#2863a1;color:white;border-color:#2863a1}.student-publish:disabled{opacity:.5;cursor:default}';document.head.appendChild(style);
 function current(ws){try{return typeof S!=='undefined'&&S.confirmed&&S.confirmed[ws]}catch{return null}}
 async function refresh(ws){if(flights.has(ws))return;flights.add(ws);try{const r=await fetch(ORIGIN+'/api/publication?week='+encodeURIComponent(ws),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error('status');const j=await r.json();status.set(ws,{at:j.publication?.sourceAt||0,checked:Date.now()});}catch{status.set(ws,{at:0,checked:Date.now()})}finally{flights.delete(ws);draw()}}
 function draw(){
  const stock=document.getElementById('stockBtn');if(stock&&!document.getElementById('studentResultsLink')){const a=document.createElement('a');a.id='studentResultsLink';a.className='student-results-link food-tool';a.href=ORIGIN+'/staff';a.target='_blank';a.rel='noopener';a.title='좋아요 결과';a.setAttribute('aria-label','좋아요 결과');a.textContent='♥';stock.before(a)}
  document.querySelectorAll('#weeks .wkh').forEach(head=>{const cf=head.querySelector('.cfbtn');if(!cf)return;const match=(cf.getAttribute('onclick')||'').match(/confirmWeek\('([0-9-]+)'\)/);let btn=head.querySelector('.student-publish');if(!match){if(btn)btn.disabled=true;return}const ws=match[1];if(!btn){btn=document.createElement('button');btn.className='student-publish';btn.type='button';btn.textContent='학생공개';btn.dataset.week=ws;cf.after(btn);btn.addEventListener('click',()=>{const c=current(ws);if(!c||!cf.classList.contains('done')||cf.disabled)return;window.open(ORIGIN+'/publish?week='+encodeURIComponent(ws)+'&at='+encodeURIComponent(c.at),'_blank');})}const c=current(ws),ready=!!c&&cf.classList.contains('done')&&!cf.disabled;btn.disabled=!ready;const published=ready&&status.get(ws)?.at===c.at;btn.classList.toggle('published',published);btn.setAttribute('aria-pressed',String(published));btn.title=ready?'확정된 식단을 학생에게 공개':'먼저 식단 확정을 완료해 주세요';if(!status.has(ws))refresh(ws)});
 }
 function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;draw()})}
 const weeks=document.getElementById('weeks');if(weeks)new MutationObserver(schedule).observe(weeks,{childList:true});
 window.addEventListener('message',e=>{if(e.origin!==ORIGIN||e.data?.type!=='bareun-student-published')return;const ws=e.data.week;if(/^\d{4}-\d{2}-\d{2}$/.test(ws))refresh(ws)});
 window.addEventListener('focus',()=>{for(const ws of status.keys())refresh(ws);draw()});
 setInterval(()=>{if(!document.hidden)for(const ws of status.keys())refresh(ws)},30000);draw();
})();
