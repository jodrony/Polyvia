import { type ReactNode, useEffect, useRef, useState } from 'react';
import { formatBytes, type ResourceItem } from '../data/resources';
import { SUBJECT_BY_ID } from '../data/subjects';
import { getDownloadFilename } from '../utils/filename';
import { hapticConfirm, hapticLight } from '../utils/haptics';
import { recordRecentPdf } from '../utils/recentPdfs';
import { invokePreparedFileShare, isExternalResource, shareResource } from '../utils/share';
import { IconCheck, IconDownload, IconExternal, IconShare, IconSpinner } from './Icons';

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
  const fileName = getDownloadFilename(item);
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
      className={`flex flex-col min-[380px]:flex-row min-[380px]:items-center min-[380px]:justify-between ${
        hideBorderTop ? '' : 'ios-row-sep'
      }`}
      style={highlighted ? { backgroundColor: 'var(--surface-row-highlight)' } : undefined}
    >
      {/* Tap anywhere on the title/metadata area to open PDF natively */}
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleOpen}
        aria-label={`Open ${displayTitle}`}
        className="tactile-row flex min-h-[54px] min-w-0 flex-1 items-center gap-2.5 px-3.5 pt-3 pb-2 min-[380px]:min-h-[60px] min-[380px]:py-3 min-[380px]:pr-2"
      >
        {leadingIcon && (
          <span
            className="inline-flex shrink-0"
            style={{ color: highlighted ? 'var(--brand-primary)' : 'var(--text-subtext)' }}
          >
            {leadingIcon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <span className="line-clamp-2 text-[15px] font-medium leading-snug tracking-[-0.01em] tabular-nums text-[var(--text-primary)]">
              {displayTitle}
            </span>
            {badge && (
              <span className="mt-0.5 shrink-0 rounded-full bg-[var(--surface-elevated)] px-2 py-[2px] text-[10.5px] font-medium text-[var(--text-subtext)]">
                {badge}
              </span>
            )}
          </div>
          <div
            className="mt-0.5 truncate text-[12.5px] font-normal tabular-nums"
            style={{
              color:
                shareState === 'error'
                  ? 'var(--tint-thermal-fg)'
                  : shareState === 'copied' || shareState === 'ready'
                    ? 'var(--brand-primary)'
                    : 'var(--text-subtext)',
            }}
          >
            {statusMessage ?? displaySubtitle}
          </div>
        </div>
      </a>

      {/* Consistent compact action cluster across all screens */}
      <div className="flex shrink-0 items-center justify-end gap-1 px-3.5 pb-2.5 min-[380px]:py-2 min-[380px]:pl-0 min-[380px]:pr-2.5">
        {shareState !== 'ready' && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.stopPropagation();
              handleOpen();
            }}
            aria-label={`Open ${displayTitle}`}
            className="tactile inline-flex h-[32px] items-center gap-1 rounded-full px-2.5 text-[12px] font-medium transition-colors"
            style={{
              backgroundColor: 'var(--brand-primary-dark)',
              color: '#f4f4f5',
            }}
          >
            <IconExternal size={11.5} />
            <span>Open</span>
          </a>
        )}

        {shareState === 'ready' ? (
          <button
            type="button"
            onClick={handleShareClick}
            aria-label={`Share PDF ${displayTitle}`}
            className="tactile inline-flex h-[36px] items-center gap-1.5 rounded-full px-3 text-[12px] font-medium"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--brand-primary)',
            }}
          >
            <IconShare size={13} />
            <span>Share PDF</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleShareClick}
            disabled={shareState === 'preparing'}
            aria-label={`Share ${displayTitle}`}
            aria-busy={shareState === 'preparing'}
            title={isExternal ? 'Share link' : 'Share PDF'}
            className="tactile-icon inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-squircle)] text-[var(--text-subtext)] hover:text-[var(--text-primary)] disabled:opacity-60"
          >
            {shareState === 'preparing' ? (
              <IconSpinner size={15} />
            ) : shareState === 'copied' ? (
              <IconCheck size={15} className="text-[var(--brand-primary)]" />
            ) : (
              <IconShare size={15} />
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
          title={`Download ${fileName}`}
          className="tactile-icon inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-squircle)] text-[var(--text-subtext)] hover:text-[var(--text-primary)]"
        >
          <IconDownload size={15} />
        </a>
      </div>
    </div>
  );
}
