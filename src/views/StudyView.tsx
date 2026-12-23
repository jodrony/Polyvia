import { useMemo } from 'react';
import { RESOURCES, type ResourceCategory } from '../data/resources';
import { SUBJECTS, type SubjectId } from '../data/subjects';
import { hapticLight } from '../utils/haptics';
import { formatPyqSubtitle, formatPyqTitle, sortPyqItems } from '../utils/pyq';
import { BackButton } from '../components/BackButton';
import {
  IconCalendar,
  IconChevronRight,
  IconFileCheck,
  IconLayers,
  IconPlayCircle,
  SubjectIcon,
} from '../components/Icons';
import { ResourceRow } from '../components/ResourceRow';

export type StudyCategoryKey = 'suggestions' | 'videos' | 'syllabus';

interface CategoryConfig {
  key: StudyCategoryKey;
  title: string;
  categories: ResourceCategory[];
  Icon: typeof IconCalendar;
}

const STUDY_CATEGORIES: Record<StudyCategoryKey, CategoryConfig> = {
  suggestions: {
    key: 'suggestions',
    title: 'Exam Suggestions',
    categories: ['suggestion'],
    Icon: IconFileCheck,
  },
  videos: {
    key: 'videos',
    title: 'Exam Videos',
    categories: ['video'],
    Icon: IconPlayCircle,
  },
  syllabus: {
    key: 'syllabus',
    title: 'Syllabus & Calendar',
    categories: ['syllabus', 'calendar'],
    Icon: IconCalendar,
  },
};

export type StudySubView =
  | { kind: 'home' }
  | { kind: 'category'; key: StudyCategoryKey }
  | { kind: 'subject'; subjectId: SubjectId };

interface StudyViewProps {
  subView: StudySubView;
  onNavigate: (next: StudySubView) => void;
  onBack: () => void;
  onOpenSettings: () => void;
}

