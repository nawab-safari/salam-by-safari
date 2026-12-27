// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';

vi.mock('gsap', () => ({ gsap: { from: vi.fn(), to: vi.fn() } }));

let listeners;
beforeEach(async () => {
  listeners = [];
  const winAdd = window.addEventListener.bind(window);
  const docAdd = document.addEventListener.bind(document);
  vi.spyOn(window, 'addEventListener').mockImplementation((type, listener, options) => {
    if (type === 'hashchange' || type === 'popstate') listeners.push([window, type, listener]);
    return winAdd(type, listener, options);
  });
  vi.spyOn(document, 'addEventListener').mockImplementation((type, listener, options) => {
    if (type === 'keydown' || type === 'click') listeners.push([document, type, listener]);
    return docAdd(type, listener, options);
  });
  vi.resetModules();
  localStorage.clear();
  history.replaceState(null, '', '/');
  document.body.innerHTML = '<div id="app"></div>';
  document.body.className = '';
  window.matchMedia = vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('requestAnimationFrame', callback => { callback(); return 1; });
  vi.stubGlobal('fetch', vi.fn(async url => {
    const match = String(url).match(/data\/bukhari\/(\d+)\.json/);
    if (match) return { ok: true, json: async () => JSON.parse(await readFile(`public/data/bukhari/${match[1]}.json`, 'utf8')) };
    throw Error('Unexpected URL in Part 1 test');
  }));
  await import('../src/main.js');
});

