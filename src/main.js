import './style.css';
import { gsap } from 'gsap';
import quran from './data/quran.json';
import { starts, juzNames } from './quran-meta.js';
import { applyRouteMeta } from './seo.js';
import { getVersePosition, normalizePath } from './route-data.js';
import { notFoundView } from './not-found.js';
import { booksView, bindBooks } from './books.js';
import { quranLanding, listenPlayerView, bindListenPlayer, cleanupPlayer } from './quran-modes.js';
import { musaadView, bindMusaad, cleanupMusaad } from './musaad.js';
import { get, set, isSaved, toggleSaved, dashboard, spaceView, applySettings, bindSpace, bindDashboard } from './space.js';
import { learnRoute, learnView, bindLearn } from './learn.js';
import { topicRoute, discoverView } from './discover.js';
import { dailyView, bindDaily } from './daily.js';
import { surahDetailRoute, surahDetailView, quranSearchView, bindQuranSearch } from './quran-explore.js';
import { prayerView, bindPrayer, cleanupPrayer } from './prayer.js';
import { remembranceView, bindRemembrance } from './remembrance.js';
import { hadithView, bindHadith, cleanupHadith } from './hadith.js';
import './learn.css';
import './part-two.css';
import './part-three.css';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tab='surah', query='', reader=null;
let translationLanguage = 'en';
try { translationLanguage = localStorage.getItem('salam-translation') === 'ur' ? 'ur' : 'en'; } catch {}
let urduTranslations;
let readerGeneration = 0;
const app=document.querySelector('#app');
let pendingVerse=null;
let readerReturnFocus=null;
applySettings();
const currentPath=()=>normalizePath(location.pathname);
function canonicalizeLocation(){const path=currentPath();if(path!==location.pathname)history.replaceState(null,'',`${path}${location.search}${location.hash}`);return path}
const playerRoute=path=>path.match(/^\/quran\/listen\/(surah|juz)\/(\d+)$/);
const readerRoute=path=>path.match(/^\/quran\/read\/(surah|juz)\/(\d+)$/);
const validSelection=(type,n)=>Number.isInteger(n)&&(type==='surah'?n>=1&&n<=114:n>=1&&n<=30);
const readerUrl=(type,index)=>`/quran/read/${type}/${type==='surah'?index:index+1}`;
function stopReaderAudio(root=document.querySelector('#reader-root')){
 const audio=root?.querySelector('.audio-bar audio');
 if(!audio)return;
 audio.onerror=null;
 if(!audio.hasAttribute('src'))return;
 audio.pause();
 audio.removeAttribute('src');
 audio.load();
}
function legacyHashPath(){const hash=location.hash;if(!hash||hash==='#purpose')return null;if(hash==='#home')return '/';if(hash==='#explore')return '/quran/read';const seg=hash.slice(1);return/^(quran|books|topics|space|learn|prayer|remembrance|hadith)(\/|$)/.test(seg)?'/'+seg:null}
function migrateLegacyHash(){const target=legacyHashPath();if(target)history.replaceState(null,'',target+location.search)}
function openRoutedReader(){const hit=currentPath().match(/^\/quran\/read\/(surah|juz)\/(\d+)$/);if(hit&&validSelection(hit[1],Number(hit[2])))openReader(hit[1],hit[1]==='surah'?Number(hit[2]):Number(hit[2])-1);else if(pendingVerse){const [s,v]=pendingVerse;pendingVerse=null;openReader('surah',s,v)}}
function handleRouteChange(){canonicalizeLocation();cleanupHadith();cleanupPrayer();cleanupMusaad();cleanupPlayer();closeReader();render();window.scrollTo(0,0);openRoutedReader()}
function navigate(path){const target=normalizePath(path);canonicalizeLocation();if(target===currentPath())return;history.pushState(null,'',target);handleRouteChange()}
document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const link=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!link||link.target==='_blank'||link.hasAttribute('download'))return;let url;try{url=new URL(link.href,location.href)}catch{return}if(url.origin!==location.origin)return;if(url.pathname===location.pathname&&url.hash)return;e.preventDefault();navigate(url.pathname)});
function render(){
 const path=currentPath();
 const player=playerRoute(path);
 const playerOk=player&&validSelection(player[1],Number(player[2]));
 const readerHit=readerRoute(path);
 const readerOk=readerHit&&validSelection(readerHit[1],Number(readerHit[2]));
 const bookMatch=path.match(/^\/books\/bukhari\/(\d+)(?:\/([^/]+))?$/);
 const isBooks=path==='/books'||path==='/books/bukhari'||!!bookMatch;
 const isLanding=path==='/quran';
 const isListen=path==='/quran/listen';
 const isMusaad=path==='/quran/listen/musaad';
 const isQuran=isLanding||path==='/quran/read'||readerOk||isListen||isMusaad||!!playerOk;
 const isSpace=path==='/space';
 const isPrayer=path==='/prayer';
 const isRemembrance=path==='/remembrance';
 const isHadith=path==='/hadith';
 const learn=learnRoute(path), isLearn=path==='/learn'||path.startsWith('/learn/');
 const topic=topicRoute(path), isTopics=path==='/topics'||path.startsWith('/topics/');
 const surahDetail=surahDetailRoute(path), isSurahDetail=path.startsWith('/quran/surah/');
 const isSearch=path==='/quran/search';
 const isHome=path==='/';
 const isKnown=isHome||isQuran||isBooks||isSpace||isPrayer||isRemembrance||isHadith||isTopics||isLearn||isSearch||isSurahDetail;
 applyRouteMeta(path,{narrationPending:Boolean(bookMatch?.[2])});
 app.innerHTML=`
<header class="header"><a class="logo" href="/" aria-label="Salam home"><span class="logo-icon">۞</span><span>SALAM<small>BY SAFARI</small></span></a><nav class="main-nav" id="main-nav"><a href="/" class="${isHome?'nav-active':''}">Home</a><a href="/quran" class="${(isQuran||isSearch||isSurahDetail)?'nav-active':''}">The Holy Quran</a><a href="/books" class="${isBooks||isHadith?'nav-active':''}">Books</a><a href="/learn" class="${isLearn?'nav-active':''}">Learn</a><a href="/topics" class="${isTopics?'nav-active':''}">Discover</a><a href="/space" class="${isSpace?'nav-active':''}">My space</a></nav><a href="/quran" class="header-button">Enter the Quran <span>↗</span></a><button class="mobile-menu" aria-label="Open navigation" aria-expanded="false" aria-controls="main-nav">☰</button></header>
${isPrayer?prayerView():isRemembrance?remembranceView():isLearn?(learn?learnView(learn):notFoundView()):isTopics?(topic?discoverView(topic):notFoundView()):isSearch?quranSearchView():isSurahDetail?(surahDetail?surahDetailView(surahDetail):notFoundView()):isSpace?spaceView():isHadith?hadithView():isBooks?booksView(path):isLanding?quranLanding():isMusaad?musaadView():playerOk?listenPlayerView(player[1],Number(player[2]),quran,starts,juzNames):isQuran?`<main class="quran-page"><section class="explore section" id="explore"><div class="quran-intro"><div><a class="back-link mode-back" href="/quran">← Back to the Quran</a><div class="eyebrow">${isListen?'A MOMENT TO LISTEN':'YOUR JOURNEY STARTS HERE'} <span>✦</span></div><h1>${isListen?'Listen & <em>connect.</em>':'The Holy <em>Quran.</em>'}</h1><p>${isListen?'Choose a Surah or Parah, and let the recitation accompany your day.':'A place to read, reflect, and reconnect. Find your way through every Surah and Parah.'}</p></div><div class="quran-intro-symbol">۞<span>THE NOBLE QURAN</span></div></div>${isListen?`<a class="musaad-feature" href="/quran/listen/musaad"><div class="musaad-feature-mark">♫</div><div><span>FEATURED RECITER &nbsp; ✦</span><strong>Abdul Rahman <em>Musaad.</em></strong><small>Explore 48 available recordings, including selected verses.</small></div><span class="musaad-feature-arrow">↗</span></a>`:''}<div class="library-panel"><div class="section-top"><div><div class="eyebrow">${isListen?'THE LISTENING LIBRARY':'EXPLORE THE QURAN'} <span>✦</span></div><h2>Find your <em>beginning.</em></h2><p>Choose a Surah or Parah to start ${isListen?'listening':'reading'}.</p></div><div class="section-arabic">الْقُرْآنُ الْكَرِيمُ</div></div><div class="explore-toolbar"><div class="tabs"><button class="tab ${tab==='surah'?'active':''}" data-tab="surah">Surah <span>114</span></button><button class="tab ${tab==='juz'?'active':''}" data-tab="juz">Parah / Juz <span>30</span></button></div><label class="search"><span>⌕</span><input id="search" value="${esc(query)}" placeholder="Search ${tab==='surah'?'surah':'parah'}..." aria-label="Search ${tab}"><kbd>⌘ K</kbd></label></div><div class="collection-label"><span>${tab==='surah'?'ALL SURAHS':'ALL PARAHS'}</span><span>${tab==='surah'?'CHAPTERS OF THE HOLY QURAN':'THIRTY PARTS OF THE HOLY QURAN'}</span></div><div class="cards">${tab==='surah'?surahCards():juzCards()}</div><div class="collection-end"><span>✦</span> THE JOURNEY IS YOURS TO BEGIN <span>✦</span></div></div></section></main>`:isKnown?`<main id="home"><section class="hero"><div class="hero-overlay"></div><div class="hero-glow glow-one"></div><div class="hero-glow glow-two"></div><div class="hero-content"><div class="hero-kicker"><span class="kicker-dot"></span> YOUR SPACE FOR SPIRITUAL CONNECTION</div><h1>A little more<br><em>peace</em> in your day<span class="hero-period">.</span></h1><p>Step away from the noise and into a space made for reflection, connection, and finding your way back to what matters.</p><div class="hero-actions"><a class="gold-button" href="/quran">Explore the Quran <span>↗</span></a><a class="ghost-button" href="#purpose"><span class="play">↓</span> Discover Salam</a></div><div class="hero-trust"><span class="trust-stars">✦ &nbsp; ✦ &nbsp; ✦</span><span>A quieter moment, whenever you need it.</span></div></div><div class="floating-card"><span class="floating-icon">✳</span><div><small>YOUR MOMENT OF STILLNESS</small><strong>Find your calm.</strong><p>Take a breath. Be present.</p></div><span class="floating-sparkle">✦</span></div><div class="hero-bottom"><span>SCROLL TO DISCOVER <span class="scroll-line"></span></span><span>MADE FOR YOUR JOURNEY &nbsp; ✦ &nbsp; سَلَام</span></div></section>
${dailyView()}${dashboard()}<section class="intro section" id="purpose"><div class="intro-ornament">✳</div><div class="intro-copy"><div class="eyebrow">A SANCTUARY FOR THE SOUL <span>✦</span></div><h2>Come as you are.<br>Leave a little <em>lighter.</em></h2></div><div class="intro-text"><p>Life moves fast. Salam is a gentle invitation to slow down, reconnect with your faith, and make room for the moments that bring you peace.</p><a href="/quran">BEGIN YOUR JOURNEY <span>↗</span></a></div></section>
<section class="home-features section"><div class="features-heading"><div><div class="eyebrow">A SPACE MADE WITH INTENTION <span>✦</span></div><h2>A moment for <em>yourself.</em></h2></div><p>Thoughtfully designed for the moments that matter most.</p></div><div class="feature-grid"><a href="/quran" class="feature-card"><span class="feature-icon">☾</span><small>01 / READ</small><h3>Find your starting point.</h3><p>Explore the Holy Quran by Surah or Parah, at your own pace.</p><span class="feature-link">EXPLORE THE QURAN ↗</span></a><a href="/quran" class="feature-card"><span class="feature-icon">✧</span><small>02 / REFLECT</small><h3>Read in your language.</h3><p>Spend time with the words and their English or Urdu translation.</p><span class="feature-link">OPEN THE READER ↗</span></a><div class="feature-card feature-note"><span class="feature-icon">✳</span><small>03 / RETURN</small><h3>Make space for peace.</h3><p>A calm corner to return to, one meaningful moment at a time.</p><span class="feature-link">ALWAYS HERE FOR YOU ✦</span></div></div></section>
<section class="closing section"><div class="closing-mark">۞</div><div><div class="eyebrow">A MOMENT JUST FOR YOU <span>✦</span></div><h2>Your journey, at <em>your pace.</em></h2><p>Make a little room for reflection today.</p></div><a href="/quran" class="gold-button">Enter the Quran <span>↗</span></a></section></main>`:notFoundView()}
<footer><a class="logo footer-logo" href="/"><span class="logo-icon">۞</span><span>SALAM<small>BY SAFARI</small></span></a><p>A peaceful space for your spiritual journey.</p><div>MADE WITH INTENTION &nbsp; ✦ &nbsp; ASSALAMU ALAIKUM</div></footer><div id="reader-root"></div>`;
 bind();
 if(isBooks)bindBooks(path);
 if(isMusaad)bindMusaad(quran);
 if(playerOk)bindListenPlayer(player[1],Number(player[2]),quran,starts);
 bindSpace({openVerse,refresh:render,navigate});
 if(isPrayer)bindPrayer();
 if(isRemembrance)bindRemembrance();
 if(isHadith)bindHadith();
 if(isLearn)bindLearn(learn);
 if(isSearch)bindQuranSearch({openVerse,openReader:(type,index)=>navigate(`/quran/read/${type}/${index}`)});
 bindDaily({openVerse});
 bindDashboard({resume:last=>openVerse(last.surah,last.ayah),navigate});
 animateCards();
}
function surahCards(){const items=quran.filter(s=>`${s.id} ${s.transliteration} ${s.translation} ${s.name}`.toLowerCase().includes(query.toLowerCase()));return items.length?items.map(s=>`<button class="card" ${currentPath()==='/quran/listen'?'data-listen-surah':'data-read-surah'}="${s.id}"><span class="number">${String(s.id).padStart(2,'0')}</span><span class="card-name"><strong>${esc(s.transliteration)}</strong><small>${esc(s.translation)} <i>·</i> ${s.total_verses} VERSES</small></span><span class="card-arabic">${esc(s.name)}</span><span class="card-arrow">↗</span></button>`).join(''):'<div class="no-results">No surahs found. Try another search.</div>'}
function juzCards(){const items=starts.map((p,i)=>({p,i,name:juzNames[i]})).filter(x=>`${x.i+1} ${x.name}`.toLowerCase().includes(query.toLowerCase()));return items.length?items.map(({p,i,name})=>`<button class="card" ${currentPath()==='/quran/listen'?'data-listen-juz':'data-read-juz'}="${i}"><span class="number">${String(i+1).padStart(2,'0')}</span><span class="card-name"><strong>${esc(name)}</strong><small>PARAH ${i+1} <i>·</i> BEGINS ${esc(quran[p[0]-1].transliteration)} ${p[1]}</small></span><span class="card-arabic">الجزء ${i+1}</span><span class="card-arrow">↗</span></button>`).join(''):'<div class="no-results">No parahs found. Try another search.</div>'}
function bind(){document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;query='';render()});const search=document.querySelector('#search');if(search)search.oninput=e=>{query=e.target.value;const pos=e.target.selectionStart;document.querySelector('.cards').innerHTML=tab==='surah'?surahCards():juzCards();bindReaders();search.setSelectionRange(pos,pos)};bindReaders();const menu=document.querySelector('.mobile-menu');menu.onclick=()=>{const open=document.querySelector('.main-nav').classList.toggle('open');menu.setAttribute('aria-expanded',String(open))}}
window.addEventListener('popstate',handleRouteChange);
window.addEventListener('hashchange',()=>{const target=legacyHashPath();if(target){history.replaceState(null,'',target);handleRouteChange();return}if(location.hash==='#purpose'){if(!document.querySelector('#purpose')){navigate('/');setTimeout(()=>document.querySelector('#purpose')?.scrollIntoView(),0)}else document.querySelector('#purpose').scrollIntoView()}});
function bindReaders(){document.querySelectorAll('[data-listen-surah]').forEach(b=>b.onclick=()=>{navigate(`/quran/listen/surah/${b.dataset.listenSurah}`)});document.querySelectorAll('[data-listen-juz]').forEach(b=>b.onclick=()=>{navigate(`/quran/listen/juz/${Number(b.dataset.listenJuz)+1}`)});document.querySelectorAll('[data-read-surah]').forEach(b=>b.onclick=()=>openReader('surah',Number(b.dataset.readSurah)));document.querySelectorAll('[data-read-juz]').forEach(b=>b.onclick=()=>openReader('juz',Number(b.dataset.readJuz)))}
function openVerse(surah,ayah){const position=getVersePosition(surah,ayah);if(!position)return;const p=currentPath();if(p!=='/quran/read'&&!p.startsWith('/quran/read/')){pendingVerse=[position.surah,position.ayah];navigate('/quran/read')}else openReader('surah',position.surah,position.ayah)}
function openReader(type,index,scrollAyah=null){if(!validSelection(type,type==='surah'?index:index+1))return;stopReaderAudio();const target=readerUrl(type,index);if(currentPath()!==target){history.pushState(null,'',target);applyRouteMeta(target)}if(!document.body.classList.contains('reader-open'))readerReturnFocus=document.activeElement;reader={type,index};const generation=++readerGeneration;const root=document.querySelector('#reader-root');let title,subtitle,verses=[];if(type==='surah'){const s=quran[index-1];title=s.transliteration;subtitle=`SURAH ${s.id} · ${s.translation} · ${s.total_verses} VERSES`;verses=s.verses.map(v=>({...v,surah:s.id}));}else{const start=starts[index],end=starts[index+1]||[115,1];title=`Parah ${index+1} · ${juzNames[index]}`;subtitle=`JUZ ${index+1} · BEGINS ${quran[start[0]-1].transliteration.toUpperCase()} ${start[1]}`;for(const s of quran)for(const v of s.verses)if((s.id>start[0]||s.id===start[0]&&v.id>=start[1])&&(s.id<end[0]||s.id===end[0]&&v.id<end[1]))verses.push({...v,surah:s.id})}
root.innerHTML=`<div class="reader-overlay"><div class="reader" role="dialog" aria-modal="true" aria-labelledby="reader-title"><div class="reader-header"><div><div class="eyebrow">THE HOLY QURAN <span>✦</span></div><h2 id="reader-title">${esc(title)}</h2><p>${esc(subtitle)}</p>${type==='surah'?`<a class="reader-surah-info" href="/quran/surah/${index}">Surah details ↗</a>`:''}</div><button class="reader-close" aria-label="Close reader">×</button></div><div class="reader-body"><div class="reader-controls"><button type="button" id="focus-reader" class="reader-tool">Focus mode</button><label for="translation-language">Translation / ترجمہ</label><select id="translation-language"><option value="en">English</option><option value="ur">اردو</option></select></div><div class="reader-note" role="status" aria-live="polite">Arabic text with translation · Verse-by-verse reading</div>${verses.map(v=>`<article class="verse" id="verse-${v.surah}-${v.id}"><div class="verse-meta"><span>${v.surah}:${v.id}</span><div class="verse-actions"><button data-play="${v.surah}:${v.id}" aria-label="Play recitation for ${v.surah}:${v.id}">▶ Listen</button><button data-mark="${v.surah}:${v.id}" aria-label="Mark ${v.surah}:${v.id} as last read">↗ Mark read</button><button data-save-verse="${v.surah}:${v.id}" aria-label="Save verse ${v.surah}:${v.id}" aria-pressed="${isSaved('quran',`${v.surah}:${v.id}`)}">${isSaved('quran',`${v.surah}:${v.id}`)?'♥ Saved':'♡ Save'}</button></div></div><p class="verse-arabic" dir="rtl" lang="ar">${esc(v.text)} <span>﴿${v.id}﴾</span></p><p class="verse-translation" data-surah="${v.surah}" data-ayah="${v.id}" data-english="${esc(v.translation)}" lang="en">${esc(v.translation)}</p></article>`).join('')}<div class="reader-end">۞</div></div><div class="audio-bar" hidden><span>RECITATION · MISHARY RASHID ALAFASY</span><audio controls preload="none"></audio><button id="close-audio" aria-label="Close audio">×</button><small>Audio requires an internet connection.</small></div><div class="reader-nav"><button ${index<=(type==='surah'?1:0)?'disabled':''} data-step="-1">← Previous ${type==='surah'?'surah':'parah'}</button><button ${index>=(type==='surah'?114:29)?'disabled':''} data-step="1">Next ${type==='surah'?'surah':'parah'} →</button></div></div></div>`;document.body.classList.add('reader-open');root.querySelector('.reader-close').onclick=()=>closeReader(true);root.querySelector('.reader-overlay').onclick=e=>{if(e.target===e.currentTarget)closeReader(true)};root.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>openReader(type,index+Number(b.dataset.step)));root.querySelector('.reader-close').focus();
 root.querySelector('#focus-reader').onclick=e=>{root.querySelector('.reader').classList.toggle('focus-mode');e.currentTarget.textContent=root.querySelector('.reader').classList.contains('focus-mode')?'Exit focus':'Focus mode'};
 root.querySelectorAll('[data-save-verse]').forEach(b=>b.onclick=()=>{const id=b.dataset.saveVerse;const saved=toggleSaved({kind:'quran',id,label:`Quran ${id}`});if(saved===null){alert('Could not update saved items. Please check browser storage.');return}b.textContent=saved?'♥ Saved':'♡ Save';b.setAttribute('aria-pressed',String(saved))});
 root.querySelectorAll('[data-mark]').forEach(b=>b.onclick=()=>{const [surah,ayah]=b.dataset.mark.split(':').map(Number);if(set('last-read',{surah,ayah,label:`${quran[surah-1].transliteration} · ${surah}:${ayah}`})){b.textContent='✓ Marked';}else alert('Could not save your place in this browser.')});
 root.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>{const [surah,ayah]=b.dataset.play.split(':').map(Number);const bar=root.querySelector('.audio-bar'),audio=bar.querySelector('audio');bar.hidden=false;bar.querySelector('span').textContent=`RECITATION · MISHARY RASHID ALAFASY · ${surah}:${ayah}`;bar.querySelector('small').textContent='Audio requires an internet connection.';audio.onerror=()=>{bar.querySelector('small').textContent='Unable to load audio. Check your connection and try again.'};audio.src=`https://everyayah.com/data/Alafasy_128kbps/${String(surah).padStart(3,'0')}${String(ayah).padStart(3,'0')}.mp3`;audio.play().catch(()=>{bar.querySelector('small').textContent='Unable to play audio. Check your connection or press play.'})});
 root.querySelector('#close-audio').onclick=()=>{stopReaderAudio(root);root.querySelector('.audio-bar').hidden=true};
 if(scrollAyah)requestAnimationFrame(()=>root.querySelector(`#verse-${index}-${scrollAyah}`)?.scrollIntoView({block:'start'}));
 const select=root.querySelector('#translation-language');select.value=translationLanguage;select.onchange=()=>setTranslation(select.value,generation);if(translationLanguage==='ur')setTranslation('ur',generation)}
