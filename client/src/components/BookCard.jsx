import { Link } from 'react-router-dom';
import { getBookCoverStyle } from '../utils/bookVisuals.js';

export default function BookCard({ book }) {
  const { monogram, ...coverVars } = getBookCoverStyle(book);
  const genreName = book.genre?.name || 'Uncategorized';
  const copyCount = book.totalCopies ?? 1;
  const copyLabel = copyCount === 1 ? '1 copy' : `${copyCount} copies`;
  const isAvailable = book.available !== false;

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

          <div className="book-card__footer">
            <span
              className={`availability-badge${isAvailable ? '' : ' availability-badge--unavailable'}`}
            >
              <span aria-hidden="true">{isAvailable ? '●' : '○'}</span>
              <span>
                {isAvailable ? 'Available' : 'Checked out'} ({copyLabel})
              </span>
            </span>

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
