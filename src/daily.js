import { quran, hadithHref, hadithLabel } from './route-data.js';
import daily from './data/daily.json';
import { esc, copyText } from './utils.js';

let offset = 0;

const dayNumber = () => {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const start = Date.UTC(now.getFullYear(), 0, 0);
  return Math.floor((today - start) / 86400000);
};

const currentItem = () => daily[(dayNumber() + offset) % daily.length];

function quranItem(item) {
  const [surah, ayah] = item.quranRef;
  const verse = quran[surah - 1]?.verses[ayah - 1];
  if (!verse) return null;
  return { ...verse, surah };
}

function dailyCard(item) {
  if (item.type === 'hadith') {
    const ref = item.hadithRef;
    return `<div class="daily-card-content"><div class="daily-card-label"><span>HADITH REFLECTION</span><span>✦</span></div><h2>${esc(item.title)}</h2><blockquote>${esc(item.quote)}</blockquote><p>${esc(item.summary)}</p><div class="daily-card-actions"><a class="ghost-button" href="${esc(hadithHref(ref))}">Read the full narration <span>↗</span></a><button type="button" data-copy-daily="${esc(item.id)}">Copy</button></div><small>${esc(hadithLabel(ref))}</small></div>`;
  }
  const verse = quranItem(item);
  if (!verse) return '<p class="daily-error">This reflection could not be loaded. Please try the next reflection.</p>';
  const [surah, ayah] = item.quranRef;
  return `<div class="daily-card-content"><div class="daily-card-label"><span>QURAN REFLECTION</span><span>✦</span></div><h2>${esc(item.title)}</h2><p class="daily-arabic" lang="ar" dir="rtl">${esc(verse.text)} <span>﴿${ayah}﴾</span></p><p class="daily-translation">${esc(verse.translation)}</p><p>${esc(item.summary)}</p><div class="daily-card-actions"><button type="button" class="ghost-button" data-daily-open="${surah}:${ayah}">Read in context <span>↗</span></button><button type="button" data-copy-daily="${esc(item.id)}">Copy</button></div><small>Quran ${surah}:${ayah} · Salam by Safari</small></div>`;
}

function dailyPlainText(item) {
  if (item.type === 'hadith') return `${item.title}\n\n${item.quote}\n\n${item.summary}\n\n${hadithLabel(item.hadithRef)} · Salam by Safari`;
  const verse = quranItem(item);
  if (!verse) return item.title;
  const [surah, ayah] = item.quranRef;
  return `${item.title}\n\n${verse.text}\n${verse.translation}\n\nQuran ${surah}:${ayah} · Salam by Safari`;
}

export function dailyView() {
  const now = new Date();
  let date = '';
  try { date = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now); } catch { date = 'Today'; }
  return `<section class="daily-inspiration section" id="daily-inspiration" aria-labelledby="daily-heading"><div class="daily-heading"><div><div class="eyebrow">A MOMENT FOR TODAY <span>✦</span></div><h2 id="daily-heading">A little <em>reflection.</em></h2></div><div class="daily-date"><span>${esc(date)}</span><small>ONE THOUGHT TO CARRY WITH YOU</small></div></div><div class="daily-card" id="daily-card">${dailyCard(currentItem())}</div><div class="daily-footer"><span id="daily-status" role="status" aria-live="polite"></span><button type="button" id="daily-next">Next reflection <span>↻</span></button></div></section>`;
}

export function bindDaily({ openVerse }) {
  const root = document.querySelector('#daily-inspiration');
  if (!root) return;
  root.addEventListener('click', async event => {
    const open = event.target.closest('[data-daily-open]');
    if (open) {
      const [surah, ayah] = open.dataset.dailyOpen.split(':').map(Number);
      openVerse(surah, ayah);
      return;
    }
    if (event.target.closest('#daily-next')) {
      offset = (offset + 1) % daily.length;
      const card = root.querySelector('#daily-card');
      if (card) card.innerHTML = dailyCard(currentItem());
      const status = root.querySelector('#daily-status');
      if (status) status.textContent = 'A new reflection for you.';
      return;
    }
    const button = event.target.closest('[data-copy-daily]');
    if (!button) return;
    const item = daily.find(entry => entry.id === button.dataset.copyDaily) || currentItem();
    const copied = await copyText(dailyPlainText(item));
    const status = root.querySelector('#daily-status');
    if (status) status.textContent = copied ? 'Reflection copied to your clipboard.' : 'Copy is unavailable in this browser. Select the text to copy it.';
    button.textContent = copied ? 'Copied ✓' : 'Copy';
  });
}
