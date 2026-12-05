import { useContext } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function Navbar() {
  const { count, clearList } = useReadingList();
  const auth = useContext(AuthContext);
  const navigate = useNavigate();

  const isAuthenticated = Boolean(
    auth?.isAuthenticated ||
      localStorage.getItem('token') ||
      localStorage.getItem('access_token'),
  );
  const displayName = auth?.user?.name || auth?.user?.email || 'Patron';

  const handleLogout = () => {
    auth?.logout();
    clearList();
    navigate('/');
  };

  return (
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
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `site-nav__link${isActive ? ' site-nav__link--active' : ''}`
            }
          >
            Catalog
          </NavLink>

          <NavLink
            to="/bookings"
            className={({ isActive }) =>
              `site-nav__link${isActive ? ' site-nav__link--active' : ''}`
            }
          >
            Book a Space
          </NavLink>

          {auth?.user?.role === 'LIBRARIAN' && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `site-nav__link${isActive ? ' site-nav__link--active' : ''}`
              }
            >
              Admin
            </NavLink>
          )}

          <NavLink
            to="/reading-list"
            className={({ isActive }) =>
              `site-nav__link site-nav__reading-link${isActive ? ' site-nav__link--active' : ''}`
            }
            aria-label={`Reading List (${count} ${count === 1 ? 'book' : 'books'})`}
          >
            <span>Reading List</span>
            <span className="nav-count-badge" data-testid="reading-list-count">
              {count}
            </span>
          </NavLink>

          {isAuthenticated ? (
            <div className="site-nav__auth">
              <span className="site-nav__user" title={auth?.user?.email || ''}>
                {displayName}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
              >
                Log out
              </button>
            </div>
          ) : (
            <div className="site-nav__auth">
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `site-nav__link${isActive ? ' site-nav__link--active' : ''}`
                }
              >
                Log in
              </NavLink>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
