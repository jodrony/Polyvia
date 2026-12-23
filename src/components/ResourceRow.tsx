import { type ReactNode, useEffect, useRef, useState } from 'react';
import { formatBytes, type ResourceItem } from '../data/resources';
import { SUBJECT_BY_ID } from '../data/subjects';
import { hapticConfirm, hapticLight } from '../utils/haptics';
import { recordRecentPdf } from '../utils/recentPdfs';
import { invokePreparedFileShare, isExternalResource, shareResource } from '../utils/share';
import { IconCheck, IconDownload, IconShare, IconSpinner } from './Icons';

type ShareUiState = 'idle' | 'preparing' | 'ready' | 'copied' | 'error';

const READY_TTL_MS = 60_000;
const FEEDBACK_TTL_MS = 2_200;

interface ResourceRowProps {
  item: ResourceItem;
  showSubjectCode?: boolean;
  hideBorderTop?: boolean;
  titleOverride?: string;
  subtitleOverride?: string;
  hideBadge?: boolean;
  highlighted?: boolean;
  leadingIcon?: ReactNode;
  onOpened?: (item: ResourceItem) => void;
}

export function buildResourceMeta(item: ResourceItem, showSubjectCode = true): string {
  const parts: string[] = [];

  if (showSubjectCode && item.subject) {
    parts.push(SUBJECT_BY_ID[item.subject].code);
  } else if (item.scope === 'gag') {
    parts.push('GAG');
  }

  if (item.session) {
    parts.push(item.session);
  } else if (item.year) {
    parts.push(String(item.year));
  }

  parts.push(formatBytes(item.sizeBytes));
  return parts.join(' · ');
}

