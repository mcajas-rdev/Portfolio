import { useEffect, useState, useSyncExternalStore } from 'react';
import { Code2, ExternalLink, X } from 'lucide-react';
import { profile } from '@/data';
import { useI18n } from '@/i18n/useI18n';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { getTelemetrySnapshot, subscribeTelemetry } from '@/utils/sceneTelemetry';

export const TECH_INSPECTOR_ID = 'tech-inspector';

/** The 3D budget documented in ARCHITECTURE.md. */
const DRAW_CALL_BUDGET = 80;
/** No publish for this long = the demand frameloop is resting (box overlay up). */
const STALE_MS = 1200;
const TICK_MS = 500;

/** Lazy 3D chunks (production names) and their dev-server equivalents. */
const THREE_RESOURCE = /three-core|r3f-vendor|AtticExperience|\/deps\/(?:three|@react-three)/;
const AUDIO_RESOURCE = /\/audio\//;

interface Downloaded {
  bytes: number;
  requests: number;
}

/** Real bytes fetched this visit for matching resources (Resource Timing, same-origin sizes). */
function measureResources(pattern: RegExp): Downloaded {
  if (typeof performance === 'undefined' || !performance.getEntriesByType) return { bytes: 0, requests: 0 };
  let bytes = 0;
  let requests = 0;
  for (const entry of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
    if (!pattern.test(entry.name)) continue;
    requests += 1;
    bytes += entry.transferSize || entry.encodedBodySize;
  }
  return { bytes, requests };
}

const formatKb = (bytes: number) => `${bytes === 0 ? 0 : Math.max(1, Math.round(bytes / 1024))} KB`;

/** Re-renders every `TICK_MS` while mounted (staleness + Resource Timing refresh). */
function useTick(): number {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** Global `I` toggle (outside text fields, no modifiers) and `Escape` close, ahead of the scene's own Escape. */
function useInspectorShortcuts() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      const { techInspectorOpen, setTechInspectorOpen, toggleTechInspector } = usePortfolioStore.getState();
      if (event.code === 'Escape' && techInspectorOpen) {
        // Captured first and consumed: Escape closes the inspector before any open box
        event.preventDefault();
        setTechInspectorOpen(false);
        return;
      }
      if (event.code !== 'KeyI' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"]'))
      ) {
        return;
      }
      toggleTechInspector();
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, []);
}

