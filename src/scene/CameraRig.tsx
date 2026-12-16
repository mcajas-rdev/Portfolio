import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CAMERA_HOME_OFFSET,
  CAMERA_HOME_TARGET,
  computeCameraFraming,
  type CameraFraming,
} from '@/scene/cameraFraming';
import {
  blendTransition,
  INTRO_TIMING,
  sampleEntering,
  samplePulling,
  type IntroClock,
} from '@/scene/intro/introTimeline';
import { getBoxLayout } from '@/scene/physics/aabb';
import { usePortfolioStore } from '@/store/usePortfolioStore';

interface CameraRigProps {
  playerPosRef: React.RefObject<THREE.Vector3>;
  introClock: React.RefObject<IntroClock>;
}

/** Fog range of the scene at the base framing; scaled with the dolly so far crates stay crisp. */
const FOG_NEAR = 13;
const FOG_FAR = 24;

/** 3rd-person idle pose for the current framing, gently following the player. */
function computeHomePose(framing: CameraFraming, player: THREE.Vector3, pos: THREE.Vector3, look: THREE.Vector3) {
  const { dolly, follow } = framing;
  look.set(
    CAMERA_HOME_TARGET[0] + player.x * follow,
    CAMERA_HOME_TARGET[1],
    CAMERA_HOME_TARGET[2] + (player.z - CAMERA_HOME_TARGET[2]) * 0.2,
  );
  pos.set(
    look.x + CAMERA_HOME_OFFSET[0] * dolly,
    look.y + CAMERA_HOME_OFFSET[1] * dolly,
    look.z + CAMERA_HOME_OFFSET[2] * dolly,
  );
}

/**
 * Captain Toad / Super Mario 3D World 3/4 diorama camera:
 * frames the whole box row for the current aspect ratio, gently tracks the player and smoothly
 * zooms toward the box being opened.
 * During the intro it is scripted instead: first-person climb, cord close-up, then an eased glide
 * that lands exactly on the 3rd-person home pose, so `ready` continues without a jump.
 */
export function CameraRig({ playerPosRef, introClock }: CameraRigProps) {
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);
  const aspect = useThree((state) => state.size.width / state.size.height);

  const framing = useRef<CameraFraming>(computeCameraFraming(aspect));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredLookAt = useRef(new THREE.Vector3(...CAMERA_HOME_TARGET));
  const currentLookAt = useRef(new THREE.Vector3(...CAMERA_HOME_TARGET));
  const transitionFrom = useRef({ pos: new THREE.Vector3(), look: new THREE.Vector3() });
  const transitionTo = useRef({ pos: new THREE.Vector3(), look: new THREE.Vector3() });

  // Discrete resize event: recompute the framing once, never inside the frame loop
  useEffect(() => {
    const next = computeCameraFraming(aspect);
    framing.current = next;
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = next.fov;
      camera.updateProjectionMatrix();
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = FOG_NEAR * next.dolly;
      scene.fog.far = FOG_FAR * next.dolly;
    }
  }, [aspect, camera, scene]);

  useFrame((_, delta) => {
    const intro = introClock.current;
    if (intro.phase !== 'ready') {
      const pos = desiredPos.current;
      const look = currentLookAt.current;
      if (intro.phase === 'dark' || intro.phase === 'entering') {
        sampleEntering(intro.phase === 'dark' ? 0 : intro.time, pos, look);
      } else if (intro.phase === 'pulling') {
        samplePulling(intro.time, pos, look);
      } else {
        // Glide from the end of the cord close-up to the exact 3rd-person framing
        const from = transitionFrom.current;
        const to = transitionTo.current;
        samplePulling(INTRO_TIMING.pulling, from.pos, from.look);
        computeHomePose(framing.current, playerPosRef.current, to.pos, to.look);
        blendTransition(intro.time, from, to, pos, look);
      }
      camera.position.copy(pos);
      camera.lookAt(look);
      return;
    }

    const dt = Math.min(delta, 0.05);
    const { activeBox, openingBox } = usePortfolioStore.getState();
    // Start the cinematic zoom as soon as the opening choreography begins
    const focusBox = activeBox ?? openingBox;
    const box = focusBox ? getBoxLayout(focusBox) : null;

    if (box) {
      desiredPos.current.set(box.x, 2.9, box.z + 3.4);
      desiredLookAt.current.set(box.x, 0.9, box.z);
    } else {
      computeHomePose(framing.current, playerPosRef.current, desiredPos.current, desiredLookAt.current);
    }

    camera.position.lerp(desiredPos.current, dt * 4.5);
    currentLookAt.current.lerp(desiredLookAt.current, dt * 5.5);
    camera.lookAt(currentLookAt.current);
  });

  return null;
}