async function setTranslation(language,generation){
 const root=document.querySelector('#reader-root');
 const note=root.querySelector('.reader-note');
 const select=root.querySelector('#translation-language');
 if(!note || !select) return;
 // Invalidate older asynchronous requests when switching languages.
 const request=++translationRequest;
 if(language==='ur' && !urduTranslations){
  note.textContent='Loading Urdu translation…';
  try { urduTranslations=(await import('./data/urdu.json')).default; }
  catch { if(generation===readerGeneration && request===translationRequest){select.value='en';translationLanguage='en';try{localStorage.setItem('salam-translation','en')}catch{}note.textContent='Urdu translation could not be loaded. Please try again.';} return; }
 }
 if(generation!==readerGeneration || request!==translationRequest) return;
 root.querySelectorAll('.verse-translation').forEach(el=>{
  el.textContent=language==='ur' ? urduTranslations[Number(el.dataset.surah)-1][Number(el.dataset.ayah)-1] : el.dataset.english;
  el.lang=language;el.dir=language==='ur'?'rtl':'ltr';
 });
 translationLanguage=language;
 try { localStorage.setItem('salam-translation',language); } catch {}
 note.textContent=language==='ur'?'Arabic text with Urdu translation · Verse-by-verse reading':'Arabic text with English translation · Verse-by-verse reading';
}
let translationRequest=0;
function closeReader(syncUrl=false){readerGeneration++;const root=document.querySelector('#reader-root');if(!root)return;stopReaderAudio(root);const wasOpen=document.body.classList.contains('reader-open');root.innerHTML='';document.body.classList.remove('reader-open');if(syncUrl&&readerRoute(currentPath())){history.replaceState(null,'','/quran/read');applyRouteMeta('/quran/read')}if(wasOpen&&readerReturnFocus?.isConnected)readerReturnFocus.focus();readerReturnFocus=null}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('reader-open'))closeReader(true);if(e.key==='Tab'&&document.body.classList.contains('reader-open')){const modal=document.querySelector('.reader');const focusable=[...modal.querySelectorAll('button:not(:disabled), select:not(:disabled), audio[controls]')].filter(el=>el.getClientRects().length);if(focusable.length){const first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&(document.activeElement===first||!modal.contains(document.activeElement))){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||!modal.contains(document.activeElement))){e.preventDefault();first.focus()}}}if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!document.querySelector('#search')){navigate('/quran/read');setTimeout(()=>document.querySelector('#search')?.focus(),0)}else{document.querySelector('#search').focus();document.querySelector('#explore').scrollIntoView()}}});migrateLegacyHash();canonicalizeLocation();render();openRoutedReader();if(location.hash==='#purpose')document.querySelector('#purpose')?.scrollIntoView();if(document.querySelector('.hero-content')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!get('reduce-motion',false))gsap.from('.hero-content > *',{opacity:0,y:20,duration:.8,stagger:.12,ease:'power2.out'});

function animateCards(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||get('reduce-motion',false)||!matchMedia('(hover: hover)').matches)return;
 document.querySelectorAll('.dash-card,.topic-card,.cinema-card,.mode-card').forEach(card=>{
  let frame=0,position=null,rect=null;
  card.addEventListener('pointerenter',()=>{rect=card.getBoundingClientRect()});
  card.addEventListener('pointermove',e=>{position={x:e.clientX,y:e.clientY};if(frame)return;frame=requestAnimationFrame(()=>{frame=0;if(!rect||!position)return;gsap.to(card,{rotationY:((position.x-rect.left)/rect.width-.5)*5,rotationX:(.5-(position.y-rect.top)/rect.height)*5,transformPerspective:900,duration:.6,ease:'power2.out',overwrite:'auto'})})});
  card.addEventListener('pointerleave',()=>{if(frame)cancelAnimationFrame(frame);frame=0;rect=null;gsap.to(card,{rotationX:0,rotationY:0,duration:.9,ease:'elastic.out(1,.55)',overwrite:'auto'})});
 });
}
