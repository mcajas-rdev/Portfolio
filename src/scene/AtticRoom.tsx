import type { RefObject } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { playSfx } from '@/audio/sfx';
import { AtticBox } from '@/scene/AtticBox';
import { AtticBulb } from '@/scene/AtticBulb';
import { AtticDecor } from '@/scene/AtticDecor';
import { AtticLighting } from '@/scene/AtticLighting';
import { AtticRadio } from '@/scene/AtticRadio';
import { AtticTrapdoor } from '@/scene/AtticTrapdoor';
import { AtticWindow } from '@/scene/AtticWindow';
import { AtticCelebration } from '@/scene/AtticCelebration';
import { WalkMarker } from '@/scene/WalkMarker';
import { createAtticShell } from '@/scene/geometry/atticShell';
import { createCrateKit } from '@/scene/geometry/crateKit';
import { ATTIC_BOX_LAYOUT, resolveWalkTarget } from '@/scene/physics/aabb';
import { useAtticTextures } from '@/scene/textures/useAtticTextures';
import { useLightLevel } from '@/scene/useLightLevel';
import { useDisposable } from '@/scene/utils/useDisposable';
import { usePortfolioStore } from '@/store/usePortfolioStore';

/**
 * Voxel attic diorama (Captain Toad style cutaway): thick floor slab on a plinth, planked walls,
 * timber framing, window, hanging bulb, decor and the 4 interactive life boxes.
 *
 * Owns every procedural GPU resource of the room (textures, merged shell geometry and the shared
 * crate kit) and disposes them on unmount; children only borrow them through props.
 */
interface AtticRoomProps {
  /** DOM layer hosting the in-world labels (passed to drei <Html portal>). */
  labelLayer: RefObject<HTMLDivElement | null>;
}

/** A drag longer than this (px) is not a tap: no walk. */
const TAP_MAX_TRAVEL = 10;

/**
 * Tap / click on the floor → walk there. Every interactive prop above the floor (boxes, bulb, radio,
 * trapdoor, player) stops propagation, so only bare floor reaches this handler.
 */
function handleFloorTap(event: ThreeEvent<MouseEvent>) {
  const store = usePortfolioStore.getState();
  if (store.introPhase !== 'ready' || store.activeBox || store.openingBox) return;
  if (event.delta > TAP_MAX_TRAVEL || event.point.y < -0.05) return;
  const target = resolveWalkTarget(event.point.x, event.point.z);
  if (!target) return;
  event.stopPropagation();
  playSfx('blip');
  store.requestWalkToPoint(target);
}

export function AtticRoom({ labelLayer }: AtticRoomProps) {
  const textures = useAtticTextures();
  const shell = useDisposable(createAtticShell);
  const crateKit = useDisposable(() => createCrateKit(textures));
  const lightLevel = useLightLevel();
  const lightOn = usePortfolioStore((s) => s.lightOn);
  const frozen = usePortfolioStore((s) => s.activeBox !== null);

  return (
    <group>
      <AtticLighting lightLevel={lightLevel} />
      <AtticBulb textures={textures} lightLevel={lightLevel} labelLayer={labelLayer} />

      {/* Static shell: 3 merged draw calls (timber also bakes the dressing and the stairwell) */}
      <mesh geometry={shell.floor} receiveShadow onClick={handleFloorTap}>
        <meshStandardMaterial map={textures.floor} roughness={0.92} />
      </mesh>
      <mesh geometry={shell.walls} receiveShadow>
        <meshStandardMaterial map={textures.wall} roughness={0.95} />
      </mesh>
      <mesh geometry={shell.timber} castShadow receiveShadow>
        <meshStandardMaterial map={textures.beam} vertexColors roughness={0.9} />
      </mesh>

      <AtticTrapdoor textures={textures} labelLayer={labelLayer} />
      <WalkMarker />
      <AtticCelebration />
      <AtticWindow textures={textures} lightLevel={lightLevel} />
      <AtticDecor textures={textures} />
      {/* Interactive boombox on the workbench: the background music, play / pause */}
      <AtticRadio labelLayer={labelLayer} />

      {/*
        Dust motes, day and night (1 draw call): warm amber in the bulb light, a fainter silver-blue
        in the moonlight. Frozen under an open box overlay (the demand frameloop then rests: 0 draws).
      */}
      <Sparkles
        count={36}
        scale={[10, 4, 7]}
        position={[0, 2.2, 0]}
        size={lightOn ? 2.2 : 1.9}
        speed={frozen ? 0 : lightOn ? 0.25 : 0.16}
        color={lightOn ? '#fde68a' : '#bfd4ff'}
        opacity={lightOn ? 0.45 : 0.32}
      />

      {/* The 4 interactive life boxes */}
      {ATTIC_BOX_LAYOUT.map((box) => (
        <AtticBox
          key={box.id}
          id={box.id}
          position={[box.x, 0, box.z]}
          accentColor={box.color}
          kit={crateKit}
          textures={textures}
          labelLayer={labelLayer}
        />
      ))}
    </group>
  );
}
