import { Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ReadingListProvider } from './context/ReadingListContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import BookDetail from './pages/BookDetail.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SpaceBookingPage from './pages/SpaceBookingPage.jsx';
import ReadingListPage from './pages/ReadingListPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <ReadingListProvider>
        <div className="app-shell">
          <a href="#main-content" className="skip-link visually-hidden">
            Skip to main content
          </a>

          <Navbar />

          <main id="main-content" className="main-content container">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/books/:id" element={<BookDetail />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/reading-list" element={<ReadingListPage />} />
              <Route
                path="/bookings"
                element={
                  <ProtectedRoute>
                    <SpaceBookingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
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
      </ReadingListProvider>
    </AuthProvider>
  );
}