afterEach(() => {
  for (const [target, type, listener] of listeners) target.removeEventListener(type, listener);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const click = selector => {
  const element = document.querySelector(selector);
  expect(element, selector).not.toBeNull();
  element.click();
};
const navigate = async path => {
  history.pushState(null, '', path);
  window.dispatchEvent(new Event('popstate'));
  await vi.waitFor(() => expect(document.querySelector('.mobile-menu')).not.toBeNull());
  await new Promise(resolve => setTimeout(resolve, 10));
};
const injectHead = () => {
  document.head.innerHTML = '<meta name="description" content=""><meta name="robots" content="index,follow"><link rel="canonical" href="https://salam-by-safari.vercel.app/"><meta property="og:title" content=""><meta property="og:description" content=""><meta property="og:url" content=""><meta name="twitter:title" content=""><meta name="twitter:description" content="">';
};

describe('Part 1 learning and discovery', () => {
  it('walks the Learn sequence and opens lesson references in context', async () => {
    await navigate('/learn');
    expect(document.querySelectorAll('.learn-category-card')).toHaveLength(4);
    click('a[href="/learn/islam-101"]');
    await vi.waitFor(() => expect(document.querySelectorAll('.lesson-card')).toHaveLength(5));
    click('a[href="/learn/islam-101/tawhid"]');
    await vi.waitFor(() => expect(document.querySelector('.lesson-article')).not.toBeNull());
    expect(document.querySelectorAll('.lesson-content section')).toHaveLength(2);
    expect(document.querySelector('.lesson-key-points').textContent).toContain('Worship is directed to Allah alone');
    click('[data-open-verse="112:1"]');
    await vi.waitFor(() => expect(document.querySelector('#verse-112-1')).not.toBeNull());
    expect(document.querySelector('#reader-title').textContent).toContain('Al-Ikhlas');
  });

  it('provides Seerah lessons with narration links and a next-lesson path', async () => {
    await navigate('/learn/seerah/first-revelation');
    expect(document.querySelector('.lesson-hero h1').textContent).toContain('beginning of revelation');
    expect(document.querySelector('a[href="/books/bukhari/1/2"]')).not.toBeNull();
    click('a.next-lesson');
    await vi.waitFor(() => expect(document.querySelector('.lesson-hero h1').textContent).toContain('Hijrah'));
  });

  it('expands Discover to twelve themes and opens a theme detail', async () => {
    await navigate('/topics');
    expect(document.querySelectorAll('.discover-topic-card')).toHaveLength(12);
    click('a[href="/topics/forgiveness"]');
    await vi.waitFor(() => expect(document.querySelector('.topic-detail-page')).not.toBeNull());
    expect(document.querySelector('.topic-detail-hero h1').textContent).toContain('Forgiveness');
    click('[data-open-verse="7:23"]');
    await vi.waitFor(() => expect(document.querySelector('#verse-7-23')).not.toBeNull());
  });

  it('searches, filters, copies, and deep-links Quranic duas', async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    await navigate('/learn/dua-adhkar');
    expect(document.querySelectorAll('.dua-card')).toHaveLength(12);
    const search = document.querySelector('#dua-search');
    search.value = 'knowledge';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    expect(document.querySelectorAll('.dua-card')).toHaveLength(1);
    expect(document.querySelector('.dua-card').textContent).toContain('Increase me in knowledge');
    search.value = '';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    click('[data-dua-filter="Remembrance"]');
    expect(document.querySelectorAll('.dua-card')).toHaveLength(3);
    click('[data-copy-dua]');
    await vi.waitFor(() => expect(writeText).toHaveBeenCalled());
    await vi.waitFor(() => expect(document.querySelector('#learn-status').textContent).toContain('Copied'));
    await navigate('/learn/dua-adhkar/straight-path');
    expect(document.querySelectorAll('.dua-verse')).toHaveLength(2);
    expect(document.querySelector('.dua-detail-hero h1').textContent).toContain('Guide us');
  });

  it('rotates and copies the daily reflection, then opens a Quran reflection', async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const initial = document.querySelector('.daily-card h2').textContent;
    click('#daily-next');
    expect(document.querySelector('.daily-card h2').textContent).not.toBe(initial);
    click('[data-copy-daily]');
    await vi.waitFor(() => expect(writeText).toHaveBeenCalled());
    await vi.waitFor(() => expect(document.querySelector('#daily-status').textContent).toContain('copied'));
    let foundQuranReflection = false;
    for (let index = 0; index < 7 && !foundQuranReflection; index += 1) {
      const button = document.querySelector('[data-daily-open]');
      if (button) {
        button.click();
        foundQuranReflection = true;
      } else {
        click('#daily-next');
      }
    }
    expect(foundQuranReflection).toBe(true);
    await vi.waitFor(() => expect(document.querySelector('.reader')).not.toBeNull());
  });

  it('searches surahs and verses and returns cleanly from the reader', async () => {
    await navigate('/quran/search');
    const input = document.querySelector('#global-quran-search');
    input.value = 'Al-Fatihah';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(document.querySelector('[data-global-surah="1"]')).not.toBeNull();
    click('[data-global-surah="1"]');
    await vi.waitFor(() => expect(location.pathname).toBe('/quran/read/surah/1'));
    await vi.waitFor(() => expect(document.querySelectorAll('.verse')).toHaveLength(7));
    click('.reader-close');
    expect(location.pathname).toBe('/quran/read');
    await navigate('/quran/search');
    const verseSearch = document.querySelector('#global-quran-search');
    verseSearch.value = 'patience';
    verseSearch.dispatchEvent(new Event('input', { bubbles: true }));
    expect(document.querySelector('[data-global-verse]')).not.toBeNull();
    click('[data-global-verse]');
    await vi.waitFor(() => expect(document.querySelector('.reader')).not.toBeNull());
  });

  it('opens a Surah overview and follows its read action', async () => {
    await navigate('/quran/surah/1');
    expect(document.querySelector('.surah-detail-page')).not.toBeNull();
    expect(document.querySelector('.surah-detail-hero h1').textContent).toContain('Al-Fatihah');
    expect(document.querySelector('.surah-facts').textContent).toContain('7');
    click('.surah-actions a[href="/quran/read/surah/1"]');
    await vi.waitFor(() => expect(document.querySelectorAll('.verse')).toHaveLength(7));
  });

  it('applies metadata to new public routes and noindex to invalid Learn URLs', async () => {
    injectHead();
    await navigate('/learn/islam-101/tawhid');
    expect(document.title).toContain('The oneness of Allah');
    expect(document.querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://salam-by-safari.vercel.app/learn/islam-101/tawhid');
    expect(document.querySelector('meta[name="robots"]').getAttribute('content')).toBe('index,follow');
    await navigate('/topics/forgiveness');
    expect(document.title).toContain('Forgiveness');
    await navigate('/quran/search');
    expect(document.querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://salam-by-safari.vercel.app/quran/search');
    await navigate('/learn/not-a-lesson');
    expect(document.querySelector('.not-found-page')).not.toBeNull();
    expect(document.querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex');
  });
});
