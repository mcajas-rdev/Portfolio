import { useEffect, useRef, useState, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getBgmBarPhase } from '@/audio/bgm';
import { switchMusic } from '@/audio/musicControls';
import { useI18n } from '@/i18n/useI18n';
import { RADIO_SPOT } from '@/scene/decor/decorLayout';
import {
  createRadioKit,
  RADIO_LED_POSITION,
  RADIO_NOTE_COUNT,
  RADIO_NOTES_ORIGIN,
  RADIO_WINDOW,
} from '@/scene/geometry/radioKit';
import { stepSpring, type SpringState } from '@/scene/utils/spring';
import { useDisposable } from '@/scene/utils/useDisposable';
import { usePortfolioStore, type PortfolioState } from '@/store/usePortfolioStore';

/** The music the radio stands for is audible (same conditions as useBackgroundMusic, minus tab focus). */
const isRadioPlaying = (s: PortfolioState) =>
  s.soundEnabled && s.musicEnabled && s.mode === 'game' && (s.introPhase === 'transition' || s.introPhase === 'ready');
const isRadioInteractive = (s: PortfolioState) => s.introPhase === 'ready' && !s.activeBox && !s.openingBox;

const PLAY_LAMBDA = 4;
const REEL_SPEED = 5.5;
/** Squash/stretch on each downbeat of the 3/4 waltz (one pulse per bar at 108 BPM ≈ 1.67 s). */
const PULSE_AMOUNT = 0.018;
const PULSE_DECAY = 7;
/** Mechanical hop when pressed: impulse on a stiff spring that bounces off the bench. */
const HOP_SPRING = { stiffness: 340, damping: 15 };
const HOP_IMPULSE = 1.5;
const HOP_RESTITUTION = 0.3;
const LED_ON = 2.4;
const LED_OFF = 0.12;
/** Floating notes: rise height, sway, cycle length per note (s) and sprite size. */
const NOTE_RISE = 0.6;
const NOTE_SWAY = 0.07;
const NOTE_CYCLE = 2.4;
const NOTE_SIZE = 0.11;

const reelDummy = new THREE.Object3D();
/** Stable array: re-renders (hover, play state) must not re-apply it and invalidate the frameloop. */
const TOOLTIP_POSITION: [number, number, number] = [0, 0.62, 0];

interface AtticRadioProps {
  labelLayer: RefObject<HTMLDivElement | null>;
}

/**
 * Interactive 80s voxel boombox on the workbench: it *is* the background music. Click it (or the
 * HUD music button) to play / pause the waltz; reels spin, the LED glows, pixel notes float up and
 * the chassis pulses on every bar while it plays. 4 draw calls + up to 3 note sprites.
 * Frozen under an open box overlay (no invalidate), like every other emerging prop.
 */
