import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import SearchBar from '../components/SearchBar.jsx';

const SAMPLE_GENRES = [
  { id: 1, name: 'Fiction' },
  { id: 3, name: 'Science Fiction' },
];

const SAMPLE_BOOKS = [
  {
    id: 1,
    title: 'Dune',
    author: 'Frank Herbert',
    isbn: '978-0-441-17271-9',
    publishedYear: 1965,
    totalCopies: 3,
    available: true,
    genreId: 3,
    genre: { id: 3, name: 'Science Fiction' },
  },
  {
    id: 2,
    title: 'Atomic Habits',
    author: 'James Clear',
    isbn: '978-0-7352-1129-2',
    publishedYear: 2018,
    totalCopies: 1,
    available: false,
    genreId: 2,
    genre: { id: 2, name: 'Non-Fiction' },
  },
];

function createFetchMock(handlers) {
  return vi.fn(async (url) => {
    const href = String(url);
    for (const [matcher, result] of handlers) {
      if (matcher(href)) {
        if (result instanceof Error) {
          throw result;
        }
        return {
          ok: result.ok ?? true,
          status: result.status ?? 200,
          json: async () => result.body,
        };
      }
    }
    return { ok: false, status: 404, json: async () => ({ message: 'Not found' }) };
  });
}

describe('Patron catalog application', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debounces SearchBar input with setTimeout + cleanup before calling onSearch', () => {
    vi.useFakeTimers();
    const onSearch = vi.fn();

    render(<SearchBar onSearch={onSearch} delay={300} />);

    const input = screen.getByLabelText(/search by title or author/i);
    fireEvent.change(input, { target: { value: 'd' } });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(onSearch).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: 'dune' } });
    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(onSearch).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith('dune');
  });

  it('renders skeleton loading, then BookCards, and supports genre filter, search, and sorting', async () => {
    const fetchMock = createFetchMock([
      [(url) => url.endsWith('/genres'), { body: SAMPLE_GENRES }],
      [
        (url) => url.includes('/books?') && url.includes('genreId=3') && url.includes('search=dune'),
        { body: [SAMPLE_BOOKS[0]] },
      ],
      [(url) => url.includes('/books?') && url.includes('genreId=3'), { body: [SAMPLE_BOOKS[0]] }],
      [(url) => url.endsWith('/books'), { body: SAMPLE_BOOKS }],
    ]);
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText(/loading books/i)).toHaveAttribute('aria-busy', 'true');

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Dune' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Atomic Habits' })).toBeInTheDocument();
    });

    // Sort by Title (A-Z) puts Atomic Habits before Dune
    const sortSelect = screen.getByLabelText(/sort by/i);
    fireEvent.change(sortSelect, { target: { value: 'title-asc' } });
    const titleSorted = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(titleSorted).toEqual(['Atomic Habits', 'Dune']);

    // Sort by Author (Z-A) puts James Clear before Frank Herbert
    fireEvent.change(sortSelect, { target: { value: 'author-desc' } });
    const authorSorted = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(authorSorted).toEqual(['Atomic Habits', 'Dune']);

    // Filter by genre
    const genreSelect = screen.getByLabelText(/genre/i);
    fireEvent.change(genreSelect, { target: { value: '3' } });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/books?genreId=3'),
        expect.any(Object),
      );
      expect(screen.queryByRole('link', { name: 'Atomic Habits' })).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Dune' })).toBeInTheDocument();
    });

    // Search with debounce
    const searchInput = screen.getByLabelText(/search by title or author/i);
    fireEvent.change(searchInput, { target: { value: 'dune' } });

    await waitFor(
      () => {
        expect(fetchMock).toHaveBeenCalledWith(
          expect.stringMatching(/\/books\?genreId=3&search=dune/),
          expect.any(Object),
        );
      },
      { timeout: 1500 },
    );
  });

  it('handles empty and error states gracefully with recovery actions', async () => {
    let shouldFail = true;
    const fetchMock = vi.fn(async (url) => {
      if (String(url).endsWith('/genres')) {
        return { ok: true, status: 200, json: async () => SAMPLE_GENRES };
      }
      if (shouldFail) {
        return { ok: false, status: 500, json: async () => ({}) };
      }
      return { ok: true, status: 200, json: async () => [] };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/could not load the catalog/i);
    });

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /no books found/i })).toBeInTheDocument();
    });
  });

  it('renders BookDetail for /books/:id with full book metadata and handles 404 errors', async () => {
    const fetchMock = createFetchMock([
      [(url) => url.endsWith('/books/1'), { body: SAMPLE_BOOKS[0] }],
      [(url) => url.endsWith('/books/999'), { ok: false, status: 404, body: {} }],
    ]);
    vi.stubGlobal('fetch', fetchMock);

    const { unmount } = render(
      <MemoryRouter initialEntries={['/books/1']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Dune' })).toBeInTheDocument();
    });

    expect(screen.getByText('978-0-441-17271-9')).toBeInTheDocument();
    expect(screen.getByText('1965')).toBeInTheDocument();
    expect(screen.getByText('3 copies')).toBeInTheDocument();
    expect(screen.getAllByText('Science Fiction').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/available for loan/i)).toBeInTheDocument();

    unmount();

    render(
      <MemoryRouter initialEntries={['/books/999']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/could not be found/i);
    });
  });
});
