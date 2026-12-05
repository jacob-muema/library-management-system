import { useCallback, useEffect, useState } from 'react';
import BookGrid from '../components/BookGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';
import { getApiBaseUrl } from '../utils/bookVisuals.js';

export default function HomePage() {
  const [genreId, setGenreId] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [genres, setGenres] = useState([]);
  const [genresError, setGenresError] = useState(false);

  useEffect(() => {
    document.title = 'Library Catalog | Patron Portal';
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchGenres() {
      try {
        const response = await fetch(`${getApiBaseUrl()}/genres`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        setGenres(Array.isArray(data) ? data : []);
        setGenresError(false);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        setGenresError(true);
      }
    }

    fetchGenres();
    return () => controller.abort();
  }, []);

  const handleSearch = useCallback((term) => {
    setSearch(term);
  }, []);

  const handleClearFilters = useCallback(() => {
    setGenreId('');
    setSearch('');
    setSortBy('default');
  }, []);

  return (
    <div>
      <div className="catalog-header">
        <h1 className="catalog-title">Library Catalog</h1>
        <p className="catalog-subtitle">
          Browse our collection, filter by genre, or search by title and author to check availability.
        </p>
      </div>

      <section className="controls-bar" aria-label="Search and filter catalog">
        <SearchBar value={search} onSearch={handleSearch} />

        <div className="control-group">
          <label htmlFor="genre-filter" className="control-label">
            Genre
          </label>
          <select
            id="genre-filter"
            className="select-input"
            value={genreId}
            onChange={(event) => setGenreId(event.target.value)}
            aria-describedby={genresError ? 'genre-filter-note' : undefined}
          >
            <option value="">All genres</option>
            {genres.map((genre) => (
              <option key={genre.id} value={String(genre.id)}>
                {genre.name}
              </option>
            ))}
          </select>
          {genresError && (
            <span id="genre-filter-note" className="visually-hidden">
              Genre options could not be loaded right now.
            </span>
          )}
        </div>

        <div className="control-group">
          <label htmlFor="sort-order" className="control-label">
            Sort by
          </label>
          <select
            id="sort-order"
            className="select-input"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          >
            <option value="default">Catalog order</option>
            <option value="title-asc">Title (A–Z)</option>
            <option value="title-desc">Title (Z–A)</option>
            <option value="author-asc">Author (A–Z)</option>
            <option value="author-desc">Author (Z–A)</option>
          </select>
        </div>
      </section>

      <BookGrid
        genreId={genreId}
        search={search}
        sortBy={sortBy}
        onClearFilters={handleClearFilters}
      />
    </div>
  );
}
