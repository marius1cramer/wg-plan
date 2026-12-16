import { initializeApp } from "firebase/app";
import { initializeFirestore, persistentLocalCache, doc as fdoc, collection as fcol, setDoc, updateDoc, deleteDoc, addDoc, onSnapshot as fsnap } from "firebase/firestore";
import { firebaseConfig } from "./config.js";


// Ohne Firebase-Zugangsdaten: lokaler Speicher auf dem Handy, gleiche Schnittstelle
function makeLocalDb(){
  const KEY='wg-localdb';let store={};try{store=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
  const subs=[];const meta={fromCache:false,hasPendingWrites:false};
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}subs.forEach(f=>f())};
  const snap=(path)=>{const id=path.split('/').pop();const v=store[path];return{id,exists:v!==undefined,data:()=>v,metadata:meta}};
  const doc=p=>({set:async d=>{store[p]=JSON.parse(JSON.stringify(d));save()},update:async d=>{store[p]=Object.assign({},store[p],d);save()},delete:async()=>{delete store[p];save()},
    onSnapshot:(n)=>{const f=()=>n(snap(p));subs.push(f);setTimeout(f,0);return()=>{}}});
  return{doc,collection:c=>({add:async d=>{const id=Date.now().toString(36)+Math.random().toString(36).slice(2,8);await doc(c+'/'+id).set(d)},
    onSnapshot:(n)=>{const f=()=>n({docs:Object.keys(store).filter(k=>k.startsWith(c+'/')&&k.split('/').length===2).map(snap),metadata:meta});subs.push(f);setTimeout(f,0);return()=>{}}})};
}
const LOCAL=!firebaseConfig.projectId||firebaseConfig.projectId==='PLATZHALTER';

// Kleiner Adapter: gleiche Schnittstelle wie vorher, darunter Firestore
function makeDb(){
  const app=initializeApp(firebaseConfig);
  const fs=initializeFirestore(app,{localCache:persistentLocalCache()});
  const wrap=s=>({id:s.id,exists:s.exists(),data:()=>s.data(),metadata:s.metadata});
  const opts={includeMetadataChanges:true};
  return {
    doc(p){const r=fdoc(fs,p);return{
      set:d=>setDoc(r,d),update:d=>updateDoc(r,d),delete:()=>deleteDoc(r),
      onSnapshot:(n,e)=>fsnap(r,opts,s=>n(wrap(s)),e)}},
    collection(p){const r=fcol(fs,p);return{
      add:d=>addDoc(r,d),
      onSnapshot:(n,e)=>fsnap(r,opts,s=>n({docs:s.docs.map(wrap),metadata:s.metadata}),e)}}
  };
}

const ICONS={
kueche:'<svg viewBox="0 0 40 40" class="ic"><rect x="4" y="16" width="32" height="20" rx="4" fill="#4fb3e8"/><rect x="9" y="8" width="4" height="10" rx="2" fill="#ff7a1a"/><circle cx="14" cy="26" r="4" fill="#fff"/><circle cx="26" cy="26" r="4" fill="#fff"/></svg>',
wischen:'<svg viewBox="0 0 40 40" class="ic"><rect x="18" y="3" width="4" height="24" rx="2" fill="#ff7a1a"/><path d="M8 27h24l3 9H5z" fill="#4fb3e8"/></svg>',
kuehl:'<svg viewBox="0 0 40 40" class="ic"><rect x="9" y="3" width="22" height="34" rx="4" fill="#4fb3e8"/><path d="M9 16h22" stroke="#fff" stroke-width="2"/><rect x="25" y="8" width="2.5" height="5" rx="1" fill="#fff"/><rect x="25" y="20" width="2.5" height="7" rx="1" fill="#fff"/></svg>',
muell:'<svg viewBox="0 0 40 40" class="ic"><rect x="8" y="8" width="24" height="4" rx="2" fill="#ff7a1a"/><path d="M10 13h20l-2 23H12z" fill="#4fb3e8"/><path d="M16 17v15M20 17v15M24 17v15" stroke="#fff" stroke-width="2"/></svg>',
sauger:'<svg viewBox="0 0 40 40" class="ic"><path d="M12 4v22" stroke="#ff7a1a" stroke-width="4" stroke-linecap="round"/><rect x="4" y="26" width="18" height="8" rx="3" fill="#4fb3e8"/><circle cx="30" cy="28" r="7" fill="#4fb3e8"/></svg>',
kbad:'<svg viewBox="0 0 40 40" class="ic"><path d="M6 20h28v6a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8z" fill="#4fb3e8"/><path d="M10 20V9a4 4 0 0 1 8 0" stroke="#ff7a1a" stroke-width="3" fill="none"/><text x="29" y="15" font-size="11" font-family="sans-serif" font-weight="700" fill="#ff7a1a" text-anchor="middle">K</text></svg>',
gbad:'<svg viewBox="0 0 40 40" class="ic"><path d="M4 18h32v8a9 9 0 0 1-9 9H13a9 9 0 0 1-9-9z" fill="#4fb3e8"/><path d="M8 18V8a4 4 0 0 1 8 0" stroke="#ff7a1a" stroke-width="3" fill="none"/><text x="29" y="13" font-size="11" font-family="sans-serif" font-weight="700" fill="#ff7a1a" text-anchor="middle">G</text></svg>'
};
const TASKS=[
{id:'kueche',n:'Küche',g:'all'},{id:'wischen',n:'Wischen',g:'all'},{id:'kuehl',n:'Kühlschrank',g:'all'},
{id:'muell',n:'Müll',g:'all'},{id:'sauger',n:'Staubsaugen',g:'all'},
{id:'kbad',n:'Kleines Bad',g:'klein'},{id:'gbad',n:'Großes Bad',g:'gross'}];
const DEF={people:[1,2,3,4,5,6,7].map(i=>({id:'p'+i,name:'Person '+i,bath:i<=4?'klein':'gross'})),offset:0};
const EPOCH=Date.UTC(2026,11,14); // Montag 14.12.2026
const DAY=864e5;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

