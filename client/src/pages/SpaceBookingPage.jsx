import { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { ReadingListContext } from '../context/ReadingListContext.jsx';
import { getApiBaseUrl } from '../utils/bookVisuals.js';

const FALLBACK_SPACES = [
  { id: 1, name: 'Quiet Study Room A', capacity: 2 },
  { id: 2, name: 'Collaborative Pod 1', capacity: 4 },
  { id: 3, name: 'Collaborative Pod 2', capacity: 6 },
  { id: 4, name: 'Media & Research Lab', capacity: 8 },
  { id: 5, name: 'Reading Alcove B', capacity: 2 },
];

function formatTimeRange(booking) {
  if (!booking.startTime || !booking.endTime) return '';
  const start = new Date(booking.startTime);
  const end = new Date(booking.endTime);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${booking.date ?? ''} · ${booking.startTime} – ${booking.endTime}`;
  }
  const dateStr = start.toISOString().slice(0, 10);
  const startStr = start.toISOString().slice(11, 16);
  const endStr = end.toISOString().slice(11, 16);
  return `${dateStr} · ${startStr} – ${endStr}`;
}

export default function SpaceBookingPage() {
  const auth = useContext(AuthContext);
  const readingList = useContext(ReadingListContext);
  const token =
    auth?.token ||
    localStorage.getItem('token') ||
    localStorage.getItem('access_token');

  const [spaces, setSpaces] = useState(FALLBACK_SPACES);
  const [spaceId, setSpaceId] = useState(String(FALLBACK_SPACES[0].id));
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [borrowConfirmation, setBorrowConfirmation] = useState('');
  const [borrowError, setBorrowError] = useState('');
  const [borrowing, setBorrowing] = useState(false);

  useEffect(() => {
    document.title = 'Book a Space | Public Library';
  }, []);

  const loadData = useCallback(async () => {
    try {
      const spacesRes = await fetch(`${getApiBaseUrl()}/bookings/spaces`);
      if (spacesRes.ok) {
        const spacesData = await spacesRes.json();
        if (Array.isArray(spacesData) && spacesData.length > 0) {
          setSpaces(spacesData);
          setSpaceId((prev) =>
            spacesData.some((s) => String(s.id) === prev) ? prev : String(spacesData[0].id),
          );
        }
      }
    } catch {
      // Keep fallback spaces if backend is unreachable
    }

    if (token) {
      try {
        const myRes = await fetch(`${getApiBaseUrl()}/bookings/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (myRes.ok) {
          const myData = await myRes.json();
          if (Array.isArray(myData)) {
            setBookings(myData);
          }
        }
      } catch {
        // Ignore initial fetch errors
      }
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setConfirmation('');

    if (!spaceId || !date || !startTime || !endTime) {
      setError('Please select a space, date, start time, and end time.');
      return;
    }

    if (endTime <= startTime) {
      setError('End time must be after start time.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${getApiBaseUrl()}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          spaceId: Number(spaceId),
          date,
          startTime,
          endTime,
          notes: notes.trim() || undefined,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(' ')
          : data.message || `Reservation failed (HTTP ${response.status}).`;
        throw new Error(message);
      }

      const selectedSpace = spaces.find((item) => String(item.id) === spaceId);
      const spaceLabel = data.space?.name || selectedSpace?.name || `Space #${spaceId}`;
      setBookings((prev) => [data, ...prev]);
      setConfirmation(
        `Reserved ${spaceLabel} on ${date} from ${startTime} to ${endTime}.`,
      );
      setDate('');
      setStartTime('');
      setEndTime('');
      setNotes('');
    } catch (err) {
      setError(err.message || 'Unable to complete reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    setError('');
    try {
      const response = await fetch(`${getApiBaseUrl()}/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const updated = await response.json();
        setBookings((prev) =>
          prev.map((item) => (item.id === bookingId ? updated : item)),
        );
      }
    } catch {
      setError('Unable to cancel booking right now.');
    }
  };

  const handleBorrowReadingList = async () => {
    if (!readingList || readingList.books.length === 0) return;
    setBorrowError('');
    setBorrowConfirmation('');
    setBorrowing(true);

    try {
      const response = await fetch(`${getApiBaseUrl()}/borrow-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookIds: readingList.books.map((book) => book.id),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(' ')
          : data.message || `Borrow request failed (HTTP ${response.status}).`;
        throw new Error(message);
      }

      const count = readingList.books.length;
      readingList.clearList();
      setBorrowConfirmation(
        `Borrow request submitted for ${count} ${count === 1 ? 'book' : 'books'}.`,
      );
    } catch (err) {
      setBorrowError(err.message || 'Unable to submit borrow request.');
    } finally {
      setBorrowing(false);
    }
  };

  return (
    <div className="booking-layout">
      <div className="catalog-header">
        <h1 className="catalog-title">Study Space Booking</h1>
        <p className="catalog-subtitle">
          Reserve a quiet study room, collaborative pod, or research lab for your next library visit.
        </p>
      </div>

      <div className="booking-grid">
        <section className="auth-card booking-card" aria-labelledby="space-booking-heading">
          <h2 id="space-booking-heading" className="section-heading">
            Reserve a space
          </h2>

          {error && (
            <div className="form-alert" role="alert">
              <span aria-hidden="true">!</span>
              <span>{error}</span>
            </div>
          )}

          {confirmation && (
            <div className="form-success" role="status">
              <span aria-hidden="true">✓</span>
              <span>{confirmation}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="control-group">
              <label htmlFor="booking-space" className="control-label">
                Study space
              </label>
              <select
                id="booking-space"
                name="space"
                className="select-input"
                value={spaceId}
                onChange={(event) => setSpaceId(event.target.value)}
                required
              >
                {spaces.map((item) => (
                  <option key={item.id} value={String(item.id)}>
                    {item.name} (Capacity: {item.capacity})
                  </option>
                ))}
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="booking-date" className="control-label">
                Date
              </label>
              <input
                id="booking-date"
                name="date"
                type="date"
                className="text-input"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </div>

            <div className="booking-time-row">
              <div className="control-group">
                <label htmlFor="booking-start-time" className="control-label">
                  Start time
                </label>
                <input
                  id="booking-start-time"
                  name="startTime"
                  type="time"
                  className="text-input"
                  value={startTime}
                  onChange={(event) => setStartTime(event.target.value)}
                  required
                />
              </div>

              <div className="control-group">
                <label htmlFor="booking-end-time" className="control-label">
                  End time
                </label>
                <input
                  id="booking-end-time"
                  name="endTime"
                  type="time"
                  className="text-input"
                  value={endTime}
                  onChange={(event) => setEndTime(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="control-group">
              <label htmlFor="booking-notes" className="control-label">
                Purpose or equipment notes (optional)
              </label>
              <input
                id="booking-notes"
                name="notes"
                type="text"
                className="text-input"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="e.g., Group project whiteboard"
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Reserving…' : 'Confirm reservation'}
            </button>
          </form>
        </section>

        <div className="booking-sidebar">
          <section className="auth-card" aria-labelledby="upcoming-bookings-heading">
            <h2 id="upcoming-bookings-heading" className="section-heading">
              Your reservations ({bookings.length})
            </h2>
            {bookings.length === 0 ? (
              <p className="muted-copy">
                You have no space reservations yet.
              </p>
            ) : (
              <ul className="booking-list">
                {bookings.map((item) => (
                  <li key={item.id} className="booking-list__item">
                    <div>
                      <p className="booking-list__title">
                        {item.space?.name || `Space #${item.spaceId}`}
                      </p>
                      <p className="booking-list__meta">
                        {formatTimeRange(item)} · {item.status || 'CONFIRMED'}
                      </p>
                      {item.notes && (
                        <p className="booking-list__notes">{item.notes}</p>
                      )}
                    </div>
                    {item.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleCancelBooking(item.id)}
                      >
                        Cancel
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {readingList && (
            <section className="auth-card" aria-labelledby="borrow-panel-heading">
              <h2 id="borrow-panel-heading" className="section-heading">
                Borrow from Reading List ({readingList.count})
              </h2>

              {borrowError && (
                <div className="form-alert" role="alert">
                  <span aria-hidden="true">!</span>
                  <span>{borrowError}</span>
                </div>
              )}

              {borrowConfirmation && (
                <div className="form-success" role="status">
                  <span aria-hidden="true">✓</span>
                  <span>{borrowConfirmation}</span>
                </div>
              )}

              {readingList.count === 0 ? (
                <p className="muted-copy">
                  Your reading list is empty.{' '}
                  <Link to="/">Browse the catalog</Link> to add books to borrow.
                </p>
              ) : (
                <>
                  <p className="muted-copy">
                    Ready to request {readingList.count}{' '}
                    {readingList.count === 1 ? 'book' : 'books'} for pickup.
                  </p>
                  <div className="detail-badges">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleBorrowReadingList}
                      disabled={borrowing}
                    >
                      {borrowing ? 'Submitting…' : 'Submit borrow request'}
                    </button>
                    <Link to="/reading-list" className="btn btn-secondary">
                      Review list
                    </Link>
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
