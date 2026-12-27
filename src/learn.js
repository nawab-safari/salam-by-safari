import {
  learnCategories,
  duas,
  parseLearnPath,
  getDuaVerses,
  verseReference,
  hadithHref,
  hadithLabel,
} from './route-data.js';
import { esc, copyText, normalizeText } from './utils.js';

export const learnRoute = parseLearnPath;

const categoryHref = category => `/learn/${category.slug}`;
const lessonHref = (category, lesson) => `/learn/${category.slug}/${lesson.slug}`;
const duaHref = dua => `/learn/dua-adhkar/${dua.slug}`;

const breadcrumb = (items) => `<nav class="learn-breadcrumb" aria-label="Breadcrumb">${items.map((item, index) => `${index ? '<span aria-hidden="true">/</span>' : ''}${item.href ? `<a href="${esc(item.href)}">${esc(item.label)}</a>` : `<span aria-current="page">${esc(item.label)}</span>`}`).join('')}</nav>`;

const quranReferenceButtons = refs => (refs || []).map(ref => {
  const [surah, ayah] = ref;
  return `<button type="button" class="reference-button" data-open-verse="${surah}:${ayah}" aria-label="Read ${verseReference(ref)} in context"><span>QURAN ${surah}:${ayah}</span><span>↗</span></button>`;
}).join('');

const hadithReferences = refs => (refs || []).map(ref => `<a class="reference-button hadith-reference" href="${esc(hadithHref(ref))}"><span>${esc(hadithLabel(ref))}</span><span>↗</span></a>`).join('');

const sourceNote = () => `<div class="content-source-note"><span>✳</span><p><strong>A note on the content.</strong> Lesson summaries are introductory editorial overviews. Quran and narration references are starting points for further reading, not a substitute for context or a qualified scholar’s guidance.</p></div>`;

function categoryCard(category, index) {
  return `<a class="learn-category-card" href="${esc(categoryHref(category))}">
    <div class="learn-card-top"><span>${String(index + 1).padStart(2, '0')} / LEARNING PATH</span><span class="learn-card-icon">${esc(category.icon)}</span></div>
    <div class="learn-card-arabic" lang="ar" dir="rtl">${esc(category.arabic)}</div>
    <h2>${esc(category.title)}<em>.</em></h2>
    <p>${esc(category.description)}</p>
    <div class="learn-card-bottom"><span>${category.lessons.length} LESSONS</span><span>EXPLORE <b>↗</b></span></div>
  </a>`;
}

function specialCard({ href, number, title, arabic, description, count, icon }) {
  return `<a class="learn-category-card learn-special-card" href="${esc(href)}">
    <div class="learn-card-top"><span>${number} / CONTINUE EXPLORING</span><span class="learn-card-icon">${esc(icon)}</span></div>
    <div class="learn-card-arabic" lang="ar" dir="rtl">${esc(arabic)}</div>
    <h2>${esc(title)}<em>.</em></h2>
    <p>${esc(description)}</p>
    <div class="learn-card-bottom"><span>${esc(count)}</span><span>EXPLORE <b>↗</b></span></div>
  </a>`;
}