export function AtticRadio({ labelLayer }: AtticRadioProps) {
  const { t } = useI18n();
  const kit = useDisposable(createRadioKit);
  const [hovered, setHovered] = useState(false);
  const playing = usePortfolioStore(isRadioPlaying);
  const interactive = usePortfolioStore(isRadioInteractive);

  const hopRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const reelsRef = useRef<THREE.InstancedMesh>(null);
  const noteRefs = useRef<(THREE.Sprite | null)[]>([]);
  const playLevel = useRef(0);
  const reelAngle = useRef(0);
  const hop = useRef<SpringState>({ value: 0, velocity: 0 });
  const seenClicks = useRef(usePortfolioStore.getState().radioClickCount);

  useEffect(
    () => () => {
      document.body.style.cursor = 'auto';
    },
    [],
  );

  useFrame((state, delta) => {
    const store = usePortfolioStore.getState();
    // Under the overlay the demand frameloop rests: keep the last pose, request nothing
    if (store.activeBox) return;
    const dt = Math.min(delta, 0.1);

    const target = isRadioPlaying(store) ? 1 : 0;
    playLevel.current = THREE.MathUtils.damp(playLevel.current, target, PLAY_LAMBDA, dt);
    if (Math.abs(playLevel.current - target) < 0.002) playLevel.current = target;
    const level = playLevel.current;

    // Press → hop (discrete store counter read here, never via React state in the loop)
    if (store.radioClickCount !== seenClicks.current) {
      seenClicks.current = store.radioClickCount;
      hop.current.velocity += HOP_IMPULSE;
    }
    stepSpring(hop.current, 0, HOP_SPRING, dt);
    if (hop.current.value < 0) {
      hop.current.value = 0;
      hop.current.velocity = -hop.current.velocity * HOP_RESTITUTION;
    }
    if (hopRef.current) hopRef.current.position.y = hop.current.value;

    // Bar pulse on the downbeat actually heard (audio clock), fading with the music
    const phase = getBgmBarPhase();
    const pulse = phase === null ? 0 : Math.exp(-phase * PULSE_DECAY) * PULSE_AMOUNT * level;
    if (bodyRef.current) bodyRef.current.scale.set(1 - pulse * 0.5, 1 + pulse, 1 - pulse * 0.5);

    // Reels spin with the tape
    const reels = reelsRef.current;
    if (reels && level > 0) {
      reelAngle.current -= REEL_SPEED * level * dt;
      for (let i = 0; i < 2; i++) {
        reelDummy.position.set((i === 0 ? -1 : 1) * RADIO_WINDOW.reelX, RADIO_WINDOW.y, RADIO_WINDOW.z);
        reelDummy.rotation.set(0, 0, reelAngle.current + i * 0.6);
        reelDummy.updateMatrix();
        reels.setMatrixAt(i, reelDummy.matrix);
      }
      reels.instanceMatrix.needsUpdate = true;
    }

    kit.ledMaterial.emissiveIntensity = LED_OFF + (LED_ON - LED_OFF) * level;

    // Pixel notes drift up from the handle while the music plays
    const time = state.clock.elapsedTime;
    for (let i = 0; i < RADIO_NOTE_COUNT; i++) {
      const note = noteRefs.current[i];
      if (!note) continue;
      note.visible = level > 0.01;
      if (!note.visible) continue;
      const p = (time / NOTE_CYCLE + i / RADIO_NOTE_COUNT) % 1;
      note.position.set(
        Math.sin(p * Math.PI * 2 + i * 2.1) * NOTE_SWAY + (i - 1) * 0.08,
        RADIO_NOTES_ORIGIN.y + p * NOTE_RISE,
        RADIO_NOTES_ORIGIN.z,
      );
      kit.noteMaterials[i].opacity = Math.sin(Math.PI * p) * level;
    }
  });

  const handleClick = () => {
    if (!isRadioInteractive(usePortfolioStore.getState())) return;
    switchMusic('radio');
  };

  const tooltipVisible = hovered && interactive;

  return (
    <group position={RADIO_SPOT.position} rotation={[0, RADIO_SPOT.yaw, 0]}>
      <group
        ref={hopRef}
        onClick={(event) => {
          event.stopPropagation();
          handleClick();
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(true);
          if (isRadioInteractive(usePortfolioStore.getState())) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <group ref={bodyRef}>
          <mesh geometry={kit.body} material={kit.bodyMaterial} castShadow receiveShadow />
          <instancedMesh
            ref={reelsRef}
            args={[kit.reel, kit.reelMaterial, 2]}
            raycast={() => undefined}
            onUpdate={(self) => {
              // Initial pose (the loop only rewrites the matrices while the reels turn)
              for (let i = 0; i < 2; i++) {
                reelDummy.position.set((i === 0 ? -1 : 1) * RADIO_WINDOW.reelX, RADIO_WINDOW.y, RADIO_WINDOW.z);
                reelDummy.rotation.set(0, 0, i * 0.6);
                reelDummy.updateMatrix();
                self.setMatrixAt(i, reelDummy.matrix);
              }
              self.instanceMatrix.needsUpdate = true;
            }}
          />
          <mesh geometry={kit.led} material={kit.ledMaterial} position={RADIO_LED_POSITION} raycast={() => undefined} />
        </group>
      </group>

      {kit.noteMaterials.map((material, i) => (
        <sprite
          key={material.uuid}
          ref={(node) => {
            noteRefs.current[i] = node;
          }}
          material={material}
          scale={NOTE_SIZE}
          visible={false}
          raycast={() => undefined}
        />
      ))}

      {/* Hover tooltip on the stable label layer (same React 19 caveat as AtticBox labels) */}
      <Html
        portal={labelLayer as RefObject<HTMLElement>}
        position={TOOLTIP_POSITION}
        center
        distanceFactor={11}
        zIndexRange={[10, 0]}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none whitespace-nowrap rounded border border-amber-300 bg-stone-950/95 px-2 py-1 text-center shadow-lg transition-opacity duration-200 ${
            tooltipVisible ? 'visible opacity-100' : 'invisible opacity-0'
          }`}
        >
          <p className={`font-pixel text-[10px] ${playing ? 'text-emerald-300' : 'text-amber-300'}`}>
            {playing ? t.radio.stateOn : t.radio.stateOff}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-stone-300">{playing ? t.radio.hintPause : t.radio.hintPlay}</p>
        </div>
      </Html>
    </group>
  );
}
