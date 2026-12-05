import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function ReadingListPage() {
  const { books, count, removeBook, clearList } = useReadingList();
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const [borrowStatus, setBorrowStatus] = useState('');

  const isAuthenticated = Boolean(
    auth?.isAuthenticated ||
      localStorage.getItem('token') ||
      localStorage.getItem('access_token'),
  );

  useEffect(() => {
    document.title = 'Reading List | Public Library';
  }, []);

  const handleBorrowRequest = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/reading-list' } } });
      return;
    }
    const requestedCount = books.length;
    clearList();
    setBorrowStatus(
      `Borrow request submitted for ${requestedCount} ${requestedCount === 1 ? 'book' : 'books'}.`,
    );
  };

  return (
    <div>
      <div className="catalog-header">
        <h1 className="catalog-title">My Reading List</h1>
        <p className="catalog-subtitle">
          Save books you want to read next or submit a borrow request once signed in.
        </p>
      </div>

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
              >
                {isAuthenticated ? 'Submit borrow request' : 'Log in to borrow'}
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
    </div>
  );
}