function landingView() {
  const firstLesson = learnCategories[0].lessons[0];
  return `<main class="learn-page section" id="learn-root">
    ${breadcrumb([{ label: 'Home', href: '/' }, { label: 'Learn' }])}
    <section class="learn-hero"><div><div class="eyebrow">A QUIETER WAY TO LEARN <span>✦</span></div><h1>Knowledge for the <em>journey.</em></h1><p>Explore the foundations of Islam, the Seerah, Quranic themes, and heartfelt supplications—one calm step at a time.</p><div class="learn-hero-actions"><a class="gold-button" href="${esc(lessonHref(learnCategories[0], firstLesson))}">Start with the basics <span>↗</span></a><a class="ghost-button" href="/learn/dua-adhkar">Open Dua & Adhkar <span>↗</span></a></div></div><div class="learn-hero-symbol" aria-hidden="true"><span>۞</span><small>LEARN · REFLECT · RETURN</small></div></section>
    <div class="learn-section-heading"><div><div class="eyebrow">CHOOSE YOUR PATH</div><h2>Begin where you <em>are.</em></h2></div><p>Short lessons, clear references, and no rush.</p></div>
    <div class="learn-category-grid">${learnCategories.map(categoryCard).join('')}${specialCard({ href: '/topics', number: '03', title: 'Discover', arabic: 'تدبر', description: 'Twelve Quranic themes for patience, gratitude, family, knowledge, and reflection.', count: '12 THEMES', icon: '✧' })}${specialCard({ href: '/learn/dua-adhkar', number: '04', title: 'Dua & Adhkar', arabic: 'الدعاء والذكر', description: 'Quranic supplications and remembrance with Arabic text, translation, and source references.', count: `${duas.length} REFLECTIONS`, icon: '♡' })}</div>
    <section class="learning-path"><div class="learning-path-heading"><div class="eyebrow">A SIMPLE SEQUENCE</div><h2>One step at a <em>time.</em></h2></div><ol><li><span>01</span><div><strong>Start with the basics</strong><p>Build a calm foundation in Islam 101.</p></div><a href="${esc(categoryHref(learnCategories[0]))}">Begin <b>↗</b></a></li><li><span>02</span><div><strong>Explore the Seerah</strong><p>Learn from the Prophet’s message and character.</p></div><a href="${esc(categoryHref(learnCategories[1]))}">Explore <b>↗</b></a></li><li><span>03</span><div><strong>Discover a theme</strong><p>Follow a Quranic reference that speaks to your day.</p></div><a href="/topics">Discover <b>↗</b></a></li><li><span>04</span><div><strong>Make space for remembrance</strong><p>Return to a dua or reflection whenever you need it.</p></div><a href="/learn/dua-adhkar">Open <b>↗</b></a></li></ol></section>
    ${sourceNote()}
  </main>`;
}

function categoryView(category) {
  return `<main class="learn-page section" id="learn-root">
    ${breadcrumb([{ label: 'Home', href: '/' }, { label: 'Learn', href: '/learn' }, { label: category.title }])}
    <section class="learn-category-hero"><div><div class="eyebrow">${esc(category.eyebrow)} <span>✦</span></div><h1>${esc(category.title)}<em>.</em></h1><p>${esc(category.longDescription)}</p></div><div class="learn-category-hero-mark"><span lang="ar" dir="rtl">${esc(category.arabic)}</span><small>${category.lessons.length} LESSONS</small></div></section>
    <div class="learn-section-heading"><div><div class="eyebrow">THE LESSON SEQUENCE</div><h2>Take the next <em>step.</em></h2></div><p>Each lesson opens with a short overview and ends with references to continue.</p></div>
    <div class="lesson-list">${category.lessons.map((lesson, index) => `<a class="lesson-card" href="${esc(lessonHref(category, lesson))}"><span class="lesson-number">${String(index + 1).padStart(2, '0')}</span><span class="lesson-card-copy"><small>${esc(lesson.subtitle)}</small><h2>${esc(lesson.title)}</h2><p>${esc(lesson.summary)}</p><span class="lesson-reading-time">${esc(lesson.readingTime)}</span></span><span class="lesson-card-arrow">↗</span></a>`).join('')}</div>
    <div class="category-bottom"><a class="back-link" href="/learn">← All learning paths</a><span>READ SLOWLY · RETURN OFTEN</span></div>
  </main>`;
}

function lessonView(category, lesson) {
  const index = category.lessons.findIndex(item => item.slug === lesson.slug);
  const previous = category.lessons[index - 1];
  const next = category.lessons[index + 1];
  return `<main class="learn-page section lesson-page" id="learn-root">
    ${breadcrumb([{ label: 'Home', href: '/' }, { label: 'Learn', href: '/learn' }, { label: category.title, href: categoryHref(category) }, { label: lesson.title }])}
    <article class="lesson-article">
      <header class="lesson-hero"><div class="lesson-hero-copy"><div class="eyebrow">${esc(category.title.toUpperCase())} / LESSON ${String(index + 1).padStart(2, '0')} <span>✦</span></div><h1>${esc(lesson.title)}<em>.</em></h1><p class="lesson-subtitle">${esc(lesson.subtitle)}</p><p>${esc(lesson.summary)}</p><span class="lesson-reading-time">${esc(lesson.readingTime)} · INTRODUCTORY OVERVIEW</span></div><div class="lesson-hero-mark" aria-hidden="true"><span>✦</span><small>${esc(category.title)}</small></div></header>
      <div class="lesson-layout"><div class="lesson-content">${lesson.sections.map(section => `<section><h2>${esc(section.heading)}</h2><p>${esc(section.body)}</p></section>`).join('')}${lesson.sourceNote ? `<p class="lesson-source-note">${esc(lesson.sourceNote)}</p>` : ''}</div><aside class="lesson-key-points"><div class="eyebrow">KEEP IN MIND</div><h2>A little <em>reflection.</em></h2><ul>${lesson.keyPoints.map(point => `<li><span>✧</span>${esc(point)}</li>`).join('')}</ul></aside></div>
      <section class="lesson-references"><div class="learn-section-heading"><div><div class="eyebrow">CONTINUE WITH THE SOURCE</div><h2>Read the <em>references.</em></h2></div><p>Open a verse in context or follow the narration to its full text.</p></div><div class="reference-list">${quranReferenceButtons(lesson.quranRefs)}${hadithReferences(lesson.hadithRefs)}</div></section>
      <footer class="lesson-footer">${previous ? `<a href="${esc(lessonHref(category, previous))}"><span>← PREVIOUS LESSON</span><strong>${esc(previous.title)}</strong></a>` : `<a href="${esc(categoryHref(category))}"><span>← BACK TO</span><strong>${esc(category.title)}</strong></a>`}${next ? `<a class="next-lesson" href="${esc(lessonHref(category, next))}"><span>NEXT LESSON →</span><strong>${esc(next.title)}</strong></a>` : `<a class="next-lesson" href="/learn"><span>CONTINUE EXPLORING →</span><strong>All learning paths</strong></a>`}</footer>
    </article>
    ${sourceNote()}
  </main>`;
}

