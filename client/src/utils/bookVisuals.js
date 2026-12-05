const COVER_PALETTES = [
  { bg: '#2c3e50', fg: '#ffffff' },
  { bg: '#5c2d16', fg: '#ffffff' },
  { bg: '#1f4d3a', fg: '#ffffff' },
  { bg: '#4a2545', fg: '#ffffff' },
  { bg: '#2b4570', fg: '#ffffff' },
  { bg: '#3f3b36', fg: '#ffffff' },
];

export function getApiBaseUrl() {
  const configured = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  return configured.replace(/\/+$/, '');
}

export function getBookCoverStyle(book) {
  const seed = `${book?.genre?.name ?? ''}:${book?.title ?? ''}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const palette = COVER_PALETTES[hash % COVER_PALETTES.length];
  const words = (book?.title ?? 'BK')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const monogram = words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

  return {
    '--cover-bg': palette.bg,
    '--cover-fg': palette.fg,
    monogram: monogram || 'BK',
  };
}
