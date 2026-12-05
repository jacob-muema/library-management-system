import { useEffect, useRef, useState } from 'react';

export default function SearchBar({ value = '', onSearch, delay = 300 }) {
  const [inputValue, setInputValue] = useState(value);
  const isInitialMount = useRef(true);
  const lastExternalValue = useRef(value);

  useEffect(() => {
    if (value !== lastExternalValue.current) {
      lastExternalValue.current = value;
      setInputValue(value);
    }
  }, [value]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return undefined;
    }

    const trimmed = inputValue.trim();
    const timer = setTimeout(() => {
      lastExternalValue.current = trimmed;
      onSearch(trimmed);
    }, delay);

    return () => clearTimeout(timer);
  }, [inputValue, delay, onSearch]);

  const handleClear = () => {
    setInputValue('');
  };

  return (
    <div className="control-group">
      <label htmlFor="book-search" className="control-label">
        Search by title or author
      </label>
      <div className="search-input-wrap">
        <span className="search-input-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <line x1="16.65" y1="16.65" x2="21" y2="21" />
          </svg>
        </span>
        <input
          id="book-search"
          type="search"
          className="text-input text-input--with-icon"
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
          placeholder="e.g., Dune or Harper Lee"
          autoComplete="off"
        />
        {inputValue && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={handleClear}
            aria-label="Clear search"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
