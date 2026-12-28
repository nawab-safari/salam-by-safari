import { readFileSync } from 'node:fs';
import { publicPaths } from './content-paths.mjs';

const read = (path) => readFileSync(path, 'utf8');
const html = read('index.html');
const robots = read('public/robots.txt');
const sitemap = read('public/sitemap.xml');
const main = read('src/main.js');
const books = read('src/books.js');
const modes = read('src/quran-modes.js');
const musaad = read('src/musaad.js');
const space = read('src/space.js');
const seo = read('src/seo.js');
const learn = read('src/learn.js');
const discover = read('src/discover.js');
const daily = read('src/daily.js');
const explore = read('src/quran-explore.js');
const routeData = read('src/route-data.js');
const vercel = JSON.parse(read('vercel.json'));
const siteUrl = 'https://salam-by-safari.vercel.app';
const errors = [];

// The sitemap must contain exactly the public, crawlable path routes the app
// serves. The shared manifest includes the existing reader/player/library
// routes and the learning, discovery, search, Surah-overview, Prayer, and Hadith
// pages. /space and personal /remembrance data are excluded.
const expected = publicPaths.map((path) => `${siteUrl}${path === '/' ? '/' : path}`);

const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

if (!sitemap.includes('<urlset') || !sitemap.includes('</urlset>')) errors.push('sitemap.xml must contain a complete urlset.');
if (new Set(urls).size !== urls.length) errors.push('sitemap.xml contains duplicate URLs.');
if (new Set(publicPaths).size !== publicPaths.length) errors.push('The public route manifest contains duplicate paths.');
if (urls.length > 50000) errors.push('sitemap.xml exceeds the 50,000-URL sitemap limit.');
const urlEntries = sitemap.match(/<url>[\s\S]*?<\/url>/g) || [];
if (urlEntries.length !== urls.length || urlEntries.some((entry) => (entry.match(/<loc>/g) || []).length !== 1)) errors.push('sitemap.xml must contain exactly one loc element per url entry.');
for (const url of urls) {
  let parsed;
  try { parsed = new URL(url); } catch { errors.push(`sitemap.xml contains an invalid URL: ${url}`); continue; }
  if (parsed.protocol !== 'https:' || parsed.host !== new URL(siteUrl).host) errors.push(`sitemap.xml must use the canonical HTTPS host: ${url}`);
  if (parsed.username || parsed.password || parsed.search || parsed.hash) errors.push(`sitemap.xml must not contain credentials, queries, or fragments: ${url}`);
  if (parsed.pathname !== '/' && parsed.pathname.endsWith('/')) errors.push(`sitemap.xml contains a trailing-slash URL: ${url}`);
  if (/(?:^|\/)0\d+(?:\.\d+)?(?:\/|$)/.test(parsed.pathname)) errors.push(`sitemap.xml contains a non-canonical leading-zero URL: ${url}`);
}
const missing = expected.filter((url) => !urls.includes(url));
const extra = urls.filter((url) => !expected.includes(url));
if (missing.length) errors.push(`sitemap.xml is missing ${missing.length} expected URL(s), e.g. ${missing.slice(0, 3).join(', ')}.`);
if (extra.length) errors.push(`sitemap.xml contains ${extra.length} unexpected URL(s), e.g. ${extra.slice(0, 3).join(', ')}.`);
if (urls.some((url) => url.includes('#'))) errors.push('sitemap.xml must not contain fragment URLs.');
const isPrivatePath = (url, path) => url === `${siteUrl}${path}` || url.startsWith(`${siteUrl}${path}/`);
if (urls.some((url) => isPrivatePath(url, '/space'))) errors.push('sitemap.xml must not list the personal /space route.');
if (urls.some((url) => isPrivatePath(url, '/remembrance'))) errors.push('sitemap.xml must not list private remembrance data.');

if (!robots.includes('User-agent: *') || !robots.includes('Allow: /')) errors.push('robots.txt must allow public crawling.');
if (!robots.includes('Disallow: /space')) errors.push('robots.txt must disallow the personal /space route.');
if (!robots.includes('Disallow: /remembrance')) errors.push('robots.txt must disallow the private remembrance route.');
if (!robots.includes(`Sitemap: ${siteUrl}/sitemap.xml`)) errors.push('robots.txt must declare the canonical sitemap URL.');
for (const path of ['/learn', '/topics', '/quran/search', '/quran/surah', '/prayer', '/hadith']) {
  if (!robots.includes(`Allow: ${path}`)) errors.push(`robots.txt must explicitly allow the public ${path} section.`);
}

