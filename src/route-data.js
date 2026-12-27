import quran from './data/quran.json';
import learnData from './data/learn.json';
import topics from './data/topics.json';
import duas from './data/duas.json';

export { quran, topics, duas };
export const learnCategories = learnData.categories;

export const getCategory = slug => learnCategories.find(category => category.slug === slug) || null;
export const getLesson = (category, slug) => category?.lessons.find(lesson => lesson.slug === slug) || null;
export const getTopic = slug => topics.find(topic => topic.slug === slug) || null;
export const getDua = slug => duas.find(dua => dua.slug === slug) || null;
export const getSurah = number => quran[number - 1] || null;

const cleanPath = path => {
  const clean = String(path ?? '').split(/[?#]/)[0].replace(/\/+$/, '');
  return clean || '/';
};

// A null result means that the path is not a valid public Learn route. The
// caller can distinguish an unknown /learn/* URL and render a noindex 404.
export function parseLearnPath(path) {
  const clean = cleanPath(path);
  if (clean === '/learn') return { kind: 'landing' };
  let match = clean.match(/^\/learn\/([^/]+)$/);
  if (match) {
    if (match[1] === 'dua-adhkar') return { kind: 'duas' };
    const category = getCategory(match[1]);
    if (category) return { kind: 'category', category };
  }
  match = clean.match(/^\/learn\/([^/]+)\/([^/]+)$/);
  if (match) {
    if (match[1] === 'dua-adhkar') {
      const dua = getDua(match[2]);
      if (dua) return { kind: 'dua', dua };
    }
    const category = getCategory(match[1]);
    const lesson = getLesson(category, match[2]);
    if (category && lesson) return { kind: 'lesson', category, lesson };
  }
  return null;
}

export function parseTopicPath(path) {
  const clean = cleanPath(path);
  if (clean === '/topics') return { kind: 'landing' };
  const match = clean.match(/^\/topics\/([^/]+)$/);
  if (match) {
    const topic = getTopic(match[1]);
    if (topic) return { kind: 'topic', topic };
  }
  return null;
}

export function parseSurahDetailPath(path) {
  const match = cleanPath(path).match(/^\/quran\/surah\/(\d+)$/);
  if (!match || String(Number(match[1])) !== match[1]) return null;
  return getSurah(Number(match[1]));
}

export function getDuaVerses(dua) {
  if (dua.surah) {
    const surah = getSurah(dua.surah);
    return surah ? surah.verses.map(verse => ({ ...verse, surah: surah.id })) : [];
  }
  return (dua.quranRefs || []).map(([surah, ayah]) => {
    const verse = getSurah(surah)?.verses[ayah - 1];
    return verse ? { ...verse, surah } : null;
  }).filter(Boolean);
}

export const verseReference = ([surah, ayah]) => `Quran ${surah}:${ayah}`;
export const hadithHref = ({ book, number }) => `/books/bukhari/${book}/${number}`;
export const hadithLabel = ({ book, number }) => `Sahih al-Bukhari · Book ${book}, Hadith ${number}`;
