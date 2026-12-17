import type { RefObject } from 'react';
import { Sparkles } from '@react-three/drei';
import { AtticBox } from '@/scene/AtticBox';
import { AtticBulb } from '@/scene/AtticBulb';
import { AtticDecor } from '@/scene/AtticDecor';
import { AtticLighting } from '@/scene/AtticLighting';
import { AtticRadio } from '@/scene/AtticRadio';
import { AtticTrapdoor } from '@/scene/AtticTrapdoor';
import { AtticWindow } from '@/scene/AtticWindow';
import { createAtticShell } from '@/scene/geometry/atticShell';
import { createCrateKit } from '@/scene/geometry/crateKit';
import { ATTIC_BOX_LAYOUT } from '@/scene/physics/aabb';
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

export function AtticRoom({ labelLayer }: AtticRoomProps) {
  const textures = useAtticTextures();
  const shell = useDisposable(createAtticShell);
  const crateKit = useDisposable(() => createCrateKit(textures));
  const lightLevel = useLightLevel();
  const lightOn = usePortfolioStore((s) => s.lightOn);

  return (
    <group>
      <AtticLighting lightLevel={lightLevel} />
      <AtticBulb textures={textures} lightLevel={lightLevel} labelLayer={labelLayer} />

      {/* Static shell: 3 merged draw calls (timber also bakes the dressing and the stairwell) */}
      <mesh geometry={shell.floor} receiveShadow>
        <meshStandardMaterial map={textures.floor} roughness={0.92} />
      </mesh>
      <mesh geometry={shell.walls} receiveShadow>
        <meshStandardMaterial map={textures.wall} roughness={0.95} />
      </mesh>
      <mesh geometry={shell.timber} castShadow receiveShadow>
        <meshStandardMaterial map={textures.beam} vertexColors roughness={0.9} />
      </mesh>

      <AtticTrapdoor textures={textures} />
      <AtticWindow textures={textures} lightLevel={lightLevel} />
      <AtticDecor textures={textures} />
      {/* Interactive boombox on the workbench: the background music, play / pause */}
      <AtticRadio labelLayer={labelLayer} />

      {/* Cozy dust motes floating in the bulb light */}
      {lightOn && (
        <Sparkles
          count={36}
          scale={[10, 4, 7]}
          position={[0, 2.2, 0]}
          size={2.2}
          speed={0.25}
          color="#fde68a"
          opacity={0.45}
        />
      )}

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
