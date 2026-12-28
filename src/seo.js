// Per-route SEO metadata: title, description, canonical URL, robots policy,
// Open Graph / Twitter tags and breadcrumb structured data. Applied on every
// render so each crawlable path route carries its own indexing signals.
import quran from './data/quran.json';
import index from './data/bukhari-index.json';
import { juzNames } from './quran-meta.js';
import { topics, parseLearnPath, parseTopicPath, parseSurahDetailPath, normalizePath, isNarrationId } from './route-data.js';

export const SITE = 'https://salam-by-safari.vercel.app';
const BRAND = 'Salam by Safari';
const validatedNarrations = new Set();
const HOME_DESCRIPTION = 'A calm Quran and reflection space by Safari. Explore all 114 Surahs and 30 Parahs, introductory Islam and Seerah lessons, Quranic themes and duas, Sahih al-Bukhari, and personal reading tools.';

const metaByName = name => document.querySelector(`meta[name="${name}"]`);
const metaByProperty = prop => document.querySelector(`meta[property="${prop}"]`);
const setContent = (el, value) => { if (el) el.setAttribute('content', value); };
const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);
const crumb = (name, path) => ({ name, item: SITE + (path === '/' ? '/' : path) });

function learnMetadata(route, home) {
  const base = [home, crumb('Learn', '/learn')];
  if (route.kind === 'landing') {
    return {
      title: `Learn Islam — Islam 101, Seerah, Dua & Adhkar | ${BRAND}`,
      description: 'Explore beginner-friendly Islam lessons, the Seerah, Quranic reflection themes, and Quranic duas and remembrances with clear source references.',
      breadcrumbs: base,
    };
  }
  if (route.kind === 'category') {
    const category = route.category;
    return {
      title: `${category.title} — Learn Islam | ${BRAND}`,
      description: category.description,
      breadcrumbs: [...base, crumb(category.title, `/learn/${category.slug}`)],
    };
  }
  if (route.kind === 'lesson') {
    const { category, lesson } = route;
    return {
      title: `${lesson.title} — ${category.title} | ${BRAND}`,
      description: lesson.summary,
      breadcrumbs: [...base, crumb(category.title, `/learn/${category.slug}`), crumb(lesson.title, `/learn/${category.slug}/${lesson.slug}`)],
    };
  }
  if (route.kind === 'duas') {
    return {
      title: `Dua & Adhkar — Quranic Supplications & Remembrance | ${BRAND}`,
      description: 'Read Quranic duas and remembrances with Arabic text, English translation, source references, copy actions, and links to read each verse in context.',
      breadcrumbs: [...base, crumb('Dua & Adhkar', '/learn/dua-adhkar')],
    };
  }
  const dua = route.dua;
  return {
    title: `${dua.title} — ${dua.reference} | ${BRAND}`,
    description: `Read ${dua.reference}: ${dua.title}. Explore the Arabic text, English translation, and reflection on ${BRAND}.`,
    breadcrumbs: [...base, crumb('Dua & Adhkar', '/learn/dua-adhkar'), crumb(dua.title, `/learn/dua-adhkar/${dua.slug}`)],
  };
}

function topicMetadata(route, home) {
  const base = [home, crumb('Discover', '/topics')];
  if (route.kind === 'landing') {
    return {
      title: `Discover — Quranic Themes for Reflection | ${BRAND}`,
      description: `Explore ${topics.length} Quranic reflection themes, including patience, gratitude, prayer, family, forgiveness, knowledge, and the Hereafter.`,
      breadcrumbs: base,
    };
  }
  const topic = route.topic;
  return {
    title: `${topic.name} — Discover Quranic Themes | ${BRAND}`,
    description: topic.description,
    breadcrumbs: [...base, crumb(topic.name, `/topics/${topic.slug}`)],
  };
}

