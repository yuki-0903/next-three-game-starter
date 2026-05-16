import * as THREE from "three";
import { ThreeInputController } from "@/game/systems/ThreeInputController";
import { playButtonSfx, unlockSfx } from "@/game/systems/Sfx";
import { startBgm } from "@/game/systems/Bgm";

export interface ThreeGameOptions {
  onConnectionChange?: (connected: boolean) => void;
}

export interface ThreeGameHandle {
  dispose: () => void;
}

const PLAYER_SPEED = 4.2;
const ARENA_SIZE = 10;

export function createThreeGame(container: HTMLElement, options: ThreeGameOptions = {}): ThreeGameHandle {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0xf0f0f3, 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf0f0f3);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
  camera.position.set(0, 7.2, 9.4);
  camera.lookAt(0, 0, 0);

  const ambient = new THREE.AmbientLight(0xffffff, 1.4);
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(4, 8, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(ambient, key);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(ARENA_SIZE, 0.24, ARENA_SIZE),
    new THREE.MeshStandardMaterial({
      color: 0xf0f0f3,
      roughness: 0.82,
      metalness: 0
    })
  );
  floor.position.y = -0.12;
  floor.receiveShadow = true;
  scene.add(floor);

  const player = createPlayerMesh();
  player.position.set(0, 0.55, 0);
  scene.add(player);

  const marker = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.035, 12, 64),
    new THREE.MeshBasicMaterial({ color: 0xfb7575 })
  );
  marker.rotation.x = Math.PI / 2;
  marker.position.y = 0.035;
  scene.add(marker);

  const input = new ThreeInputController(container);
  const clock = new THREE.Clock();
  let disposed = false;
  let animationFrame = 0;

  options.onConnectionChange?.(false);

  const handleFirstGesture = () => {
    unlockSfx();
    playButtonSfx();
    startBgm();
    window.removeEventListener("pointerdown", handleFirstGesture);
    window.removeEventListener("keydown", handleFirstGesture);
  };

  window.addEventListener("pointerdown", handleFirstGesture, { once: true });
  window.addEventListener("keydown", handleFirstGesture, { once: true });
  window.addEventListener("resize", resize);
  resize();

  function animate() {
    if (disposed) {
      return;
    }

    const delta = Math.min(clock.getDelta(), 0.05);
    input.update();
    updatePlayer(player, input.state.direction, delta);
    marker.position.x = player.position.x;
    marker.position.z = player.position.z;

    renderer.render(scene, camera);
    animationFrame = window.requestAnimationFrame(animate);
  }

  animate();

  return {
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", handleFirstGesture);
      window.removeEventListener("keydown", handleFirstGesture);
      input.dispose();
      disposeObject(scene);
      renderer.dispose();
      renderer.domElement.remove();
    }
  };

  function resize() {
    const rect = container.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
}

function createPlayerMesh() {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.76,
    metalness: 0
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 32), material);
  body.scale.set(0.9, 1.18, 0.78);
  body.castShadow = true;
  body.receiveShadow = true;

  const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x1c2230, roughness: 0.55 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), eyeMaterial);
  const rightEye = leftEye.clone();
  leftEye.position.set(-0.16, 0.2, 0.43);
  rightEye.position.set(0.16, 0.2, 0.43);

  group.add(body, leftEye, rightEye);
  return group;
}

function updatePlayer(player: THREE.Group, direction: { x: number; y: number }, delta: number) {
  player.position.x += direction.x * PLAYER_SPEED * delta;
  player.position.z += direction.y * PLAYER_SPEED * delta;
  player.position.x = THREE.MathUtils.clamp(player.position.x, -ARENA_SIZE / 2 + 0.7, ARENA_SIZE / 2 - 0.7);
  player.position.z = THREE.MathUtils.clamp(player.position.z, -ARENA_SIZE / 2 + 0.7, ARENA_SIZE / 2 - 0.7);

  if (Math.hypot(direction.x, direction.y) > 0.01) {
    player.rotation.y = Math.atan2(direction.x, direction.y);
  }
}

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) {
      return;
    }

    child.geometry.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => material.dispose());
  });
}
