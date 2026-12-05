import { useCallback, useEffect, useMemo, useState } from 'react';
import BookCard from './BookCard.jsx';
import { getApiBaseUrl } from '../utils/bookVisuals.js';

const SKELETON_COUNT = 8;
const PAGE_SIZE = 10;

function BookSkeletonCard() {
  return (
    <li className="book-grid__item" aria-hidden="true">
      <div className="book-card book-card--skeleton">
        <div className="skeleton-block skeleton-cover" />
        <div className="book-card__body">
          <div className="skeleton-block skeleton-line--title" />
          <div className="skeleton-block skeleton-line--author" />
          <div className="book-card__footer">
            <div className="skeleton-block skeleton-line--badge" />
            <div className="skeleton-block skeleton-line--cta" />
          </div>
        </div>
      </div>
    </li>
  );
}

export default function BookGrid({
  genreId = '',
  search = '',
  sortBy = 'default',
  onClearFilters,
}) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setPage(1);
  }, [genreId, search]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchBooks() {
      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams();
        if (genreId) {
          params.set('genreId', String(genreId));
        }
        if (search && search.trim()) {
          params.set('search', search.trim());
        }
        if (page > 1) {
          params.set('page', String(page));
        }

        const queryString = params.toString();
        const url = `${getApiBaseUrl()}/books${queryString ? `?${queryString}` : ''}`;

        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`Unable to load catalog (HTTP ${response.status}).`);
        }

        const data = await response.json();
        setBooks(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        setError(err.message || 'Something went wrong while loading books.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchBooks();

    return () => controller.abort();
  }, [genreId, search, page, retryCount]);

  const sortedBooks = useMemo(() => {
    if (sortBy === 'default') {
      return books;
    }

    const copy = [...books];
    copy.sort((a, b) => {
      switch (sortBy) {
        case 'title-asc':
          return (a.title ?? '').localeCompare(b.title ?? '');
        case 'title-desc':
          return (b.title ?? '').localeCompare(a.title ?? '');
        case 'author-asc':
          return (a.author ?? '').localeCompare(b.author ?? '');
        case 'author-desc':
          return (b.author ?? '').localeCompare(a.author ?? '');
        default:
          return 0;
      }
    });
    return copy;
  }, [books, sortBy]);

  const handleRetry = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

  const hasFilters = Boolean(genreId || (search && search.trim()));

  if (loading) {
    return (
      <section aria-busy="true" aria-label="Loading books">
        <p className="visually-hidden">Loading books…</p>
        <ul className="book-grid">
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <BookSkeletonCard key={index} />
          ))}
        </ul>
      </section>
    );
  }

  if (error) {
    return (
      <div className="state-panel state-panel--error" role="alert">
        <div className="state-panel__icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <h2 className="state-panel__title">Could not load the catalog</h2>
        <p className="state-panel__message">{error}</p>
        <button type="button" className="btn btn-primary" onClick={handleRetry}>
          Try again
        </button>
      </div>
    );
  }

  if (sortedBooks.length === 0) {
    return (
      <div className="state-panel" role="status">
        <div className="state-panel__icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </div>
        <h2 className="state-panel__title">No books found</h2>
        <p className="state-panel__message">
          {hasFilters
            ? 'No titles matched your current search or genre selection.'
            : 'The library catalog does not have any books available yet.'}
        </p>
        {hasFilters && onClearFilters && (
          <button type="button" className="btn btn-secondary" onClick={onClearFilters}>
            Clear filters
          </button>
        )}
      </div>
    );
  }

  const showPagination = page > 1 || books.length === PAGE_SIZE;

  return (
    <section aria-label="Catalog results">
      <div className="controls-status-row">
        <p aria-live="polite">
          Showing <strong>{sortedBooks.length}</strong>{' '}
          {sortedBooks.length === 1 ? 'book' : 'books'}
          {page > 1 ? ` (page ${page})` : ''}
        </p>
      </div>

      <ul className="book-grid">
        {sortedBooks.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </ul>

      {showPagination && (
        <nav className="pagination-bar" aria-label="Catalog pagination">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
          >
            ← Previous
          </button>
          <span className="pagination-bar__label">Page {page}</span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setPage((p) => p + 1)}
            disabled={books.length < PAGE_SIZE}
          >
            Next →
          </button>
        </nav>
      )}
    </section>
  );
}
