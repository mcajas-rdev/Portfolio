import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { playSfx } from '@/audio/sfx';
import { useI18n } from '@/i18n/useI18n';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import type { BoxId } from '@/types/portfolio';

interface AtticBoxProps {
  id: BoxId;
  position: [number, number, number];
  accentColor: string;
}

/**
 * Interactive 3D voxel-style wooden crate with animated hinged lid.
 * Will be upgraded with Blockbench/MagicaVoxel pixel-textured .glb models.
 */
export function AtticBox({ id, position, accentColor }: AtticBoxProps) {
  const lidPivotRef = useRef<THREE.Group>(null);
  const crateRef = useRef<THREE.Group>(null);
  const { t } = useI18n();

  const activeBox = usePortfolioStore((s) => s.activeBox);
  const hoveredBox = usePortfolioStore((s) => s.hoveredBox);
  const nearbyBox = usePortfolioStore((s) => s.nearbyBox);
  const lightOn = usePortfolioStore((s) => s.lightOn);

  const isOpen = activeBox === id;
  const isHighlighted = hoveredBox === id || nearbyBox === id;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (lidPivotRef.current) {
      const targetAngle = isOpen ? -Math.PI * 0.65 : isHighlighted ? -0.14 : 0;
      lidPivotRef.current.rotation.x = THREE.MathUtils.lerp(
        lidPivotRef.current.rotation.x,
        targetAngle,
        dt * 9,
      );
    }
    if (crateRef.current) {
      const targetScale = isHighlighted && !isOpen ? 1.04 : 1;
      const next = THREE.MathUtils.lerp(crateRef.current.scale.y, targetScale, dt * 10);
      crateRef.current.scale.set(next, next, next);
    }
  });

  const handleSelect = () => {
    const state = usePortfolioStore.getState();
    if (!state.lightOn) return;
    playSfx('blip');
    state.requestWalkToBox(id);
  };

  return (
    <group
      ref={crateRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        handleSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        usePortfolioStore.getState().setHoveredBox(id);
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        const state = usePortfolioStore.getState();
        if (state.hoveredBox === id) state.setHoveredBox(null);
      }}
    >
      {/* Crate body */}
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.25, 1.1, 1.25]} />
        <meshStandardMaterial
          color="#8b5a2b"
          roughness={0.85}
          emissive={isHighlighted ? accentColor : '#000000'}
          emissiveIntensity={isHighlighted ? 0.18 : 0}
        />
      </mesh>

      {/* Voxel corner wooden frame accent */}
      <mesh position={[0, 0.55, 0.635]} castShadow>
        <boxGeometry args={[0.92, 0.42, 0.04]} />
        <meshStandardMaterial color={accentColor} roughness={0.6} />
      </mesh>

      {/* Hinged voxel lid */}
      <group ref={lidPivotRef} position={[0, 1.1, -0.625]}>
        <mesh position={[0, 0.08, 0.625]} castShadow receiveShadow>
          <boxGeometry args={[1.32, 0.16, 1.32]} />
          <meshStandardMaterial color="#a46a33" roughness={0.8} />
        </mesh>
      </group>

      {/* Floating retro label when attic light is on */}
      {lightOn && !activeBox && (
        <Html position={[0, 1.75, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={handleSelect}
            className={`whitespace-nowrap rounded border px-2 py-0.5 font-pixel text-[10px] tracking-wide transition-transform ${
              isHighlighted
                ? 'scale-105 border-amber-300 bg-stone-950/95 text-amber-300 shadow-lg'
                : 'border-stone-700/80 bg-stone-950/80 text-stone-200'
            }`}
          >
            {t.hud.boxes[id]}
            {nearbyBox === id ? ` · ${t.boxes.interactPrompt}` : ''}
          </button>
        </Html>
      )}
    </group>
  );
}
