import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { ReadingListContext } from '../context/ReadingListContext.jsx';

const STUDY_SPACES = [
  { id: 'quiet-study-a', name: 'Quiet Study Room A (Capacity: 1–2)' },
  { id: 'collab-pod-1', name: 'Collaborative Pod 1 (Capacity: 4)' },
  { id: 'collab-pod-2', name: 'Collaborative Pod 2 (Capacity: 6)' },
  { id: 'media-lab', name: 'Media & Research Lab (Capacity: 8)' },
  { id: 'reading-alcove-b', name: 'Reading Alcove B (Capacity: 2)' },
];

const BOOKINGS_STORAGE_KEY = 'spaceBookings';

function readStoredBookings() {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function SpaceBookingPage() {
  const auth = useContext(AuthContext);
  const readingList = useContext(ReadingListContext);

  const [space, setSpace] = useState(STUDY_SPACES[0].id);
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [bookings, setBookings] = useState(() => readStoredBookings());
  const [borrowConfirmation, setBorrowConfirmation] = useState('');

  useEffect(() => {
    document.title = 'Book a Space | Public Library';
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [bookings]);

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');
    setConfirmation('');

    if (!space || !date || !startTime || !endTime) {
      setError('Please select a space, date, start time, and end time.');
      return;
    }

    if (endTime <= startTime) {
      setError('End time must be after start time.');
      return;
    }

    const selectedSpace = STUDY_SPACES.find((item) => item.id === space);
    const newBooking = {
      id: `${Date.now()}`,
      spaceId: space,
      spaceName: selectedSpace?.name || space,
      date,
      startTime,
      endTime,
      notes: notes.trim(),
      patronEmail: auth?.user?.email || 'patron',
    };

    setBookings((prev) => [newBooking, ...prev]);
    setConfirmation(
      `Reserved ${newBooking.spaceName} on ${newBooking.date} from ${newBooking.startTime} to ${newBooking.endTime}.`,
    );
    setDate('');
    setStartTime('');
    setEndTime('');
    setNotes('');
  };

  const handleCancelBooking = (bookingId) => {
    setBookings((prev) => prev.filter((item) => item.id !== bookingId));
  };

  const handleBorrowReadingList = () => {
    if (!readingList || readingList.books.length === 0) return;
    const count = readingList.books.length;
    readingList.clearList();
    setBorrowConfirmation(
      `Borrow request submitted for ${count} ${count === 1 ? 'book' : 'books'}. Pickup details will be sent to ${auth?.user?.email || 'your account email'}.`,
    );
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
                value={space}
                onChange={(event) => setSpace(event.target.value)}
                required
              >
                {STUDY_SPACES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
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

            <button type="submit" className="btn btn-primary">
              Confirm reservation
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
                You have no active space reservations yet.
              </p>
            ) : (
              <ul className="booking-list">
                {bookings.map((item) => (
                  <li key={item.id} className="booking-list__item">
                    <div>
                      <p className="booking-list__title">{item.spaceName}</p>
                      <p className="booking-list__meta">
                        {item.date} · {item.startTime} – {item.endTime}
                      </p>
                      {item.notes && (
                        <p className="booking-list__notes">{item.notes}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleCancelBooking(item.id)}
                    >
                      Cancel
                    </button>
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
                    >
                      Submit borrow request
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
