// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import hadithIndex from '../src/data/bukhari-index.json';
import { hadithView, bindHadith, cleanupHadith } from '../src/hadith.js';
import { clearHadithCache, searchHadith, searchNarrations } from '../src/hadith-data.js';
import { spaceView, bindSpace, bindDashboard, get } from '../src/space.js';
import { booksView, bindBooks } from '../src/books.js';

const fixture = [
  { number: 1, reference: 1, arabic: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ', english: 'The reward of deeds depends upon intentions', urdu: 'اعمال کا دار و مدار نیت پر ہے' },
  { number: 2, reference: 2, arabic: 'النَّصِيحَةُ', english: 'Patience and knowledge', urdu: 'صبر اور علم' },
];
const book = { id: 1, name: 'Revelation', count: 2 };
const response = data => ({ ok: true, json: async () => data });
const click = selector => {
  const element = document.querySelector(selector);
  expect(element, selector).not.toBeNull();
  element.click();
};
const change = (selector, value) => {
  const element = document.querySelector(selector);
  expect(element, selector).not.toBeNull();
  element.value = value;
  element.dispatchEvent(new Event('change', { bubbles: true }));
};

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  clearHadithCache();
  cleanupHadith();
  vi.stubGlobal('fetch', vi.fn(async () => response(fixture)));
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue() } });
});

afterEach(() => {
  cleanupHadith();
  clearHadithCache();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Part 3 Hadith search', () => {
  it('searches all supported languages and returns source references', () => {
    expect(searchNarrations(fixture, 'intention', book)).toHaveLength(1);
    expect(searchNarrations(fixture, 'اعمال', book)[0].number).toBe(1);
    expect(searchNarrations(fixture, 'نित', book)).toHaveLength(0);
    expect(searchNarrations(fixture, 'patience knowledge', book)[0].number).toBe(2);
    expect(searchNarrations(fixture, 'Revelation 1', book)[0].url).toBe('/books/bukhari/1/1');
  });

  it('finds narrations in the real bundled Bukhari data', () => {
    const data = JSON.parse(readFileSync('public/data/bukhari/1.json', 'utf8'));
    const results = searchNarrations(data, 'intention', hadithIndex[0]);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].number).toBe(1);
    expect(results[0].url).toBe('/books/bukhari/1/1');
  });

  it('loads lazily, caches books, and can search the full collection', async () => {
    const fetcher = vi.fn(async url => response(String(url).includes('/1.json') ? fixture : []));
    const first = await searchHadith('intention', { bookId: 1, fetcher });
    expect(first).toHaveLength(1);
    expect(first[0].bookName).toBe('Revelation');
    await searchHadith('intention', { bookId: 1, fetcher });
    expect(fetcher).toHaveBeenCalledTimes(1);

    const progress = vi.fn();
    const all = await searchHadith('intention', { fetcher, onProgress: progress });
    expect(all).toHaveLength(1);
    expect(progress).toHaveBeenCalledTimes(97);
    expect(fetcher).toHaveBeenCalledTimes(97);
  });

  it('passes the search abort signal to book requests', async () => {
    const controller = new AbortController();
    const fetcher = vi.fn(async () => response(fixture));
    await searchHadith('intention', { bookId: 1, fetcher, signal: controller.signal });
    expect(fetcher).toHaveBeenCalledWith(expect.any(String), { signal: controller.signal });
  });

  it('rejects malformed Hadith records with a useful data error', async () => {
    const fetcher = vi.fn(async () => response([null]));
    await expect(searchHadith('intention', { bookId: 1, fetcher })).rejects.toThrow('Hadith data has an invalid format.');
  });

  it('renders results and supports saving and copying a narration', async () => {
    document.body.innerHTML = hadithView();
    bindHadith();
    const form = document.querySelector('#hadith-search-form');
    document.querySelector('#hadith-query').value = 'intention';
    document.querySelector('#hadith-book').value = '1';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(document.querySelectorAll('.hadith-search-card')).toHaveLength(1));
    expect(document.querySelector('.hadith-search-card').textContent).toContain('intention');
    click('[data-save-hadith="1/1"]');
    expect(get('saved', [])).toHaveLength(1);
    expect(get('saved', [])[0].kind).toBe('hadith');
    click('[data-copy-hadith="1/1"]');
    await vi.waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalled());
    await vi.waitFor(() => expect(document.querySelector('#hadith-status').textContent).toContain('copied'));
  });
  it('keeps the existing book reader connected to cached data and narration actions', async () => {
    document.body.innerHTML = booksView('/books/bukhari/1');
    bindBooks('/books/bukhari/1');
    await vi.waitFor(() => expect(document.querySelectorAll('.hadith-card')).toHaveLength(2));
    expect(document.querySelector('[data-copy-hadith="1/1"]')).not.toBeNull();
    expect(document.querySelector('a[href="/books/bukhari/1/1"]')).not.toBeNull();
    click('[data-save-hadith="1"]');
    expect(get('saved', [])).toHaveLength(1);
  });
});