let ratings={};
let cfg=DEF, draft=null, done={}, items=[], weekShift=0, db=null, canWrite=true, loaded={cfg:false,done:false,items:false};

function todayUTC(){const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())}
function mondayOf(t){const dow=(new Date(t).getUTCDay()+6)%7;return t-dow*DAY}
function curWeek(){return Math.floor((mondayOf(todayUTC())-EPOCH)/(7*DAY))}
function fmt(t){const d=new Date(t);return d.getUTCDate()+'.'+(d.getUTCMonth()+1)+'.'}
function wkey(w){const d=new Date(EPOCH+w*7*DAY);return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0')}
const mod=(a,n)=>((a%n)+n)%n;

function assign(w){
  // Jede Woche: Bad-Leute reihum, die übrigen bekommen je eine der anderen Aufgaben -> jeder genau eine Aufgabe
  const ppl=cfg.people||[], k=w+(+cfg.offset||0), out={};
  const kl=ppl.filter(p=>p.bath==='klein'), gr=ppl.filter(p=>p.bath==='gross');
  out.kbad=kl.length?kl[mod(k,kl.length)]:null;
  out.gbad=gr.length?gr[mod(k,gr.length)]:null;
  const rest=ppl.filter(p=>p!==out.kbad&&p!==out.gbad);
  TASKS.filter(t=>t.g==='all').forEach((t,i)=>{out[t.id]=rest.length?rest[mod(i+k,rest.length)]:null});
  return out;
}

function msg(t){const s=$('status');s.textContent=t||'';s.hidden=!t}

/* Ansicht */
function route(){
  const v=['putzplan','einkauf','ranking','wg'].includes(location.hash.slice(1))?location.hash.slice(1):'putzplan';
  for(const a of document.querySelectorAll('nav a'))a.toggleAttribute('aria-current',a.dataset.v===v),a.dataset.v===v&&a.setAttribute('aria-current','page');
  for(const s of ['putzplan','einkauf','ranking','wg'])$('v-'+s).hidden=s!==v;
  if(v==='wg'&&!draft)startDraft();
}

function renderWho(){
  const me=ls.get('wg-me')||'', ok=cfg.people.some(p=>p.id===me);
  $('who').hidden=ok;
  if(!ok)$('whol').innerHTML=cfg.people.map(p=>`<button type="button" data-me="${esc(p.id)}">${esc(p.name)}</button>`).join('');
}
function renderMe(){renderWho();
  const me=ls.get('wg-me')||'', sel=$('mesel');
  sel.innerHTML='<option value="">– auswählen –</option>'+cfg.people.map(p=>`<option value="${esc(p.id)}"${p.id===me?' selected':''}>${esc(p.name)}</option>`).join('');
}

function renderPlan(){
  const w=curWeek()+weekShift, a=assign(w), key=wkey(w), me=ls.get('wg-me')||'';
  const mon=EPOCH+w*7*DAY;
  $('wtitle').firstChild.textContent=weekShift===0?'Diese Woche':weekShift===1?'Nächste Woche':weekShift===-1?'Letzte Woche':(weekShift>0?'In '+weekShift+' Wochen':'Vor '+(-weekShift)+' Wochen');
  $('wdates').textContent=fmt(mon)+' – '+fmt(mon+6*DAY);
  $('tasks').innerHTML=TASKS.map(t=>{
    const p=a[t.id], d=done[key+'_'+t.id], mine=p&&p.id===me;
    return `<li class="task${mine?' mine':''}${d?' done':''}">${ICONS[t.id]}<div class="tx"><b>${esc(t.n)}</b><span>${p?esc(p.name):'Niemand eingeteilt'}${d&&d.by?' · erledigt von '+esc(d.by):''}</span></div><button class="chk" data-t="${t.id}" aria-label="${esc(t.n)} ${d?'nicht erledigt':'erledigt'}" aria-pressed="${!!d}">${d?'✓':''}</button></li>`;
  }).join('');
  const busy=new Set(Object.values(a).filter(Boolean).map(p=>p.id));
  const free=cfg.people.filter(p=>!busy.has(p.id));
  $('free').innerHTML=free.length?'Frei diese Woche: <strong>'+free.map(p=>esc(p.name)).join(', ')+'</strong>':'';
}

function renderItems(){
  const list=[...items].sort((x,y)=>(x.d.done-y.d.done)||((y.d.at||0)-(x.d.at||0)));
  $('items').innerHTML=list.length?list.map(({id,d})=>`<li class="item${d.done?' done':''}"><button class="chk" data-i="${esc(id)}" aria-label="${esc(d.text)} ${d.done?'zurück auf die Liste':'gekauft'}" aria-pressed="${!!d.done}">${d.done?'✓':''}</button><div class="tx">${esc(d.text)}${d.by?'<small>'+esc(d.by)+'</small>':''}</div><button class="del" data-del="${esc(id)}" aria-label="${esc(d.text)} löschen">✕</button></li>`).join(''):'<li class="empty">Die Liste ist leer.</li>';
  const open=items.filter(i=>!i.d.done).length;
  $('icount').textContent=open+(open===1?' Artikel offen':' Artikel offen');
}

function startDraft(){draft=JSON.parse(JSON.stringify(cfg));renderPeople()}
function renderPeople(){
  $('ppl').innerHTML=draft.people.map((p,i)=>`<div class="p"><input type="text" data-n="${i}" value="${esc(p.name)}" aria-label="Name ${i+1}" maxlength="30"><div class="seg" role="group" aria-label="Bad von ${esc(p.name)}"><button type="button" data-b="${i}" data-v="klein" aria-pressed="${p.bath==='klein'}">Kleines Bad</button><button type="button" data-b="${i}" data-v="gross" aria-pressed="${p.bath==='gross'}">Großes Bad</button></div></div>`).join('');
  updCount();
}
function updCount(){
  const k=draft.people.filter(p=>p.bath==='klein').length, g=draft.people.length-k;
  $('cnt').textContent=`Kleines Bad: ${k} Leute · Großes Bad: ${g} Leute`;
}
function renderAll(){renderMe();renderPlan();renderItems();renderRanking()}


/* Ranking: Fr–So bewertet jede Person die Woche einer anderen (geheime Zuteilung), Ergebnisse ab Montag */
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function targetsOf(w){
  // Sattolo-Mischung: ein einziger Kreis, niemand bewertet sich selbst
  const ids=cfg.people.map(p=>p.id), n=ids.length, perm=ids.map((_,i)=>i), r=rng(w*2654435761+12345);
  for(let i=n-1;i>0;i--){const k=Math.floor(r()*i);[perm[i],perm[k]]=[perm[k],perm[i]]}
  const t={};ids.forEach((id,i)=>t[id]=ids[perm[i]]);return t;
}
function tasksOf(w,pid){const a=assign(w);return TASKS.filter(t=>a[t.id]&&a[t.id].id===pid).map(t=>t.n)}
const rid=(w,pid)=>'r_'+wkey(w)+'_'+pid;
const stars=v=>'★'.repeat(Math.round(v))+'☆'.repeat(5-Math.round(v));
const pname=id=>(cfg.people.find(p=>p.id===id)||{}).name||'?';
function renderRanking(){
  const cw=curWeek(), dow=(new Date().getDay()+6)%7, open=dow>=4, me=ls.get('wg-me')||'';
  let h;
  if(!open)h='<div class="rate"><span class="muted">Bewerten geht ab Freitag. Du bekommst dann geheim eine Person zugeteilt, deren Arbeit du mit 1 bis 5 Sternen bewertest.</span></div>';
  else if(!me)h='<div class="rate"><span class="muted">Wähl zuerst im Tab WG unter „Ich bin“ deinen Namen aus.</span></div>';
  else{
    const tg=targetsOf(cw)[me];
    if(!tg)h='<div class="rate"><span class="muted">Für dich gibt es diese Woche niemanden zu bewerten.</span></div>';
    else{
      const cur=ratings[rid(cw,tg)], v=cur?cur.stars:0, tk=tasksOf(cw,tg);
      h=`<div class="rate"><span class="muted">Du bewertest diese Woche geheim:</span><br><b>${esc(pname(tg))}</b><br><span class="muted">${esc(tk.join(', ')||'keine Aufgabe')}</span><div class="stars" role="group" aria-label="Sterne">${[1,2,3,4,5].map(n=>`<button type="button" data-s="${n}" class="${n<=v?'on':''}" aria-label="${n} Sterne" aria-pressed="${n===v}">★</button>`).join('')}</div><span class="muted">${v?'Gespeichert, du kannst es bis Sonntag ändern.':'Tippe auf die Sterne.'}</span></div>`;
    }
  }
  $('rate').innerHTML=h;
  // letzte Woche
  const lw=cw-1, mon=EPOCH+lw*7*DAY;
  $('lwh').textContent='Letzte Woche ('+fmt(mon)+' – '+fmt(mon+6*DAY)+')';
  const rows=cfg.people.map(p=>({p,r:ratings[rid(lw,p.id)]})).sort((a,b)=>(b.r?b.r.stars:-1)-(a.r?a.r.stars:-1));
  $('lw').innerHTML=rows.map((x,i)=>`<li><span class="pl">${x.r?i+1+'.':''}</span><span class="nm">${esc(x.p.name)}<small>${esc(tasksOf(lw,x.p.id).join(', '))}</small></span><span class="sv">${x.r?'<i>'+stars(x.r.stars)+'</i>':'<span class="muted">nicht bewertet</span>'}</span></li>`).join('');
  // gesamt (nur abgeschlossene Wochen)
  const agg={};for(const k in ratings){const r=ratings[k];if(!r||typeof r.stars!=='number'||!(r.w<cw))continue;(agg[r.target]=agg[r.target]||[]).push(r.stars)}
  const all=cfg.people.map(p=>{const a=agg[p.id]||[];return{p,n:a.length,avg:a.length?a.reduce((x,y)=>x+y,0)/a.length:0}}).sort((a,b)=>b.avg-a.avg||b.n-a.n);
  $('all').innerHTML=all.some(x=>x.n)?all.map((x,i)=>`<li><span class="pl">${x.n?i+1+'.':''}</span><span class="nm">${esc(x.p.name)}<small>${x.n} ${x.n===1?'Bewertung':'Bewertungen'}</small></span><span class="sv">${x.n?'<i>★</i> '+x.avg.toFixed(1).replace('.',','):'–'}</span></li>`).join(''):'<li class="muted">Noch keine abgeschlossene Woche.</li>';
}
$('rate').onclick=e=>{
  const b=e.target.closest('[data-s]');if(!b||!needDb())return;
  const cw=curWeek(), me=ls.get('wg-me'), tg=targetsOf(cw)[me];if(!tg)return;
  const d={w:cw,week:wkey(cw),target:tg,stars:+b.dataset.s,at:Date.now()};
  ratings[rid(cw,tg)]=d;renderRanking();run(db.doc('wg/'+rid(cw,tg)).set(d));
};

/* Events */
addEventListener('hashchange',route);
$('prev').onclick=()=>{weekShift--;renderPlan()};
$('next').onclick=()=>{weekShift++;renderPlan()};
$('mesel').onchange=e=>{ls.set('wg-me',e.target.value);renderMe();renderPlan();renderRanking()};
$('whol').onclick=e=>{const b=e.target.closest('[data-me]');if(!b)return;ls.set('wg-me',b.dataset.me);renderMe();renderPlan();renderRanking()};
function myName(){const me=ls.get('wg-me');const p=cfg.people.find(x=>x.id===me);return p?p.name:''}
function needDb(){if(!db){msg('Keine Verbindung zum Server.');return false}return true}
async function run(p){try{await p}catch(e){console.error(e);msg(e&&e.code==='permission-denied'?'Server verweigert das Speichern (Firestore-Regeln prüfen).':'Speichern fehlgeschlagen. Bitte nochmal versuchen.')}}

$('tasks').onclick=e=>{
  const b=e.target.closest('[data-t]');if(!b||!needDb())return;
  const w=curWeek()+weekShift, id=wkey(w)+'_'+b.dataset.t;
  const ref=db.doc('done/'+id);
  if(done[id]){delete done[id];renderPlan();run(ref.delete())}
  else{const d={week:wkey(w),task:b.dataset.t,by:myName(),at:Date.now()};done[id]=d;renderPlan();run(ref.set(d))}
};
$('addf').onsubmit=e=>{
  e.preventDefault();const t=$('addi').value.trim();if(!t||!needDb())return;
  $('addi').value='';run(db.collection('items').add({text:t,done:false,by:myName(),at:Date.now()}));
};
$('items').onclick=e=>{
  const c=e.target.closest('[data-i]'),x=e.target.closest('[data-del]');
  if(c&&needDb()){const it=items.find(i=>i.id===c.dataset.i);if(it)run(db.doc('items/'+it.id).update({done:!it.d.done}))}
  if(x&&needDb())run(db.doc('items/'+x.dataset.del).delete());
};
$('clear').onclick=()=>{if(!needDb())return;for(const i of items)if(i.d.done)run(db.doc('items/'+i.id).delete())};
$('ppl').oninput=e=>{const i=e.target.dataset.n;if(i!=null){draft.people[i].name=e.target.value;$('savemsg').textContent='Nicht gespeichert'}};
$('ppl').onclick=e=>{const b=e.target.closest('[data-b]');if(!b)return;draft.people[b.dataset.b].bath=b.dataset.v;for(const x of b.parentNode.children)x.setAttribute('aria-pressed',x===b);updCount();$('savemsg').textContent='Nicht gespeichert'};
$('save').onclick=async()=>{
  if(!needDb())return;
  
  const c={people:draft.people.map((p,i)=>({id:p.id||('p'+(i+1)),name:(p.name||'').trim()||'Person '+(i+1),bath:p.bath==='gross'?'gross':'klein'})),offset:+draft.offset||0};
  $('savemsg').textContent='Speichert…';
  try{await db.doc('wg/config').set(c);$('savemsg').textContent='Gespeichert ✓'}catch(e){$('savemsg').textContent='Fehler beim Speichern';console.error(e)}
};

function setTheme(t){document.documentElement.dataset.theme=t;ls.set('wg-theme',t);for(const b of $('theme').children)b.setAttribute('aria-pressed',b.dataset.th===t);const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='light'?'#4fb3e8':'#0f1318'}
$('theme').onclick=e=>{const b=e.target.closest('[data-th]');if(b)setTheme(b.dataset.th)};
setTheme(document.documentElement.dataset.theme==='light'?'light':'dark');
route();renderAll();


/* Datenbank */
(()=>{
  const timer=setTimeout(()=>msg('Server noch nicht erreichbar. Angezeigt wird der letzte Stand auf diesem Handy.'),10000);
  const clearT=()=>{if(loaded.cfg&&loaded.done&&loaded.items){clearTimeout(timer);if(/Server noch nicht/.test($('status').textContent))msg('')}};
  if(LOCAL){clearTimeout(timer);msg('Testversion: Daten bleiben nur auf diesem Handy, noch keine Synchronisation.')}
  try{db=LOCAL?makeLocalDb():makeDb()}catch(e){console.error(e);clearTimeout(timer);msg('Server-Einstellungen fehlen oder sind falsch.');return}
  const fail=e=>{console.error(e);clearTimeout(timer);msg(e&&e.code==='permission-denied'?'Server verweigert den Zugriff (Firestore-Regeln prüfen).':'Verbindung zum Server verloren. App neu öffnen.')};
  db.doc('wg/config').onSnapshot(s=>{
    if(s.exists){const v=s.data();cfg={people:Array.isArray(v.people)&&v.people.length?v.people.map(p=>({id:String(p.id),name:String(p.name||''),bath:p.bath==='gross'?'gross':'klein'})):DEF.people,offset:+v.offset||0}}
    if(!s.metadata.fromCache){loaded.cfg=true;clearT()}
    if($('v-wg').hidden)draft=null;else if($('savemsg').textContent!=='Nicht gespeichert')startDraft();
    renderMe();renderPlan();renderRanking();
  },fail);
  db.collection('wg').onSnapshot(s=>{
    const o={};for(const x of s.docs)if(x.id.startsWith('r_'))o[x.id]=x.data();ratings=o;renderRanking();
  },fail);
  db.collection('done').onSnapshot(s=>{
    const o={};for(const x of s.docs)o[x.id]=x.data();done=o;
    if(!s.metadata.fromCache){loaded.done=true;clearT()}
    renderPlan();
  },fail);
  db.collection('items').onSnapshot(s=>{
    items=s.docs.map(x=>({id:x.id,d:x.data()}));
    if(!s.metadata.fromCache){loaded.items=true;clearT()}
    renderItems();
  },fail);
})();
