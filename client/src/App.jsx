import { Link, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import BookDetail from './pages/BookDetail.jsx';

export default function App() {
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand-link">
            <span className="brand-link__mark" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </span>
            <span>Public Library</span>
          </Link>

          <nav className="site-nav" aria-label="Primary">
            <Link to="/" className="site-nav__link">
              Catalog
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content" className="main-content container">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetail />} />
          <Route
            path="*"
            element={
              <div className="state-panel">
                <h1 className="state-panel__title">Page not found</h1>
                <p className="state-panel__message">
                  The page you requested does not exist.
                </p>
                <Link to="/" className="btn btn-primary">
                  Back to catalog
                </Link>
              </div>
            }
          />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container">
          <p>Library Management System — Patron Catalog</p>
        </div>
      </footer>
    </div>
  );
}
