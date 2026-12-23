import { formatBytes, RESOURCES, type ResourceItem } from '../data/resources';

const MONTH_RANK: Record<string, number> = {
  dec: 12,
  nov: 11,
  oct: 10,
  sep: 9,
  aug: 8,
  jul: 7,
  jun: 6,
  may: 5,
  apr: 4,
  mar: 3,
  feb: 2,
  jan: 1,
};

function getSessionMonthRank(session?: string): number {
  if (!session) return 0;
  const lower = session.toLowerCase();
  for (const [abbr, rank] of Object.entries(MONTH_RANK)) {
    if (lower.includes(abbr)) return rank;
  }
  return 0;
}

/**
 * Strictly orders PYQ items:
 * 1. Combined bundles pinned first
 * 2. Year descending (newest first)
 * 3. Session month descending within same year (e.g. 2024 Dec always above 2024 Jan)
 */
export function sortPyqItems(items: ResourceItem[]): ResourceItem[] {
  return [...items].sort((a, b) => {
    if (Boolean(a.isBundle) !== Boolean(b.isBundle)) {
      return a.isBundle ? -1 : 1;
    }
    const yearDiff = (b.year ?? 0) - (a.year ?? 0);
    if (yearDiff !== 0) return yearDiff;
    return getSessionMonthRank(b.session) - getSessionMonthRank(a.session);
  });
}

export function formatPyqTitle(item: ResourceItem): string {
  if (item.bundleKind === 'master') {
    return 'All Subjects · Combined';
  }
  if (item.bundleKind === 'subject-all') {
    const singleCount = RESOURCES.filter(
      (r) => r.category === 'pyq' && r.subject === item.subject && !r.isBundle,
    ).length;
    if (singleCount > 0) {
      return `Combined Pack (${singleCount} papers)`;
    }
    return 'Combined Pack';
  }
  if (item.session) {
    const match = item.session.match(/^(\d{4})\s+([A-Za-z]+)$/);
    if (match) return `${match[1]} · ${match[2]}`;
    return item.session;
  }
  if (item.year) return String(item.year);
  return item.title;
}

export function formatPyqSubtitle(item: ResourceItem): string {
  const size = formatBytes(item.sizeBytes);
  if (item.bundleKind === 'master') {
    return `Combined Sem 3 PDF · ${size}`;
  }
  if (item.bundleKind === 'subject-all') {
    return `Single PDF · ${size}`;
  }
  return size;
}
