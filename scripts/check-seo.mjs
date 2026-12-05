import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');
const html = read('index.html');
const robots = read('public/robots.txt');
const sitemap = read('public/sitemap.xml');
const app = read('src/main.js');
const books = read('src/books.js');
const siteUrl = 'https://salam-by-safari.vercel.app/';
const errors = [];

const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (!sitemap.includes('<urlset') || !sitemap.includes('</urlset>')) errors.push('sitemap.xml must contain a complete urlset.');
if (urls.length !== 1 || urls[0] !== siteUrl) errors.push('The current hash-routed SPA sitemap must contain only its canonical homepage.');
if (new Set(urls).size !== urls.length) errors.push('sitemap.xml contains duplicate URLs.');
if (!robots.includes('User-agent: *') || !robots.includes('Allow: /')) errors.push('robots.txt must allow public crawling.');
if (!robots.includes(`Sitemap: ${siteUrl}sitemap.xml`)) errors.push('robots.txt must declare the canonical sitemap URL.');
if (!html.includes('<meta name="robots" content="index,follow"')) errors.push('index.html must permit indexing and following links.');
if (!html.includes(`<link rel="canonical" href="${siteUrl}"`)) errors.push('index.html must declare the canonical homepage.');
if (!html.includes('application/ld+json')) errors.push('index.html must contain structured data.');
if (!html.includes('property="og:title"') || !html.includes('property="og:description"') || !html.includes('property="og:image"')) errors.push('Open Graph title, description and image are required.');
if (!html.includes('name="twitter:card"')) errors.push('Twitter/X card metadata is required.');

// Confirm the main in-app destinations are present. These are fragment-based
// application states, not independent HTTP pages, so they do not belong in XML sitemap URLs.
for (const fragment of ['#home', '#quran', '#books', '#topics', '#space', '#quran/read', '#quran/listen']) {
  if (!app.includes(fragment)) errors.push(`Expected app destination missing from src/main.js: ${fragment}`);
}
if (!books.includes('#books/bukhari/')) errors.push('Sahih al-Bukhari book navigation is missing.');

if (errors.length) {
  console.error('SEO validation failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log('SEO validation passed: canonical homepage, crawler policy, structured metadata and SPA navigation checks are valid.');
