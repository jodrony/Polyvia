const RECENT_PDFS_KEY = 'polyvia:recent-pdfs';
const MAX_RECENT_PDFS = 3;

export function loadRecentPdfIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_PDFS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(0, MAX_RECENT_PDFS)
      : [];
  } catch {
    return [];
  }
}

export function recordRecentPdf(id: string): void {
  try {
    const prev = loadRecentPdfIds();
    const next = [id, ...prev.filter((x) => x !== id)].slice(0, MAX_RECENT_PDFS);
    localStorage.setItem(RECENT_PDFS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}
