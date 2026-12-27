import { HADITH_BOOKS, HADITH_TOTAL, searchHadith } from './hadith-data.js';
import { isSaved, toggleSaved } from './space.js';
import { copyText, esc } from './utils.js';

const PAGE_SIZE = 10;
let activeController = null;
let viewGeneration = 0;

function narrationCard(narration) {
  const id = `${narration.bookId}/${narration.number}`;
  const saved = isSaved('hadith', id);
  const reference = narration.reference === null || narration.reference === undefined
    ? 'BOOK REFERENCE NOT PROVIDED'
    : `BOOK ${narration.bookId} · HADITH ${narration.reference}`;
  return `<article class="hadith-card hadith-search-card" data-hadith-id="${esc(id)}">
    <div class="hadith-meta"><span>HADITH ${esc(narration.number)} · ${esc(narration.bookName)}</span><span>${esc(reference)}</span></div>
    <div class="hadith-card-tools"><button type="button" data-save-hadith="${esc(id)}" aria-pressed="${saved}">${saved ? '♥ Saved' : '♡ Save'}</button><button type="button" data-copy-hadith="${esc(id)}">Copy</button><a href="${esc(narration.url)}">Open narration ↗</a></div>
    <div class="hadith-language">ARABIC &nbsp; / &nbsp; العربية</div>
    ${narration.arabic ? `<p class="hadith-arabic" lang="ar" dir="rtl">${esc(narration.arabic)}</p>` : '<p class="missing">Arabic text unavailable in this source.</p>'}
    <div class="translation-grid"><div><div class="hadith-language">ENGLISH TRANSLATION</div><p class="hadith-english">${narration.english ? esc(narration.english) : '<span class="missing">English translation unavailable in this source.</span>'}</p></div><div><div class="hadith-language">URDU TRANSLATION &nbsp; / &nbsp; اردو ترجمہ</div>${narration.urdu ? `<p class="hadith-urdu" lang="ur" dir="rtl">${esc(narration.urdu)}</p>` : '<p class="missing">Urdu translation unavailable in this source.</p>'}</div></div>
  </article>`;
}

function initialResults() {
  const featured = HADITH_BOOKS.slice(0, 4);
  return `<div class="hadith-welcome"><div class="eyebrow">BEGIN WITH A BOOK <span>✦</span></div><h2>Find a narration <em>with context.</em></h2><p>Search the complete collection, or open a subject book and read at your own pace. Missing source text is marked rather than invented.</p><div class="hadith-featured-books">${featured.map(book => `<a href="/books/bukhari/${book.id}"><span>${String(book.id).padStart(2, '0')}</span><strong>${esc(book.name)}</strong><small>${book.count} narrations ↗</small></a>`).join('')}</div><a class="ghost-button" href="/books/bukhari">Browse all 97 books <span>↗</span></a></div>`;
}

export function hadithView() {
  return `<main class="learn-page section hadith-explore-page" id="hadith-root">
    <nav class="learn-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/books">Library</a><span>/</span><span aria-current="page">Hadith</span></nav>
    <section class="hadith-explore-hero"><div><div class="eyebrow">THE HADITH COLLECTION <span>✦</span></div><h1>Hadith, with a little <em>context.</em></h1><p>Search all ${HADITH_TOTAL.toLocaleString()} narrations across ${HADITH_BOOKS.length} books of Sahih al-Bukhari in Arabic, English and Urdu.</p></div><div class="hadith-explore-seal" aria-hidden="true">۞<small>SAHIH AL-BUKHARI</small></div></section>
    <section class="hadith-search-panel"><form id="hadith-search-form"><label class="hadith-query-label" for="hadith-query">Search the collection<input id="hadith-query" type="search" placeholder="Try ‘intention’, ‘knowledge’, or Arabic text…" autocomplete="off" required></label><label for="hadith-book">Book<select id="hadith-book"><option value="all">All 97 books</option>${HADITH_BOOKS.map(book => `<option value="${book.id}">${book.id}. ${esc(book.name)}</option>`).join('')}</select></label><button class="gold-button" type="submit">Search narrations <span>↗</span></button></form><div class="hadith-search-meta"><span>ARABIC · ENGLISH · URDU</span><span id="hadith-progress" role="status" aria-live="polite">Search runs only when you ask</span></div><p id="hadith-status" class="hadith-status" role="status" aria-live="polite"></p></section>
    <section class="hadith-results-panel" id="hadith-results" aria-live="polite">${initialResults()}</section>
    <div class="source-note">Texts are from the <a href="https://github.com/fawazahmed0/hadith-api" target="_blank" rel="noopener noreferrer">Hadith API editions ↗</a>. Book divisions and translations may vary; verify important rulings with a qualified scholar.</div>
    <div class="prayer-page-links"><a href="/books">← Library home</a><a href="/space">Open my personal library <span>↗</span></a></div>
  </main>`;
}

export function cleanupHadith() {
  viewGeneration += 1;
  if (activeController) activeController.abort();
  activeController = null;
}