function duaVerses(dua) {
  return getDuaVerses(dua);
}

function duaPlainText(dua) {
  const verses = duaVerses(dua);
  return `${dua.title}\n\n${verses.map(verse => `${verse.text}\n${verse.translation} (${verse.surah}:${verse.id})`).join('\n\n')}\n\n${dua.reference} · Salam by Safari`;
}

function duaCard(dua) {
  const first = duaVerses(dua)[0];
  return `<article class="dua-card" data-dua-card="${esc(dua.slug)}"><div class="dua-card-top"><span>${esc(dua.type.toUpperCase())}</span><a href="${esc(duaHref(dua))}" aria-label="Open ${esc(dua.title)}">OPEN ↗</a></div><h2><a href="${esc(duaHref(dua))}">${esc(dua.title)}</a></h2><p>${esc(dua.summary)}</p>${first ? `<p class="dua-card-arabic" lang="ar" dir="rtl">${esc(first.text)}</p><p class="dua-card-translation">${esc(first.translation)}</p>` : ''}<div class="dua-card-footer"><span>${esc(dua.reference)}</span><button type="button" data-copy-dua="${esc(dua.slug)}" aria-label="Copy ${esc(dua.title)}">Copy</button></div></article>`;
}

function duasView() {
  return `<main class="learn-page section duas-page" id="learn-root">
    ${breadcrumb([{ label: 'Home', href: '/' }, { label: 'Learn', href: '/learn' }, { label: 'Dua & Adhkar' }])}
    <section class="learn-category-hero duas-hero"><div><div class="eyebrow">A MOMENT OF REMEMBRANCE <span>✦</span></div><h1>Dua & <em>Adhkar.</em></h1><p>Return to Quranic supplications and reflections with the Arabic text, English translation, and a clear source reference.</p></div><div class="learn-category-hero-mark"><span lang="ar" dir="rtl">الدعاء</span><small>${duas.length} REFLECTIONS</small></div></section>
    <div class="dua-toolbar"><label class="search dua-search" for="dua-search"><span>⌕</span><input id="dua-search" type="search" placeholder="Search a dua or remembrance..." aria-label="Search duas and remembrances"></label><div class="dua-filters" aria-label="Filter reflections"><button type="button" class="active" data-dua-filter="all" aria-pressed="true">All</button><button type="button" data-dua-filter="Dua" aria-pressed="false">Dua</button><button type="button" data-dua-filter="Remembrance" aria-pressed="false">Remembrance</button></div></div>
    <div class="dua-results-label"><span id="dua-count">${duas.length} REFLECTIONS</span><span id="learn-status" role="status" aria-live="polite"></span></div>
    <div class="dua-grid" id="dua-grid">${duas.map(duaCard).join('')}</div>
    <div class="no-results" id="dua-empty" hidden>No reflections match your search. Try another word or filter.</div>
    ${sourceNote()}
  </main>`;
}

