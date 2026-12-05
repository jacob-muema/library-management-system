import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import {
  ADD_BOOK,
  CLEAR_LIST,
  READING_LIST_STORAGE_KEY,
  REMOVE_BOOK,
  readingListReducer,
} from '../context/ReadingListContext.jsx';

const BOOK_ONE = {
  id: 1,
  title: 'Dune',
  author: 'Frank Herbert',
  isbn: '978-0-441-17271-9',
  publishedYear: 1965,
  totalCopies: 3,
  available: true,
  genreId: 3,
  genre: { id: 3, name: 'Science Fiction' },
};

const BOOK_TWO = {
  id: 2,
  title: 'Atomic Habits',
  author: 'James Clear',
  isbn: '978-0-7352-1129-2',
  publishedYear: 2018,
  totalCopies: 1,
  available: true,
  genreId: 2,
  genre: { id: 2, name: 'Non-Fiction' },
};

describe('ReadingListContext, Auth, ProtectedRoute, Navbar, and SpaceBookingPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('handles ADD_BOOK, REMOVE_BOOK, and CLEAR_LIST in readingListReducer without duplicates', () => {
    let state = [];
    state = readingListReducer(state, { type: ADD_BOOK, payload: BOOK_ONE });
    state = readingListReducer(state, { type: ADD_BOOK, payload: BOOK_ONE });
    state = readingListReducer(state, { type: ADD_BOOK, payload: BOOK_TWO });
    expect(state).toHaveLength(2);

    state = readingListReducer(state, { type: REMOVE_BOOK, payload: 1 });
    expect(state).toEqual([BOOK_TWO]);

    state = readingListReducer(state, { type: CLEAR_LIST });
    expect(state).toEqual([]);
  });

  it('persists reading list to localStorage and displays count in Navbar', async () => {
    localStorage.setItem(READING_LIST_STORAGE_KEY, JSON.stringify([BOOK_TWO]));

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        if (String(url).endsWith('/genres')) {
          return { ok: true, status: 200, json: async () => [] };
        }
        return { ok: true, status: 200, json: async () => [BOOK_ONE] };
      }),
    );

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('reading-list-count')).toHaveTextContent('1');

    const addButton = await screen.findByRole('button', { name: /add to list/i });
    fireEvent.click(addButton);

    expect(screen.getByTestId('reading-list-count')).toHaveTextContent('2');
    const persisted = JSON.parse(localStorage.getItem(READING_LIST_STORAGE_KEY));
    expect(persisted.map((b) => b.id)).toEqual([2, 1]);
  });

  it('redirects unauthenticated users from /bookings to /login and merges guest reading list on login', async () => {
    // Pre-existing guest list and saved account list for user id 42
    localStorage.setItem(READING_LIST_STORAGE_KEY, JSON.stringify([BOOK_ONE]));
    localStorage.setItem(`${READING_LIST_STORAGE_KEY}:user:42`, JSON.stringify([BOOK_TWO]));

    const fetchMock = vi.fn(async (url) => {
      if (String(url).endsWith('/auth/login')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            access_token: 'jwt-test-token',
            user: { id: 42, email: 'patron@library.dev', name: 'Bob Patron' },
          }),
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <App />
      </MemoryRouter>,
    );

    // Redirected to /login
    expect(screen.getByRole('heading', { name: /log in to your account/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'patron@library.dev' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /study space booking/i })).toBeInTheDocument();
    });

    expect(localStorage.getItem('token')).toBe('jwt-test-token');
    expect(screen.getByTestId('reading-list-count')).toHaveTextContent('2');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/auth\/login$/),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('registers a user via /auth/register and stores the returned JWT', async () => {
    const fetchMock = vi.fn(async (url) => {
      if (String(url).endsWith('/auth/register')) {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            access_token: 'jwt-register-token',
            user: { id: 9, email: 'new@library.dev', name: 'New Patron' },
          }),
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/register']}>
        <App />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'New Patron' },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'new@library.dev' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(localStorage.getItem('token')).toBe('jwt-register-token');
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/auth\/register$/),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('validates and submits the SpaceBookingPage form when authenticated', async () => {
    localStorage.setItem('token', 'valid-token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 42, email: 'patron@library.dev', name: 'Bob Patron' }),
    );

    const fetchMock = vi.fn(async (url, options) => {
      const href = String(url);
      if (href.endsWith('/bookings/spaces')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            { id: 1, name: 'Quiet Study Room A', capacity: 2 },
            { id: 2, name: 'Collaborative Pod 1', capacity: 4 },
          ],
        };
      }
      if (href.endsWith('/bookings/my')) {
        return { ok: true, status: 200, json: async () => [] };
      }
      if (href.endsWith('/bookings') && options?.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            id: 77,
            spaceId: 2,
            space: { id: 2, name: 'Collaborative Pod 1' },
            date: '2026-12-10T00:00:00.000Z',
            startTime: '2026-12-10T14:00:00.000Z',
            endTime: '2026-12-10T16:00:00.000Z',
            status: 'CONFIRMED',
          }),
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <App />
      </MemoryRouter>,
    );

    const spaceSelect = screen.getByLabelText(/study space/i);
    await waitFor(() => {
      expect(screen.getByRole('option', { name: /collaborative pod 1/i })).toBeInTheDocument();
    });

    const dateInput = screen.getByLabelText(/^date$/i);
    const startInput = screen.getByLabelText(/start time/i);
    const endInput = screen.getByLabelText(/end time/i);

    fireEvent.change(spaceSelect, { target: { value: '2' } });
    fireEvent.change(dateInput, { target: { value: '2026-12-10' } });
    fireEvent.change(startInput, { target: { value: '14:00' } });
    fireEvent.change(endInput, { target: { value: '13:00' } });
    fireEvent.click(screen.getByRole('button', { name: /confirm reservation/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/end time must be after start time/i);

    fireEvent.change(endInput, { target: { value: '16:00' } });
    fireEvent.click(screen.getByRole('button', { name: /confirm reservation/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        /reserved collaborative pod 1.*2026-12-10.*14:00 to 16:00/i,
      );
    });
  });

  it('allows librarians to manage borrow requests and view bookings on /admin', async () => {
    localStorage.setItem('token', 'librarian-token');
    localStorage.setItem(
      'user',
      JSON.stringify({
        id: 1,
        email: 'librarian@library.dev',
        name: 'Alice Librarian',
        role: 'LIBRARIAN',
      }),
    );

    const fetchMock = vi.fn(async (url, options) => {
      const href = String(url);
      if (href.endsWith('/borrow-requests')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 5,
              status: 'BORROWED',
              dueDate: '2026-12-01T00:00:00.000Z',
              fineAmount: 0,
              book: { id: 1, title: 'Dune' },
              user: { id: 2, name: 'Bob Patron', email: 'patron@library.dev' },
            },
          ],
        };
      }
      if (href.endsWith('/borrow-requests/5') && options?.method === 'PATCH') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: 5,
            status: 'RETURNED',
            dueDate: '2026-12-01T00:00:00.000Z',
            fineAmount: 6,
            book: { id: 1, title: 'Dune' },
            user: { id: 2, name: 'Bob Patron', email: 'patron@library.dev' },
          }),
        };
      }
      if (href.endsWith('/bookings')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 12,
              status: 'CONFIRMED',
              startTime: '2026-12-10T14:00:00.000Z',
              endTime: '2026-12-10T16:00:00.000Z',
              space: { id: 1, name: 'Quiet Study Room A' },
              user: { id: 2, name: 'Bob Patron', email: 'patron@library.dev' },
            },
          ],
        };
      }
      return { ok: true, status: 200, json: async () => [] };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Dune')).toBeInTheDocument();
      expect(screen.getByText('Quiet Study Room A')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /mark returned/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/marked returned.*\$6\.00/i);
    });
  });
});