function Row({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'good' | 'warn' }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <dt className="text-stone-400">{label}</dt>
      <dd
        className={`text-right tabular-nums ${
          tone === 'good' ? 'text-emerald-300' : tone === 'warn' ? 'text-amber-300' : 'text-stone-100'
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function LivePanel() {
  const { t, locale } = useI18n();
  const telemetry = useSyncExternalStore(subscribeTelemetry, getTelemetrySnapshot, getTelemetrySnapshot);
  const overlayOpen = usePortfolioStore((s) => s.activeBox !== null);
  const now = useTick();
  const fresh = telemetry.active3D && now - telemetry.updatedAt < STALE_MS;
  const resting = !fresh && overlayOpen;
  const number = new Intl.NumberFormat(locale);
  const drawCalls = resting ? 0 : telemetry.drawCalls;
  const budgetUsed = Math.min(1, drawCalls / DRAW_CALL_BUDGET);

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-stone-400">{t.inspector.subtitle3d}</p>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-sm border px-1.5 py-px text-[10px] ${
            fresh ? 'border-emerald-400/50 text-emerald-300' : 'border-stone-600 text-stone-400'
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 ${fresh ? 'bg-emerald-400 motion-safe:animate-pulse' : 'bg-stone-500'}`}
          />
          {fresh ? t.inspector.live : resting ? t.inspector.resting : '…'}
        </span>
      </div>

      {!fresh && !resting ? (
        <p className="py-3 text-stone-400">{t.inspector.loading}</p>
      ) : (
        <>
          <div className="mt-2">
            <div className="flex items-baseline justify-between">
              <span className="text-stone-400">{t.inspector.drawCalls}</span>
              <span className="tabular-nums">
                <span className="text-lg text-stone-50">{drawCalls}</span>
                <span className="text-stone-500"> / {DRAW_CALL_BUDGET}</span>
              </span>
            </div>
            <div
              className="mt-1 h-1.5 bg-stone-800"
              role="meter"
              aria-label={t.inspector.drawCalls}
              aria-valuemin={0}
              aria-valuemax={DRAW_CALL_BUDGET}
              aria-valuenow={drawCalls}
            >
              <div
                className={`h-full transition-[width] duration-300 ${budgetUsed < 0.85 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                style={{ width: `${budgetUsed * 100}%` }}
              />
            </div>
            {resting && <p className="mt-1.5 text-[10px] leading-snug text-stone-500">{t.inspector.restingHint}</p>}
          </div>
          <dl className="mt-2 divide-y divide-stone-800/80">
            <Row label={t.inspector.triangles} value={resting ? '0' : number.format(telemetry.triangles)} />
            <Row label={t.inspector.gpuMemory} value={`${telemetry.geometries} / ${telemetry.textures}`} />
            <Row label={t.inspector.fps} value={resting ? '0' : String(telemetry.fps)} />
          </dl>
        </>
      )}

      <dl className="mt-3 border-t border-stone-700 pt-2">
        {t.inspector.facts3d.map(([label, value]) => (
          <Row key={label} label={label} value={value} />
        ))}
      </dl>
    </>
  );
}

function ClassicPanel() {
  const { t } = useI18n();
  useTick();
  const three = measureResources(THREE_RESOURCE);
  const audio = measureResources(AUDIO_RESOURCE);
  const sizeLabel = (d: Downloaded) => (d.requests === 0 ? '0 KB' : `${formatKb(d.bytes)} · ${t.inspector.sinceVisit}`);

  return (
    <>
      <p className="text-stone-400">{t.inspector.subtitleClassic}</p>
      <dl className="mt-2 divide-y divide-stone-800/80">
        <Row label={t.inspector.threeLoaded} value={sizeLabel(three)} tone={three.requests === 0 ? 'good' : 'warn'} />
        <Row label={t.inspector.audioLoaded} value={sizeLabel(audio)} tone={audio.requests === 0 ? 'good' : 'warn'} />
        <Row label={t.inspector.bilingualData} value={t.inspector.bilingualValue} tone="good" />
      </dl>
      <p className="mt-2 text-[10px] leading-snug text-stone-500">{t.inspector.measuredNote}</p>
    </>
  );
}

/**
 * "Under the hood" panel for Tech Leads: live renderer metrics in the 3D attic, measured
 * zero-download proof in Classic Mode. Mounted in App (entry chunk), so it must stay free of
 * three / @react-three: the numbers arrive through `utils/sceneTelemetry`.
 */
export function TechInspector() {
  const { t } = useI18n();
  const open = usePortfolioStore((s) => s.techInspectorOpen);
  const mode = usePortfolioStore((s) => s.mode);
  const setOpen = usePortfolioStore((s) => s.setTechInspectorOpen);
  useInspectorShortcuts();

  if (!open) return null;

  return (
    <aside
      id={TECH_INSPECTOR_ID}
      aria-label={t.inspector.title}
      className="fixed right-3 z-50 w-[min(20rem,calc(100vw-1.5rem))] border border-stone-700 bg-stone-950/95 p-3 font-mono text-[11px] text-stone-200 shadow-[4px_4px_0_0_rgba(0,0,0,0.6)] backdrop-blur-sm sm:right-5"
      style={{ top: 'calc(var(--hud-height, 3rem) + 0.5rem)' }}
    >
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-stone-800 pb-2">
        <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
          <Code2 aria-hidden="true" className="h-3.5 w-3.5" />
          {t.inspector.title}
        </h2>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={t.inspector.close}
          className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-stone-700 px-1.5 py-0.5 text-[10px] text-stone-400 transition hover:border-stone-500 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-300"
        >
          <X aria-hidden="true" className="h-3 w-3" />
          ESC
        </button>
      </div>

      {mode === 'game' ? <LivePanel /> : <ClassicPanel />}

      <a
        href={profile.links.repo}
        target="_blank"
        rel="noreferrer"
        className="mt-3 inline-flex items-center gap-1.5 text-sky-300 underline decoration-sky-300/40 underline-offset-4 transition hover:text-sky-200 hover:decoration-sky-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
      >
        {t.inspector.repo}
        <ExternalLink aria-hidden="true" className="h-3 w-3" />
      </a>
    </aside>
  );
}