function duaDetailView(dua) {
  const verses = duaVerses(dua);
  const index = duas.findIndex(item => item.slug === dua.slug);
  const next = duas[(index + 1) % duas.length];
  const contextRefs = dua.quranRefs || (dua.surah ? [[dua.surah, 1]] : []);
  return `<main class="learn-page section dua-detail-page" id="learn-root">
    ${breadcrumb([{ label: 'Home', href: '/' }, { label: 'Learn', href: '/learn' }, { label: 'Dua & Adhkar', href: '/learn/dua-adhkar' }, { label: dua.title }])}
    <article class="dua-detail-article"><header class="dua-detail-hero"><div class="eyebrow">${esc(dua.type.toUpperCase())} / ${esc(dua.reference.toUpperCase())} <span>✦</span></div><h1>${esc(dua.title)}<em>.</em></h1><p>${esc(dua.summary)}</p><div class="dua-detail-actions"><button type="button" class="gold-button" data-copy-dua="${esc(dua.slug)}">Copy reflection <span>⧉</span></button><span id="learn-status" role="status" aria-live="polite"></span></div></header><div class="dua-detail-text">${verses.map(verse => `<section class="dua-verse"><div class="verse-meta"><span>${verse.surah}:${verse.id}</span><button type="button" class="reference-button" data-open-verse="${verse.surah}:${verse.id}">READ IN CONTEXT ↗</button></div><p class="dua-verse-arabic" lang="ar" dir="rtl">${esc(verse.text)} <span>﴿${verse.id}﴾</span></p><p class="dua-verse-translation">${esc(verse.translation)}</p></section>`).join('')}</div><div class="dua-source-line"><span>SOURCE</span><strong>${esc(dua.reference)}</strong><span>Quran text and English translation from the bundled Quran edition.</span></div>${dua.surah ? `<a class="gold-button" href="/quran/read/surah/${dua.surah}">Open the full surah <span>↗</span></a>` : ''}<footer class="lesson-footer"><a href="/learn/dua-adhkar"><span>← BACK TO</span><strong>Dua & Adhkar</strong></a><a class="next-lesson" href="${esc(duaHref(next))}"><span>NEXT REFLECTION →</span><strong>${esc(next.title)}</strong></a></footer></article>
    ${sourceNote()}
  </main>`;
}

export function learnView(route) {
  if (route.kind === 'landing') return landingView();
  if (route.kind === 'category') return categoryView(route.category);
  if (route.kind === 'lesson') return lessonView(route.category, route.lesson);
  if (route.kind === 'duas') return duasView();
  if (route.kind === 'dua') return duaDetailView(route.dua);
  return '';
}

export function bindLearn(route) {
  const root = document.querySelector('#learn-root');
  if (!root || !route) return;
  let query = '';
  let filter = 'all';
  const renderDuaGrid = () => {
    const grid = root.querySelector('#dua-grid');
    if (!grid) return;
    const normalizedQuery = normalizeText(query);
    const filtered = duas.filter(dua => (filter === 'all' || dua.type === filter) && normalizeText(`${dua.title} ${dua.summary} ${dua.reference} ${dua.type}`).includes(normalizedQuery));
    grid.innerHTML = filtered.map(duaCard).join('');
    const count = root.querySelector('#dua-count');
    if (count) count.textContent = `${filtered.length} ${filtered.length === 1 ? 'REFLECTION' : 'REFLECTIONS'}`;
    const empty = root.querySelector('#dua-empty');
    if (empty) empty.hidden = filtered.length > 0;
  };
  const search = root.querySelector('#dua-search');
  if (search) search.oninput = event => { query = event.target.value; renderDuaGrid(); };
  root.querySelectorAll('[data-dua-filter]').forEach(button => {
    button.onclick = () => {
      filter = button.dataset.duaFilter;
      root.querySelectorAll('[data-dua-filter]').forEach(item => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      renderDuaGrid();
    };
  });
  root.addEventListener('click', async event => {
    const button = event.target.closest('[data-copy-dua]');
    if (!button) return;
    const dua = duas.find(item => item.slug === button.dataset.copyDua);
    if (!dua) return;
    const status = root.querySelector('#learn-status');
    const copied = await copyText(duaPlainText(dua));
    if (status) status.textContent = copied ? 'Copied to your clipboard.' : 'Copy is unavailable in this browser. Select the text to copy it.';
    button.textContent = copied ? 'Copied ✓' : 'Copy';
  });
}

// Keep this import-time assertion close to the content view: a missing Quran
// reference should never silently render a blank dua.
if (duas.some(dua => duaVerses(dua).length === 0)) {
  throw new Error('Every dua must have at least one bundled Quran verse.');
}
