import { useCallback, useEffect, useRef, useState } from 'react';
import type { SubjectId } from './data/subjects';
import { BottomDock, type TabId } from './components/BottomDock';
import { BrandHeading } from './components/BrandMark';
import { IconSettings } from './components/Icons';
import { SearchOverlay } from './components/SearchOverlay';
import { SettingsSheet, type ThemeMode } from './components/SettingsSheet';
import { GagView, type GagSubView } from './views/GagView';
import { PyqsView } from './views/PyqsView';
import { StudyView, type StudySubView } from './views/StudyView';

const THEME_KEY = 'polyvia:theme';

interface NavState {
  tab: TabId;
  studySubView: StudySubView;
  gagSubView: GagSubView;
  searchOpen: boolean;
  settingsOpen: boolean;
  depth: number;
}

const INITIAL_NAV: NavState = {
  tab: 'study',
  studySubView: { kind: 'home' },
  gagSubView: 'home',
  searchOpen: false,
  settingsOpen: false,
  depth: 0,
};

function isValidNavState(val: unknown): val is NavState {
  if (!val || typeof val !== 'object') return false;
  const v = val as Partial<NavState>;
  return (
    (v.tab === 'study' || v.tab === 'pyqs' || v.tab === 'gag') &&
    typeof v.depth === 'number' &&
    typeof v.searchOpen === 'boolean' &&
    typeof v.settingsOpen === 'boolean'
  );
}

