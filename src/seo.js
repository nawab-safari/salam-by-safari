// Per-route SEO metadata: title, description, canonical URL, robots policy,
// Open Graph / Twitter tags and breadcrumb structured data. Applied on every
// render so each crawlable path route carries its own indexing signals.
import quran from './data/quran.json';
import index from './data/bukhari-index.json';
import { juzNames } from './quran-meta.js';

export const SITE = 'https://salam-by-safari.vercel.app';
const BRAND = 'Salam by Safari';
const HOME_DESCRIPTION = 'A calm Quran and reflection space by Safari. Explore all 114 Surahs and 30 Parahs with English and Urdu translations, listen to recitation, browse Sahih al-Bukhari, and use personal reading and reflection tools.';

const metaByName = name => document.querySelector(`meta[name="${name}"]`);
const metaByProperty = prop => document.querySelector(`meta[property="${prop}"]`);
const setContent = (el, value) => { if (el) el.setAttribute('content', value); };
const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);
const crumb = (name, path) => ({ name, item: SITE + (path === '/' ? '/' : path) });

const notFound = () => ({
  title: `Page not found | ${BRAND}`,
  description: 'The page you requested does not exist on Salam by Safari.',
  noindex: true,
  breadcrumbs: null,
});

function resolve(path) {
  const home = crumb('Home', '/');
  if (path === '/') {
    return { title: `${BRAND} — Quran, Prayer & Reflection Space`, description: HOME_DESCRIPTION, breadcrumbs: null };
  }
  if (path === '/quran') {
    return {
      title: `The Holy Quran — Read & Listen | ${BRAND}`,
      description: 'Choose Read or Listen: browse every Surah and Parah of the Holy Quran, read with English and Urdu translation, or follow along with full-surah recitation.',
      breadcrumbs: [home, crumb('The Holy Quran', '/quran')],
    };
  }
  if (path === '/quran/read') {
    return {
      title: `Read the Quran by Surah or Parah | ${BRAND}`,
      description: 'Read the Holy Quran Surah by Surah or Parah by Parah, with Arabic text, English and Urdu translation, bookmarks and verse-by-verse audio.',
      breadcrumbs: [home, crumb('The Holy Quran', '/quran'), crumb('Read', '/quran/read')],
    };
  }
  let match = path.match(/^\/quran\/read\/(surah|juz)\/(\d+)$/);
  if (match) {
    const type = match[1];
    const n = Number(match[2]);
    if (!(type === 'surah' ? n >= 1 && n <= 114 : n >= 1 && n <= 30)) return notFound();
    const base = [home, crumb('The Holy Quran', '/quran'), crumb('Read', '/quran/read')];
    if (type === 'surah') {
      const surah = quran[n - 1];
      return {
        title: `Read Surah ${surah.transliteration} — ${surah.translation} (${surah.total_verses} Verses) | ${BRAND}`,
        description: `Read Surah ${surah.transliteration} (${surah.translation}) — all ${surah.total_verses} verses with English and Urdu translation, verse by verse, on ${BRAND}.`,
        breadcrumbs: [...base, crumb(`Surah ${surah.transliteration}`, path)],
      };
    }
    const name = juzNames[n - 1];
    return {
      title: `Read Parah ${n} — ${name} | ${BRAND}`,
      description: `Read Parah ${n} (${name}) of the Holy Quran — the complete part with English and Urdu translation, verse by verse, on ${BRAND}.`,
      breadcrumbs: [...base, crumb(`Parah ${n}`, path)],
    };
  }
  if (path === '/quran/listen') {
    return {
      title: `Listen to Quran Recitation — Surah & Parah | ${BRAND}`,
      description: 'Listen to full-surah Quran recitation by Surah or Parah, choose your reciter, and follow the verse queue as you listen.',
      breadcrumbs: [home, crumb('The Holy Quran', '/quran'), crumb('Listen', '/quran/listen')],
    };
  }
  if (path === '/quran/listen/musaad') {
    return {
      title: `Abdul Rahman Musaad — 48 Recitations | ${BRAND}`,
      description: `Listen to the 48 Abdul Rahman Musaad recordings gathered for ${BRAND} — surahs and selected verses, streamed from the provider with source attribution.`,
      breadcrumbs: [home, crumb('The Holy Quran', '/quran'), crumb('Listen', '/quran/listen'), crumb('Abdul Rahman Musaad', path)],
    };
  }
  match = path.match(/^\/quran\/listen\/(surah|juz)\/(\d+)$/);
  if (match) {
    const type = match[1];
    const n = Number(match[2]);
    if (!(type === 'surah' ? n >= 1 && n <= 114 : n >= 1 && n <= 30)) return notFound();
    const base = [home, crumb('The Holy Quran', '/quran'), crumb('Listen', '/quran/listen')];
    if (type === 'surah') {
      const surah = quran[n - 1];
      return {
        title: `Listen to Surah ${surah.transliteration} — Recitation | ${BRAND}`,
        description: `Listen to Surah ${surah.transliteration} (${surah.translation}) — full-surah recitation with a verse-by-verse queue on ${BRAND}.`,
        breadcrumbs: [...base, crumb(`Surah ${surah.transliteration}`, path)],
      };
    }
    const name = juzNames[n - 1];
    return {
      title: `Listen to Parah ${n} — ${name} | ${BRAND}`,
      description: `Listen to Parah ${n} (${name}) — continuous recitation across surah boundaries, with a verse queue, on ${BRAND}.`,
      breadcrumbs: [...base, crumb(`Parah ${n}`, path)],
    };
  }
  if (path === '/books') {
    return {
      title: `The Salam Library — Books for Reflection | ${BRAND}`,
      description: 'A calm library of timeless knowledge, starting with the 97 books of Sahih al-Bukhari in Arabic, English and Urdu.',
      breadcrumbs: [home, crumb('Books', '/books')],
    };
  }
  if (path === '/books/bukhari') {
    return {
      title: `Sahih al-Bukhari — All 97 Books | ${BRAND}`,
      description: 'Browse all 97 books of Sahih al-Bukhari — 7,589 narrations in Arabic with English and Urdu translations, book by book.',
      breadcrumbs: [home, crumb('Books', '/books'), crumb('Sahih al-Bukhari', '/books/bukhari')],
    };
  }
  match = path.match(/^\/books\/bukhari\/(\d+)(?:\/([^/]+))?$/);
  if (match) {
    const n = Number(match[1]);
    const book = n >= 1 && n <= 97 ? index[n - 1] : null;
    if (!book) return notFound();
    return {
      title: `Sahih al-Bukhari Book ${book.id}: ${truncate(book.name, 30)} | ${BRAND}`,
      description: `Sahih al-Bukhari Book ${book.id} — ${book.name}: ${book.count} narrations in Arabic with English and Urdu translations.`,
      breadcrumbs: [home, crumb('Books', '/books'), crumb('Sahih al-Bukhari', '/books/bukhari'), crumb(`Book ${book.id}`, path)],
    };
  }
  if (path === '/topics') {
    return {
      title: `Discover — Patience, Gratitude, Prayer & Family | ${BRAND}`,
      description: 'Begin with a theme — patience, gratitude, prayer or family — and open selected Quran verses in context in the reader.',
      breadcrumbs: [home, crumb('Discover', '/topics')],
    };
  }
  if (path === '/space') {
    return {
      title: `My Space — Saved Verses & Reflections | ${BRAND}`,
      description: 'Your private space: saved verses and hadith, journal reflections, tasbih count and reading settings — stored only in this browser.',
      noindex: true,
      breadcrumbs: [home, crumb('My Space', '/space')],
    };
  }
  return notFound();
}

function setBreadcrumbs(items) {
  let script = document.querySelector('script[data-route-ld]');
  if (!items) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-route-ld', '');
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, position) => ({
      '@type': 'ListItem',
      position: position + 1,
      name: item.name,
      ...(item.item ? { item: item.item } : {}),
    })),
  });
}

export function applyRouteMeta(path) {
  const route = resolve(path);
  const url = SITE + (path === '/' ? '/' : path);
  document.title = route.title;
  setContent(metaByName('description'), route.description);
  setContent(metaByName('robots'), route.noindex ? 'noindex' : 'index,follow');
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.setAttribute('href', url);
  setContent(metaByProperty('og:title'), route.title);
  setContent(metaByProperty('og:description'), route.description);
  setContent(metaByProperty('og:url'), url);
  setContent(metaByName('twitter:title'), route.title);
  setContent(metaByName('twitter:description'), route.description);
  setBreadcrumbs(route.breadcrumbs);
}
