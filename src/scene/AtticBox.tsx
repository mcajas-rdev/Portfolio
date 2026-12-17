import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { playSfx } from '@/audio/sfx';
import { useI18n } from '@/i18n/useI18n';
import { LID_PIVOT, type CrateKit } from '@/scene/geometry/crateKit';
import type { AtticTextures } from '@/scene/textures/pixelTextures';
import { stepSpring, type SpringState } from '@/scene/utils/spring';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import type { BoxId } from '@/types/portfolio';

interface AtticBoxProps {
  id: BoxId;
  position: [number, number, number];
  accentColor: string;
  kit: CrateKit;
  textures: AtticTextures;
  labelLayer: RefObject<HTMLDivElement | null>;
}

const LID_SPRING = { stiffness: 210, damping: 13 };
const SCALE_SPRING = { stiffness: 260, damping: 14 };
const LID_OPEN_ANGLE = -1.95;
const LID_PEEK_ANGLE = -0.2;
/** While highlighted, the lid periodically hops as if something inside wanted out. */
const HOP_INTERVAL = 1.6;
const HOP_IMPULSE = -2.4;
const LID_SLAM_RESTITUTION = 0.3;
const HIGHLIGHT_SCALE = 1.05;
const GLOW_LAMBDA = 8;
/** The hologram beam trails the lid slightly, so it reads as projected out of the open crate. */
const BEAM_LAMBDA = 5;
const BEAM_OPACITY = 0.8;
/** Hobbies only: the sticker's star rises out of the open crate, floats and spins. */
const STAR_LAMBDA = 4;
const STAR_REST_Y = 1.0;
const STAR_RISE = 1.15;
const STAR_SPIN_SPEED = 1.6;
const STAR_BOB = 0.06;
/** Education / Experience: paper sheets slide up out of the crate and sway gently. */
const PAPERS_LAMBDA = 5;
const PAPERS_HIDDEN_Y = 0.42;
const PAPERS_RISE = 0.62;
const PAPERS_SWAY = 0.045;

/**
 * Shared "emerging prop" step (Hobbies star, paper sheets): eases a 0 → 1 level while the crate
 * opens. Once the overlay is up the prop snaps to its final pose and the caller freezes it, so the
 * demand frameloop (and the blurred backdrop above it) can rest: 0 WebGL draws while reading.
 */
function stepEmerging(level: { current: number }, isOpen: boolean, overlayUp: boolean, lambda: number, dt: number) {
  const target = isOpen ? 1 : 0;
  level.current = overlayUp ? target : THREE.MathUtils.damp(level.current, target, lambda, dt);
  const rising = Math.abs(level.current - target) >= 0.002;
  if (!rising) level.current = target;
  return rising;
}

/**
 * Interactive voxel crate: textured wooden body, darker timber edges with iron hinges,
 * a spring-hinged lid that peeks/bounces on hover or proximity, a themed front emblem
 * and a soft additive glow from inside. While open, Education/Experience push paper sheets out,
 * Projects projects a hologram beam and Hobbies releases a floating pixel star.
 */
