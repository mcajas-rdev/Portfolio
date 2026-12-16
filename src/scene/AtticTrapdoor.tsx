import { mergeVoxelBoxes, type VoxelBox } from '@/scene/geometry/voxelGeometry';
import { TRAPDOOR_LAYOUT } from '@/scene/physics/aabb';
import type { AtticTextures } from '@/scene/textures/pixelTextures';
import { useDisposable } from '@/scene/utils/useDisposable';

interface AtticTrapdoorProps {
  textures: AtticTextures;
}

const { opening, hinge } = TRAPDOOR_LAYOUT;
const LEAF_WIDTH = opening.halfW * 2;
const LEAF_DEPTH = opening.maxZ - opening.minZ;
const LEAF_THICKNESS = 0.08;
const IRON = '#4f545b';

/**
 * Hatch leaf in hinge space: closed it spans x ∈ [-LEAF_WIDTH, 0] over the opening.
 * Top face: iron strap hinges and a pull handle. Underside (visible while open): Z-braced battens.
 */
function createHatchGeometry() {
  const halfDepth = LEAF_DEPTH / 2;
  const boxes: VoxelBox[] = [
    { size: [LEAF_WIDTH, LEAF_THICKNESS, LEAF_DEPTH], position: [-LEAF_WIDTH / 2, 0, 0], tint: '#c2a88c' },
    // Underside battens + diagonal brace
    { size: [LEAF_WIDTH - 0.16, 0.06, 0.14], position: [-LEAF_WIDTH / 2, -0.07, -halfDepth + 0.25], tint: '#9c8269' },
    { size: [LEAF_WIDTH - 0.16, 0.06, 0.14], position: [-LEAF_WIDTH / 2, -0.07, halfDepth - 0.25], tint: '#9c8269' },
    {
      size: [0.12, 0.05, Math.hypot(LEAF_WIDTH - 0.3, LEAF_DEPTH - 0.6)],
      position: [-LEAF_WIDTH / 2, -0.065, 0],
      rotation: [0, Math.atan2(LEAF_WIDTH - 0.3, LEAF_DEPTH - 0.6), 0],
      tint: '#8c735c',
    },
    // Hinge knuckles on the axis and strap hinges across the top face
    { size: [0.1, 0.1, 0.2], position: [0, 0, -halfDepth + 0.3], tint: IRON },
    { size: [0.1, 0.1, 0.2], position: [0, 0, halfDepth - 0.3], tint: IRON },
    { size: [0.75, 0.02, 0.09], position: [-0.375, LEAF_THICKNESS / 2 + 0.01, -halfDepth + 0.3], tint: IRON },
    { size: [0.75, 0.02, 0.09], position: [-0.375, LEAF_THICKNESS / 2 + 0.01, halfDepth - 0.3], tint: IRON },
    // Pull handle near the free edge
    { size: [0.05, 0.05, 0.22], position: [-LEAF_WIDTH + 0.14, LEAF_THICKNESS / 2 + 0.06, 0], tint: IRON },
    { size: [0.04, 0.05, 0.04], position: [-LEAF_WIDTH + 0.14, LEAF_THICKNESS / 2 + 0.025, -0.09], tint: IRON },
    { size: [0.04, 0.05, 0.04], position: [-LEAF_WIDTH + 0.14, LEAF_THICKNESS / 2 + 0.025, 0.09], tint: IRON },
  ];
  return mergeVoxelBoxes(boxes, 1);
}

/**
 * Wooden hatch of the attic stairwell (the stairwell itself is baked into the shell timber).
 * The leaf has its own pivot on the hinge axis, resting open on the floor for now; Feature #4B
 * animates `rotation.z` from TRAPDOOR_LAYOUT.hatchOpenAngle to hatchClosedAngle.
 */
export function AtticTrapdoor({ textures }: AtticTrapdoorProps) {
  const leaf = useDisposable(createHatchGeometry);

  return (
    <group position={[hinge.x, hinge.y, hinge.z]} rotation={[0, 0, TRAPDOOR_LAYOUT.hatchOpenAngle]}>
      {/* Geometry owned (and disposed) by useDisposable; the declarative material is disposed by R3F */}
      <mesh geometry={leaf} castShadow receiveShadow>
        <meshStandardMaterial map={textures.beam} vertexColors roughness={0.9} />
      </mesh>
    </group>
  );
}