export function ResourceRow({
  item,
  showSubjectCode = true,
  hideBorderTop = false,
  titleOverride,
  subtitleOverride,
  hideBadge = false,
  highlighted = false,
  leadingIcon,
  onOpened,
}: ResourceRowProps) {
  const fileName = item.url.split('/').pop() ?? `${item.id}.pdf`;
  const badge = hideBadge
    ? null
    : item.bundleKind === 'master'
      ? 'Master'
      : item.bundleKind === 'subject-all'
        ? 'Bundle'
        : null;

  const displayTitle = titleOverride ?? item.title;
  const displaySubtitle = subtitleOverride ?? buildResourceMeta(item, showSubjectCode);
  const isExternal = isExternalResource(item);

  const [shareState, setShareState] = useState<ShareUiState>('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const busyRef = useRef(false);
  const preparedFileRef = useRef<File | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const releasePreparedFile = () => {
    preparedFileRef.current = null;
  };

  // Abort in-flight fetch and release retained File reference on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      clearTimer();
      preparedFileRef.current = null;
    };
  }, []);

  const scheduleReset = (delayMs: number, clearFile = false) => {
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      if (clearFile) releasePreparedFile();
      setShareState('idle');
      setStatusMessage(null);
      timerRef.current = null;
    }, delayMs);
  };

  const handleOpen = () => {
    recordRecentPdf(item.id);
    onOpened?.(item);
  };

  const handleShareClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();

    if (busyRef.current) return;

    // Second tap after user activation expired: invoke navigator.share synchronously with retained File
    if (shareState === 'ready' && preparedFileRef.current) {
      hapticLight();
      const file = preparedFileRef.current;
      clearTimer();
      busyRef.current = true;
      const result = await invokePreparedFileShare(file, item.title);
      busyRef.current = false;

      if (result.status === 'needs-gesture') {
        preparedFileRef.current = result.file;
        setShareState('ready');
        setStatusMessage('Tap Share PDF');
        scheduleReset(READY_TTL_MS, true);
        return;
      }

      releasePreparedFile();
      if (result.status === 'error') {
        setShareState('error');
        setStatusMessage(result.message);
        scheduleReset(FEEDBACK_TTL_MS);
        return;
      }
      setShareState('idle');
      setStatusMessage(null);
      return;
    }

    // Fresh share request: single light pulse inside gesture only when native share is available
    // (if falling straight through to clipboard copy, confirm pulse fires on copy instead)
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      hapticLight();
    }
    clearTimer();
    releasePreparedFile();
    busyRef.current = true;
    setShareState('preparing');
    setStatusMessage(isExternal ? 'Sharing…' : 'Preparing PDF…');

    const controller = new AbortController();
    abortRef.current = controller;

    const result = await shareResource(item, controller.signal);

    abortRef.current = null;
    busyRef.current = false;

    if (result.status === 'needs-gesture') {
      preparedFileRef.current = result.file;
      setShareState('ready');
      setStatusMessage('Tap Share PDF');
      scheduleReset(READY_TTL_MS, true);
      return;
    }

    if (result.status === 'copied-link') {
      hapticConfirm();
      setShareState('copied');
      setStatusMessage('Link copied');
      scheduleReset(FEEDBACK_TTL_MS);
      return;
    }

    if (result.status === 'error') {
      setShareState('error');
      setStatusMessage(result.message);
      scheduleReset(FEEDBACK_TTL_MS);
      return;
    }

    // shared-file, shared-url, or cancelled (AbortError): return quietly to idle
    setShareState('idle');
    setStatusMessage(null);
  };

  return (
    <div
      className={`flex min-h-[58px] items-center justify-between ${
        hideBorderTop ? '' : 'ios-row-sep'
      }`}
      style={highlighted ? { backgroundColor: 'var(--surface-row-highlight)' } : undefined}
    >
      {/* Tap anywhere on the row to open PDF natively (isolated press state) */}
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleOpen}
        aria-label={`Open ${displayTitle}`}
        className="tactile-row flex min-h-[58px] min-w-0 flex-1 items-center gap-2.5 py-2.5 pl-4 pr-1"
      >
        {leadingIcon && (
          <span
            className="inline-flex shrink-0"
            style={{ color: highlighted ? 'var(--accent)' : 'var(--text-secondary)' }}
          >
            {leadingIcon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[15.5px] font-medium tracking-[-0.01em] tabular-nums text-[var(--text)]">
              {displayTitle}
            </span>
            {badge && (
              <span className="shrink-0 rounded-full bg-[var(--surface-elevated)] px-2 py-[2px] text-[11px] font-medium text-[var(--text-secondary)]">
                {badge}
              </span>
            )}
          </div>
          <div
            className="mt-0.5 truncate text-[13px] font-normal tabular-nums"
            style={{
              color:
                shareState === 'error'
                  ? 'var(--tint-thermal-fg)'
                  : shareState === 'copied' || shareState === 'ready'
                    ? 'var(--accent)'
                    : 'var(--text-secondary)',
            }}
          >
            {statusMessage ?? displaySubtitle}
          </div>
        </div>
      </a>

      {/* Action buttons: Share (44x44 or compact Share PDF pill when activation expired) + Download (44x44) */}
      <div className="flex shrink-0 items-center pr-1">
        {shareState === 'ready' ? (
          <button
            type="button"
            onClick={handleShareClick}
            aria-label={`Share PDF ${displayTitle}`}
            className="tactile inline-flex min-h-[44px] items-center justify-center px-1"
          >
            <span
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              <IconShare size={13} />
              <span>Share PDF</span>
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleShareClick}
            disabled={shareState === 'preparing'}
            aria-label={`Share ${displayTitle}`}
            aria-busy={shareState === 'preparing'}
            title={isExternal ? 'Share link' : 'Share PDF'}
            className="tactile-icon inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-squircle)] hover:text-[var(--text)] disabled:opacity-60"
          >
            {shareState === 'preparing' ? (
              <IconSpinner size={16} />
            ) : shareState === 'copied' ? (
              <IconCheck size={16} className="text-[var(--accent)]" />
            ) : (
              <IconShare size={16} />
            )}
          </button>
        )}

        <a
          href={item.url}
          download={fileName}
          onClick={(e) => {
            e.stopPropagation();
            hapticConfirm();
          }}
          aria-label={`Download ${displayTitle}`}
          title="Download PDF"
          className="tactile-icon inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-squircle)] hover:text-[var(--text)]"
        >
          <IconDownload size={17} />
        </a>
      </div>
    </div>
  );
}
