// @vitest-environment jsdom
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import { publicPaths } from '../scripts/content-paths.mjs';
import { SITE } from '../src/seo.js';

vi.mock('gsap', () => ({ gsap: { from: vi.fn(), to: vi.fn() } }));

const listeners = [];
let originalAddWindowListener;
let originalAddDocumentListener;

beforeAll(async () => {
  originalAddWindowListener = window.addEventListener.bind(window);
  originalAddDocumentListener = document.addEventListener.bind(document);
  vi.spyOn(window, 'addEventListener').mockImplementation((type, listener, options) => {
    if (type === 'hashchange' || type === 'popstate') listeners.push([window, type, listener]);
    return originalAddWindowListener(type, listener, options);
  });
  vi.spyOn(document, 'addEventListener').mockImplementation((type, listener, options) => {
    if (type === 'keydown' || type === 'click') listeners.push([document, type, listener]);
    return originalAddDocumentListener(type, listener, options);
  });

  const html = await readFile('index.html', 'utf8');
  document.head.innerHTML = html.match(/<head>([\s\S]*?)<\/head>/)?.[1] || '';
  document.body.innerHTML = '<div id="app"></div>';
  document.body.className = '';
  localStorage.clear();
  history.replaceState(null, '', '/');
  window.matchMedia = vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.stubGlobal('requestAnimationFrame', callback => { callback(); return 1; });
  // Route rendering is synchronous; leave network-dependent enhancements pending
  // so this test isolates routing and SEO rather than third-party availability.
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  await import('../src/main.js');
});

afterAll(() => {
  for (const [target, type, listener] of listeners) target.removeEventListener(type, listener);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('every public sitemap destination', () => {
  it('renders a valid indexable route with consistent SEO metadata', async () => {
    const sitemap = await readFile('public/sitemap.xml', 'utf8');
    const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
    expect(sitemapPaths).toEqual(publicPaths);
    const failures = [];
    const titleOwners = new Map();
    const descriptionOwners = new Map();
    const internalPaths = new Set();

    for (const path of publicPaths) {
      try {
        history.replaceState(null, '', path);
        window.dispatchEvent(new Event('popstate'));
        const expectedUrl = `${SITE}${path === '/' ? '/' : path}`;
        const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
        const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content');
        const description = document.querySelector('meta[name="description"]')?.getAttribute('content');
        const ogUrl = document.querySelector('meta[property="og:url"]')?.getAttribute('content');
        const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
        const twitterTitle = document.querySelector('meta[name="twitter:title"]')?.getAttribute('content');
        const routeLd = document.querySelector('script[data-route-ld]');
        const problems = [];
        if (!document.querySelector('#app main')) problems.push('missing main content');
        if (document.querySelector('.not-found-page')) problems.push('rendered not-found view');
        if (!document.title || document.title.includes('Page not found')) problems.push('invalid title');
        if (robots !== 'index,follow') problems.push(`robots=${robots}`);
        if (canonical !== expectedUrl) problems.push(`canonical=${canonical}`);
        if (!description) problems.push('missing description');
        if (ogUrl !== expectedUrl) problems.push(`og:url=${ogUrl}`);
        if (ogTitle !== document.title) problems.push('og:title differs from title');
        if (twitterTitle !== document.title) problems.push('twitter:title differs from title');
        if (path !== '/' && !routeLd) problems.push('missing breadcrumb structured data');
        if (routeLd) {
          const data = JSON.parse(routeLd.textContent);
          if (data['@type'] !== 'BreadcrumbList' || !Array.isArray(data.itemListElement) || !data.itemListElement.length) problems.push('invalid breadcrumb structured data');
        }
        if (titleOwners.has(document.title)) problems.push(`duplicate title with ${titleOwners.get(document.title)}`);
        else titleOwners.set(document.title, path);
        if (descriptionOwners.has(description)) problems.push(`duplicate description with ${descriptionOwners.get(description)}`);
        else descriptionOwners.set(description, path);
        for (const anchor of document.querySelectorAll('#app a[href]')) {
          const href = anchor.getAttribute('href');
          if (!href || href.startsWith('#')) continue;
          const url = new URL(href, SITE);
          if (url.origin === SITE) internalPaths.add(url.pathname);
        }
        if (problems.length) failures.push({ path, problems });
      } catch (error) {
        failures.push({ path, problems: [error.stack || error.message] });
      }
    }

    const brokenLinks = [];
    for (const path of internalPaths) {
      if (path === '/space' || path.startsWith('/space/') || path === '/remembrance' || path.startsWith('/remembrance/')) continue;
      history.replaceState(null, '', path);
      window.dispatchEvent(new Event('popstate'));
      const narrationLink = /^\/books\/bukhari\/\d+\/[^/]+$/.test(path);
      // Narration metadata stays noindex while its lazy book request is pending
      // in this isolated route test; existence is covered by the router tests.
      if (document.querySelector('.not-found-page') || (!narrationLink && document.querySelector('meta[name="robots"]')?.content === 'noindex')) brokenLinks.push(path);
    }

    expect(brokenLinks).toEqual([]);
    expect(failures).toEqual([]);
  }, 180000);
});
