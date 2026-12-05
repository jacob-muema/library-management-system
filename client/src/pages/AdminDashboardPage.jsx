import { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';

const STATUS_BADGE_CLASS = {
  PENDING: 'availability-badge',
  APPROVED: 'availability-badge',
  BORROWED: 'availability-badge',
  RETURNED: 'availability-badge',
  REJECTED: 'availability-badge availability-badge--unavailable',
  CONFIRMED: 'availability-badge',
  CANCELLED: 'availability-badge availability-badge--unavailable',
};

function getApiBase() {
  return (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateOnly(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toISOString().slice(0, 10);
}

export default function AdminDashboardPage() {
  const auth = useContext(AuthContext);
  const token =
    auth?.token ||
    localStorage.getItem('token') ||
    localStorage.getItem('access_token');
  const userRole = auth?.user?.role;

  const [borrowRequests, setBorrowRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    document.title = 'Librarian Admin | Public Library';
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!token || userRole !== 'LIBRARIAN') {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const borrowUrl = statusFilter
        ? `${getApiBase()}/borrow-requests?status=${encodeURIComponent(statusFilter)}`
        : `${getApiBase()}/borrow-requests`;

      const [borrowRes, bookingRes] = await Promise.all([
        fetch(borrowUrl, { headers }),
        fetch(`${getApiBase()}/bookings`, { headers }),
      ]);

      if (!borrowRes.ok || !bookingRes.ok) {
        throw new Error('Unable to load librarian dashboard data.');
      }

      const [borrowData, bookingData] = await Promise.all([
        borrowRes.json(),
        bookingRes.json(),
      ]);

      setBorrowRequests(Array.isArray(borrowData) ? borrowData : []);
      setBookings(Array.isArray(bookingData) ? bookingData : []);
    } catch (err) {
      setError(err.message || 'Failed to load admin records.');
    } finally {
      setLoading(false);
    }
  }, [token, userRole, statusFilter]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleUpdateBorrowStatus = async (requestId, nextStatus) => {
    setError('');
    setActionMessage('');
    try {
      const response = await fetch(`${getApiBase()}/borrow-requests/${requestId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || `Failed to update request (HTTP ${response.status}).`);
      }

      setBorrowRequests((prev) =>
        prev.map((item) => (item.id === requestId ? data : item)),
      );
      setActionMessage(
        nextStatus === 'RETURNED'
          ? `Request #${requestId} marked RETURNED (fine: $${Number(data.fineAmount ?? 0).toFixed(2)}).`
          : `Request #${requestId} updated to ${nextStatus}.`,
      );
    } catch (err) {
      setError(err.message || 'Unable to update borrow request.');
    }
  };

  const handleCancelBooking = async (bookingId) => {
    setError('');
    setActionMessage('');
    try {
      const response = await fetch(`${getApiBase()}/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || 'Unable to cancel booking.');
      }
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? data : item)),
      );
      setActionMessage(`Booking #${bookingId} cancelled.`);
    } catch (err) {
      setError(err.message || 'Unable to cancel booking.');
    }
  };

  if (userRole && userRole !== 'LIBRARIAN') {
    return (
      <div className="state-panel state-panel--error" role="alert">
        <h1 className="state-panel__title">Librarian access required</h1>
        <p className="state-panel__message">
          Your account does not have librarian permissions to manage borrow requests and bookings.
        </p>
        <Link to="/" className="btn btn-primary">
          Back to catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      <div className="catalog-header">
        <h1 className="catalog-title">Librarian Administration</h1>
        <p className="catalog-subtitle">
          Review patron borrow requests, record returns with automatic overdue fine calculation, and inspect space reservations.
        </p>
      </div>

      {error && (
        <div className="form-alert" role="alert" style={{ marginBlockEnd: '1rem' }}>
          <span aria-hidden="true">!</span>
          <span>{error}</span>
        </div>
      )}

      {actionMessage && (
        <div className="form-success" role="status" style={{ marginBlockEnd: '1rem' }}>
          <span aria-hidden="true">✓</span>
          <span>{actionMessage}</span>
        </div>
      )}

      <section className="auth-card" aria-labelledby="admin-borrow-heading">
        <div className="controls-status-row" style={{ marginBlockEnd: 0 }}>
          <h2 id="admin-borrow-heading" className="section-heading">
            Borrow Requests ({borrowRequests.length})
          </h2>
          <div className="control-group">
            <label htmlFor="admin-status-filter" className="visually-hidden">
              Filter borrow requests by status
            </label>
            <select
              id="admin-status-filter"
              className="select-input"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="BORROWED">Borrowed</option>
              <option value="RETURNED">Returned</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="muted-copy">Loading borrow requests…</p>
        ) : borrowRequests.length === 0 ? (
          <p className="muted-copy">No borrow requests found.</p>
        ) : (
          <ul className="booking-list">
            {borrowRequests.map((reqItem) => (
              <li key={reqItem.id} className="booking-list__item">
                <div>
                  <p className="booking-list__title">
                    {reqItem.book?.title || `Book #${reqItem.bookId}`}
                  </p>
                  <p className="booking-list__meta">
                    Patron: {reqItem.user?.name || reqItem.user?.email || `User #${reqItem.userId}`} · Due: {formatDateOnly(reqItem.dueDate)}
                    {reqItem.fineAmount > 0 ? ` · Fine: $${Number(reqItem.fineAmount).toFixed(2)}` : ''}
                  </p>
                </div>

                <div className="detail-badges">
                  <span className={STATUS_BADGE_CLASS[reqItem.status] || 'availability-badge'}>
                    {reqItem.status}
                  </span>
                  {reqItem.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleUpdateBorrowStatus(reqItem.id, 'APPROVED')}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleUpdateBorrowStatus(reqItem.id, 'REJECTED')}
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {(reqItem.status === 'APPROVED' || reqItem.status === 'BORROWED') && (
                    <>
                      {reqItem.status === 'APPROVED' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleUpdateBorrowStatus(reqItem.id, 'BORROWED')}
                        >
                          Mark Borrowed
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleUpdateBorrowStatus(reqItem.id, 'RETURNED')}
                      >
                        Mark Returned
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="auth-card" aria-labelledby="admin-bookings-heading" style={{ marginBlockStart: '1.5rem' }}>
        <h2 id="admin-bookings-heading" className="section-heading">
          All Space Bookings ({bookings.length})
        </h2>

        {loading ? (
          <p className="muted-copy">Loading space bookings…</p>
        ) : bookings.length === 0 ? (
          <p className="muted-copy">No space bookings recorded.</p>
        ) : (
          <ul className="booking-list">
            {bookings.map((booking) => (
              <li key={booking.id} className="booking-list__item">
                <div>
                  <p className="booking-list__title">
                    {booking.space?.name || `Space #${booking.spaceId}`}
                  </p>
                  <p className="booking-list__meta">
                    {booking.user?.name || booking.user?.email || `User #${booking.userId}`} · {formatDateTime(booking.startTime)} → {formatDateTime(booking.endTime)}
                  </p>
                  {booking.notes && (
                    <p className="booking-list__notes">{booking.notes}</p>
                  )}
                </div>

                <div className="detail-badges">
                  <span className={STATUS_BADGE_CLASS[booking.status] || 'availability-badge'}>
                    {booking.status}
                  </span>
                  {booking.status === 'CONFIRMED' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleCancelBooking(booking.id)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
