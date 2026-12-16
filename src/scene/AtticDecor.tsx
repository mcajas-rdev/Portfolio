import { useLayoutEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { SMALL_PROPS, SPARE_CRATES, type DecorInstance } from '@/scene/decor/decorLayout';
import { BOX_FACE, mergeAndDispose, placeGeometry, remapBoxFacesUv } from '@/scene/geometry/voxelGeometry';
import { RUG_BORDER_UV, type AtticTextures } from '@/scene/textures/pixelTextures';
import { useDisposable } from '@/scene/utils/useDisposable';

interface AtticDecorProps {
  textures: AtticTextures;
}

/**
 * Ambient dressing: rug, cobwebs, dusty spare crates and every small prop (books, jars, tools,
 * trunk ironwork, canvas). Repeated blocks use InstancedMesh (1 draw call per material).
 * Floor-reaching props are registered in ATTIC_PROP_OBSTACLES; the rest stays outside ATTIC_BOUNDS.
 */
function useInstanceLayout(ref: RefObject<THREE.InstancedMesh | null>, instances: readonly DecorInstance[]) {
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const placement = new THREE.Object3D();
    const color = new THREE.Color();
    instances.forEach((instance, i) => {
      placement.position.set(...instance.position);
      placement.rotation.set(...(instance.rotation ?? [0, 0, 0]));
      placement.scale.set(...instance.size);
      placement.updateMatrix();
      mesh.setMatrixAt(i, placement.matrix);
      mesh.setColorAt(i, color.set(instance.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [ref, instances]);
}

function createDecorGeometry() {
  const rug = new THREE.BoxGeometry(3, 0.03, 2.1);
  remapBoxFacesUv(
    rug,
    [BOX_FACE.right, BOX_FACE.left, BOX_FACE.bottom, BOX_FACE.front, BOX_FACE.back],
    RUG_BORDER_UV,
  );
  placeGeometry(rug, [0, 0.015, 0.35]);

  // Cobwebs hanging in the corners between the back pillars and the timber rail (mirrored pair)
  const leftWeb = placeGeometry(new THREE.PlaneGeometry(0.9, 0.9), [-5.15, 2.74, -4.24]);
  const rightWeb = new THREE.PlaneGeometry(0.9, 0.9).scale(-1, 1, 1);
  placeGeometry(rightWeb, [5.15, 2.74, -4.24]);
  const cobwebs = mergeAndDispose([leftWeb, rightWeb]);

  return {
    rug,
    cobwebs,
    dispose: () => {
      rug.dispose();
      cobwebs.dispose();
    },
  };
}

export function AtticDecor({ textures }: AtticDecorProps) {
  const geometry = useDisposable(createDecorGeometry);
  const cratesRef = useRef<THREE.InstancedMesh>(null);
  const propsRef = useRef<THREE.InstancedMesh>(null);

  useInstanceLayout(cratesRef, SPARE_CRATES);
  useInstanceLayout(propsRef, SMALL_PROPS);

  return (
    <group>
      <mesh geometry={geometry.rug} receiveShadow>
        <meshStandardMaterial map={textures.rug} roughness={0.95} />
      </mesh>

      <mesh geometry={geometry.cobwebs}>
        <meshStandardMaterial
          map={textures.cobweb}
          alphaTest={0.5}
          side={THREE.DoubleSide}
          roughness={1}
        />
      </mesh>

      <instancedMesh ref={cratesRef} args={[undefined, undefined, SPARE_CRATES.length]} castShadow receiveShadow>
        <boxGeometry />
        <meshStandardMaterial map={textures.crate} roughness={0.9} />
      </instancedMesh>

      {/* Tiny props: no shadow casting (their shadows would be a few texels and cost an extra pass) */}
      <instancedMesh ref={propsRef} args={[undefined, undefined, SMALL_PROPS.length]} receiveShadow>
        <boxGeometry />
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </group>
  );
}