function getInitialTheme(): ThemeMode {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export default function App() {
  const [nav, setNav] = useState<NavState>(() => {
    if (typeof window !== 'undefined' && isValidNavState(window.history.state)) {
      return window.history.state;
    }
    return INITIAL_NAV;
  });
  const navRef = useRef<NavState>(nav);
  navRef.current = nav;

  // Preserve per-tab scroll position across bottom dock switches and sub-view Back
  const scrollPositionsRef = useRef<Record<TabId, number>>({
    study: 0,
    pyqs: 0,
    gag: 0,
  });

  // Lifted PYQs filter & accordion state so tab switches restore exact view
  const [pyqSelectedSubject, setPyqSelectedSubject] = useState<'all' | SubjectId>('all');
  const [pyqExpandedId, setPyqExpandedId] = useState<SubjectId | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  // Sync theme attribute & browser chrome theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0B0D11' : '#F6F5F1');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Seed initial History entry and listen for Android hardware back / iOS swipe-back
  useEffect(() => {
    if (!isValidNavState(window.history.state)) {
      window.history.replaceState(INITIAL_NAV, '');
    }

    const onPopState = (e: PopStateEvent) => {
      const prev = navRef.current;
      const next = isValidNavState(e.state) ? e.state : INITIAL_NAV;
      const wasInRoot =
        (prev.tab === 'study' && prev.studySubView.kind === 'home') ||
        prev.tab === 'pyqs' ||
        (prev.tab === 'gag' && prev.gagSubView === 'home');
      if (wasInRoot && prev.tab !== next.tab && !prev.searchOpen && !prev.settingsOpen) {
        scrollPositionsRef.current[prev.tab] = window.scrollY;
      }
      const returningToRoot =
        (next.tab === 'study' && next.studySubView.kind === 'home') ||
        next.tab === 'pyqs' ||
        (next.tab === 'gag' && next.gagSubView === 'home');
      setNav(next);
      if (returningToRoot && !prev.searchOpen && !prev.settingsOpen) {
        const savedY = scrollPositionsRef.current[next.tab] ?? 0;
        window.requestAnimationFrame(() => window.scrollTo({ top: savedY }));
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pushNav = useCallback((partial: Omit<NavState, 'depth'>) => {
    const next: NavState = { ...partial, depth: navRef.current.depth + 1 };
    window.history.pushState(next, '');
    setNav(next);
  }, []);

  const replaceNav = useCallback((partial: Omit<NavState, 'depth'>) => {
    const next: NavState = { ...partial, depth: navRef.current.depth };
    window.history.replaceState(next, '');
    setNav(next);
  }, []);

  const popNav = useCallback((fallback: Omit<NavState, 'depth'>) => {
    if (navRef.current.depth > 0) {
      window.history.back();
    } else {
      replaceNav(fallback);
    }
  }, [replaceNav]);

  const handleChangeTab = (tab: TabId) => {
    const curr = navRef.current;
    if (tab === curr.tab) {
      // Tapping active tab returns to its root if inside a sub-view, or scrolls to top
      if (tab === 'study' && curr.studySubView.kind !== 'home') {
        popNav({ ...curr, studySubView: { kind: 'home' } });
        return;
      }
      if (tab === 'gag' && curr.gagSubView !== 'home') {
        popNav({ ...curr, gagSubView: 'home' });
        return;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Save current tab's scroll offset before switching
    const currIsRoot =
      (curr.tab === 'study' && curr.studySubView.kind === 'home') ||
      curr.tab === 'pyqs' ||
      (curr.tab === 'gag' && curr.gagSubView === 'home');
    if (currIsRoot) {
      scrollPositionsRef.current[curr.tab] = window.scrollY;
    }

    if (tab === 'study') {
      // Return to Study root without stacking duplicate entries
      if (curr.depth === 1 && curr.studySubView.kind === 'home' && curr.gagSubView === 'home') {
        window.history.back();
        return;
      } else {
        replaceNav({
          tab: 'study',
          studySubView: { kind: 'home' },
          gagSubView: 'home',
          searchOpen: false,
          settingsOpen: false,
        });
      }
    } else if (curr.tab === 'study' && curr.studySubView.kind === 'home') {
      // First jump away from Study -> push so Back returns to Study before exiting
      pushNav({
        tab,
        studySubView: { kind: 'home' },
        gagSubView: 'home',
        searchOpen: false,
        settingsOpen: false,
      });
    } else {
      // Switching between PYQs <-> GAG -> replace so Back goes straight to Study
      replaceNav({
        tab,
        studySubView: { kind: 'home' },
        gagSubView: 'home',
        searchOpen: false,
        settingsOpen: false,
      });
    }
    const targetY = scrollPositionsRef.current[tab] ?? 0;
    window.requestAnimationFrame(() => window.scrollTo({ top: targetY }));
  };

  const handleStudyNavigate = (studySubView: StudySubView) => {
    scrollPositionsRef.current.study = window.scrollY;
    pushNav({
      ...navRef.current,
      tab: 'study',
      studySubView,
      searchOpen: false,
      settingsOpen: false,
    });
    window.scrollTo({ top: 0 });
  };

  const handleStudyBack = () => {
    const savedY = scrollPositionsRef.current.study ?? 0;
    if (navRef.current.depth > 0) {
      window.history.back();
    } else {
      // Direct/reloaded sub-view fallback -> return cleanly to Study home
      replaceNav({ ...navRef.current, tab: 'study', studySubView: { kind: 'home' } });
      window.requestAnimationFrame(() => window.scrollTo({ top: savedY }));
    }
  };

  const handleOpenGagPracticals = () => {
    scrollPositionsRef.current.gag = window.scrollY;
    pushNav({
      ...navRef.current,
      tab: 'gag',
      gagSubView: 'practicals',
      searchOpen: false,
      settingsOpen: false,
    });
    window.scrollTo({ top: 0 });
  };

  const handleGagBack = () => {
    const savedY = scrollPositionsRef.current.gag ?? 0;
    if (navRef.current.depth > 0) {
      window.history.back();
    } else {
      // Direct/reloaded sub-view fallback -> return cleanly to GAG home
      replaceNav({ ...navRef.current, tab: 'gag', gagSubView: 'home' });
      window.requestAnimationFrame(() => window.scrollTo({ top: savedY }));
    }
  };

  const handleOpenSearch = () => {
    if (navRef.current.searchOpen) return;
    pushNav({ ...navRef.current, searchOpen: true, settingsOpen: false });
  };

  const handleCloseSearch = () => {
    if (!navRef.current.searchOpen) return;
    popNav({ ...navRef.current, searchOpen: false });
  };

  const handleOpenSettings = () => {
    if (navRef.current.settingsOpen) return;
    pushNav({ ...navRef.current, settingsOpen: true, searchOpen: false });
  };

  const handleCloseSettings = () => {
    if (!navRef.current.settingsOpen) return;
    popNav({ ...navRef.current, settingsOpen: false });
  };

  const showTopHeader =
    !(nav.tab === 'study' && nav.studySubView.kind !== 'home') &&
    !(nav.tab === 'gag' && nav.gagSubView !== 'home');

  return (
    <div className="relative min-h-[100dvh] bg-[var(--bg)] text-[var(--text)]">
      {/* Subtle fixed ambient top radial glow */}
      <div className="ambient-backdrop" aria-hidden="true" />

      {/* Subtle static drafting motif behind upper-right header area */}
      <div
        aria-hidden="true"
        className="header-drafting-mask pointer-events-none fixed inset-x-0 top-0 z-0 flex justify-center overflow-hidden"
      >
        <div className="relative h-[156px] w-full max-w-[640px]">
          <svg
            viewBox="0 0 280 156"
            fill="none"
            className="absolute right-0 top-0 h-[156px] w-[280px] text-[var(--text-primary)] opacity-[0.08] dark:opacity-[0.06]"
          >
            {/* Quarter-arc curve in top-right corner */}
            <path d="M280 108 A108 108 0 0 1 172 0" stroke="currentColor" strokeWidth="1" />
            {/* Thin horizontal datum line with 5 subtle ruler tick marks */}
            <path d="M44 46 H266" stroke="currentColor" strokeWidth="1" />
            <path
              d="M84 42.5 V49.5 M114 42.5 V49.5 M144 42.5 V49.5 M174 42.5 V49.5 M204 42.5 V49.5"
              stroke="currentColor"
              strokeWidth="1"
            />
            {/* Small crosshair intersection + circle node below-left of Settings */}
            <path d="M210 66 V90 M198 78 H222" stroke="currentColor" strokeWidth="1" />
            <circle cx="210" cy="78" r="4.5" stroke="currentColor" strokeWidth="1" />
          </svg>
        </div>
      </div>

      <div className="relative z-10">
        {/* Clean top header with horizontal brand lockup on Study Home */}
        {showTopHeader && (
          <header
            className="mx-auto w-full max-w-[640px] px-4"
            style={{ paddingTop: 'max(14px, env(safe-area-inset-top))' }}
          >
            <div className="flex min-h-[52px] items-center justify-between pb-2">
              <BrandHeading variant={nav.tab} />

              <button
                type="button"
                onClick={handleOpenSettings}
                aria-label="Settings"
                className="tactile-icon -mr-1 inline-flex h-11 w-11 items-center justify-center rounded-full"
              >
                <span className="ios-glass-circle inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--text)]">
                  <IconSettings size={18} />
                </span>
              </button>
            </div>
          </header>
        )}

        {/* Main scrollable content with generous clearance above 62px lifted dock */}
        <main
          className="mx-auto w-full max-w-[640px] px-4"
          style={{
            paddingTop: showTopHeader ? '10px' : 'max(14px, env(safe-area-inset-top))',
            paddingBottom: 'calc(124px + env(safe-area-inset-bottom))',
          }}
        >
          {nav.tab === 'study' && (
            <StudyView
              subView={nav.studySubView}
              onNavigate={handleStudyNavigate}
              onBack={handleStudyBack}
              onOpenSettings={handleOpenSettings}
            />
          )}
          {nav.tab === 'pyqs' && (
            <PyqsView
              selectedSubject={pyqSelectedSubject}
              onSelectSubject={setPyqSelectedSubject}
              expandedId={pyqExpandedId}
              onToggleExpand={(id) =>
                setPyqExpandedId((curr) => (curr === id ? null : id))
              }
            />
          )}
          {nav.tab === 'gag' && (
            <GagView
              subView={nav.gagSubView}
              onOpenPracticals={handleOpenGagPracticals}
              onBack={handleGagBack}
            />
          )}
        </main>
      </div>

      {/* Stacked frosted-glass floating bottom dock */}
      <BottomDock
        activeTab={nav.tab}
        onChangeTab={handleChangeTab}
        onOpenSearch={handleOpenSearch}
      />

      {/* Full-screen search overlay */}
      <SearchOverlay open={nav.searchOpen} onClose={handleCloseSearch} />

      {/* Threads-style Settings bottom sheet */}
      <SettingsSheet
        open={nav.settingsOpen}
        theme={theme}
        onChangeTheme={setTheme}
        onClose={handleCloseSettings}
      />
    </div>
  );
}
