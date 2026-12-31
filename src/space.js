import { PRAYER_METHODS, calculatePrayerTimes, formatPrayerTime } from './prayer-utils.js';
import { getVersePosition, isNarrationId } from './route-data.js';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prayerMethodOptions=()=>PRAYER_METHODS.map(method=>`<option value="${method.id}">${method.label}</option>`).join('');
export function get(key, fallback){try{const value=JSON.parse(localStorage.getItem('salam-'+key));if(value==null)return fallback;if(Array.isArray(fallback))return Array.isArray(value)?value.filter(x=>x&&typeof x==='object'):fallback;if(typeof value!==typeof fallback && fallback!==null)return fallback;return value}catch{return fallback}}
export function set(key,value){try{localStorage.setItem('salam-'+key,JSON.stringify(value));return true}catch{return false}}
export function getLastRead(){
 const value=get('last-read',null);
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const position=getVersePosition(value.surah,value.ayah);
 return position?{...value,...position}:null;
}
export function isSaved(kind,id){return get('saved',[]).some(x=>x.kind===kind&&x.id===id)}
export function toggleSaved(item){const list=get('saved',[]);const found=list.findIndex(x=>x.kind===item.kind&&x.id===item.id);if(found>=0)list.splice(found,1);else list.unshift(item);if(!set('saved',list))return null;return found<0}
export function dashboard(){let hijri='';try{hijri=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(new Date())}catch{hijri='Hijri date unavailable'}const last=getLastRead();return `<section class="dashboard section"><div class="dash-heading"><div><div class="eyebrow">YOUR SPACE, YOUR PACE <span>✦</span></div><h2>A little moment of <em>stillness.</em></h2><p>Everything you need to return to what matters.</p></div><div class="hijri-date"><span>☾ &nbsp; TODAY</span><strong>${esc(hijri)}</strong><small>Calendar date may vary by location</small></div></div><div class="dash-grid"><div class="dash-card journey-card"><span class="dash-icon">✧</span><span class="dash-kicker">YOUR READING JOURNEY</span><h3>${last?'Pick up where you left off.':'Begin your journey.'}</h3><p>${last?esc(last.label):'Open the Quran and use ‘Mark read’ to save your place.'}</p><button class="dash-action" id="resume-reading">${last?'CONTINUE READING':'OPEN THE QURAN'} <span>↗</span></button></div><div class="dash-card prayer-card"><span class="dash-icon">☼</span><span class="dash-kicker">PRAYER TIMES</span><h3>Find your rhythm.</h3><p id="prayer-status">Use your location to calculate today’s prayer times on this device.</p><div id="prayer-results"></div><div class="prayer-options"><label>Method <select id="prayer-method">${prayerMethodOptions()}</select></label><label>Asr <select id="prayer-madhab"><option value="Shafi">Standard</option><option value="Hanafi">Hanafi</option></select></label></div><button class="dash-action" id="get-prayers">USE MY LOCATION <span>↗</span></button><a class="prayer-full-link" href="/prayer">OPEN FULL PRAYER TOOLS ↗</a><small class="prayer-disclaimer">Estimates in your device time zone; verify with your local mosque.</small></div><a class="dash-card saved-card" href="/space"><span class="dash-icon">♡</span><span class="dash-kicker">YOUR PERSONAL SPACE</span><h3>Keep what moves you.</h3><p>Saved verses, hadith, reflections and a little space for remembrance.</p><span class="dash-action">VISIT MY SPACE <span>↗</span></span></a></div></section>`}
export function spaceView(){
 const saved=get('saved',[]),notes=get('notes',[]),last=getLastRead();
 const hadithCount=saved.filter(item=>item.kind==='hadith').length;
 const rounds=get('remembrance-history',[]).length;
 const tasbih=Number(get('tasbih',0));
 const itemMarkup=item=>`<div class="saved-item"><button class="saved-open" data-kind="${esc(item.kind)}" data-id="${esc(item.id)}"><span>${item.kind==='quran'?'QURAN':item.kind==='hadith'?'SAHIH AL-BUKHARI':'SAVED ITEM'}</span><strong>${esc(item.label||item.id)}</strong><small>${item.kind==='hadith'?'Open narration ↗':'Return to reading ↗'}</small></button><button class="remove-saved" data-kind="${esc(item.kind)}" data-id="${esc(item.id)}" aria-label="Remove ${esc(item.label||item.id)} from saved">×</button></div>`;
 return `<main class="space-page section" id="space-root"><div class="space-intro"><div class="eyebrow">YOUR PERSONAL LIBRARY <span>✦</span></div><h1>Your personal <em>sanctuary.</em></h1><p>A gentle place to keep the things you want to return to. Saved verses, narrations, reflections and reading progress stay in this browser.</p></div><div class="library-stats"><div><strong>${saved.length}</strong><span>SAVED ITEMS</span></div><div><strong>${hadithCount}</strong><span>HADITH</span></div><div><strong>${notes.length}</strong><span>REFLECTIONS</span></div><div><strong>${rounds}</strong><span>SAVED ROUNDS</span></div></div><div class="library-toolbar"><button type="button" class="ghost-button" id="export-library">Export library <span>↓</span></button><button type="button" class="quiet-button" id="clear-saved" ${saved.length?'':'disabled'}>Clear saved items</button><span id="library-status" role="status" aria-live="polite"></span></div><div class="space-layout"><div><section class="space-panel saved-panel"><div class="panel-heading"><div><div class="eyebrow">YOUR COLLECTION <span>✦</span></div><h2>Saved for <em>later.</em></h2></div><span class="panel-count" id="saved-total">${saved.length} SAVED</span></div><div class="saved-controls"><label for="saved-filter">Type<select id="saved-filter"><option value="all">All items</option><option value="quran">Quran</option><option value="hadith">Hadith</option></select></label><label for="saved-search">Search<input id="saved-search" type="search" placeholder="Search your collection..."></label></div><div class="saved-list" id="saved-list">${saved.length?saved.map(itemMarkup).join(''):'<p class="empty-space">Your collection is waiting. Save a verse or hadith as you read.</p>'}</div></section><section class="space-panel journal-panel"><div class="panel-heading"><div><div class="eyebrow">A MOMENT TO REFLECT <span>✦</span></div><h2>Your <em>journal.</em></h2></div><span class="panel-count">PRIVATE TO THIS DEVICE</span></div><p class="panel-desc">Write down a thought, a prayer, or something you want to remember.</p><form id="journal-form"><label class="sr-only" for="journal-text">Write a reflection</label><textarea id="journal-text" maxlength="3000" placeholder="What is on your heart today?" required></textarea><button class="gold-button" type="submit">Save reflection <span>↗</span></button></form><div class="notes-list">${notes.map(note=>`<article class="note-item"><div><span>${esc(note.date)}</span><button data-delete-note="${esc(note.id)}" aria-label="Delete reflection">×</button></div><p>${esc(note.text)}</p></article>`).join('')}</div></section></div><aside><section class="space-panel library-progress-panel"><div class="eyebrow">YOUR READING JOURNEY <span>✦</span></div><h2>Continue <em>reading.</em></h2><p class="panel-desc">${last?esc(last.label):'No reading position yet. Mark a verse to begin.'}</p><button type="button" class="gold-button" id="library-resume">${last?'Continue reading':'Open the Quran'} <span>↗</span></button></section><section class="space-panel tasbih-panel"><div class="eyebrow">A MOMENT OF REMEMBRANCE <span>✦</span></div><h2>Digital <em>tasbih.</em></h2><p class="panel-desc">Take a breath and count at your own pace.</p><button id="tasbih-count" class="tasbih-orb" aria-label="Count remembrance"><small>TAP TO COUNT</small><strong>${Number.isFinite(tasbih)&&tasbih>0?Math.floor(tasbih):0}</strong><span>✳</span></button><button id="tasbih-reset" class="quiet-button">Reset counter ↺</button><a class="prayer-full-link" href="/remembrance">OPEN REMEMBRANCE TOOLS ↗</a><p class="library-round-count">${rounds} saved remembrance round${rounds===1?'':'s'}</p></section><section class="space-panel settings-panel"><div class="eyebrow">MAKE IT YOURS <span>✦</span></div><h2>Reading <em>comfort.</em></h2><label>Arabic text size <select id="text-size"><option value="normal">Standard</option><option value="large">Large</option><option value="larger">Extra large</option></select></label><label class="motion-label"><span>Reduce motion<small>Calmer transitions throughout Salam</small></span><input type="checkbox" id="reduce-motion"></label><p class="panel-desc">Settings are saved only in this browser.</p></section></aside></div></main>`;
}
export function applySettings(){document.documentElement.classList.toggle('reduce-motion',get('reduce-motion',false));document.documentElement.dataset.textSize=get('text-size','normal')}
export function bindSpace({openVerse,refresh,navigate}){
 document.querySelectorAll('[data-open-verse]').forEach(button=>button.onclick=()=>{const [surah,ayah]=button.dataset.openVerse.split(':').map(Number);openVerse(surah,ayah)});
 const root=document.querySelector('#space-root');
 if(!root)return;
 const refreshView=()=>{if(typeof refresh==='function')refresh()};
 const showLibraryStatus=message=>{const status=root.querySelector('#library-status');if(status)status.textContent=message};
 const savedList=root.querySelector('#saved-list');
 const openSaved=item=>{
  if(item.kind==='quran'){
   const match=String(item.id).match(/^(\d+):(\d+)$/);
   const position=match&&getVersePosition(match[1],match[2]);
   if(position)openVerse(position.surah,position.ayah);
   return;
  }
  if(item.kind==='hadith'){
   const [book,number]=String(item.id).split('/');
   if(/^\d+$/.test(book)&&isNarrationId(number))navigate(`/books/bukhari/${book}/${number}`);
  }
 };
 const renderSaved=()=>{
  if(!savedList)return;
  const type=root.querySelector('#saved-filter')?.value||'all';
  const query=(root.querySelector('#saved-search')?.value||'').trim().toLowerCase();
  const items=get('saved',[]).filter(item=>(type==='all'||item.kind===type)&&(!query||`${item.label||''} ${item.id||''}`.toLowerCase().includes(query)));
  savedList.innerHTML=items.length?items.map(item=>`<div class="saved-item"><button class="saved-open" data-kind="${esc(item.kind)}" data-id="${esc(item.id)}"><span>${item.kind==='quran'?'QURAN':item.kind==='hadith'?'SAHIH AL-BUKHARI':'SAVED ITEM'}</span><strong>${esc(item.label||item.id)}</strong><small>${item.kind==='hadith'?'Open narration ↗':'Return to reading ↗'}</small></button><button class="remove-saved" data-kind="${esc(item.kind)}" data-id="${esc(item.id)}" aria-label="Remove ${esc(item.label||item.id)} from saved">×</button></div>`).join(''):'<p class="empty-space">No saved items match this view. Try another filter or save something new.</p>';
 };
 if(savedList){
  savedList.onclick=event=>{
   const open=event.target.closest?.('.saved-open');
   const remove=event.target.closest?.('.remove-saved');
   if(open){openSaved({kind:open.dataset.kind,id:open.dataset.id});return}
   if(!remove)return;
   if(toggleSaved({kind:remove.dataset.kind,id:remove.dataset.id})===null){alert('Could not update saved items. Please check browser storage.');return}
   refreshView();
  };
  root.querySelector('#saved-filter').onchange=renderSaved;
  root.querySelector('#saved-search').oninput=renderSaved;
  renderSaved();
 }
 root.querySelector('#clear-saved').onclick=()=>{
  if(!get('saved',[]).length)return;
  if(!confirm('Remove all saved verses and narrations? Your journal and other settings will remain.'))return;
  if(!set('saved',[])){alert('Could not clear saved items. Please check browser storage.');return}
  refreshView();
 };
 root.querySelector('#export-library').onclick=()=>{
  try{
   const payload={version:1,exportedAt:new Date().toISOString(),saved:get('saved',[]),notes:get('notes',[]),lastRead:get('last-read',null),tasbih:Number(get('tasbih',0))||0,remembranceHistory:get('remembrance-history',[])};
   const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
   const url=URL.createObjectURL(blob);
   const link=document.createElement('a');link.href=url;link.download=`salam-library-${new Date().toISOString().slice(0,10)}.json`;link.hidden=true;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),0);
   showLibraryStatus('Library exported as a JSON file.');
  }catch{showLibraryStatus('Export is unavailable in this browser. Please try a current browser.')}
 };
 const resume=root.querySelector('#library-resume');
 if(resume)resume.onclick=()=>{const last=getLastRead();if(last)openVerse(last.surah,last.ayah);else navigate('/quran')};
 const form=root.querySelector('#journal-form');
 if(form)form.onsubmit=event=>{
  event.preventDefault();const text=form.querySelector('textarea').value.trim();if(!text)return;
  const notes=get('notes',[]);const id=globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(16).slice(2)}`;
  notes.unshift({id,date:new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(new Date()),text});
  if(!set('notes',notes)){alert('Could not save your reflection. Please check browser storage.');return}refreshView();
 };
 root.querySelectorAll('[data-delete-note]').forEach(button=>button.onclick=()=>{if(confirm('Delete this reflection?')){if(!set('notes',get('notes',[]).filter(note=>note.id!==button.dataset.deleteNote))){alert('Could not delete your reflection. Please check browser storage.');return}refreshView()}});
 const count=root.querySelector('#tasbih-count');
 if(count)count.onclick=()=>{const current=Number(get('tasbih',0));const n=(Number.isFinite(current)&&current>0?Math.floor(current):0)+1;if(!set('tasbih',n)){alert('Could not save the counter. Please check browser storage.');return}count.querySelector('strong').textContent=n;count.classList.remove('tap');void count.offsetWidth;count.classList.add('tap')};
 const reset=root.querySelector('#tasbih-reset');
 if(reset)reset.onclick=()=>{if(confirm('Reset the tasbih counter?')){if(!set('tasbih',0)){alert('Could not reset the counter. Please check browser storage.');return}if(count)count.querySelector('strong').textContent='0'}};
 const size=root.querySelector('#text-size');
 if(size){size.value=get('text-size','normal');size.onchange=()=>{if(!set('text-size',size.value)){size.value=get('text-size','normal');alert('Could not save your settings. Please check browser storage.');return}applySettings()}}
 const motion=root.querySelector('#reduce-motion');
 if(motion){motion.checked=get('reduce-motion',false);motion.onchange=()=>{if(!set('reduce-motion',motion.checked)){motion.checked=get('reduce-motion',false);alert('Could not save your settings. Please check browser storage.');return}applySettings()}}
}
export function bindDashboard({resume,navigate}){
 const btn=document.querySelector('#resume-reading');
 if(btn)btn.onclick=()=>{const last=getLastRead();if(last)resume(last);else navigate('/quran')};
 const button=document.querySelector('#get-prayers');
 if(!button)return;
 const method=document.querySelector('#prayer-method'),madhab=document.querySelector('#prayer-madhab'),status=document.querySelector('#prayer-status'),results=document.querySelector('#prayer-results');
 const savedMethod=get('prayer-method','MuslimWorldLeague');
 method.value=PRAYER_METHODS.some(item=>item.id===savedMethod)?savedMethod:'MuslimWorldLeague';
 madhab.value=get('prayer-madhab','Shafi')==='Hanafi'?'Hanafi':'Shafi';
 let coords=null;
 function calculate(){
  if(!coords)return;
  try{
   const times=calculatePrayerTimes({latitude:coords.latitude,longitude:coords.longitude,method:method.value,madhab:madhab.value,date:new Date()});
   results.innerHTML=`<div class="prayer-times">${[['Fajr',times.Fajr],['Sunrise',times.Sunrise],['Dhuhr',times.Dhuhr],['Asr',times.Asr],['Maghrib',times.Maghrib],['Isha',times.Isha]].map(([name,time])=>`<div><span>${name}</span><strong>${formatPrayerTime(time)}</strong></div>`).join('')}</div>`;
   status.textContent='Today’s estimated times for your current location.';
   button.textContent='REFRESH LOCATION ↗';
  }catch{results.innerHTML='';status.textContent='Prayer times could not be calculated for this location. Please consult your local mosque.'}
 }
 method.onchange=()=>{set('prayer-method',method.value);calculate()};
 madhab.onchange=()=>{set('prayer-madhab',madhab.value);calculate()};
 button.onclick=()=>{
  if(!navigator.geolocation){status.textContent='Location is not available in this browser.';return}
  status.textContent='Finding your location…';
  navigator.geolocation.getCurrentPosition(position=>{
   if(!button.isConnected)return;
   coords={latitude:position.coords.latitude,longitude:position.coords.longitude};
   calculate();
  },()=>{if(button.isConnected)status.textContent='Location unavailable or permission denied. Please enable location and try again.'},{timeout:10000});
 };
}
