import { readFileSync } from 'node:fs';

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
const vercel = JSON.parse(read('vercel.json'));
const siteUrl = 'https://salam-by-safari.vercel.app';
const errors = [];

const range = (length, toPath) => Array.from({ length }, (_, i) => toPath(i + 1));

// The sitemap must contain exactly the public, crawlable path routes the app
// serves: homepage, section landings, per-surah/parah reader and player pages,
// and the 97 books of Sahih al-Bukhari. /space is personal and excluded.
const expected = [
  `${siteUrl}/`,
  ...['/quran', '/quran/read', '/quran/listen', '/quran/listen/musaad', '/books', '/books/bukhari', '/topics'].map((p) => siteUrl + p),
  ...range(114, (n) => `${siteUrl}/quran/read/surah/${n}`),
  ...range(30, (n) => `${siteUrl}/quran/read/juz/${n}`),
  ...range(114, (n) => `${siteUrl}/quran/listen/surah/${n}`),
  ...range(30, (n) => `${siteUrl}/quran/listen/juz/${n}`),
  ...range(97, (n) => `${siteUrl}/books/bukhari/${n}`),
];

const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

if (!sitemap.includes('<urlset') || !sitemap.includes('</urlset>')) errors.push('sitemap.xml must contain a complete urlset.');
if (new Set(urls).size !== urls.length) errors.push('sitemap.xml contains duplicate URLs.');
const missing = expected.filter((url) => !urls.includes(url));
const extra = urls.filter((url) => !expected.includes(url));
if (missing.length) errors.push(`sitemap.xml is missing ${missing.length} expected URL(s), e.g. ${missing.slice(0, 3).join(', ')}.`);
if (extra.length) errors.push(`sitemap.xml contains ${extra.length} unexpected URL(s), e.g. ${extra.slice(0, 3).join(', ')}.`);
if (urls.some((url) => url.includes('#'))) errors.push('sitemap.xml must not contain fragment URLs.');
if (urls.some((url) => url.includes('/space'))) errors.push('sitemap.xml must not list the personal /space route.');

if (!robots.includes('User-agent: *') || !robots.includes('Allow: /')) errors.push('robots.txt must allow public crawling.');
if (!robots.includes('Disallow: /space')) errors.push('robots.txt must disallow the personal /space route.');
if (!robots.includes(`Sitemap: ${siteUrl}/sitemap.xml`)) errors.push('robots.txt must declare the canonical sitemap URL.');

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
const noindexHeader = (vercel.headers || []).some((h) => h.source === '/space' && (h.headers || []).some((x) => x.key === 'X-Robots-Tag' && x.value.includes('noindex')));
if (!noindexHeader) errors.push('vercel.json must send X-Robots-Tag: noindex for /space.');

// Path routing instead of hash routing: fragments are not indexable pages.
for (const [name, source] of [['main.js', main], ['books.js', books], ['quran-modes.js', modes], ['musaad.js', musaad], ['space.js', space]]) {
  if (/location\.hash\s*=\s*[^=]/.test(source)) errors.push(`src/${name} must not assign location.hash; use path navigation.`);
  for (const fragment of ['href="#quran', 'href="#books', 'href="#topics', 'href="#space', 'href="#home']) {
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

if (errors.length) {
  console.error('SEO validation failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`SEO validation passed: ${urls.length} sitemap URLs match the crawlable route set, crawler policy, per-route metadata, structured data and SPA deep-link rewrites are valid.`);
