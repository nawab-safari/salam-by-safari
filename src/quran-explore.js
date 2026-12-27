import { quran, parseSurahDetailPath } from './route-data.js';
import { esc, normalizeText } from './utils.js';

export const surahDetailRoute = parseSurahDetailPath;

const revelationLabel = surah => surah.type === 'meccan' ? 'Meccan · source label' : surah.type === 'medinan' ? 'Medinan · source label' : 'Not specified';

export function surahDetailView(surah) {
  const firstVerse = surah.verses[0];
  return `<main class="learn-page section surah-detail-page" id="surah-detail-root">
    <nav class="learn-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/quran">The Holy Quran</a><span>/</span><a href="/quran/read">Read</a><span>/</span><span aria-current="page">Surah ${surah.id}</span></nav>
    <section class="surah-detail-hero"><div><div class="eyebrow">SURAH ${String(surah.id).padStart(3, '0')} / AT A GLANCE <span>✦</span></div><h1>${esc(surah.transliteration)}<em>.</em></h1><p>${esc(surah.translation)} · ${surah.total_verses} verses</p><div class="surah-arabic-name" lang="ar" dir="rtl">${esc(surah.name)}</div></div><div class="surah-detail-seal" aria-hidden="true"><span>${String(surah.id).padStart(2, '0')}</span><small>SURAH</small></div></section>
    <div class="surah-detail-layout"><section class="surah-facts"><div class="eyebrow">THE SURAH AT A GLANCE</div><dl><div><dt>Name</dt><dd>${esc(surah.transliteration)}</dd></div><div><dt>Meaning</dt><dd>${esc(surah.translation)}</dd></div><div><dt>Verses</dt><dd>${surah.total_verses}</dd></div><div><dt>Revelation</dt><dd>${esc(revelationLabel(surah))}</dd></div></dl><p class="surah-source-note">Revelation labels follow the bundled Quran data and may differ between scholars and editions.</p></section><aside class="surah-actions-card"><span class="surah-actions-mark">✧</span><h2>Begin with a <em>verse.</em></h2><p>Read the complete surah with English or Urdu translation, or listen to the recitation.</p><div class="surah-actions"><a class="gold-button" href="/quran/read/surah/${surah.id}">Read surah <span>↗</span></a><a class="ghost-button" href="/quran/listen/surah/${surah.id}">Listen <span>♫</span></a></div><button type="button" class="surah-opening" data-open-verse="${surah.id}:1">Open the first verse in context <span>↗</span></button></aside></div>
    <section class="surah-opening-preview"><div class="learn-section-heading"><div><div class="eyebrow">A FIRST GLIMPSE</div><h2>The opening <em>verse.</em></h2></div><a href="/quran/read/surah/${surah.id}">Read the full surah ↗</a></div><p class="surah-preview-arabic" lang="ar" dir="rtl">${esc(firstVerse.text)} <span>﴿1﴾</span></p><p>${esc(firstVerse.translation)}</p></section>
  </main>`;
}

export function searchQuran(query) {
  const normalized = normalizeText(query);
  if (!normalized) return { surahs: [], verses: [], total: 0 };
  const surahs = quran.filter(surah => normalizeText(`${surah.id} ${surah.name} ${surah.transliteration} ${surah.translation} ${surah.type}`).includes(normalized));
  const verses = [];
  for (const surah of quran) {
    for (const verse of surah.verses) {
      const haystack = normalizeText(`${verse.text} ${verse.translation} ${surah.transliteration} ${surah.translation} ${surah.id}:${verse.id}`);
      if (haystack.includes(normalized)) verses.push({ ...verse, surah: surah.id, surahName: surah.transliteration });
    }
  }
  return { surahs, verses, total: surahs.length + verses.length };
}

