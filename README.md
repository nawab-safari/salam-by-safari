# Salam by Safari

A Quran-focused web interface built with JavaScript, Vite and GSAP. Browse all 114 surahs or 30 parahs, search the collection, and read Arabic verses with a choice of English or Urdu translation. Urdu translations are loaded on demand and the language preference is saved in the browser. Quran text and translation are bundled from [quran-json](https://github.com/risan/quran-json) (Uthmani text from the Noble Qur'an Encyclopedia; English and Urdu translations supplied by that project).

The reader currently displays verses in sequence, **not a verified 16-line Mushaf layout**. A licensed, verified 16-line page/line dataset and appropriate font/layout are needed before claiming print-accurate pagination. This first interface has no account, server, or sync. Three.js and C++ are not required for the current interface.

```sh
npm install
npm run dev
npm run build
npm test
```

## SEO and crawlable routing

The site uses real path URLs (`/quran/read/surah/1`, `/quran/listen/juz/5`, `/books/bukhari/2`, …) instead of `#fragment` states, so every page has a stable, indexable address. Each route sets its own title, meta description, canonical URL, Open Graph/Twitter tags and breadcrumb structured data (`src/seo.js`); unknown paths render a noindex not-found view, and legacy `#fragment` links redirect to their path equivalents.

- `public/robots.txt` allows crawling and excludes the personal `/space` and `/remembrance` routes (also sent as `X-Robots-Tag: noindex` via `vercel.json`).
- `public/sitemap.xml` lists the 547 public URLs (home, section landings, public Prayer and Hadith tools, 114 Surah + 30 Parah reader and player pages, the library, learning, discovery, search, Surah overviews, and the 97 books of Sahih al-Bukhari). Regenerate with `node scripts/generate-sitemap.mjs`.
- `vercel.json` rewrites all paths to the SPA entry so deep links resolve on refresh, and disables trailing slashes for canonical consistency.
- `npm run build` runs `scripts/check-seo.mjs`, which fails the build if the sitemap URL set, crawler policy, per-route metadata or path-routing invariants regress.

## Sahih al-Bukhari library

The Books menu uses the 97 numbered subject books in the [Hadith API](https://github.com/fawazahmed0/hadith-api) Bukhari editions (`ara-bukhari`, `eng-bukhari`, and `urd-bukhari`). The upstream repository lists its sources in [References.md](https://github.com/fawazahmed0/hadith-api/blob/1/References.md); please verify attribution and rights for the underlying editions independently before redistribution. Records are matched by their source hadith number and reference and split into per-book JSON files, loaded only when opened. The source has 311 records with no book reference; these are placed in a book based on the source's numbered section boundaries and explicitly marked. It also has missing texts, including 570 missing Urdu translations; the interface marks missing content rather than fabricating it. Book divisions may differ between printed editions. The texts have not been independently verified against a print edition.

## Learn, Discover & daily reflection (Part 1)

The learning release adds modular, path-based pages for:

- `/learn` with a guided sequence through **Islam 101**, **Seerah**, **Discover**, and **Dua & Adhkar**.
- `/learn/islam-101/:lesson` and `/learn/seerah/:lesson` for nine short introductory lessons with key points and source references.
- `/learn/dua-adhkar` and `/learn/dua-adhkar/:dua` for searchable Quranic supplications and remembrances, including copy and read-in-context actions.
- `/topics` and `/topics/:theme` for twelve curated reflection themes.
- `/quran/search` for searching all 114 Surahs and 6,236 verses in Arabic or English.
- `/quran/surah/:id` for a Surah overview with read, listen, and opening-verse actions.

The home page also includes a daily reflection card that rotates through bundled Quran verses and sourced Bukhari reflections. Lesson summaries are introductory editorial overviews, not fatwas; readers are directed to primary references and qualified scholars for detailed guidance. Quran text and English translations come from the existing bundled Quran edition, and narration links use the existing Sahih al-Bukhari data.

`scripts/content-paths.mjs` is the shared public-route manifest used by `scripts/generate-sitemap.mjs` and `scripts/check-seo.mjs`. Regenerate the sitemap with `node scripts/generate-sitemap.mjs`; the build gate validates the complete route set, including the new pages. `/space` remains private and excluded.

## Prayer & remembrance (Part 2)

- `/prayer` is a public, indexable tool for locally calculated prayer-time estimates, a next-prayer countdown (including tomorrow’s Fajr), calculation-method and Asr-school settings, and an approximate Qibla bearing. Location and compass access require explicit user action; coordinates stay in memory and are never saved.
- `/remembrance` is a private digital tasbih with six dhikr presets, optional preset or custom targets, saved rounds and history, reset/delete controls, and optional vibration. It shares the existing `tasbih` count with My Space. Counts, targets, and history remain in local browser storage only; the route is `noindex`, excluded from the sitemap, and disallowed by the crawler policy.

The original Home and My Space tools remain available, with links to the dedicated experiences. Prayer-time estimates should still be verified with a local mosque, especially at high latitudes or during extreme seasons.

## Hadith & personal library (Part 3)

- `/hadith` provides lazy, multilingual search across all **7,589 narrations in 97 books** of Sahih al-Bukhari. Searches run only on request, load books with bounded concurrency, cache them for the session, and support pagination, source permalinks, copy actions, and bookmarks. The existing `/books` and `/books/bukhari/:book/:number` reading routes remain available.
- My Space (`/space`) is now the personal library: filter and search saved Quran/Hadith items, open the correct source, resume the last reading position, review library totals and remembrance rounds, keep journal reflections, and export a JSON backup. It remains private, `noindex`, excluded from the sitemap, and disallowed by the crawler policy.
- Hadith text continues to come from the bundled Hadith API editions. Missing Arabic, English, or Urdu text is marked rather than fabricated; source and scholarly-verification notes remain important.

## Personal features

The dashboard calculates prayer times locally after an explicit location permission using the MIT-licensed [adhan-js](https://github.com/batoulapps/adhan-js) library. Times are estimates, shown in the device time zone; users can select a calculation method and Asr school and should verify with their local mosque. Coordinates are not stored by Salam. The Hijri date uses the browser's Umm al-Qura calendar and may differ from local moon sightings.

Quran and hadith bookmarks, an explicitly marked Quran reading position, journal entries, tasbih count, reading size and motion preference are saved in local browser storage only (no account, encryption, synchronization or automatic backup). The personal library’s explicit JSON export is a user-initiated download, not a sync service. Audio streams individual verses from EveryAyah's Mishary Rashid Alafasy collection and requires an internet connection. Topic links are selected starting points, not exhaustive or scholarly classifications. Focus mode hides translations; it does not create a verified 16-line Mushaf layout.

## Quran read and listen modes

The Quran menu offers separate Read and Listen modes. Listen mode uses full-surah recordings and matching verse timestamps from the [Quran Pro content manifest](https://github.com/adilbenmoussa/quran-pro-content). The reciter catalog, timing JSON and audio are loaded on demand from third-party services; only Hafs reciters are listed and those missing a surah in the current selection are disabled. A chosen reciter is saved in browser storage. Switching reciters preserves the selected verse, but playback must be started again. The catalog and external sources can change or become unavailable; their availability and rights should be verified before public deployment. Playback begins only after a user action and stops when leaving the player. Parahs that cross surah boundaries use multiple full-surah files and can pause at the boundary; the app does not provide one single audio file per parah. Verse labels follow the provider’s timings, which have not been independently verified. Internet access is required.

## Abdul Rahman Musaad collection

Listen mode links to a separate collection of the 48 recordings listed by [Way2Quran](https://way2quran.com/en/reciters/abdul-rahman-musaad) at the time of integration. These include both surahs and excerpts; the interface does not assume verse ranges or display verse highlighting without verified timings. Audio streams from the provider; availability, playback permissions and redistribution rights should be verified before public deployment. The list is a snapshot and may not reflect later source updates.
