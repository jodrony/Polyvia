import type { ResourceItem } from '../data/resources';
import { SUBJECT_BY_ID } from '../data/subjects';

function slugify(raw: string): string {
  return raw
    .replace(/[–—]/g, '-')
    .replace(/&/g, ' ')
    .replace(/[^A-Za-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function formatYearSpan(session?: string): string {
  if (!session) return '';
  return slugify(session);
}

/**
 * Generates clean, human-readable PDF download/share filenames from resource metadata.
 * Examples:
 *  - Polyvia-Sem3-All-PYQs-2018-2026.pdf
 *  - Polyvia-MEPC205-SOM-All-Years-2018-2026.pdf
 *  - Polyvia-MEPC203-Materials-2024-Dec.pdf
 *  - Polyvia-GAG-Routine-Official-2026-27.pdf
 *  - Polyvia-GAG-Assignment-Lab-Cover.pdf
 *  - Polyvia-DME-Sem3-Syllabus.pdf
 */
export function getDownloadFilename(item: ResourceItem): string {
  let base = '';

  if (item.category === 'pyq') {
    if (item.bundleKind === 'master') {
      base = `Polyvia-Sem3-All-PYQs-${formatYearSpan(item.session) || '2018-2026'}`;
    } else if (item.subject) {
      const subj = SUBJECT_BY_ID[item.subject];
      const shortPart = slugify(subj.shortName);
      if (item.bundleKind === 'subject-all') {
        const span =
          item.session && item.session !== 'All Years'
            ? `-${formatYearSpan(item.session)}`
            : '';
        base = `Polyvia-${subj.code}-${shortPart}-All-Years${span}`;
      } else {
        const when = formatYearSpan(item.session || (item.year ? String(item.year) : 'Paper'));
        base = `Polyvia-${subj.code}-${shortPart}-${when}`;
      }
    } else {
      base = `Polyvia-Sem3-PYQ-${slugify(item.title)}`;
    }
  } else if (item.scope === 'gag') {
    if (item.id === 'gag-routine-official') {
      base = 'Polyvia-GAG-Routine-Official-2026-27';
    } else if (item.id === 'gag-routine-simplified') {
      base = 'Polyvia-GAG-Routine-Simplified-2026-27';
    } else if (item.id === 'gag-template-cover') {
      base = 'Polyvia-GAG-Assignment-Lab-Cover';
    } else {
      base = `Polyvia-GAG-${slugify(item.title)}`;
    }
  } else if (item.category === 'syllabus') {
    base = 'Polyvia-DME-Sem3-Syllabus';
  } else if (item.category === 'calendar') {
    const span = item.session === '2026–2027' ? '2026-27' : formatYearSpan(item.session);
    base = span
      ? `Polyvia-DME-Sem3-Academic-Calendar-${span}`
      : 'Polyvia-DME-Sem3-Academic-Calendar';
  } else {
    base = `Polyvia-DME-Sem3-${slugify(item.title)}`;
  }

  const cleaned = base.replace(/-+/g, '-').replace(/^-|-$/g, '');
  return `${cleaned || 'Polyvia-Document'}.pdf`;
}