if (!html.includes('<meta name="robots" content="index,follow"')) errors.push('index.html must permit indexing and following links.');
if (!html.includes(`<link rel="canonical" href="${siteUrl}/"`)) errors.push('index.html must declare the canonical homepage.');
if (!html.includes('application/ld+json')) errors.push('index.html must contain structured data.');
if (!html.includes('property="og:title"') || !html.includes('property="og:description"') || !html.includes('property="og:image"')) errors.push('Open Graph title, description and image are required.');
if (!html.includes('name="twitter:card"')) errors.push('Twitter/X card metadata is required.');
if (!/<title>[^<]+<\/title>/.test(html)) errors.push('index.html must declare a title.');
if (!html.includes('name="google-site-verification"')) errors.push('Google Search Console verification meta is required.');
if (!html.includes('rel="icon"')) errors.push('A favicon link is required.');
if (!html.includes('<noscript>')) errors.push('A noscript fallback with crawlable links is required.');

if (!Array.isArray(vercel.rewrites) || !vercel.rewrites.some((r) => r.destination === '/index.html')) errors.push('vercel.json must rewrite all paths to /index.html so deep links resolve on refresh.');
if (vercel.trailingSlash !== false) errors.push('vercel.json must set trailingSlash:false for canonical URL consistency.');
for (const path of ['/space', '/remembrance']) {
  const noindexHeader = (vercel.headers || []).some((h) => h.source === path && (h.headers || []).some((x) => x.key === 'X-Robots-Tag' && x.value.includes('noindex')));
  if (!noindexHeader) errors.push(`vercel.json must send X-Robots-Tag: noindex for ${path}.`);
}

// Path routing instead of hash routing: fragments are not indexable pages.
for (const [name, source] of [['main.js', main], ['books.js', books], ['quran-modes.js', modes], ['musaad.js', musaad], ['space.js', space], ['learn.js', learn], ['discover.js', discover], ['daily.js', daily], ['quran-explore.js', explore], ['route-data.js', routeData]]) {
  if (/location\.hash\s*=\s*[^=]/.test(source)) errors.push(`src/${name} must not assign location.hash; use path navigation.`);
  for (const fragment of ['href="#quran', 'href="#books', 'href="#topics', 'href="#space', 'href="#home', 'href="#learn']) {
    if (source.includes(fragment)) errors.push(`src/${name} must use crawlable path links, found ${fragment}.`);
  }
}
if (!main.includes('popstate')) errors.push('main.js must react to popstate for path routing.');
if (!main.includes('history.pushState')) errors.push('main.js must push real path URLs.');
if (!main.includes('migrateLegacyHash')) errors.push('main.js must redirect legacy #fragment URLs to path routes.');
if (!main.includes('applyRouteMeta')) errors.push('main.js must apply per-route SEO metadata.');
if (!main.includes('notFoundView')) errors.push('main.js must render a noindex not-found view for unknown paths.');
if (!seo.includes('BreadcrumbList')) errors.push('seo.js must emit breadcrumb structured data.');
if (!seo.includes('noindex')) errors.push('seo.js must be able to mark routes noindex.');
if (!seo.includes('canonical')) errors.push('seo.js must update the canonical URL per route.');
if (!main.includes('/quran/read/')) errors.push('App routes must include /quran/read/ reader URLs.');
if (!main.includes('/quran/listen/surah/')) errors.push('App routes must include /quran/listen/surah/ player URLs.');
if (!books.includes('/books/bukhari/')) errors.push('App routes must include /books/bukhari/.');

// Part 1 routes must stay connected to the router, views, and metadata.
for (const path of ['/learn', '/learn/dua-adhkar', '/topics', '/quran/search']) {
  if (!publicPaths.includes(path)) errors.push(`Public route manifest is missing ${path}.`);
}
if (!main.includes("path==='/learn'")) errors.push('main.js must recognize the Learn section.');
if (!main.includes('learnView') || !main.includes('bindLearn')) errors.push('Learn views and bindings must be connected.');
if (!discover.includes('parseTopicPath') || !main.includes('discoverView')) errors.push('Discover routes and views must be connected.');
if (!daily.includes('dailyView') || !main.includes('dailyView')) errors.push('Daily reflection must be connected to the home page.');
if (!explore.includes('searchQuran') || !main.includes('quranSearchView')) errors.push('Global Quran search must be connected.');
if (!seo.includes('parseLearnPath') || !seo.includes('parseTopicPath')) errors.push('seo.js must resolve Learn and Discover metadata.');
if (!publicPaths.includes('/prayer') || !publicPaths.includes('/hadith') || publicPaths.includes('/remembrance')) errors.push('Prayer and Hadith must be public; Remembrance must stay out of the sitemap.');
if (!main.includes('prayerView') || !main.includes('bindPrayer') || !main.includes('remembranceView') || !main.includes('bindRemembrance')) errors.push('Part 2 views and bindings must be connected to the router.');
if (!main.includes('hadithView') || !main.includes('bindHadith')) errors.push('Part 3 Hadith views and bindings must be connected to the router.');
if (!seo.includes("path === '/prayer'") || !seo.includes("path === '/remembrance'") || !seo.includes("path === '/hadith'")) errors.push('seo.js must resolve Prayer, Remembrance, and Hadith metadata.');

if (errors.length) {
  console.error('SEO validation failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`SEO validation passed: ${urls.length} sitemap URLs match the crawlable route set, crawler policy, per-route metadata, structured data and SPA deep-link rewrites are valid.`);