export function AtticBox({ id, position, accentColor, kit, textures, labelLayer }: AtticBoxProps) {
  const { t } = useI18n();
  const invalidate = useThree((state) => state.invalidate);

  const crateRef = useRef<THREE.Group>(null);
  const lidPivotRef = useRef<THREE.Group>(null);
  const bodyMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
  const emblemMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const glowMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const ledMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const starRef = useRef<THREE.Mesh>(null);

  const lid = useRef<SpringState>({ value: 0, velocity: 0 });
  const scale = useRef<SpringState>({ value: 1, velocity: 0 });
  const glowLevel = useRef(0);
  const beamLevel = useRef(0);
  const starLevel = useRef(0);
  const starBob = useRef(0);
  const papersRef = useRef<THREE.Mesh>(null);
  const papersLevel = useRef(0);
  const hopTimer = useRef(0);

  const activeBox = usePortfolioStore((s) => s.activeBox);
  const hoveredBox = usePortfolioStore((s) => s.hoveredBox);
  const nearbyBox = usePortfolioStore((s) => s.nearbyBox);
  const openingBox = usePortfolioStore((s) => s.openingBox);
  const introReady = usePortfolioStore((s) => s.introPhase === 'ready');
  const visited = usePortfolioStore((s) => s.visitedBoxes.includes(id));
  const isHighlighted = hoveredBox === id || nearbyBox === id;
  const labelVisible = introReady && !activeBox && !openingBox;

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((state, delta) => {
    const store = usePortfolioStore.getState();
    // The lid already opens during the short opening choreography, before the overlay shows
    const isOpen = store.activeBox === id || store.openingBox === id;
    // Playable in moonlight too: only the intro (before the first cord pull) blocks interaction
    const highlighted =
      !isOpen &&
      store.introPhase === 'ready' &&
      (store.hoveredBox === id || store.nearbyBox === id);
    const dt = Math.min(delta, 0.1);

    // Lid: spring toward open / peek / closed, with periodic hops while highlighted
    if (highlighted) {
      hopTimer.current += dt;
      if (hopTimer.current > HOP_INTERVAL) {
        hopTimer.current = 0;
        lid.current.velocity += HOP_IMPULSE;
      }
    } else {
      hopTimer.current = 0;
    }
    const lidTarget = isOpen ? LID_OPEN_ANGLE : highlighted ? LID_PEEK_ANGLE : 0;
    let lidMoving = stepSpring(lid.current, lidTarget, LID_SPRING, dt);
    if (lid.current.value > 0) {
      // The lid cannot sink into the crate: it slams shut and bounces back a little
      lid.current.value = 0;
      lid.current.velocity = -Math.abs(lid.current.velocity) * LID_SLAM_RESTITUTION;
      lidMoving = Math.abs(lid.current.velocity) > 1e-3;
    }
    if (lidPivotRef.current) lidPivotRef.current.rotation.x = lid.current.value;

    const scaleMoving = stepSpring(scale.current, highlighted ? HIGHLIGHT_SCALE : 1, SCALE_SPRING, dt);
    crateRef.current?.scale.setScalar(scale.current.value);

    // Inner glow + emissive accents
    const glowTarget = isOpen ? 1 : highlighted ? 0.75 : 0;
    glowLevel.current = THREE.MathUtils.damp(glowLevel.current, glowTarget, GLOW_LAMBDA, dt);
    const glowMoving = Math.abs(glowLevel.current - glowTarget) > 0.002;
    if (!glowMoving) glowLevel.current = glowTarget;

    if (bodyMaterialRef.current) bodyMaterialRef.current.emissiveIntensity = 0.16 * glowLevel.current;
    if (emblemMaterialRef.current) emblemMaterialRef.current.emissiveIntensity = 0.5 * glowLevel.current;
    if (glowMaterialRef.current) glowMaterialRef.current.opacity = glowLevel.current;
    if (glowRef.current) glowRef.current.visible = glowLevel.current > 0.01;

    // Projects only: a hologram beam rises out of the crate while it opens / stays open
    let beamMoving = false;
    const beam = beamRef.current;
    if (beam) {
      const beamTarget = isOpen ? 1 : 0;
      beamLevel.current = THREE.MathUtils.damp(beamLevel.current, beamTarget, BEAM_LAMBDA, dt);
      beamMoving = Math.abs(beamLevel.current - beamTarget) > 0.002;
      if (!beamMoving) beamLevel.current = beamTarget;
      beam.visible = beamLevel.current > 0.01;
      beam.scale.y = Math.max(beamLevel.current, 0.001);
      kit.beamMaterial.opacity = BEAM_OPACITY * beamLevel.current;
    }

    // Emerging props (see stepEmerging): animated while the crate opens/closes, frozen under the overlay
    const overlayUp = store.activeBox === id;
    const animated = !overlayUp;
    const time = state.clock.elapsedTime;

    // Hobbies only: a pixel star rises, floats and spins
    let starMoving = false;
    const star = starRef.current;
    if (star) {
      const rising = stepEmerging(starLevel, isOpen, overlayUp, STAR_LAMBDA, dt);
      const level = starLevel.current;
      star.visible = level > 0.01;
      if (star.visible) {
        if (animated) {
          starBob.current = Math.sin(time * 2.1) * STAR_BOB;
          star.rotation.y = time * STAR_SPIN_SPEED;
        }
        star.position.y = STAR_REST_Y + STAR_RISE * level + starBob.current * level;
        star.scale.setScalar(Math.max(level, 0.001));
        starMoving = animated || rising;
      }
    }

    // Education / Experience: fanned paper sheets slide up out of the crate
    let papersMoving = false;
    const papers = papersRef.current;
    if (papers) {
      const rising = stepEmerging(papersLevel, isOpen, overlayUp, PAPERS_LAMBDA, dt);
      const level = papersLevel.current;
      papers.visible = level > 0.01;
      if (papers.visible) {
        if (animated) papers.rotation.z = Math.sin(time * 1.8) * PAPERS_SWAY * level;
        papers.position.y = PAPERS_HIDDEN_Y + PAPERS_RISE * level;
        papersMoving = animated || rising;
      }
    }

    if (ledMaterialRef.current) {
      const blinkOn = Math.floor(state.clock.elapsedTime * 2.2) % 2 === 0;
      ledMaterialRef.current.emissiveIntensity = blinkOn ? 3 : 0.35;
    }

    // Keep animating under frameloop="demand" (box open) until every spring settles
    if (lidMoving || scaleMoving || glowMoving || beamMoving || starMoving || papersMoving) invalidate();
  });

  const handleSelect = () => {
    const store = usePortfolioStore.getState();
    if (store.introPhase !== 'ready' || store.activeBox || store.openingBox) return;
    playSfx('blip');
    store.requestWalkToBox(id);
  };

  return (
    <group
      ref={crateRef}
      position={position}
      onClick={(event) => {
        event.stopPropagation();
        handleSelect();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = 'pointer';
        usePortfolioStore.getState().setHoveredBox(id);
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        const store = usePortfolioStore.getState();
        if (store.hoveredBox === id) store.setHoveredBox(null);
      }}
    >
      <mesh geometry={kit.body} castShadow receiveShadow>
        <meshStandardMaterial
          ref={bodyMaterialRef}
          map={textures.crate}
          roughness={0.85}
          emissive={accentColor}
          emissiveIntensity={0}
        />
      </mesh>

      <mesh geometry={kit.frame} material={kit.frameMaterial} castShadow receiveShadow />

      <mesh geometry={kit.emblemPlate}>
        <meshStandardMaterial
          ref={emblemMaterialRef}
          map={textures.emblems[id]}
          emissive="#ffffff"
          emissiveMap={textures.emblems[id]}
          emissiveIntensity={0}
          roughness={0.6}
        />
      </mesh>

      <mesh ref={glowRef} geometry={kit.glow} visible={false}>
        <meshBasicMaterial
          ref={glowMaterialRef}
          map={textures.glow}
          color={accentColor}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </mesh>

      {id === 'projects' && (
        <>
          <mesh geometry={kit.led}>
            <meshStandardMaterial ref={ledMaterialRef} color="#064e3b" emissive="#34d399" emissiveIntensity={3} />
          </mesh>
          {/* Shared kit geometry/material: disposed with the kit, never by this mesh */}
          <mesh
            ref={beamRef}
            geometry={kit.beam}
            material={kit.beamMaterial}
            position={[0, 1.08, 0]}
            visible={false}
            renderOrder={1}
            raycast={() => undefined}
          />
        </>
      )}

      {(id === 'education' || id === 'experience') && (
        // Shared kit geometry/material (disposed with the kit); 1 draw call, only while visible
        <mesh
          ref={papersRef}
          geometry={kit.papers}
          material={kit.papersMaterial}
          position={[0, PAPERS_HIDDEN_Y, 0]}
          visible={false}
          raycast={() => undefined}
        />
      )}

      {id === 'hobbies' && (
        // Shared kit geometry/material (disposed with the kit); 1 draw call, only while visible
        <mesh
          ref={starRef}
          geometry={kit.floatingStar}
          material={kit.starMaterial}
          position={[0, STAR_REST_Y, 0]}
          visible={false}
          raycast={() => undefined}
        />
      )}

      {/* Hinged voxel lid */}
      <group ref={lidPivotRef} position={LID_PIVOT}>
        <mesh geometry={kit.lid} material={kit.lidMaterial} castShadow receiveShadow />
        {id === 'hobbies' && (
          <mesh geometry={kit.sticker}>
            <meshStandardMaterial map={textures.star} alphaTest={0.5} roughness={0.7} />
          </mesh>
        )}
      </group>

      {/*
        Floating retro label, visible with the bulb on or off once inside the attic.
        - `portal`: a stable target. Without it drei re-runs its mount effect when R3F connects its
          events (target: canvas parent → events.connected), re-creating the React root on the same
          element; React 19 defers the old root's unmount, which then wipes the new label
          (the intermittent missing "1. Estudios" / "removeChild" error).
        - Always mounted and hidden with CSS instead of mounting 4 roots at once when the intro ends;
          `invisible` also drops the hidden button from the tab order and the accessibility tree.
      */}
      <Html
        portal={labelLayer as RefObject<HTMLElement>}
        position={[0, 1.85, 0]}
        center
        distanceFactor={11}
        zIndexRange={[10, 0]}
      >
        <button
          type="button"
          onClick={handleSelect}
          tabIndex={labelVisible ? 0 : -1}
          aria-hidden={!labelVisible}
          className={`whitespace-nowrap rounded border px-2 py-0.5 font-pixel text-[10px] tracking-wide transition-[opacity,transform] duration-300 ${
            labelVisible ? 'pointer-events-auto visible opacity-100' : 'pointer-events-none invisible opacity-0'
          } ${
            isHighlighted
              ? 'scale-105 border-amber-300 bg-stone-950/95 text-amber-300 shadow-lg'
              : 'border-stone-700/80 bg-stone-950/80 text-stone-200'
          }`}
        >
          {/* Discreet progress stamp once this crate has been opened */}
          {visited && (
            <span className="mr-1 text-emerald-400" aria-label={t.boxes.visited}>
              ✓
            </span>
          )}
          {t.hud.boxes[id]}
          {nearbyBox === id ? ` · ${t.boxes.interactPrompt}` : ''}
        </button>
      </Html>
    </group>
  );
}
