import { useLayoutEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { RUG_BORDER_UV, type AtticTextures } from '@/scene/textures/pixelTextures';
import { SHELF_TOP_Y } from '@/scene/geometry/atticShell';
import {
  BOX_FACE,
  mergeAndDispose,
  placeGeometry,
  remapBoxFacesUv,
  type Vec3Tuple,
} from '@/scene/geometry/voxelGeometry';
import { useDisposable } from '@/scene/utils/useDisposable';

interface AtticDecorProps {
  textures: AtticTextures;
}

interface DecorInstance {
  position: Vec3Tuple;
  size: Vec3Tuple;
  rotation?: Vec3Tuple;
  color?: THREE.ColorRepresentation;
}

/**
 * Ambient dressing, always outside ATTIC_BOUNDS (x ∈ ±5.2, z ∈ ±3.6) so it never interferes
 * with the player's AABB collisions. Repeated blocks use InstancedMesh (1 draw call per kind).
 */
const SPARE_CRATES: DecorInstance[] = [
  { position: [-5.35, 0.31, -3.9], size: [0.62, 0.62, 0.62], rotation: [0, 0.15, 0] },
  { position: [-5.38, 0.86, -3.95], size: [0.48, 0.48, 0.48], rotation: [0, -0.25, 0] },
  { position: [-4.55, 0.25, -4.02], size: [0.5, 0.5, 0.5], rotation: [0, 0.1, 0] },
  { position: [5.25, 0.3, -3.92], size: [0.6, 0.6, 0.6], rotation: [0, -0.12, 0] },
  { position: [4.55, 0.22, -4.02], size: [0.44, 0.44, 0.44], rotation: [0, 0.2, 0] },
  { position: [-5.5, 0.25, 2.9], size: [0.5, 0.5, 0.5], rotation: [0, 0.3, 0] },
  { position: [5.52, 0.23, 0.6], size: [0.46, 0.46, 0.46], rotation: [0, -0.2, 0] },
];

const BOOK_COLORS = ['#b91c1c', '#1d4ed8', '#15803d', '#a16207', '#7e22ce', '#0f766e', '#c2410c', '#334155'];

function shelfBooks(): DecorInstance[] {
  const books: DecorInstance[] = [];
  const standing: Array<[width: number, height: number]> = [
    [0.1, 0.38],
    [0.12, 0.32],
    [0.08, 0.42],
    [0.11, 0.34],
    [0.1, 0.36],
    [0.09, 0.3],
  ];
  let x = -4.3;
  standing.forEach(([w, h], i) => {
    books.push({
      position: [x + w / 2, SHELF_TOP_Y + h / 2, -4.2],
      size: [w, h, 0.26],
      color: BOOK_COLORS[i % BOOK_COLORS.length],
    });
    x += w + 0.012;
  });
  // One leaning book and a small horizontal pile
  books.push({
    position: [x + 0.12, SHELF_TOP_Y + 0.16, -4.2],
    size: [0.09, 0.36, 0.26],
    rotation: [0, 0, -0.38],
    color: BOOK_COLORS[6],
  });
  books.push({ position: [-2.85, SHELF_TOP_Y + 0.035, -4.2], size: [0.36, 0.07, 0.26], color: BOOK_COLORS[7] });
  books.push({
    position: [-2.83, SHELF_TOP_Y + 0.105, -4.2],
    size: [0.32, 0.07, 0.24],
    rotation: [0, 0.12, 0],
    color: BOOK_COLORS[4],
  });
  // Pile resting on top of the back-right spare crate
  books.push({ position: [4.55, 0.475, -4.02], size: [0.34, 0.07, 0.24], rotation: [0, 0.3, 0], color: BOOK_COLORS[1] });
  books.push({ position: [4.56, 0.545, -4.02], size: [0.3, 0.07, 0.22], rotation: [0, 0.05, 0], color: BOOK_COLORS[3] });
  return books;
}

const BOOKS = shelfBooks();

function useInstanceLayout(
  ref: RefObject<THREE.InstancedMesh | null>,
  instances: readonly DecorInstance[],
) {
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
      if (instance.color !== undefined) mesh.setColorAt(i, color.set(instance.color));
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
  placeGeometry(rug, [0, 0.015, 0.75]);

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
  const booksRef = useRef<THREE.InstancedMesh>(null);

  useInstanceLayout(cratesRef, SPARE_CRATES);
  useInstanceLayout(booksRef, BOOKS);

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
        <meshStandardMaterial map={textures.crate} roughness={0.85} />
      </instancedMesh>

      <instancedMesh ref={booksRef} args={[undefined, undefined, BOOKS.length]} castShadow receiveShadow>
        <boxGeometry />
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </group>
  );
}
