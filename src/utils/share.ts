import type { ResourceItem } from '../data/resources';
import { getDownloadFilename } from './filename';

export type ShareResult =
  | { status: 'shared-file' }
  | { status: 'shared-url' }
  | { status: 'copied-link' }
  | { status: 'cancelled' }
  | { status: 'needs-gesture'; file: File }
  | { status: 'error'; message: string };

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  gif: 'image/gif',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  txt: 'text/plain',
};

export function isExternalResource(item: ResourceItem): boolean {
  if (item.category === 'video') return true;
  if (/^https?:\/\//i.test(item.url)) {
    try {
      return new URL(item.url).origin !== window.location.origin;
    } catch {
      return true;
    }
  }
  return false;
}

export function resolveShareUrl(url: string): string {
  try {
    return new URL(url, window.location.origin).href;
  } catch {
    return url;
  }
}

export function getShareFilename(item: ResourceItem): string {
  if (/\.pdf(?:$|\?)/i.test(item.url) || item.category !== 'video') {
    return getDownloadFilename(item);
  }
  try {
    const pathname = new URL(item.url, window.location.origin).pathname;
    const raw = pathname.split('/').filter(Boolean).pop();
    if (raw) return decodeURIComponent(raw);
  } catch {
    // fallback below
  }
  return getDownloadFilename(item);
}

function getMimeType(filename: string, responseType: string | null): string {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'application/pdf';
  if (ext in MIME_BY_EXT) return MIME_BY_EXT[ext];
  if (responseType && responseType !== 'application/octet-stream') {
    return responseType.split(';')[0].trim();
  }
  return 'application/octet-stream';
}

function hasWebShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

function canShareFileObject(file: File): boolean {
  if (!hasWebShare() || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * Probes file-share capability with a tiny dummy File so we never download
 * a multi-megabyte PDF on browsers that cannot share files at all.
 */
function supportsMimeFileShare(filename: string): boolean {
  if (!hasWebShare() || typeof navigator.canShare !== 'function') {
    return false;
  }
  const mime = getMimeType(filename, null);
  try {
    const probeBytes =
      mime === 'application/pdf'
        ? new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])
        : new Uint8Array([0x00]);
    const probe = new File([probeBytes], filename, { type: mime });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException
    ? err.name === 'AbortError'
    : typeof err === 'object' &&
        err !== null &&
        'name' in err &&
        (err as { name?: string }).name === 'AbortError';
}

function isNotAllowedError(err: unknown): boolean {
  return err instanceof DOMException
    ? err.name === 'NotAllowedError'
    : typeof err === 'object' &&
        err !== null &&
        'name' in err &&
        (err as { name?: string }).name === 'NotAllowedError';
}

async function copyUrlToClipboard(url: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      // fall through to textarea fallback
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

async function shareUrlFallback(title: string, url: string): Promise<ShareResult> {
  if (hasWebShare()) {
    try {
      await navigator.share({ title, url });
      return { status: 'shared-url' };
    } catch (err) {
      if (isAbortError(err)) return { status: 'cancelled' };
      // If native URL share fails for non-abort reasons, fall through to clipboard
    }
  }
  const copied = await copyUrlToClipboard(url);
  if (copied) return { status: 'copied-link' };
  return { status: 'error', message: 'Unable to share' };
}

/**
 * Synchronous second-tap entry point when a browser expired user activation
 * after async PDF fetching. Calls navigator.share immediately with no awaits.
 */
export async function invokePreparedFileShare(
  file: File,
  title: string,
): Promise<ShareResult> {
  if (!canShareFileObject(file)) {
    return { status: 'error', message: 'File sharing unavailable' };
  }
  try {
    await navigator.share({ files: [file], title });
    return { status: 'shared-file' };
  } catch (err) {
    if (isAbortError(err)) return { status: 'cancelled' };
    if (isNotAllowedError(err)) return { status: 'needs-gesture', file };
    return { status: 'error', message: 'Could not share PDF' };
  }
}

/**
 * Primary share entrypoint.
 * - Local PDFs / downloadable files: fetches on demand -> Blob -> File -> navigator.share({ files }).
 * - External links / videos: shares URL directly.
 * - If user activation expired after async fetch: returns `needs-gesture` with the retained File.
 * - Never substitutes a URL silently when file sharing is supported.
 * - Only falls back to URL share / Clipboard when file sharing is unsupported.
 */
export async function shareResource(
  item: ResourceItem,
  signal?: AbortSignal,
): Promise<ShareResult> {
  const absoluteUrl = resolveShareUrl(item.url);

  // External links & videos: share URL directly
  if (isExternalResource(item)) {
    return shareUrlFallback(item.title, absoluteUrl);
  }

  const filename = getShareFilename(item);

  // Probe capability before downloading potentially large PDFs (e.g. 14 MB master pack)
  if (!supportsMimeFileShare(filename)) {
    return shareUrlFallback(item.title, absoluteUrl);
  }

  // Fetch the actual file on demand only
  let response: Response;
  try {
    response = await fetch(item.url, { signal });
  } catch (err) {
    if (isAbortError(err)) return { status: 'cancelled' };
    return { status: 'error', message: 'Could not load PDF' };
  }

  if (!response.ok) {
    return { status: 'error', message: 'File unavailable' };
  }

  let blob: Blob;
  try {
    blob = await response.blob();
  } catch (err) {
    if (isAbortError(err)) return { status: 'cancelled' };
    return { status: 'error', message: 'Could not read PDF' };
  }

  if (signal?.aborted) {
    return { status: 'cancelled' };
  }

  const mimeType = getMimeType(filename, response.headers.get('content-type'));
  const file = new File([blob], filename, { type: mimeType });

  if (!canShareFileObject(file)) {
    // Browser rejected the actual file (e.g. size cap) -> fall back to URL / clipboard
    return shareUrlFallback(item.title, absoluteUrl);
  }

  try {
    await navigator.share({ files: [file], title: item.title });
    return { status: 'shared-file' };
  } catch (err) {
    if (isAbortError(err)) return { status: 'cancelled' };
    if (isNotAllowedError(err)) {
      // User activation expired during async fetch -> prompt second tap with retained File
      return { status: 'needs-gesture', file };
    }
    return { status: 'error', message: 'Could not share PDF' };
  }
}
