import bookIndex from './data/bukhari-index.json';
import { normalizeText } from './utils.js';

export const HADITH_BOOKS = bookIndex;
export const HADITH_TOTAL = bookIndex.reduce((total, book) => total + book.count, 0);
const bookCache = new Map();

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

export function loadHadithBook(bookId, fetcher = globalThis.fetch) {
  const id = Number(bookId);
  if (!getHadithBook(id)) return Promise.reject(new Error('Unknown Hadith book.'));
  if (bookCache.has(id)) return bookCache.get(id);
  if (typeof fetcher !== 'function') return Promise.reject(new Error('Hadith data is unavailable.'));

  const request = Promise.resolve()
    .then(() => fetcher(hadithDataUrl(id)))
    .then(response => {
      if (!response?.ok) throw new Error('Hadith data could not be loaded.');
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error('Hadith data has an invalid format.');
      return data;
    });
  bookCache.set(id, request);
  request.catch(() => {
    if (bookCache.get(id) === request) bookCache.delete(id);
  });
  return request;
}

export function clearHadithCache() {
  bookCache.clear();
}

export function searchNarrations(data, query, book) {
  const terms = normalizeText(query).split(/\s+/).filter(Boolean);
  if (!terms.length || !Array.isArray(data) || !book) return [];
  return data
    .filter(narration => {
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
      const data = await loadHadithBook(book.id, fetcher);
      if (signal?.aborted) throw abortError();
      resultsByBook[position] = searchNarrations(data, query, book);
      completed += 1;
      onProgress?.(completed, books.length);
    }
  };

  await Promise.all(Array.from({ length: Math.min(6, books.length) }, () => worker()));
  return resultsByBook.flat().sort((a, b) => a.bookId - b.bookId || Number(a.number) - Number(b.number));
}
