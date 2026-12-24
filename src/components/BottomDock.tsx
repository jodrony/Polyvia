import { hapticLight } from '../utils/haptics';
import { IconArchive, IconBook, IconBuilding, IconSearch } from './Icons';

export type TabId = 'study' | 'pyqs' | 'gag';

interface BottomDockProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
  onOpenSearch: () => void;
}

const TABS: { id: TabId; label: string; Icon: typeof IconBook }[] = [
  { id: 'study', label: 'Study', Icon: IconBook },
  { id: 'pyqs', label: 'PYQs', Icon: IconArchive },
  { id: 'gag', label: 'GAG', Icon: IconBuilding },
];

export function BottomDock({ activeTab, onChangeTab, onOpenSearch }: BottomDockProps) {
  const activeIndex = Math.max(
    0,
    TABS.findIndex((t) => t.id === activeTab),
  );

  return (
    <nav
      aria-label="Primary navigation"
      className="pointer-events-none fixed inset-x-0 z-30 flex justify-center px-4"
      style={{ bottom: 'calc(20px + env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto flex w-full max-w-[392px] items-center gap-3">
        {/* Stacked frosted-glass 3-tab dock pill (62px tall) */}
        <div
          role="tablist"
          aria-label="Sections"
          className="ios-dock-surface relative flex h-[62px] flex-1 items-center rounded-full p-1"
        >
          {/* Concentric sliding glass active pill */}
          <span
            aria-hidden="true"
            className="dock-indicator pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-full"
            style={{
              backgroundColor: 'var(--dock-pill-active)',
              boxShadow: 'inset 0 0 0 1px var(--dock-pill-ring)',
              transform: `translateX(${activeIndex * 100}%)`,
            }}
          />

          {TABS.map(({ id, label, Icon }) => {
            const isActive = id === activeTab;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => {
                  if (!isActive) hapticLight();
                  onChangeTab(id);
                }}
                className={`tactile relative z-10 flex h-full flex-1 flex-col items-center justify-center gap-[3px] rounded-full transition-colors ${
                  isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-subtext)]'
                }`}
              >
                <Icon size={20} className={isActive ? 'text-[var(--brand-primary)]' : ''} />
                <span className="text-[11px] font-medium leading-none tracking-[-0.01em]">
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Matching 62x62 frosted-glass Search circle */}
        <button
          type="button"
          onClick={() => {
            hapticLight();
            onOpenSearch();
          }}
          aria-label="Search"
          className="ios-dock-surface tactile flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full text-[var(--text)]"
        >
          <IconSearch size={21} />
        </button>
      </div>
    </nav>
  );
}
