// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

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
  document.head.innerHTML = '<meta name="description" content=""><meta name="robots" content="index,follow"><link rel="canonical" href="https://salam-by-safari.vercel.app/"><meta property="og:title" content=""><meta property="og:description" content=""><meta property="og:url" content=""><meta name="twitter:title" content=""><meta name="twitter:description" content="">';
  window.matchMedia = vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('requestAnimationFrame', callback => { callback(); return 1; });
  await import('../src/main.js');
});

afterEach(() => {
  // Leave Prayer through the real router so its interval is cleaned up.
  history.replaceState(null, '', '/');
  window.dispatchEvent(new Event('popstate'));
  for (const [target, type, listener] of listeners) target.removeEventListener(type, listener);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const click = selector => {
  const element = document.querySelector(selector);
  expect(element, selector).not.toBeNull();
  element.click();
};

describe('Part 2 router integration', () => {
  it('opens the Hadith library and upgraded personal library through real links', async () => {
    click('header a[href="/books"]');
    await vi.waitFor(() => expect(document.querySelector('.books-intro')).not.toBeNull());
    click('.library-footnote a[href="/hadith"]');
    await vi.waitFor(() => expect(document.querySelector('#hadith-root')).not.toBeNull());
    expect(location.pathname).toBe('/hadith');
    expect(document.querySelectorAll('#hadith-book option')).toHaveLength(98);
    expect(document.querySelector('meta[name="robots"]').content).toBe('index,follow');

    click('#hadith-root a[href="/space"]');
    await vi.waitFor(() => expect(document.querySelector('#space-root')).not.toBeNull());
    expect(location.pathname).toBe('/space');
    expect(document.querySelector('meta[name="robots"]').content).toBe('noindex');
    expect(document.querySelector('#export-library')).not.toBeNull();
  });

  it('navigates from Home to Prayer and private Remembrance, then back Home', async () => {
    expect(document.querySelector('#home')).not.toBeNull();
    click('a[href="/prayer"]');
    await vi.waitFor(() => expect(document.querySelector('#prayer-root')).not.toBeNull());
    expect(location.pathname).toBe('/prayer');
    expect(document.title).toContain('Prayer Times');
    expect(document.querySelector('meta[name="robots"]').content).toBe('index,follow');

    click('#prayer-root a[href="/remembrance"]');
    await vi.waitFor(() => expect(document.querySelector('#remembrance-root')).not.toBeNull());
    expect(location.pathname).toBe('/remembrance');
    expect(document.querySelector('meta[name="robots"]').content).toBe('noindex');
    expect(document.querySelectorAll('#remembrance-dhikr option')).toHaveLength(6);

    click('header a[href="/"]');
    await vi.waitFor(() => expect(document.querySelector('#home')).not.toBeNull());
    expect(location.pathname).toBe('/');
    expect(document.querySelector('#prayer-root')).toBeNull();
  });
});
