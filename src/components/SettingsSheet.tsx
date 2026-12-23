import { useEffect, useState } from 'react';
import {
  getHapticsEnabled,
  hapticLight,
  isHapticsSupported,
  setHapticsEnabled,
} from '../utils/haptics';
import {
  IconCheck,
  IconClose,
  IconExternal,
  IconGraduation,
  IconMoon,
  IconSun,
  IconUser,
} from './Icons';

export type ThemeMode = 'dark' | 'light';

interface SettingsSheetProps {
  open: boolean;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onClose: () => void;
}

export function SettingsSheet({ open, theme, onChangeTheme, onClose }: SettingsSheetProps) {
  const hapticsSupported = isHapticsSupported();
  const [hapticsEnabled, setHapticsState] = useState<boolean>(() => getHapticsEnabled());

  const handleToggleHaptics = () => {
    if (!hapticsSupported) return;
    const next = !hapticsEnabled;
    setHapticsEnabled(next);
    setHapticsState(next);
    // Subtle light pulse only when turning ON
    if (next) {
      hapticLight();
    }
  };

  const handleSelectTheme = (next: ThemeMode) => {
    if (next !== theme) {
      hapticLight();
      onChangeTheme(next);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      aria-hidden={!open}
      inert={!open || undefined}
      style={{ pointerEvents: open ? 'auto' : 'none' }}
    >
      {/* Dimmed backdrop */}
      <div
        className="sheet-backdrop absolute inset-0 bg-[var(--backdrop)]"
        data-open={open}
        onClick={onClose}
      />

      {/* Threads-style dark frosted grouped bottom sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        data-open={open}
        className="sheet-panel ios-sheet-glass relative z-10 max-h-[88dvh] w-full max-w-[520px] overflow-y-auto rounded-t-[26px] px-4 pt-2.5"
        style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}
      >
        {/* Centered grabber bar */}
        <div className="mx-auto mb-2.5 h-[5px] w-9 rounded-full bg-[var(--text-tertiary)]/55" />

        <div className="flex items-center justify-between pb-3.5">
          <h2 className="pl-1 text-[20px] font-semibold tracking-[-0.02em] text-[var(--text)]">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="tactile-icon inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text)]"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-squircle)]">
              <IconClose size={16} />
            </span>
          </button>
        </div>

        {/* Separated rounded-2xl groups with 12px gaps */}
        <div className="space-y-3">
          {/* Group 1: Appearance */}
          <div className="sheet-group">
            <button
              type="button"
              onClick={() => handleSelectTheme('dark')}
              aria-pressed={theme === 'dark'}
              className="tactile-row flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left"
            >
              <span className="text-[15.5px] font-medium text-[var(--text)]">Dark</span>
              <span className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                {theme === 'dark' && <IconCheck size={16} className="text-[var(--text)]" />}
                <IconMoon
                  size={18}
                  className={theme === 'dark' ? 'text-[var(--text)]' : 'text-[var(--text-tertiary)]'}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTheme('light')}
              aria-pressed={theme === 'light'}
              className="tactile-row ios-row-sep flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left"
            >
              <span className="text-[15.5px] font-medium text-[var(--text)]">Light</span>
              <span className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                {theme === 'light' && <IconCheck size={16} className="text-[var(--text)]" />}
                <IconSun
                  size={18}
                  className={theme === 'light' ? 'text-[var(--text)]' : 'text-[var(--text-tertiary)]'}
                />
              </span>
            </button>

            {/* Haptic Feedback preference */}
            <button
              type="button"
              onClick={handleToggleHaptics}
              disabled={!hapticsSupported}
              aria-pressed={hapticsSupported ? hapticsEnabled : undefined}
              className="tactile-row ios-row-sep flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left disabled:opacity-60"
            >
              <div className="min-w-0">
                <div className="text-[15.5px] font-medium text-[var(--text)]">
                  Haptic feedback
                </div>
                {!hapticsSupported && (
                  <div className="text-[12.5px] text-[var(--text-secondary)]">
                    Not supported on this browser
                  </div>
                )}
              </div>
              {hapticsSupported && (
                <span
                  className="shrink-0 rounded-full px-2.5 py-0.5 text-[12.5px] font-medium transition-colors"
                  style={
                    hapticsEnabled
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }
                      : {
                          backgroundColor: 'var(--surface-squircle)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {hapticsEnabled ? 'On' : 'Off'}
                </span>
              )}
            </button>
          </div>

          {/* Group 2: Current Scope */}
          <div className="sheet-group">
            <div className="flex min-h-[52px] items-center justify-between px-4 py-3">
              <span className="text-[15.5px] font-medium text-[var(--text)]">
                Mechanical · Semester 3
              </span>
              <IconGraduation size={18} className="shrink-0 text-[var(--text-secondary)]" />
            </div>
            <div className="ios-row-sep px-4 py-3 text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Currently Mechanical Engineering, 3rd semester only. More semesters will be added
              later.
            </div>
          </div>

          {/* Group 3: About / Creator */}
          <div>
            <div className="mb-1.5 px-1 text-[13px] font-normal text-[var(--text-secondary)]">
              About
            </div>
            <div className="sheet-group">
              <div className="flex min-h-[52px] items-center justify-between px-4 py-3">
                <span className="text-[15.5px] font-medium text-[var(--text)]">
                  Built by Rony Biswas
                </span>
                <IconUser size={17} className="shrink-0 text-[var(--text-secondary)]" />
              </div>

              <a
                href="https://github.com/jodrony"
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-row ios-row-sep flex min-h-[52px] w-full items-center justify-between px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-[15.5px] font-medium text-[var(--text)]">GitHub</div>
                  <div className="text-[13px] text-[var(--text-secondary)]">@jodrony</div>
                </div>
                <IconExternal size={15} className="shrink-0 text-[var(--text-tertiary)]" />
              </a>

              <a
                href="https://instagram.com/theonly_rony"
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-row ios-row-sep flex min-h-[52px] w-full items-center justify-between px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-[15.5px] font-medium text-[var(--text)]">Instagram</div>
                  <div className="text-[13px] text-[var(--text-secondary)]">@theonly_rony</div>
                </div>
                <IconExternal size={15} className="shrink-0 text-[var(--text-tertiary)]" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
