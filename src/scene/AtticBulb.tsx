import { useEffect, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { playSfx } from '@/audio/sfx';
import { useI18n } from '@/i18n/useI18n';
import { mergeVoxelBoxes } from '@/scene/geometry/voxelGeometry';
import type { AtticTextures } from '@/scene/textures/pixelTextures';
import { stepSpring, type SpringState } from '@/scene/utils/spring';
import { useDisposable } from '@/scene/utils/useDisposable';
import { usePortfolioStore } from '@/store/usePortfolioStore';

interface AtticBulbProps {
  textures: AtticTextures;
  lightLevel: RefObject<number>;
}

const RIG_POSITION: [number, number, number] = [0, 5.2, 0];
const BULB_Y = -1.66;
const CORD_ANCHOR: [number, number, number] = [0.12, -1.5, 0];
const CONE_RADIUS = 2.3;
const CONE_HEIGHT = 3.3;
const SPOT_INTENSITY = 30;
const FILL_INTENSITY = 7;
const CONE_OPACITY = 0.45;

const PULL_SPRING = { stiffness: 240, damping: 11 };
const SWING_SPRING = { stiffness: 6, damping: 0.9 };

function createBulbGeometry() {
  const fixture = mergeVoxelBoxes(
    [
      { size: [0.045, 1.3, 0.045], position: [0, -0.65, 0] },
      { size: [0.25, 0.05, 0.25], position: [0, -1.29, 0] },
      { size: [0.2, 0.2, 0.2], position: [0, -1.41, 0] },
    ],
    1,
  );
  const glass = mergeVoxelBoxes(
    [
      { size: [0.22, 0.24, 0.22], position: [0, BULB_Y, 0] },
      { size: [0.12, 0.08, 0.12], position: [0, BULB_Y - 0.16, 0] },
    ],
    1,
  );
  // Square voxel pull-ring hanging at the end of the cord
  const ring = mergeVoxelBoxes(
    [
      { size: [0.16, 0.035, 0.04], position: [0, -0.86, 0] },
      { size: [0.16, 0.035, 0.04], position: [0, -1.0, 0] },
      { size: [0.035, 0.175, 0.04], position: [-0.0625, -0.93, 0] },
      { size: [0.035, 0.175, 0.04], position: [0.0625, -0.93, 0] },
    ],
    1,
  );
  return {
    fixture,
    glass,
    ring,
    dispose: () => {
      fixture.dispose();
      glass.dispose();
      ring.dispose();
    },
  };
}

/**
 * Hanging attic bulb: cable, voxel socket, emissive bulb, the single shadow-casting light,
 * a lightweight additive "volumetric" cone and a clickable pull cord that toggles the light.
 * The HUD light button remains the keyboard-accessible equivalent of the cord.
 */
export function AtticBulb({ textures, lightLevel }: AtticBulbProps) {
  const { t } = useI18n();
  const geometry = useDisposable(createBulbGeometry);
  const invalidate = useThree((state) => state.invalidate);
  const [hovered, setHovered] = useState(false);

  const rigRef = useRef<THREE.Group>(null);
  const cordRef = useRef<THREE.Group>(null);
  const spotRef = useRef<THREE.SpotLight>(null);
  const fillRef = useRef<THREE.PointLight>(null);
  const glassMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
  const coneRef = useRef<THREE.Mesh>(null);
  const coneMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const pull = useRef<SpringState>({ value: 0, velocity: 0 });
  const swing = useRef<SpringState>({ value: 0, velocity: 0 });

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((state, delta) => {
    const level = lightLevel.current;
    const pulling = stepSpring(pull.current, 0, PULL_SPRING, delta);
    const swinging = stepSpring(swing.current, 0, SWING_SPRING, delta);

    if (rigRef.current) {
      // Gentle pendulum sway + extra swing after a tug on the cord
      rigRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.3) * 0.04 + swing.current.value;
    }
    if (cordRef.current) cordRef.current.position.y = CORD_ANCHOR[1] + pull.current.value;
    if (spotRef.current) spotRef.current.intensity = SPOT_INTENSITY * level;
    if (fillRef.current) fillRef.current.intensity = FILL_INTENSITY * level;
    if (glassMaterialRef.current) glassMaterialRef.current.emissiveIntensity = 0.05 + 2.4 * level;
    if (coneMaterialRef.current) coneMaterialRef.current.opacity = CONE_OPACITY * level;
    if (coneRef.current) coneRef.current.visible = level > 0.01;

    if (pulling || swinging) invalidate();
  });

  const handlePull = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    const store = usePortfolioStore.getState();
    if (store.introPhase !== 'ready') return;
    store.toggleLight();
    playSfx('lightSwitch');
    pull.current.velocity = -2.8;
    swing.current.velocity += 0.35;
    invalidate();
  };

  return (
    <group ref={rigRef} position={RIG_POSITION}>
      <mesh geometry={geometry.fixture}>
        <meshStandardMaterial color="#292524" roughness={0.7} metalness={0.2} />
      </mesh>

      <mesh geometry={geometry.glass}>
        <meshStandardMaterial
          ref={glassMaterialRef}
          color="#fef3c7"
          emissive="#fbbf24"
          emissiveIntensity={0.05}
          roughness={0.3}
        />
      </mesh>

      <spotLight
        ref={spotRef}
        position={[0, BULB_Y, 0]}
        angle={1.2}
        penumbra={0.6}
        distance={18}
        decay={1.6}
        intensity={0}
        color="#ffe4b5"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <pointLight
        ref={fillRef}
        position={[0, BULB_Y + 0.2, 0]}
        distance={14}
        decay={1.6}
        intensity={0}
        color="#ffd9a0"
      />

      {/* Lightweight volumetric cone: additive, front faces only (1 draw call), no post-processing */}
      <mesh ref={coneRef} position={[0, BULB_Y - CONE_HEIGHT / 2, 0]} visible={false}>
        <coneGeometry args={[CONE_RADIUS, CONE_HEIGHT, 8, 1, true]} />
        <meshBasicMaterial
          ref={coneMaterialRef}
          map={textures.lightCone}
          color="#ffe3a3"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </mesh>

      {/* Clickable pull cord */}
      <group
        ref={cordRef}
        position={CORD_ANCHOR}
        onClick={handlePull}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, -0.42, 0]}>
          <boxGeometry args={[0.022, 0.84, 0.022]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.9} />
        </mesh>
        <mesh geometry={geometry.ring}>
          <meshStandardMaterial
            color="#c9a227"
            roughness={0.45}
            metalness={0.2}
            emissive="#fbbf24"
            emissiveIntensity={hovered ? 0.7 : 0}
          />
        </mesh>
        {/* Invisible, generous hit area so the thin cord is easy to grab with mouse or touch */}
        <mesh position={[0, -0.55, 0]} visible={false}>
          <boxGeometry args={[0.36, 1.2, 0.36]} />
        </mesh>

        {hovered && (
          <Html position={[0, -1.22, 0]} center zIndexRange={[20, 0]} pointerEvents="none">
            <span className="whitespace-nowrap rounded border border-amber-300 bg-stone-950/90 px-2 py-0.5 font-pixel text-[10px] text-amber-200 shadow-lg">
              {t.scene.pullCord}
            </span>
          </Html>
        )}
      </group>
    </group>
  );
}
