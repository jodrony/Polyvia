import { useMemo } from 'react';
import { RESOURCES } from '../data/resources';
import { SUBJECTS, type SubjectId } from '../data/subjects';
import { hapticLight } from '../utils/haptics';
import { formatPyqSubtitle, formatPyqTitle, sortPyqItems } from '../utils/pyq';
import { IconChevronDown, IconLayers, SubjectIcon } from '../components/Icons';
import { ResourceRow } from '../components/ResourceRow';

function getSubjectSummaryLabel(subjectId: SubjectId): string {
  const items = RESOURCES.filter((r) => r.category === 'pyq' && r.subject === subjectId);
  const paperCount = items.filter((r) => !r.isBundle).length;
  if (paperCount > 0) {
    return `${paperCount} paper${paperCount === 1 ? '' : 's'}`;
  }
  return 'Combined PDF';
}

interface PyqsViewProps {
  selectedSubject: 'all' | SubjectId;
  onSelectSubject: (subject: 'all' | SubjectId) => void;
  expandedId: SubjectId | null;
  onToggleExpand: (subjectId: SubjectId) => void;
}

export function PyqsView({
  selectedSubject,
  onSelectSubject,
  expandedId,
  onToggleExpand,
}: PyqsViewProps) {

  const masterPack = useMemo(
    () => RESOURCES.find((r) => r.bundleKind === 'master') ?? null,
    [],
  );

  const selectedSubjectObj = useMemo(
    () =>
      selectedSubject === 'all'
        ? null
        : SUBJECTS.find((s) => s.id === selectedSubject) ?? null,
    [selectedSubject],
  );

  return (
    <div className="view-enter space-y-5">
      {/* Horizontal subject filter pills with right-edge fade mask */}
      <div className="filter-scroll-mask no-scrollbar flex items-center gap-1 overflow-x-auto pr-8">
        <button
          type="button"
          onClick={() => {
            if (selectedSubject !== 'all') hapticLight();
            onSelectSubject('all');
          }}
          className="tactile inline-flex min-h-[38px] shrink-0 items-center rounded-full px-3.5 text-[13.5px] font-medium transition-colors"
          style={
            selectedSubject === 'all'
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
          All
        </button>
        {SUBJECTS.map((s) => {
          const active = selectedSubject === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (selectedSubject !== s.id) hapticLight();
                onSelectSubject(s.id);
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
              {s.shortName}
            </button>
          );
        })}
      </div>

      {selectedSubjectObj ? (
        /* Single subject selected -> immediately expanded */
        <section className="view-enter space-y-2.5">
          <div className="flex items-center gap-3.5 px-1 pt-0.5 pb-1">
            <span
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px]"
              style={{
                backgroundColor: selectedSubjectObj.tintBgVar,
                color: selectedSubjectObj.tintFgVar,
              }}
            >
              <SubjectIcon id={selectedSubjectObj.id} size={20} />
            </span>
            <div className="min-w-0">
              <h2 className="line-clamp-2 text-[18px] font-semibold leading-snug tracking-[-0.02em] text-[var(--text-primary)]">
                {selectedSubjectObj.name}
              </h2>
              <div className="mt-0.5 text-[13px] font-normal text-[var(--text-subtext)]">
                {selectedSubjectObj.code}
              </div>
            </div>
          </div>

          <div className="ios-group">
            {sortPyqItems(
              RESOURCES.filter(
                (r) => r.category === 'pyq' && r.subject === selectedSubjectObj.id,
              ),
            ).map((item, idx) => (
              <ResourceRow
                key={item.id}
                item={item}
                hideBorderTop={idx === 0}
                hideBadge
                highlighted={Boolean(item.isBundle)}
                leadingIcon={item.isBundle ? <IconLayers size={16} /> : undefined}
                titleOverride={formatPyqTitle(item)}
                subtitleOverride={formatPyqSubtitle(item)}
              />
            ))}
          </div>
        </section>
      ) : (
        /* All view -> Master Pack + 5 collapsed accordion cards */
        <div className="space-y-3">
          {masterPack && (
            <div className="ios-group mb-4">
              <ResourceRow
                item={masterPack}
                hideBorderTop
                hideBadge
                highlighted
                leadingIcon={<IconLayers size={17} />}
                titleOverride={formatPyqTitle(masterPack)}
                subtitleOverride={formatPyqSubtitle(masterPack)}
              />
            </div>
          )}

          {SUBJECTS.map((subject) => {
            const isOpen = expandedId === subject.id;
            const items = isOpen
              ? sortPyqItems(
                  RESOURCES.filter(
                    (r) => r.category === 'pyq' && r.subject === subject.id,
                  ),
                )
              : [];

            return (
              <div key={subject.id} className="ios-group">
                <button
                  type="button"
                  onClick={() => {
                    hapticLight();
                    onToggleExpand(subject.id);
                  }}
                  aria-expanded={isOpen}
                  className="tactile-row flex min-h-[62px] w-full items-center gap-3.5 px-3.5 py-2.5 text-left"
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
                    <div className="mt-0.5 truncate text-[13px] font-normal tabular-nums text-[var(--text-secondary)]">
                      {subject.code} · {getSubjectSummaryLabel(subject.id)}
                    </div>
                  </div>

                  <span
                    className="accordion-chevron inline-flex shrink-0 text-[var(--text-tertiary)]"
                    data-open={isOpen}
                    aria-hidden="true"
                  >
                    <IconChevronDown size={17} />
                  </span>
                </button>

                {isOpen && (
                  <div className="accordion-content">
                    {items.map((item) => (
                      <ResourceRow
                        key={item.id}
                        item={item}
                        hideBadge
                        highlighted={Boolean(item.isBundle)}
                        leadingIcon={item.isBundle ? <IconLayers size={16} /> : undefined}
                        titleOverride={formatPyqTitle(item)}
                        subtitleOverride={formatPyqSubtitle(item)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