export function StudyView({ subView, onNavigate, onBack, onOpenSettings }: StudyViewProps) {
  const activeCategory = useMemo(() => {
    if (subView.kind !== 'category') return null;
    return STUDY_CATEGORIES[subView.key];
  }, [subView]);

  if (activeCategory) {
    const items = RESOURCES.filter((r) => activeCategory.categories.includes(r.category));

    return (
      <div className="view-enter space-y-4">
        <div className="flex items-center gap-3.5">
          <BackButton onClick={onBack} label="Back to Study" />
          <h1 className="min-w-0 truncate text-[26px] font-semibold leading-tight tracking-[-0.03em] text-[var(--text)]">
            {activeCategory.title}
          </h1>
        </div>

        {items.length > 0 ? (
          <div className="ios-group">
            {items.map((item, idx) => (
              <ResourceRow
                key={item.id}
                item={item}
                showSubjectCode={false}
                hideBorderTop={idx === 0}
              />
            ))}
          </div>
        ) : (
          <div className="ios-group px-5 py-12 text-center">
            <p className="text-[15px] font-normal text-[var(--text-secondary)]">
              Materials will be added soon
            </p>
          </div>
        )}
      </div>
    );
  }

  if (subView.kind === 'subject') {
    const subject = SUBJECTS.find((s) => s.id === subView.subjectId)!;
    const pyqs = sortPyqItems(
      RESOURCES.filter((r) => r.category === 'pyq' && r.subject === subject.id),
    );

    return (
      <div className="view-enter space-y-6">
        <div className="flex items-center gap-3.5">
          <BackButton onClick={onBack} label="Back to Study" />
          <div className="min-w-0 flex-1">
            <h1 className="line-clamp-2 text-[22px] font-semibold leading-tight tracking-[-0.03em] text-[var(--text)]">
              {subject.name}
            </h1>
            <div className="mt-0.5 text-[13px] text-[var(--text-secondary)]">{subject.code}</div>
          </div>
        </div>

        {pyqs.length > 0 && (
          <section>
            <div className="ios-group">
              {pyqs.map((item, idx) => (
                <ResourceRow
                  key={item.id}
                  item={item}
                  hideBorderTop={idx === 0}
                  titleOverride={formatPyqTitle(item)}
                  subtitleOverride={formatPyqSubtitle(item)}
                  hideBadge
                  highlighted={Boolean(item.isBundle)}
                  leadingIcon={item.isBundle ? <IconLayers size={16} /> : undefined}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // Only show resource categories that actually have items in resources.ts
  const availableTopCategories = (['suggestions', 'videos'] as StudyCategoryKey[]).filter(
    (key) =>
      RESOURCES.some((r) => STUDY_CATEGORIES[key].categories.includes(r.category)),
  );
  const hasSyllabus = RESOURCES.some((r) =>
    STUDY_CATEGORIES.syllabus.categories.includes(r.category),
  );

  return (
    <div className="view-enter space-y-4">
      {/* Compact editorial academic metadata line */}
      <div className="-mt-1 flex items-center gap-2 px-0.5 pb-0.5">
        <span
          aria-hidden="true"
          className="inline-block h-[5px] w-[5px] shrink-0 rounded-[1px]"
          style={{ backgroundColor: 'var(--accent)' }}
        />
        <p className="text-[11px] font-medium uppercase leading-none tracking-[0.11em] tabular-nums text-[var(--text-secondary)]">
          Mechanical Engineering · Sem 03
        </p>
      </div>

      {/* Resource shortcuts (empty categories stay hidden until populated in resources.ts) */}
      {(availableTopCategories.length > 0 || hasSyllabus) && (
        <div className="space-y-2.5">
          {availableTopCategories.length > 0 && (
            <div
              className={`grid gap-2.5 ${
                availableTopCategories.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {availableTopCategories.map((key) => {
                const { title, Icon } = STUDY_CATEGORIES[key];
                const isSuggestions = key === 'suggestions';
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      hapticLight();
                      onNavigate({ kind: 'category', key });
                    }}
                    className="ios-tile tactile-row flex min-h-[54px] items-center gap-2.5 px-3 py-2.5 text-left"
                  >
                    <span
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px]"
                      style={{
                        backgroundColor: isSuggestions
                          ? 'var(--tint-mfg1-bg)'
                          : 'var(--tint-thermal-bg)',
                        color: isSuggestions
                          ? 'var(--tint-mfg1-fg)'
                          : 'var(--tint-thermal-fg)',
                      }}
                    >
                      <Icon size={16} />
                    </span>
                    <span className="text-[13.5px] font-medium leading-tight tracking-[-0.01em] text-[var(--text)]">
                      {isSuggestions ? 'Suggestions' : title}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {hasSyllabus && (
            <button
              type="button"
              onClick={() => {
                hapticLight();
                onNavigate({ kind: 'category', key: 'syllabus' });
              }}
              className="ios-tile tactile-row flex min-h-[54px] w-full items-center gap-3 px-3.5 py-2.5 text-left"
            >
              <span
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px]"
                style={{
                  backgroundColor: 'var(--tint-drawing-bg)',
                  color: 'var(--tint-drawing-fg)',
                }}
              >
                <IconCalendar size={16} />
              </span>
              <span className="flex-1 text-[14.5px] font-medium tracking-[-0.01em] text-[var(--text)]">
                Syllabus &amp; Calendar
              </span>
              <IconChevronRight size={17} className="shrink-0 text-[var(--text-tertiary)]" />
            </button>
          )}
        </div>
      )}

      {/* Muted tinted icon-led Subjects group */}
      <section>
        <h2 className="mb-2 px-1 text-[13px] font-normal text-[var(--text-secondary)]">
          Subjects
        </h2>

        <div className="ios-group">
          {SUBJECTS.map((subject, idx) => (
            <button
              key={subject.id}
              type="button"
              onClick={() => {
                hapticLight();
                onNavigate({ kind: 'subject', subjectId: subject.id });
              }}
              className={`tactile-row flex min-h-[58px] w-full items-center gap-3.5 px-3.5 py-2.5 text-left ${
                idx === 0 ? '' : 'ios-row-sep-icon'
              }`}
            >
              <span
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                style={{
                  backgroundColor: subject.tintBgVar,
                  color: subject.tintFgVar,
                }}
              >
                <SubjectIcon id={subject.id} size={18} />
              </span>

              <div className="min-w-0 flex-1">
                <div className="line-clamp-2 text-[15.5px] font-medium leading-snug tracking-[-0.01em] text-[var(--text)]">
                  {subject.name}
                </div>
                <div className="mt-0.5 text-[13px] font-normal text-[var(--text-secondary)]">
                  {subject.code}
                </div>
              </div>

              <IconChevronRight size={17} className="shrink-0 text-[var(--text-tertiary)]" />
            </button>
          ))}
        </div>
      </section>

      {/* Quiet centered creator footer */}
      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={onOpenSettings}
          className="tactile inline-flex min-h-[36px] items-center rounded-full px-3 text-[12px] font-normal text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]"
        >
          Built by Rony Biswas · About
        </button>
      </div>
    </div>
  );
}
