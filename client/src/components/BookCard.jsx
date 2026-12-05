import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { ReadingListContext } from '../context/ReadingListContext.jsx';
import { getBookCoverStyle } from '../utils/bookVisuals.js';

export default function BookCard({ book }) {
  const readingList = useContext(ReadingListContext);
  const { monogram, ...coverVars } = getBookCoverStyle(book);
  const genreName = book.genre?.name || 'Uncategorized';
  const copyCount = book.totalCopies ?? 1;
  const copyLabel = copyCount === 1 ? '1 copy' : `${copyCount} copies`;
  const isAvailable = book.available !== false;
  const inList = readingList ? readingList.isInReadingList(book.id) : false;

  const handleToggleReadingList = () => {
    if (!readingList) return;
    if (inList) {
      readingList.removeBook(book.id);
    } else {
      readingList.addBook(book);
    }
  };

  return (
    <li className="book-grid__item">
      <article className="book-card">
        <div className="book-card__cover" style={coverVars}>
          <div className="book-card__cover-top">
            <span className="book-card__genre">{genreName}</span>
            {book.publishedYear && (
              <span className="book-card__year">{book.publishedYear}</span>
            )}
          </div>
          <span className="book-card__monogram" aria-hidden="true">
            {monogram}
          </span>
        </div>

        <div className="book-card__body">
          <h2 className="book-card__title">
            <Link className="book-card__title-link" to={`/books/${book.id}`}>
              {book.title}
            </Link>
          </h2>
          <p className="book-card__author">by {book.author}</p>

          <div className="book-card__meta-row">
            <span
              className={`availability-badge${isAvailable ? '' : ' availability-badge--unavailable'}`}
            >
              <span aria-hidden="true">{isAvailable ? '●' : '○'}</span>
              <span>
                {isAvailable ? 'Available' : 'Checked out'} ({copyLabel})
              </span>
            </span>
          </div>

          <div className="book-card__footer">
            {readingList && (
              <button
                type="button"
                className={`btn btn-sm ${inList ? 'btn-secondary' : 'btn-primary'}`}
                onClick={handleToggleReadingList}
                aria-pressed={inList}
              >
                {inList ? 'Remove from list' : 'Add to list'}
              </button>
            )}

            <Link
              className="book-card__cta"
              to={`/books/${book.id}`}
              aria-label={`View details for ${book.title}`}
            >
              Details <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </article>
    </li>
  );
}
