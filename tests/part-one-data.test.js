import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import quran from '../src/data/quran.json';
import learn from '../src/data/learn.json';
import topics from '../src/data/topics.json';
import duas from '../src/data/duas.json';
import daily from '../src/data/daily.json';
import { publicPaths, contentPaths } from '../scripts/content-paths.mjs';
import { parseLearnPath, parseTopicPath, parseSurahDetailPath } from '../src/route-data.js';

const validVerse = ([surah, ayah]) => Boolean(quran[surah - 1]?.verses[ayah - 1]);
const hadith = (book, number) => JSON.parse(readFileSync(`public/data/bukhari/${book}.json`, 'utf8')).find(entry => entry.number === number);

describe('Part 1 content integrity', () => {
  it('has unique, complete learning, theme, dua, and daily collections', () => {
    expect(learn.categories).toHaveLength(2);
    expect(learn.categories.flatMap(category => category.lessons)).toHaveLength(9);
    expect(topics).toHaveLength(12);
    expect(duas).toHaveLength(12);
    expect(daily).toHaveLength(7);
    const lessonSlugs = learn.categories.flatMap(category => category.lessons.map(lesson => `${category.slug}/${lesson.slug}`));
    const collections = [lessonSlugs, topics.map(topic => topic.slug), duas.map(dua => dua.slug), daily.map(item => item.id)];
    for (const slugs of collections) expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('contains only valid Quran and Bukhari references', () => {
    for (const category of learn.categories) {
      for (const lesson of category.lessons) {
        expect(lesson.sections.length).toBeGreaterThan(0);
        expect(lesson.keyPoints.length).toBeGreaterThan(0);
        for (const ref of lesson.quranRefs || []) expect(validVerse(ref), `${category.slug}/${lesson.slug} ${ref}`).toBe(true);
        for (const ref of lesson.hadithRefs || []) expect(hadith(ref.book, ref.number), `${category.slug}/${lesson.slug} ${ref.book}:${ref.number}`).toBeTruthy();
      }
    }
    for (const topic of topics) for (const ref of topic.refs) expect(validVerse(ref), `${topic.slug} ${ref}`).toBe(true);
    for (const dua of duas) {
      if (dua.surah) expect(quran[dua.surah - 1]?.verses.length).toBeGreaterThan(0);
      for (const ref of dua.quranRefs || []) expect(validVerse(ref), `${dua.slug} ${ref}`).toBe(true);
    }
  });

  it('keeps daily quotations tied to their bundled source narrations', () => {
    for (const item of daily) {
      if (item.type === 'quran') {
        expect(validVerse(item.quranRef), item.id).toBe(true);
      } else {
        const entry = hadith(item.hadithRef.book, item.hadithRef.number);
        expect(entry, item.id).toBeTruthy();
        expect(entry.english.includes(item.quote), item.id).toBe(true);
      }
    }
  });

  it('keeps every manifest destination aligned with the browser route parser', () => {
    for (const path of contentPaths) {
      if (path.startsWith('/learn')) expect(parseLearnPath(path), path).not.toBeNull();
      if (path.startsWith('/topics/')) expect(parseTopicPath(path), path).not.toBeNull();
      if (path.startsWith('/quran/surah/')) expect(parseSurahDetailPath(path), path).not.toBeNull();
    }
    expect(parseLearnPath('/learn/not-a-lesson')).toBeNull();
    expect(parseTopicPath('/topics/not-a-theme')).toBeNull();
    expect(parseSurahDetailPath('/quran/surah/999')).toBeNull();
    expect(parseSurahDetailPath('/quran/surah/01')).toBeNull();
  });

  it('includes every new public destination in the shared sitemap manifest', () => {
    expect(publicPaths).toHaveLength(547);
    expect(new Set(publicPaths).size).toBe(publicPaths.length);
    expect(publicPaths).toContain('/learn');
    expect(publicPaths).toContain('/learn/islam-101/tawhid');
    expect(publicPaths).toContain('/learn/dua-adhkar/straight-path');
    expect(publicPaths).toContain('/topics/forgiveness');
    expect(publicPaths).toContain('/quran/search');
    expect(publicPaths).toContain('/quran/surah/1');
    expect(publicPaths).toContain('/prayer');
    expect(publicPaths).toContain('/hadith');
    expect(publicPaths).not.toContain('/remembrance');
    expect(publicPaths.some(path => path.startsWith('/space'))).toBe(false);
  });
});
