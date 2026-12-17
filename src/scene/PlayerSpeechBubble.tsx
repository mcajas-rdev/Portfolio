import { useEffect, useState, type RefObject } from 'react';
import { Html } from '@react-three/drei';
import { useI18n } from '@/i18n/useI18n';
import type { UiDictionary } from '@/i18n/translations';
import { usePortfolioStore, type PortfolioState } from '@/store/usePortfolioStore';

type Line =
  | { kind: 'greeting' | 'lightOn' | 'lightOff' | 'musicOn' | 'musicOff' | 'explored' }
  | { kind: 'poke'; index: number };

interface Bubble {
  line: Line;
  open: boolean;
  /** How long the line stays up (ms). */
  duration: number;
}

const GREETING_DURATION = 4200;
const REACTION_DURATION = 3000;
const POKE_DURATION = 3400;
/**
 * Just above the head. A stable array: a fresh one on every bubble re-render would make R3F
 * re-apply the prop and invalidate the demand frameloop under an open box overlay.
 */
const BUBBLE_POSITION: [number, number, number] = [0, 1.55, 0];

/** Resolved at render time, so switching ES / EN mid-bubble re-translates it. */
function lineText(player: UiDictionary['player'], line: Line): string {
  if (line.kind === 'poke') return player.pokes[line.index % player.pokes.length];
  return player[line.kind];
}

const isBusy = (s: PortfolioState) => s.introPhase !== 'ready' || s.activeBox !== null || s.openingBox !== null;

/** The line a store change deserves, if any (only discrete events, never per frame). */
function pickLine(state: PortfolioState, previous: PortfolioState): Pick<Bubble, 'line' | 'duration'> | null {
  if (state.introPhase === 'ready' && previous.introPhase !== 'ready') {
    return { line: { kind: 'greeting' }, duration: GREETING_DURATION };
  }
  if (isBusy(state) || previous.introPhase !== 'ready') return null;
  // 4/4 tour completed: fires on the close of the last box, so the attic is already in view
  if (state.celebrationTriggered && !previous.celebrationTriggered) {
    return { line: { kind: 'explored' }, duration: GREETING_DURATION };
  }
  if (state.playerPokeCount !== previous.playerPokeCount) {
    return { line: { kind: 'poke', index: state.playerPokeCount - 1 }, duration: POKE_DURATION };
  }
  if (state.lightOn !== previous.lightOn) {
    return { line: { kind: state.lightOn ? 'lightOn' : 'lightOff' }, duration: REACTION_DURATION };
  }
  const audible = state.soundEnabled && state.musicEnabled;
  const wasAudible = previous.soundEnabled && previous.musicEnabled;
  const musicSwitched =
    state.musicEnabled !== previous.musicEnabled || state.radioClickCount !== previous.radioClickCount;
  if (musicSwitched && audible !== wasAudible) {
    return { line: { kind: audible ? 'musicOn' : 'musicOff' }, duration: REACTION_DURATION };
  }
  return null;
}

interface PlayerSpeechBubbleProps {
  labelLayer: RefObject<HTMLDivElement | null>;
}

/**
 * One-line RPG speech bubble above the player: a greeting when the intro ends, a short reaction to
 * the light and music switches, a rotating line on every tap on the character and a thank-you once
 * the 4 boxes have been explored. Closes at once
 * when a box starts opening (or the intro replays).
 *
 * Mounted inside the player's root group, so drei <Html> follows the walk; always mounted on the
 * stable label layer and hidden with CSS (same React 19 caveat as the AtticBox labels). The last
 * line stays in the DOM while it fades out.
 */
export function PlayerSpeechBubble({ labelLayer }: PlayerSpeechBubbleProps) {
  const { t } = useI18n();
  const [bubble, setBubble] = useState<Bubble | null>(null);

  useEffect(
    () =>
      usePortfolioStore.subscribe((state, previous) => {
        const next = pickLine(state, previous);
        if (next) setBubble({ ...next, open: true });
        else if (isBusy(state) && !isBusy(previous)) setBubble((current) => current && { ...current, open: false });
      }),
    [],
  );

  // Each new line (new object) restarts the timer
  useEffect(() => {
    if (!bubble?.open) return;
    const timer = window.setTimeout(() => setBubble((current) => current && { ...current, open: false }), bubble.duration);
    return () => window.clearTimeout(timer);
  }, [bubble]);

  const visible = bubble?.open === true;

  return (
    <Html
      portal={labelLayer as RefObject<HTMLElement>}
      position={BUBBLE_POSITION}
      center
      distanceFactor={11}
      zIndexRange={[20, 11]}
    >
      <div
        aria-live="polite"
        className={`pointer-events-none relative w-max max-w-[220px] -translate-y-1/2 transition-[opacity,transform] duration-200 ${
          visible ? 'visible scale-100 opacity-100' : 'invisible scale-90 opacity-0'
        }`}
      >
        <div className="rounded-md border-2 border-stone-900 bg-amber-50 px-2 py-1 shadow-[3px_3px_0_0_rgba(28,25,23,0.85)]">
          <p className="font-pixel text-[8px] uppercase tracking-wider text-amber-700">{t.player.name}</p>
          <p className="mt-0.5 font-mono text-[10px] leading-snug text-stone-900">
            {bubble ? lineText(t.player, bubble.line) : ' '}
          </p>
        </div>
        {/* Pixel tail pointing down at the character */}
        <span className="absolute -bottom-[7px] left-1/2 block h-2 w-2 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-stone-900 bg-amber-50" />
      </div>
    </Html>
  );
}