describe('Part 3 personal library', () => {
  it('filters saved Quran and Hadith items and opens the correct source', () => {
    localStorage.setItem('salam-saved', JSON.stringify([
      { kind: 'quran', id: '1:1', label: 'Quran 1:1' },
      { kind: 'hadith', id: '1/1', label: 'Revelation · Hadith 1' },
    ]));
    localStorage.setItem('salam-last-read', JSON.stringify({ surah: 1, ayah: 1, label: 'Al-Fatihah · 1:1' }));
    const openVerse = vi.fn();
    const navigate = vi.fn();
    document.body.innerHTML = spaceView();
    bindSpace({ openVerse, refresh: vi.fn(), navigate });
    expect(document.querySelectorAll('.saved-item')).toHaveLength(2);
    change('#saved-filter', 'hadith');
    expect(document.querySelectorAll('.saved-item')).toHaveLength(1);
    click('.saved-open');
    expect(navigate).toHaveBeenCalledWith('/books/bukhari/1/1');
    change('#saved-filter', 'all');
    click('.saved-open');
    expect(openVerse).toHaveBeenCalledWith(1, 1);
    click('#library-resume');
    expect(openVerse).toHaveBeenCalledWith(1, 1);
  });

  it('rejects malformed and out-of-range resume positions without rejecting decimal Hadith IDs', () => {
    const openVerse = vi.fn();
    const navigate = vi.fn();
    localStorage.setItem('salam-last-read', JSON.stringify({ surah: 1, ayah: 8, label: 'Invalid ayah' }));
    document.body.innerHTML = spaceView();
    bindSpace({ openVerse, refresh: vi.fn(), navigate });
    click('#library-resume');
    expect(openVerse).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/quran');

    localStorage.setItem('salam-saved', JSON.stringify([
      { kind: 'quran', id: '1:8', label: 'Invalid ayah' },
      { kind: 'hadith', id: '8/402.2', label: 'Prayers · Hadith 402.2' },
    ]));
    document.body.innerHTML = spaceView();
    bindSpace({ openVerse, refresh: vi.fn(), navigate });
    click('[data-kind="quran"].saved-open');
    expect(openVerse).not.toHaveBeenCalled();
    click('[data-kind="hadith"].saved-open');
    expect(navigate).toHaveBeenCalledWith('/books/bukhari/8/402.2');

    localStorage.setItem('salam-last-read', JSON.stringify('not a reading position'));
    document.body.innerHTML = '<button id="resume-reading">Continue</button>';
    const resume = vi.fn();
    bindDashboard({ resume, navigate });
    click('#resume-reading');
    expect(resume).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/quran');
  });

  it('saves journal reflections and exports the private library', () => {
    const createObjectURL = vi.fn(() => 'blob:salam-test');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    document.body.innerHTML = spaceView();
    bindSpace({ openVerse: vi.fn(), refresh: vi.fn(), navigate: vi.fn() });
    const textarea = document.querySelector('#journal-text');
    textarea.value = 'A private reflection';
    document.querySelector('#journal-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(get('notes', [])).toHaveLength(1);
    click('#export-library');
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(document.querySelector('#library-status').textContent).toContain('exported');
  });
});
