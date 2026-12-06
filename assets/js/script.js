/* ShajarDost.com - Main JS */
(function(){
'use strict';
const SITE_URL='https://shajardost.com';

// Nav toggle
const navToggle=document.getElementById('navToggle'),navMenu=document.getElementById('navMenu');
if(navToggle){navToggle.addEventListener('click',()=>{navToggle.classList.toggle('active');navMenu.classList.toggle('open');});}

// Header scroll + back-top
const header=document.getElementById('siteHeader'),backTop=document.getElementById('backTop');
window.addEventListener('scroll',()=>{
  if(window.scrollY>20){if(header)header.classList.add('scrolled');if(backTop)backTop.classList.add('show');}
  else{if(header)header.classList.remove('scrolled');if(backTop)backTop.classList.remove('show');}
},{passive:true});
if(backTop){backTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));}

// Lead backup capture: har Web3Forms form submit par lead Cloudflare KV mein bhi save
// hoti hai (fire-and-forget) — agar email fail ho jaye to lead phir bhi zaya nahi hogi.
// Native form submission (email + redirect) bilkul normal chalti rehti hai.
document.addEventListener('submit',function(e){
  var f=e.target;
  if(!f||!f.action||f.action.indexOf('api.web3forms.com')===-1)return;
  // v1.0.29: data-ref forms — pehle /api/lead se SD-reference le kar thank-you par dikhate hain
  if(f.hasAttribute('data-ref'))return;
  try{
    var fd=new FormData(f);
    fd.append('_source',location.pathname);
    fetch('/api/lead',{method:'POST',body:fd,keepalive:true}).catch(function(){});
  }catch(err){}
},true);

// v1.0.29 — SD-reference on screen: data-ref wale forms (Free Plants page) pehle
// /api/lead ko await karte hain, ref sessionStorage mein save, phir native submit —
// thank-you page par "Aap ka reference: SD-XXXXXX" show hota hai.
// Fail-open: /api/lead slow/fail ho to 2.5s me submit phir bhi ho jata hai.
document.addEventListener('submit',function(e){
  var f=e.target;
  if(!f||!f.action||f.action.indexOf('api.web3forms.com')===-1)return;
  if(!f.hasAttribute('data-ref'))return;
  if(f.dataset.refSent==='1')return;
  e.preventDefault();
  f.dataset.refSent='1';
  var done=false;
  function go(){if(done)return;done=true;try{f.submit()}catch(x){}}
  try{
    var fd=new FormData(f);
    fd.append('_source',location.pathname);
    var t=setTimeout(go,2500);
    fetch('/api/lead',{method:'POST',body:fd,keepalive:true})
      .then(function(r){return r.ok?r.json():null})
      .then(function(j){
        clearTimeout(t);
        if(j&&j.ref){try{sessionStorage.setItem('sd_ref',j.ref)}catch(x){}}
        go();
      })
      .catch(function(){clearTimeout(t);go()});
  }catch(err){go()}
},true);

// v1.0.32: SW registration REMOVED — sw.js kabhi exist nahi karta tha,
// har page load par /sw.js 404 deta tha (GSC 404 noise + wasted requests).
})();

