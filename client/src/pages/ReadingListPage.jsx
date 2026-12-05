import { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { getApiBaseUrl } from '../utils/bookVisuals.js';

export default function ReadingListPage() {
  const { books, count, removeBook, clearList } = useReadingList();
  const auth = useContext(AuthContext);
  const navigate = useNavigate();

  const [borrowStatus, setBorrowStatus] = useState('');
  const [borrowError, setBorrowError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [myRequests, setMyRequests] = useState([]);

  const token =
    auth?.token ||
    localStorage.getItem('token') ||
    localStorage.getItem('access_token');
  const isAuthenticated = Boolean(token);

  useEffect(() => {
    document.title = 'Reading List | Public Library';
  }, []);

  const loadMyRequests = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${getApiBaseUrl()}/borrow-requests/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          setMyRequests(data);
        }
      }
    } catch {
      // Ignore fetch errors
    }
  }, [token]);

  useEffect(() => {
    loadMyRequests();
  }, [loadMyRequests]);

  const handleBorrowRequest = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/reading-list' } } });
      return;
    }
    if (books.length === 0) return;

    setBorrowError('');
    setBorrowStatus('');
    setSubmitting(true);

    try {
      const response = await fetch(`${getApiBaseUrl()}/borrow-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookIds: books.map((book) => book.id),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(' ')
          : data.message || `Borrow request failed (HTTP ${response.status}).`;
        throw new Error(message);
      }

      const requestedCount = books.length;
      clearList();
      setBorrowStatus(
        `Borrow request submitted for ${requestedCount} ${requestedCount === 1 ? 'book' : 'books'}.`,
      );
      loadMyRequests();
    } catch (err) {
      setBorrowError(err.message || 'Unable to submit borrow request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="catalog-header">
        <h1 className="catalog-title">My Reading List</h1>
        <p className="catalog-subtitle">
          Save books you want to read next or submit a borrow request once signed in.
        </p>
      </div>

      {borrowError && (
        <div className="form-alert" role="alert" style={{ marginBlockEnd: '1.25rem' }}>
          <span aria-hidden="true">!</span>
          <span>{borrowError}</span>
        </div>
      )}

      {borrowStatus && (
        <div className="form-success" role="status" style={{ marginBlockEnd: '1.25rem' }}>
          <span aria-hidden="true">✓</span>
          <span>{borrowStatus}</span>
        </div>
      )}

      {count === 0 ? (
        <div className="state-panel" role="status">
          <h2 className="state-panel__title">Your reading list is empty</h2>
          <p className="state-panel__message">
            Explore the library catalog and save titles to build your reading list.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse catalog
          </Link>
        </div>
      ) : (
        <div className="reading-list-panel">
          <div className="controls-status-row">
            <p>
              <strong>{count}</strong> {count === 1 ? 'book' : 'books'} saved
            </p>
            <div className="detail-badges">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleBorrowRequest}
                disabled={submitting}
              >
                {submitting
                  ? 'Submitting…'
                  : isAuthenticated
                    ? 'Submit borrow request'
                    : 'Log in to borrow'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={clearList}
              >
                Clear reading list
              </button>
            </div>
          </div>

          <ul className="reading-list">
            {books.map((book) => (
              <li key={book.id} className="reading-list__item">
                <div>
                  <h2 className="reading-list__title">
                    <Link to={`/books/${book.id}`} className="book-card__title-link">
                      {book.title}
                    </Link>
                  </h2>
                  <p className="book-card__author">
                    by {book.author}
                    {book.genre?.name ? ` · ${book.genre.name}` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => removeBook(book.id)}
                  aria-label={`Remove ${book.title} from reading list`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isAuthenticated && myRequests.length > 0 && (
        <section className="auth-card" aria-labelledby="my-requests-heading" style={{ marginBlockStart: '1.75rem' }}>
          <h2 id="my-requests-heading" className="section-heading">
            Your Borrow Requests ({myRequests.length})
          </h2>
          <ul className="booking-list">
            {myRequests.map((reqItem) => (
              <li key={reqItem.id} className="booking-list__item">
                <div>
                  <p className="booking-list__title">
                    {reqItem.book?.title || `Book #${reqItem.bookId}`}
                  </p>
                  <p className="booking-list__meta">
                    Due: {String(reqItem.dueDate).slice(0, 10)}
                    {reqItem.fineAmount > 0
                      ? ` · Fine: $${Number(reqItem.fineAmount).toFixed(2)}`
                      : ''}
                  </p>
                </div>
                <span className="availability-badge">{reqItem.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
