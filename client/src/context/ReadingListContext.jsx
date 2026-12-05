import { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import { AuthContext } from './AuthContext.jsx';

export const READING_LIST_STORAGE_KEY = 'readingList';

export const ADD_BOOK = 'ADD_BOOK';
export const REMOVE_BOOK = 'REMOVE_BOOK';
export const CLEAR_LIST = 'CLEAR_LIST';
export const MERGE_BOOKS = 'MERGE_BOOKS';

export const ReadingListContext = createContext(null);

function getAccountStorageKey(user) {
  if (!user) return null;
  const identifier = user.id ?? user.email;
  return identifier ? `${READING_LIST_STORAGE_KEY}:user:${identifier}` : null;
}

function readListFromStorage(key) {
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mergeUniqueBooks(primary, secondary) {
  const seen = new Set();
  const merged = [];
  for (const book of [...primary, ...secondary]) {
    if (!book || book.id === undefined || book.id === null) continue;
    if (!seen.has(book.id)) {
      seen.add(book.id);
      merged.push(book);
    }
  }
  return merged;
}

export function readingListReducer(state, action) {
  switch (action.type) {
    case ADD_BOOK: {
      const book = action.payload;
      if (!book || book.id === undefined || book.id === null) {
        return state;
      }
      if (state.some((item) => item.id === book.id)) {
        return state;
      }
      return [...state, book];
    }
    case REMOVE_BOOK: {
      const targetId =
        typeof action.payload === 'object' && action.payload !== null
          ? action.payload.id
          : action.payload;
      return state.filter((item) => item.id !== targetId);
    }
    case CLEAR_LIST:
      return [];
    case MERGE_BOOKS: {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      return mergeUniqueBooks(incoming, state);
    }
    default:
      return state;
  }
}

function initReadingList() {
  return readListFromStorage(READING_LIST_STORAGE_KEY);
}

export function ReadingListProvider({ children }) {
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const [books, dispatch] = useReducer(readingListReducer, undefined, initReadingList);

  useEffect(() => {
    try {
      localStorage.setItem(READING_LIST_STORAGE_KEY, JSON.stringify(books));
      const accountKey = getAccountStorageKey(user);
      if (accountKey) {
        localStorage.setItem(accountKey, JSON.stringify(books));
      }
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [books, user]);

  const addBook = useCallback((book) => {
    dispatch({ type: ADD_BOOK, payload: book });
  }, []);

  const removeBook = useCallback((bookId) => {
    dispatch({ type: REMOVE_BOOK, payload: bookId });
  }, []);

  const clearList = useCallback(() => {
    dispatch({ type: CLEAR_LIST });
  }, []);

  const mergeAccountList = useCallback((loggedInUser) => {
    const accountKey = getAccountStorageKey(loggedInUser);
    if (!accountKey) return;
    const savedAccountBooks = readListFromStorage(accountKey);
    dispatch({ type: MERGE_BOOKS, payload: savedAccountBooks });
  }, []);

  const isInReadingList = useCallback(
    (bookId) => books.some((item) => item.id === bookId),
    [books],
  );

  const value = {
    books,
    count: books.length,
    dispatch,
    addBook,
    removeBook,
    clearList,
    mergeAccountList,
    isInReadingList,
  };

  return (
    <ReadingListContext.Provider value={value}>
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const ctx = useContext(ReadingListContext);
  if (!ctx) {
    throw new Error('useReadingList must be used within a ReadingListProvider');
  }
  return ctx;
}