function surahDetailMetadata(surah, home) {
  return {
    title: `Surah ${surah.transliteration} — Overview & Details | ${BRAND}`,
    description: `Surah ${surah.transliteration} (${surah.translation}) overview: ${surah.total_verses} verses, source revelation label, and links to read or listen.`,
    breadcrumbs: [home, crumb('The Holy Quran', '/quran'), crumb('Read', '/quran/read'), crumb(`Surah ${surah.transliteration}`, `/quran/surah/${surah.id}`)],
  };
}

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
  if (path === '/hadith') {
    return {
      title: `Search Hadith — Sahih al-Bukhari Library | ${BRAND}`,
      description: 'Search 7,589 Sahih al-Bukhari narrations across 97 books in Arabic, English and Urdu, with book filters, permalinks, copy actions and personal bookmarks.',
      breadcrumbs: [home, crumb('Library', '/books'), crumb('Hadith', '/hadith')],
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
    const narration = match[2] ?? null;
    if (!book || (narration !== null && !isNarrationId(narration))) return notFound();
    return {
      title: `Sahih al-Bukhari Book ${book.id}: ${truncate(book.name, 30)}${narration !== null ? ` · Hadith ${narration}` : ''} | ${BRAND}`,
      description: `Sahih al-Bukhari Book ${book.id} — ${book.name}: ${book.count} narrations in Arabic with English and Urdu translations.${narration !== null ? ` Open narration ${narration} with source text and translations.` : ''}`,
      breadcrumbs: [home, crumb('Books', '/books'), crumb('Sahih al-Bukhari', '/books/bukhari'), crumb(`Book ${book.id}`, `/books/bukhari/${book.id}`), ...(narration !== null ? [crumb(`Hadith ${narration}`, path)] : [])],
    };
  }
  const learn = parseLearnPath(path);
  if (learn) return learnMetadata(learn, home);
  if (path === '/learn' || path.startsWith('/learn/')) return notFound();
  const topic = parseTopicPath(path);
  if (topic) return topicMetadata(topic, home);
  if (path === '/topics' || path.startsWith('/topics/')) return notFound();
  if (path === '/quran/search') {
    return {
      title: `Search the Quran — Surahs & Verses | ${BRAND}`,
      description: 'Search all 114 Surahs and 6,236 Quran verses in Arabic or English, then open any result directly in the reader.',
      breadcrumbs: [home, crumb('The Holy Quran', '/quran'), crumb('Search', '/quran/search')],
    };
  }
  const surahDetail = parseSurahDetailPath(path);
  if (surahDetail) return surahDetailMetadata(surahDetail, home);
  if (path.startsWith('/quran/surah/')) return notFound();
  if (path === '/prayer') {
    return {
      title: `Prayer Times & Qibla Direction | ${BRAND}`,
      description: 'Calculate estimated prayer times from your device location, follow the next prayer countdown, and find an approximate Qibla direction with local-only location handling.',
      breadcrumbs: [home, crumb('Prayer', '/prayer')],
    };
  }
  if (path === '/remembrance') {
    return {
      title: `Digital Tasbih & Dhikr Remembrance | ${BRAND}`,
      description: 'Your private digital tasbih with dhikr presets, optional targets, saved remembrance rounds, and optional vibration — stored only in this browser.',
      noindex: true,
      breadcrumbs: [home, crumb('My Space', '/space'), crumb('Remembrance', '/remembrance')],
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

export function applyRouteMeta(path, { forceNotFound = false, narrationValid = false, narrationPending = false } = {}) {
  const cleanPath = normalizePath(path);
  if (narrationValid) validatedNarrations.add(cleanPath);
  if (forceNotFound) validatedNarrations.delete(cleanPath);
  let route = forceNotFound ? notFound() : resolve(cleanPath);
  const narrationMatch = cleanPath.match(/^\/books\/bukhari\/\d+\/([^/]+)$/);
  if (!forceNotFound && narrationPending && narrationMatch && isNarrationId(narrationMatch[1]) && !validatedNarrations.has(cleanPath)) {
    // A narration URL is not indexable until its bundled record confirms that
    // the identifier exists. The book loader calls this again with validation.
    route = { ...route, noindex: true };
  }
  const url = SITE + (cleanPath === '/' ? '/' : cleanPath);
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
