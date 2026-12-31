import bookIndex from './data/bukhari-index.json';
import { normalizeText } from './utils.js';

export const HADITH_BOOKS = bookIndex;
export const HADITH_TOTAL = bookIndex.reduce((total, book) => total + book.count, 0);
const bookCache = new Map();
let cacheVersion = 0;

export function hadithDataUrl(bookId) {
  const base = import.meta.env?.BASE_URL ?? '/';
  return `${base}data/bukhari/${bookId}.json`;
}

export function hadithUrl(bookId, number) {
  return `/books/bukhari/${bookId}/${encodeURIComponent(number)}`;
}

export function getHadithBook(bookId) {
  return HADITH_BOOKS.find(book => book.id === Number(bookId)) || null;
}

function isNarrationRecord(narration) {
  return Boolean(narration) && typeof narration === 'object' && !Array.isArray(narration)
    && narration.number !== null && narration.number !== undefined
    && String(narration.number).trim() !== '';
}

function withAbort(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      signal.removeEventListener('abort', onAbort);
      reject(abortError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      value => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      error => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      },
    );
  });
}

export function loadHadithBook(bookId, fetcher = globalThis.fetch, { signal } = {}) {
  const id = Number(bookId);
  if (!getHadithBook(id)) return Promise.reject(new Error('Unknown Hadith book.'));
  if (signal?.aborted) return Promise.reject(abortError());
  if (bookCache.has(id)) return withAbort(bookCache.get(id), signal);
  if (typeof fetcher !== 'function') return Promise.reject(new Error('Hadith data is unavailable.'));

  const version = cacheVersion;
  const request = Promise.resolve()
    .then(() => signal ? fetcher(hadithDataUrl(id), { signal }) : fetcher(hadithDataUrl(id)))
    .then(response => {
      if (!response?.ok) throw new Error('Hadith data could not be loaded.');
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data) || data.some(narration => !isNarrationRecord(narration))) {
        throw new Error('Hadith data has an invalid format.');
      }
      return data;
    });

  if (signal) {
    // Do not share a signaled in-flight request with another search: aborting
    // one search must not cancel a newer search for the same book.
    request.then(data => {
      if (version === cacheVersion && !bookCache.has(id)) bookCache.set(id, Promise.resolve(data));
    }).catch(() => {});
  } else {
    bookCache.set(id, request);
    request.catch(() => {
      if (bookCache.get(id) === request) bookCache.delete(id);
    });
  }
  return withAbort(request, signal);
}

export function clearHadithCache() {
  cacheVersion += 1;
  bookCache.clear();
}

export function searchNarrations(data, query, book) {
  const terms = normalizeText(query).split(/\s+/).filter(Boolean);
  if (!terms.length || !Array.isArray(data) || !book) return [];
  return data
    .filter(narration => {
      if (!isNarrationRecord(narration)) return false;
      const haystack = normalizeText([
        narration.arabic,
        narration.english,
        narration.urdu,
        book.name,
        narration.number,
        narration.reference,
      ].filter(value => value !== null && value !== undefined).join(' '));
      return terms.every(term => haystack.includes(term));
    })
    .map(narration => ({
      ...narration,
      bookId: book.id,
      bookName: book.name,
      url: hadithUrl(book.id, narration.number),
    }));
}

function abortError() {
  const error = new Error('Hadith search was cancelled.');
  error.name = 'AbortError';
  return error;
}

// Search only when requested, load books lazily, and cache each book for the
// session. Six concurrent requests keep a full-library search responsive
// without turning the initial application bundle into a large dataset.
export async function searchHadith(query, {
  bookId = 'all',
  fetcher = globalThis.fetch,
  signal,
  onProgress,
} = {}) {
  const terms = normalizeText(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const books = bookId === 'all' || bookId === '' || bookId === null
    ? HADITH_BOOKS
    : HADITH_BOOKS.filter(book => book.id === Number(bookId));
  if (!books.length) return [];

  const resultsByBook = new Array(books.length);
  let nextBook = 0;
  let completed = 0;
  const worker = async () => {
    while (nextBook < books.length) {
      if (signal?.aborted) throw abortError();
      const position = nextBook++;
      const book = books[position];
      const data = await loadHadithBook(book.id, fetcher, { signal });
      if (signal?.aborted) throw abortError();
      resultsByBook[position] = searchNarrations(data, query, book);
      completed += 1;
      onProgress?.(completed, books.length);
    }
  };

  await Promise.all(Array.from({ length: Math.min(6, books.length) }, () => worker()));
  return resultsByBook.flat().sort((a, b) => a.bookId - b.bookId || Number(a.number) - Number(b.number));
}
