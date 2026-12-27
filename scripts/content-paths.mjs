import { readFileSync } from 'node:fs';

const readJson = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const learn = readJson('../src/data/learn.json');
const topics = readJson('../src/data/topics.json');
const duas = readJson('../src/data/duas.json');
const range = (length, toPath) => Array.from({ length }, (_, index) => toPath(index + 1));

// Existing public routes. /space is deliberately personal and is not listed.
export const basePaths = [
  '/',
  '/quran',
  '/quran/read',
  '/quran/listen',
  '/quran/listen/musaad',
  '/books',
  '/books/bukhari',
  '/topics',
  ...range(114, n => `/quran/read/surah/${n}`),
  ...range(30, n => `/quran/read/juz/${n}`),
  ...range(114, n => `/quran/listen/surah/${n}`),
  ...range(30, n => `/quran/listen/juz/${n}`),
  ...range(97, n => `/books/bukhari/${n}`),
];

// Parts 1–3 add stable, indexable learning, discovery, Prayer, and Hadith
// destinations. Personal /space and /remembrance data are not listed.
export const contentPaths = [
  '/prayer',
  '/hadith',
  '/learn',
  ...learn.categories.flatMap(category => [
    `/learn/${category.slug}`,
    ...category.lessons.map(lesson => `/learn/${category.slug}/${lesson.slug}`),
  ]),
  '/learn/dua-adhkar',
  ...duas.map(dua => `/learn/dua-adhkar/${dua.slug}`),
  ...topics.map(topic => `/topics/${topic.slug}`),
  '/quran/search',
  ...range(114, n => `/quran/surah/${n}`),
];

export const publicPaths = [...basePaths, ...contentPaths];
