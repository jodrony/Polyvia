import { useMemo } from 'react';
import { hapticLight } from '../utils/haptics';
import { formatBytes, RESOURCES, type ResourceItem } from '../data/resources';
import { BackButton } from '../components/BackButton';
import { IconChevronRight, IconFlask } from '../components/Icons';
import { ResourceRow } from '../components/ResourceRow';

export type GagSubView = 'home' | 'practicals';

interface GagViewProps {
  subView: GagSubView;
  onOpenPracticals: () => void;
  onBack: () => void;
}

function getGagSubtitle(item: ResourceItem): string {
  const size = formatBytes(item.sizeBytes);
  if (item.category === 'routine') return `PDF · ${size}`;
  if (item.id === 'gag-template-cover') return `Cover page template · ${size}`;
  return size;
}

export function GagView({ subView, onOpenPracticals, onBack }: GagViewProps) {
  const routines = useMemo(
    () => RESOURCES.filter((r) => r.scope === 'gag' && r.category === 'routine'),
    [],
  );

  const templates = useMemo(
    () => RESOURCES.filter((r) => r.scope === 'gag' && r.category === 'template'),
    [],
  );

  const practicals = useMemo(
    () =>
      RESOURCES.filter(
        (r) => r.scope === 'gag' && (r.category === 'lab' || r.category === 'viva'),
      ),
    [],
  );

  if (subView === 'practicals') {
    return (
      <div className="view-enter space-y-4">
        <div className="flex items-center gap-3.5">
          <BackButton onClick={onBack} label="Back to GAG" />
          <h1 className="min-w-0 truncate text-[26px] font-semibold leading-tight tracking-[-0.03em] text-[var(--text)]">
            Practicals &amp; Viva
          </h1>
        </div>

        {practicals.length > 0 ? (
          <div className="ios-group">
            {practicals.map((item, idx) => (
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

  return (
    <div className="view-enter space-y-6">
      <div className="px-1 -mt-2">
        <p className="text-[14px] text-[var(--text-secondary)]">
          Gayeshpur Government Polytechnic · Mechanical
        </p>
      </div>

      {routines.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 text-[13px] font-normal tabular-nums text-[var(--text-secondary)]">
            Class Routine · 2026–2027
          </h2>
          <div className="ios-group">
            {routines.map((item, idx) => (
              <ResourceRow
                key={item.id}
                item={item}
                hideBorderTop={idx === 0}
                subtitleOverride={getGagSubtitle(item)}
              />
            ))}
          </div>
        </section>
      )}

      {templates.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 text-[13px] font-normal text-[var(--text-secondary)]">
            Templates
          </h2>
          <div className="ios-group">
            {templates.map((item, idx) => (
              <ResourceRow
                key={item.id}
                item={item}
                hideBorderTop={idx === 0}
                subtitleOverride={getGagSubtitle(item)}
              />
            ))}
          </div>
        </section>
      )}

      {practicals.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 text-[13px] font-normal text-[var(--text-secondary)]">
            Labs
          </h2>
          <div className="ios-group">
            <button
              type="button"
              onClick={() => {
                hapticLight();
                onOpenPracticals();
              }}
              className="tactile-row flex min-h-[60px] w-full items-center gap-3.5 px-3.5 py-2.5 text-left"
            >
              <span
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                style={{
                  backgroundColor: 'var(--tint-som-bg)',
                  color: 'var(--tint-som-fg)',
                }}
              >
                <IconFlask size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15.5px] font-medium tracking-[-0.01em] text-[var(--text)]">
                  Practicals &amp; Viva
                </div>
                <div className="mt-0.5 truncate text-[13px] font-normal text-[var(--text-secondary)]">
                  Lab sheets &amp; viva notes
                </div>
              </div>
              <IconChevronRight size={17} className="shrink-0 text-[var(--text-tertiary)]" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