/* ===== v1.0.31 — Global site search (static index: /search-index.json, zero backend) ===== */
(function(){
'use strict';
var openBtns=document.querySelectorAll('.js-search-open');
if(!openBtns.length)return;
var overlay,input,resultsEl,idxPromise,lastBtn=null,cur='',sel=0;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function load(){
  if(!idxPromise){
    idxPromise=fetch('/search-index.json').then(function(r){if(!r.ok)throw new Error('idx');return r.json()})
    .catch(function(){idxPromise=null;return{pages:[]}});
  }
  return idxPromise;
}
function build(){
  overlay=document.createElement('div');
  overlay.className='search-overlay';overlay.hidden=true;
  overlay.innerHTML='<div class="search-modal" role="dialog" aria-modal="true" aria-label="Website search">'
    +'<div class="search-top"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>'
    +'<input id="searchInput" type="search" placeholder="Search&hellip; misaal: Miyawaki, free plants, donate" autocomplete="off" spellcheck="false" aria-label="Search">'
    +'<button type="button" class="search-close" aria-label="Band karein">&#10005;</button></div>'
    +'<div class="search-results" id="searchResults"></div>'
    +'<div class="search-hint">&uarr;&darr; chalna &middot; Enter kholein &middot; Esc band</div></div>';
  document.body.appendChild(overlay);
  input=overlay.querySelector('#searchInput');
  resultsEl=overlay.querySelector('#searchResults');
  input.addEventListener('input',function(){cur=input.value;run()});
  input.addEventListener('keydown',function(e){
    var items=resultsEl.querySelectorAll('.search-hit');
    if(e.key==='Escape'){close();return}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(items.length){sel=(sel+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;for(var i=0;i<items.length;i++)items[i].classList.toggle('active',i===sel);items[sel].scrollIntoView({block:'nearest'})}return}
    if(e.key==='Enter'){var a=items[sel]||items[0];if(a){var h=a.getAttribute('href');close();location.href=h}}
  });
  overlay.addEventListener('mousedown',function(e){if(e.target===overlay)close()});
  overlay.querySelector('.search-close').addEventListener('click',close);
}
function score(q,p){
  var t=(p.t||'').toLowerCase(),d=(p.d||'').toLowerCase(),h=(p.h||'').toLowerCase(),s=0;
  if(t===q)s+=120;else if(t.indexOf(q)===0)s+=80;else if(t.indexOf(q)>-1)s+=50;
  if(h.indexOf(q)>-1)s+=25;
  if(d.indexOf(q)>-1)s+=15;
  if(q.indexOf(' ')>-1){
    var ws=q.split(/\s+/),ok=true;
    for(var i=0;i<ws.length;i++){if((t+' '+h+' '+d).indexOf(ws[i])===-1){ok=false;break}}
    if(ok)s+=35;
  }
  return s;
}
function run(){
  var q=input.value.trim().toLowerCase();
  load().then(function(idx){
    if(input.value.trim().toLowerCase()!==q)return;
    var pages=(idx&&idx.pages)||[];
    if(!q){resultsEl.innerHTML='<div class="search-empty">Likhna shuru karein &mdash; misaal: <b>Miyawaki</b>, <b>free plants</b>, <b>donate</b>, <b>neem</b>, <b>volunteer</b></div>';return}
    var hits=[];
    for(var i=0;i<pages.length;i++){var s=score(q,pages[i]);if(s>10)hits.push([s,pages[i]])}
    hits.sort(function(a,b){return b[0]-a[0]});
    if(!hits.length){resultsEl.innerHTML='<div class="search-empty">Kuch nahi mila "<b>'+esc(q)+'</b>" &mdash; misaal try karein: Miyawaki, plants, donate</div>';return}
    var html='';
    for(var j=0;j<Math.min(hits.length,8);j++){
      var p=hits[j][1];
      html+='<a class="search-hit'+(j===0?' active':'')+'" href="'+esc(p.u)+'"><span class="search-type">'+esc(p.g||'Page')+'</span><span class="search-title">'+esc(p.t)+'</span>'+(p.d?'<span class="search-desc">'+esc(p.d.slice(0,110))+'&hellip;</span>':'')+'</a>';
    }
    resultsEl.innerHTML=html;sel=0;
  });
}
function open(btn){
  lastBtn=btn||null;
  if(!overlay)build();
  overlay.hidden=false;document.body.style.overflow='hidden';
  input.value='';cur='';run();load();
  setTimeout(function(){input.focus()},30);
}
function close(){
  if(overlay)overlay.hidden=true;
  document.body.style.overflow='';
  if(lastBtn)try{lastBtn.focus()}catch(e){}
}
for(var b=0;b<openBtns.length;b++){(function(btn){btn.addEventListener('click',function(){open(btn)})})(openBtns[b])}
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&overlay&&!overlay.hidden){close();return}
  if(e.key==='/'&&(!overlay||overlay.hidden)){
    var a=document.activeElement;
    if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.tagName==='SELECT'||a.isContentEditable))return;
    e.preventDefault();open(null);
  }
});
})();