export function bindHadith() {
  cleanupHadith();
  const root = document.querySelector('#hadith-root');
  if (!root) return;
  const form = root.querySelector('#hadith-search-form');
  const queryInput = root.querySelector('#hadith-query');
  const bookSelect = root.querySelector('#hadith-book');
  const resultsRoot = root.querySelector('#hadith-results');
  const status = root.querySelector('#hadith-status');
  const progress = root.querySelector('#hadith-progress');
  let results = [];
  let page = 0;
  let records = new Map();

  const showStatus = message => { if (status?.isConnected) status.textContent = message; };
  const narrationText = narration => [narration.arabic, narration.english, narration.urdu].filter(Boolean).join('\n\n');

  const bindActions = () => {
    resultsRoot.querySelectorAll('[data-save-hadith]').forEach(button => {
      button.onclick = () => {
        const id = button.dataset.saveHadith;
        const narration = records.get(id);
        if (!narration) return;
        const saved = toggleSaved({ kind: 'hadith', id, label: `${narration.bookName} · Hadith ${narration.number}` });
        if (saved === null) {
          showStatus('Could not update saved items. Please check browser storage.');
          return;
        }
        button.textContent = saved ? '♥ Saved' : '♡ Save';
        button.setAttribute('aria-pressed', String(saved));
        showStatus(saved ? 'Narration saved to My Space.' : 'Narration removed from My Space.');
      };
    });
    resultsRoot.querySelectorAll('[data-copy-hadith]').forEach(button => {
      button.onclick = async () => {
        const narration = records.get(button.dataset.copyHadith);
        if (!narration) return;
        const copied = await copyText(narrationText(narration));
        showStatus(copied ? 'Narration copied to your clipboard.' : 'Copy is unavailable in this browser. You can select the text manually.');
      };
    });
  };

  const renderResults = () => {
    if (!root.isConnected) return;
    records = new Map(results.map(narration => [`${narration.bookId}/${narration.number}`, narration]));
    if (!results.length) {
      resultsRoot.innerHTML = '<div class="hadith-welcome"><div class="eyebrow">NO MATCHES <span>✦</span></div><h2>No narrations <em>found.</em></h2><p>Try a shorter word, another spelling, or choose a specific book. You can search Arabic, English, and Urdu text.</p><button type="button" class="ghost-button" id="hadith-clear-search">Clear search</button></div>';
      root.querySelector('#hadith-clear-search').onclick = () => {
        queryInput.value = '';
        results = [];
        resultsRoot.innerHTML = initialResults();
        progress.textContent = 'Search runs only when you ask';
        showStatus('');
      };
      return;
    }
    const pages = Math.ceil(results.length / PAGE_SIZE);
    page = Math.min(Math.max(page, 0), pages - 1);
    const start = page * PAGE_SIZE;
    const visible = results.slice(start, start + PAGE_SIZE);
    resultsRoot.innerHTML = `<div class="hadith-results-heading"><div><div class="eyebrow">SEARCH RESULTS <span>✦</span></div><h2>${results.length.toLocaleString()} narration${results.length === 1 ? '' : 's'} <em>found.</em></h2></div><span>SHOWING ${start + 1}–${Math.min(start + PAGE_SIZE, results.length)} OF ${results.length}</span></div><div class="hadith-search-list">${visible.map(narrationCard).join('')}</div><div class="hadith-pagination"><button type="button" id="hadith-prev" ${page === 0 ? 'disabled' : ''}>← Previous</button><span>Page ${page + 1} of ${pages}</span><button type="button" id="hadith-next" ${page + 1 >= pages ? 'disabled' : ''}>Next →</button></div>`;
    root.querySelector('#hadith-prev').onclick = () => { page -= 1; renderResults(); resultsRoot.scrollIntoView?.({ block: 'start' }); };
    root.querySelector('#hadith-next').onclick = () => { page += 1; renderResults(); resultsRoot.scrollIntoView?.({ block: 'start' }); };
    bindActions();
  };

  form.onsubmit = async event => {
    event.preventDefault();
    const query = queryInput.value.trim();
    if (!query) {
      showStatus('Enter a word or phrase to search.');
      queryInput.focus();
      return;
    }
    const bookId = bookSelect.value;
    if (activeController) activeController.abort();
    const controller = new AbortController();
    activeController = controller;
    const request = ++viewGeneration;
    results = [];
    records = new Map();
    page = 0;
    resultsRoot.innerHTML = '<div class="loading">Searching the collection…</div>';
    progress.textContent = 'Preparing the collection…';
    showStatus(`Searching ${bookId === 'all' ? 'all 97 books' : `book ${bookId}`}…`);
    try {
      const found = await searchHadith(query, {
        bookId,
        signal: controller.signal,
        onProgress: (completed, total) => {
          if (request === viewGeneration && root.isConnected) progress.textContent = `${completed} of ${total} books searched`;
        },
      });
      if (request !== viewGeneration || !root.isConnected) return;
      results = found;
      renderResults();
      progress.textContent = `${bookId === 'all' ? HADITH_BOOKS.length : 1} book${bookId === 'all' ? 's' : ''} searched`;
      showStatus(found.length ? `${found.length} matching narration${found.length === 1 ? '' : 's'}.` : 'No matching narrations. Try another search.');
    } catch (error) {
      if (error?.name === 'AbortError' || request !== viewGeneration || !root.isConnected) return;
      controller.abort();
      progress.textContent = 'Search could not be completed';
      resultsRoot.innerHTML = '<div class="hadith-welcome"><div class="eyebrow">CONNECTION NOTICE <span>✦</span></div><h2>Search could not <em>finish.</em></h2><p>Some narrations could not be loaded. Check your connection and submit the search again.</p></div>';
      showStatus('Some narrations could not be loaded. Check your connection and try again.');
    } finally {
      if (activeController === controller) activeController = null;
    }
  };
}
