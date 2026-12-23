import { useEffect, useMemo, useRef, useState } from 'react';
import { RESOURCES, type ResourceItem } from '../data/resources';
import { SUBJECT_BY_ID } from '../data/subjects';
import { hapticLight } from '../utils/haptics';
import { loadRecentPdfIds } from '../utils/recentPdfs';
import { IconClock, IconClose, IconSearch } from './Icons';
import { ResourceRow } from './ResourceRow';

type SearchFilter = 'all' | 'study' | 'gag';

const RECENT_KEY = 'polyvia:recent-searches';
const MAX_RECENT = 5;

const FILTERS: { id: SearchFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'study', label: 'Study' },
  { id: 'gag', label: 'GAG' },
];

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string').slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function saveRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT)));
  } catch {
    // ignore storage errors
  }
}

function resourceHaystack(item: ResourceItem): string {
  const parts: string[] = [item.title, item.category, item.scope];
  if (item.year) parts.push(String(item.year));
  if (item.session) parts.push(item.session);
  if (item.keywords) parts.push(...item.keywords);
  if (item.subject) {
    const subj = SUBJECT_BY_ID[item.subject];
    parts.push(subj.code, subj.name, subj.shortName, ...subj.aliases);
  }
  return parts.join(' ').toLowerCase();
}

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [recent, setRecent] = useState<string[]>(() => loadRecent());
  const [recentPdfIds, setRecentPdfIds] = useState<string[]>(() => loadRecentPdfIds());

  useEffect(() => {
    if (!open) return;
    // Refresh recently opened PDFs every time Search opens
    setRecentPdfIds(loadRecentPdfIds());
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    inputRef.current?.focus();
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const indexedResources = useMemo(
    () => RESOURCES.map((item) => ({ item, hay: resourceHaystack(item) })),
    [],
  );

  const recentPdfs = useMemo(() => {
    const byId = new Map(RESOURCES.map((r) => [r.id, r]));
    return recentPdfIds
      .map((id) => byId.get(id))
      .filter((item): item is ResourceItem => Boolean(item));
  }, [recentPdfIds]);

  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const matchedResources = useMemo(() => {
    const pool = indexedResources.filter(({ item }) => {
      if (filter === 'study') return item.scope === 'board';
      if (filter === 'gag') return item.scope === 'gag';
      return true;
    });
    if (terms.length === 0) return pool.map((x) => x.item);
    return pool
      .filter(({ hay }) => terms.every((t) => hay.includes(t)))
      .map((x) => x.item);
  }, [filter, indexedResources, terms]);

  const commitRecent = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    setRecent((prev) => {
      const next = [clean, ...prev.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        MAX_RECENT,
      );
      saveRecent(next);
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    commitRecent(query);
    inputRef.current?.blur();
  };

  const applyRecent = (term: string) => {
    hapticLight();
    setQuery(term);
    commitRecent(term);
    inputRef.current?.focus();
  };

  const clearRecent = () => {
    setRecent([]);
    saveRecent([]);
  };

  const showRecent = terms.length === 0 && filter === 'all';
  const totalResults = matchedResources.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search Polyvia"
      aria-hidden={!open}
      inert={!open || undefined}
      data-open={open}
      className="search-overlay fixed inset-0 z-50 flex flex-col bg-[var(--bg)]"
      style={{ height: '100dvh' }}
    >
      {/* Frosted glass top search header */}
      <div
        className="ios-search-header shrink-0"
        style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}
      >
        <div className="mx-auto w-full max-w-[640px] px-4 pb-3">
          <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
            <div className="relative flex flex-1 items-center">
              <IconSearch
                size={17}
                className="pointer-events-none absolute left-3.5 text-[var(--text-secondary)]"
              />
              <input
                ref={inputRef}
                type="search"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search papers, subjects..."
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="search-input-field h-11 w-full rounded-xl bg-[var(--surface)] pl-10 pr-11 text-[16px] text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none"
                style={{
                  boxShadow:
                    'inset 0 1px 0 var(--specular-top), 0 0 0 1px var(--specular-ring)',
                }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="tactile-icon absolute right-0 inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)]"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--surface-elevated)]">
                    <IconClose size={12} />
                  </span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                if (query.trim()) commitRecent(query);
                onClose();
              }}
              className="tactile min-h-[44px] shrink-0 px-2 text-[15.5px] font-medium text-[var(--text)]"
            >
              Cancel
            </button>
          </form>

          {/* Filter pills */}
          <div className="no-scrollbar mt-3 flex items-center gap-1 overflow-x-auto">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    if (filter !== f.id) hapticLight();
                    setFilter(f.id);
                  }}
                  className="tactile inline-flex min-h-[38px] shrink-0 items-center rounded-full px-3.5 text-[13.5px] font-medium transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--filter-active-bg)',
                          color: 'var(--filter-active-text)',
                        }
                      : {
                          backgroundColor: 'transparent',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results list */}
      <div
        className="flex-1 overflow-y-auto overscroll-contain"
        style={{ paddingBottom: 'max(28px, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto w-full max-w-[640px] px-4 py-3">
          {showRecent ? (
            <div className="space-y-6">
              {recentPdfs.length > 0 && (
                <section>
                  <div className="mb-2 px-1 text-[13px] font-normal text-[var(--text-secondary)]">
                    Recently Opened
                  </div>
                  <div className="ios-group">
                    {recentPdfs.map((item, idx) => (
                      <ResourceRow
                        key={item.id}
                        item={item}
                        hideBorderTop={idx === 0}
                        onOpened={() => setRecentPdfIds(loadRecentPdfIds())}
                      />
                    ))}
                  </div>
                </section>
              )}

              {recent.length > 0 && (
                <section>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-[13px] font-normal text-[var(--text-secondary)]">
                      Recent Searches
                    </span>
                    <button
                      type="button"
                      onClick={clearRecent}
                      className="min-h-[32px] text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)]"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="ios-group">
                    {recent.map((term, i) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => applyRecent(term)}
                        className={`tactile-row flex min-h-[48px] w-full items-center gap-3 px-4 py-2.5 text-left text-[15px] text-[var(--text)] ${
                          i === 0 ? '' : 'ios-row-sep'
                        }`}
                      >
                        <IconClock size={16} className="shrink-0 text-[var(--text-tertiary)]" />
                        <span className="truncate">{term}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <section>
                <div className="mb-2 px-1 text-[13px] font-normal text-[var(--text-secondary)]">
                  Quick searches
                </div>
                <div className="flex flex-wrap gap-2">
                  {['SOM', 'Thermal', 'Mfg-I', '2026', '2024 Dec', 'Routine', 'Syllabus'].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => applyRecent(chip)}
                      className="ios-tile tactile inline-flex min-h-[38px] items-center rounded-full px-4 text-[14px] font-medium text-[var(--text)]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </section>
            </div>
          ) : totalResults === 0 ? (
            <div className="ios-group px-4 py-12 text-center">
              <p className="text-[16px] font-medium text-[var(--text)]">No results</p>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Try a subject name, code, or year
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {matchedResources.length > 0 && (
                <section>
                  <div className="mb-2 px-1 text-[13px] font-normal text-[var(--text-secondary)]">
                    Documents
                  </div>
                  <div className="ios-group">
                    {matchedResources.map((item, idx) => (
                      <ResourceRow
                        key={item.id}
                        item={item}
                        hideBorderTop={idx === 0}
                        onOpened={() => {
                          commitRecent(query);
                          setRecentPdfIds(loadRecentPdfIds());
                        }}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
