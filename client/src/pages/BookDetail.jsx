import { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ReadingListContext } from '../context/ReadingListContext.jsx';
import { getApiBaseUrl, getBookCoverStyle } from '../utils/bookVisuals.js';

function BookDetailSkeleton() {
  return (
    <div className="detail-card" aria-busy="true" aria-label="Loading book details">
      <p className="visually-hidden">Loading book details…</p>
      <div className="skeleton-block detail-cover" aria-hidden="true" />
      <div className="detail-info" aria-hidden="true">
        <div className="skeleton-block skeleton-line--badge" />
        <div className="skeleton-block skeleton-line--title" />
        <div className="skeleton-block skeleton-line--author" />
        <div className="detail-meta-grid">
          <div className="skeleton-block skeleton-line--author" />
          <div className="skeleton-block skeleton-line--author" />
          <div className="skeleton-block skeleton-line--author" />
          <div className="skeleton-block skeleton-line--author" />
        </div>
      </div>
    </div>
  );
}

export default function BookDetail() {
  const { id } = useParams();
  const readingList = useContext(ReadingListContext);
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchBook() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`${getApiBaseUrl()}/books/${id}`, {
          signal: controller.signal,
        });

        if (response.status === 404) {
          throw new Error('This book could not be found in our catalog.');
        }
        if (!response.ok) {
          throw new Error(`Unable to load book details (HTTP ${response.status}).`);
        }

        const data = await response.json();
        setBook(data);
        if (data?.title) {
          document.title = `${data.title} | Library Catalog`;
        }
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        setError(err.message || 'Something went wrong while loading book details.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchBook();
    return () => controller.abort();
  }, [id, retryCount]);

  const handleRetry = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

  const coverStyle = book ? getBookCoverStyle(book) : {};
  const isAvailable = book?.available !== false;
  const copyCount = book?.totalCopies ?? 1;

  return (
    <div>
      <Link to="/" className="back-link">
        <span aria-hidden="true">←</span> Back to catalog
      </Link>

      {loading && <BookDetailSkeleton />}

      {!loading && error && (
        <div className="state-panel state-panel--error" role="alert">
          <div className="state-panel__icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h1 className="state-panel__title">Book unavailable</h1>
          <p className="state-panel__message">{error}</p>
          <div className="detail-badges">
            <button type="button" className="btn btn-primary" onClick={handleRetry}>
              Try again
            </button>
            <Link to="/" className="btn btn-secondary">
              Return to catalog
            </Link>
          </div>
        </div>
      )}

      {!loading && !error && book && (
        <article className="detail-card">
          <div
            className="detail-cover"
            style={{
              '--cover-bg': coverStyle['--cover-bg'],
              '--cover-fg': coverStyle['--cover-fg'],
            }}
            aria-hidden="true"
          >
            <span className="detail-cover__label">
              {book.genre?.name || 'Library Edition'}
            </span>
            <div>
              <p className="detail-cover__title">{book.title}</p>
              <p className="detail-cover__author">{book.author}</p>
            </div>
          </div>

          <div className="detail-info">
            <div className="detail-badges">
              <span className="genre-pill">
                {book.genre?.name || 'Uncategorized'}
              </span>
              <span
                className={`availability-badge${isAvailable ? '' : ' availability-badge--unavailable'}`}
              >
                <span aria-hidden="true">{isAvailable ? '●' : '○'}</span>
                <span>{isAvailable ? 'Available for loan' : 'Currently checked out'}</span>
              </span>
            </div>

            <h1 className="detail-title">{book.title}</h1>
            <p className="detail-author">by {book.author}</p>

            <dl className="detail-meta-grid">
              <div className="detail-meta-item">
                <dt>ISBN</dt>
                <dd className="mono">{book.isbn || 'Not listed'}</dd>
              </div>
              <div className="detail-meta-item">
                <dt>Published Year</dt>
                <dd>{book.publishedYear ?? 'Not listed'}</dd>
              </div>
              <div className="detail-meta-item">
                <dt>Total Copies</dt>
                <dd>{copyCount === 1 ? '1 copy' : `${copyCount} copies`}</dd>
              </div>
              <div className="detail-meta-item">
                <dt>Genre</dt>
                <dd>{book.genre?.name || 'Uncategorized'}</dd>
              </div>
            </dl>

            <div className="detail-actions">
              {readingList && (
                <button
                  type="button"
                  className={`btn ${readingList.isInReadingList(book.id) ? 'btn-secondary' : 'btn-primary'}`}
                  onClick={() =>
                    readingList.isInReadingList(book.id)
                      ? readingList.removeBook(book.id)
                      : readingList.addBook(book)
                  }
                  aria-pressed={readingList.isInReadingList(book.id)}
                >
                  {readingList.isInReadingList(book.id)
                    ? 'Remove from Reading List'
                    : 'Add to Reading List'}
                </button>
              )}
              <Link to="/bookings" className="btn btn-secondary">
                Book a study space
              </Link>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