function searchResults(query) {
  const normalized = normalizeText(query);
  if (!normalized) return `<div class="global-search-empty"><span>✧</span><h2>What would you like to <em>find?</em></h2><p>Search a Surah name, an English meaning, Arabic text, or a word from any verse.</p><div class="search-suggestions"><a href="/quran/read/surah/1">Al-Fatihah</a><a href="/quran/read/surah/36">Ya-Sin</a><a href="/quran/read/surah/112">Al-Ikhlas</a></div></div>`;
  const { surahs, verses, total } = searchQuran(query);
  if (!total) return `<div class="no-results global-no-results"><strong>No results found.</strong><p>Try a Surah name, a shorter word, or an Arabic phrase.</p><button type="button" data-global-clear>Clear search</button></div>`;
  const surahResults = surahs.slice(0, 12).map(surah => `<article class="global-result global-surah-result"><button type="button" data-global-surah="${surah.id}"><span class="global-result-number">${String(surah.id).padStart(2, '0')}</span><span><strong>${esc(surah.transliteration)}</strong><small>${esc(surah.translation)} · ${surah.total_verses} verses</small></span><span class="global-result-arabic" lang="ar" dir="rtl">${esc(surah.name)}</span></button><a href="/quran/surah/${surah.id}" aria-label="Surah ${esc(surah.transliteration)} details">Details ↗</a></article>`).join('');
  const verseResults = verses.slice(0, 30).map(verse => `<button type="button" class="global-result global-verse-result" data-global-verse="${verse.surah}:${verse.id}"><span class="global-result-number">${verse.surah}:${verse.id}</span><span class="global-verse-copy"><small>${esc(verse.surahName)} · VERSE ${verse.id}</small><span class="global-result-arabic" lang="ar" dir="rtl">${esc(verse.text)}</span><span class="global-verse-translation">${esc(verse.translation)}</span></span><span class="global-result-arrow">↗</span></button>`).join('');
  const shown = Math.min(surahs.length, 12) + Math.min(verses.length, 30);
  return `<div class="global-result-count"><span>${total} ${total === 1 ? 'RESULT' : 'RESULTS'}</span><span>${shown < total ? `SHOWING FIRST ${shown}` : 'SEARCH COMPLETE'}</span></div><div class="global-results-list">${surahResults}${verseResults}</div>${shown < total ? '<p class="global-search-hint">Narrow your search to see more specific results.</p>' : ''}`;
}

export function quranSearchView() {
  return `<main class="learn-page section quran-search-page" id="quran-search-root">
    <nav class="learn-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/quran">The Holy Quran</a><span>/</span><span aria-current="page">Search</span></nav>
    <section class="quran-search-hero"><div class="eyebrow">SEARCH THE QURAN <span>✦</span></div><h1>Find a word, a <em>meaning.</em></h1><p>Search all 114 Surahs and 6,236 verses in Arabic or English. Open any result directly in the reader.</p><label class="global-search-box" for="global-quran-search"><span>⌕</span><input id="global-quran-search" type="search" autocomplete="off" placeholder="Try “patience”, “Al-Fatihah”, or Arabic text..." aria-label="Search Quran surahs and verses"><button type="button" id="global-search-clear" aria-label="Clear Quran search">×</button></label><div class="global-search-status" id="global-search-status" role="status" aria-live="polite"></div></section>
    <section class="global-search-results" id="global-search-results" aria-label="Quran search results">${searchResults('')}</section>
    <div class="content-source-note"><span>✳</span><p><strong>Search tip.</strong> Results open the bundled Quran text and English translation. Use the reader to switch to Urdu or listen to recitation.</p></div>
  </main>`;
}

export function bindQuranSearch({ openVerse, openReader }) {
  const root = document.querySelector('#quran-search-root');
  if (!root) return;
  const input = root.querySelector('#global-quran-search');
  const results = root.querySelector('#global-search-results');
  const status = root.querySelector('#global-search-status');
  const update = () => {
    if (!input || !results) return;
    results.innerHTML = searchResults(input.value);
    if (status) status.textContent = input.value.trim() ? `Searching for “${input.value.trim()}”` : 'Search across surahs and verses.';
  };
  if (input) input.oninput = update;
  root.addEventListener('click', event => {
    if (event.target.closest('#global-search-clear') || event.target.closest('[data-global-clear]')) {
      if (input) { input.value = ''; update(); input.focus(); }
      return;
    }
    const surah = event.target.closest('[data-global-surah]');
    if (surah) { openReader('surah', Number(surah.dataset.globalSurah)); return; }
    const verse = event.target.closest('[data-global-verse]');
    if (verse) {
      const [surahNumber, ayah] = verse.dataset.globalVerse.split(':').map(Number);
      openVerse(surahNumber, ayah);
    }
  });
  update();
}
