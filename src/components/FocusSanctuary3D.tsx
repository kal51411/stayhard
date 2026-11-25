import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatTimerSeconds } from '../utils/recoveryEngine';
import { natureAudio, type NatureSoundPreset } from '../utils/natureAudio';

interface FocusSanctuary3DProps {
  isOpen: boolean;
  currentStreak: number;
  initialMinutes?: number;
  modeTitle?: string;
  onCompleteSession?: () => void;
  onClose: () => void;
}

type CameraPreset = 'hero' | 'close' | 'top';
type BreathMode = '4-7-8' | 'box' | 'sigh';

const BREATH_CYCLES: Record<
  BreathMode,
  Array<{
    label: string;
    cue: 'inhale' | 'hold' | 'exhale';
    seconds: number;
    targetScale: number;
    petalOpen: number;
  }>
> = {
  '4-7-8': [
    { label: 'Inhale gently', cue: 'inhale', seconds: 4, targetScale: 1.32, petalOpen: 1.0 },
    { label: 'Hold stillness', cue: 'hold', seconds: 7, targetScale: 1.32, petalOpen: 1.0 },
    { label: 'Exhale slowly', cue: 'exhale', seconds: 8, targetScale: 0.88, petalOpen: 0.25 },
  ],
  box: [
    { label: 'Inhale', cue: 'inhale', seconds: 4, targetScale: 1.28, petalOpen: 1.0 },
    { label: 'Hold', cue: 'hold', seconds: 4, targetScale: 1.28, petalOpen: 1.0 },
    { label: 'Exhale', cue: 'exhale', seconds: 4, targetScale: 0.88, petalOpen: 0.25 },
    { label: 'Hold empty', cue: 'hold', seconds: 4, targetScale: 0.88, petalOpen: 0.25 },
  ],
  sigh: [
    { label: 'Deep inhale', cue: 'inhale', seconds: 3, targetScale: 1.2, petalOpen: 0.72 },
    { label: 'Top-off inhale', cue: 'inhale', seconds: 2, targetScale: 1.36, petalOpen: 1.0 },
    { label: 'Long exhale', cue: 'exhale', seconds: 6, targetScale: 0.86, petalOpen: 0.22 },
  ],
};

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [4.8, 2.75, 6.2], target: [0, 1.05, 0] },
  close: { pos: [2.45, 1.85, 3.1], target: [0, 1.25, 0] },
  top: { pos: [0.25, 6.4, 2.5], target: [0, 1.0, 0] },
};

const SOUND_PRESETS: Array<{ id: NatureSoundPreset; label: string }> = [
  { id: 'rain', label: 'Rain' },
  { id: 'forest', label: 'Forest' },
  { id: 'bowls', label: 'Bowls' },
  { id: 'mute', label: 'Mute' },
];

// Pre-allocated scratch math helpers outside the render loop (zero per-frame GC)
const _scratchVec3 = new THREE.Vector3();
const _scratchScale = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchMat4 = new THREE.Matrix4();
const _scratchEuler = new THREE.Euler();

function createProceduralRoughnessMap(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8a9290';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const shade = 100 + ((i * 29) % 75);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(2, 10, 12, 0.72)');
    grad.addColorStop(0.55, 'rgba(2, 10, 12, 0.25)');
    grad.addColorStop(1, 'rgba(2, 10, 12, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function FocusSanctuary3D({
  isOpen,
  currentStreak,
  initialMinutes = 5,
  modeTitle = '3D Nature Sanctuary',
  onCompleteSession,
  onClose,
}: FocusSanctuary3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const totalSeconds = Math.max(60, Math.round(initialMinutes * 60));

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [breathMode, setBreathMode] = useState<BreathMode>('4-7-8');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [soundPreset, setSoundPreset] = useState<NatureSoundPreset>('mute');
  const [isRunning, setIsRunning] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseElapsed, setPhaseElapsed] = useState(0);
  const [completedDone, setCompletedDone] = useState(false);

  // Sync initial duration cleanly whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setSecondsLeft(totalSeconds);
      setPhaseIdx(0);
      setPhaseElapsed(0);
      setIsRunning(true);
      setCompletedDone(false);
    } else {
      natureAudio.stopAmbient();
      setSoundPreset('mute');
    }
  }, [isOpen, totalSeconds]);

  // Cleanup soundscape strictly on unmount
  useEffect(() => {
    return () => {
      natureAudio.stopAmbient();
    };
  }, []);

  // Refs synced into the 3D render loop without recreating the WebGL context
  const targetBreathScaleRef = useRef(1.0);
  const targetPetalOpenRef = useRef(0.65);
  const isRunningRef = useRef(true);
  const presetTargetRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    lookAt: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.hero.pos),
    lookAt: new THREE.Vector3(...CAMERA_PRESETS.hero.target),
  });

  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  useEffect(() => {
    if (!isOpen) return;
    const phases = BREATH_CYCLES[breathMode];
    const currentPhase = phases[phaseIdx % phases.length];
    targetBreathScaleRef.current = isRunning ? currentPhase.targetScale : 1.0;
    targetPetalOpenRef.current = isRunning ? currentPhase.petalOpen : 0.65;
  }, [isOpen, breathMode, phaseIdx, isRunning]);

  // Play soothing breath cue & subtle haptic pulse when breathing phase changes
  useEffect(() => {
    if (!isOpen || !isRunning) return;
    const phases = BREATH_CYCLES[breathMode];
    const currentPhase = phases[phaseIdx % phases.length];
    natureAudio.playBreathCue(currentPhase.cue);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(currentPhase.cue === 'inhale' ? 28 : 18);
    }
  }, [isOpen, isRunning, breathMode, phaseIdx]);

  // 1-second timer & breathing phase ticker
  useEffect(() => {
    if (!isOpen || !isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          natureAudio.playWorkoutCue('finish');
          return 0;
        }
        return prev - 1;
      });
      setPhaseElapsed((prev) => {
        const phases = BREATH_CYCLES[breathMode];
        const currentPhase = phases[phaseIdx % phases.length];
        if (prev + 1 >= currentPhase.seconds) {
          setPhaseIdx((p) => (p + 1) % phases.length);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, isRunning, breathMode, phaseIdx]);

  // Mount Three.js Nature Sanctuary scene once when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const bgHex = 0x0a131a;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.042);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Moonlit forest sky & warm dawn bounce lighting
    const hemiLight = new THREE.HemisphereLight(0x8be9d4, 0x10221c, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.1);
    keyLight.position.set(5.5, 8.5, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x5eead4, 1.35);
    rimLight.position.set(-5, 4.5, -5);
    scene.add(rimLight);

    const stoneRoughMap = createProceduralRoughnessMap();
    stoneRoughMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const contactShadowMap = createContactShadowTexture();

    // Calm alpine reflective lake
    const lakeGeo = new THREE.CircleGeometry(24, 64);
    const lakeMat = new THREE.MeshStandardMaterial({
      color: 0x0b222c,
      roughness: 0.14,
      metalness: 0.65,
      roughnessMap: stoneRoughMap,
    });
    const lake = new THREE.Mesh(lakeGeo, lakeMat);
    lake.rotation.x = -Math.PI / 2;
    lake.receiveShadow = true;
    scene.add(lake);

    // Three expanding water ripple rings synced to breathing cadence
    const rippleGeo = new THREE.RingGeometry(1.42, 1.48, 48);
    const rippleMats: THREE.MeshBasicMaterial[] = [];
    const ripples: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0x6ee7b7,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(rippleGeo, rMat);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.y = 0.012 + i * 0.002;
      rippleMats.push(rMat);
      ripples.push(rMesh);
      scene.add(rMesh);
    }

    // Contact shadow on island platform
    const shadowDiscGeo = new THREE.CircleGeometry(1.75, 32);
    const shadowDiscMat = new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const shadowDisc = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.255;
    scene.add(shadowDisc);

    // Center Nature Sanctuary Lotus Monument (anchored cleanly at y=0)
    const monument = new THREE.Group();
    scene.add(monument);

    // Mossy stone lake island base (LatheGeometry)
    const islandPoints = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(1.52, 0),
      new THREE.Vector2(1.42, 0.14),
      new THREE.Vector2(1.18, 0.24),
      new THREE.Vector2(0.01, 0.24),
    ];
    const islandGeo = new THREE.LatheGeometry(islandPoints, 28);
    const islandMat = new THREE.MeshStandardMaterial({
      color: 0x1b302b,
      roughness: 0.86,
      metalness: 0.08,
      roughnessMap: stoneRoughMap,
    });
    const island = new THREE.Mesh(islandGeo, islandMat);
    island.castShadow = true;
    island.receiveShadow = true;
    monument.add(island);

    // Smooth lotus stone pedestal collar
    const pedestalGeo = new THREE.CylinderGeometry(0.56, 0.72, 0.26, 16);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x26383a,
      roughness: 0.5,
      metalness: 0.35,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = 0.36;
    pedestal.castShadow = true;
    monument.add(pedestal);

    // Articulated 8-petal blooming lotus around y=0.68
    const lotusGroup = new THREE.Group();
    lotusGroup.position.y = 0.68;
    monument.add(lotusGroup);

    const petalGeo = new THREE.SphereGeometry(0.32, 16, 14);
    petalGeo.scale(0.52, 1.38, 0.22);
    petalGeo.translate(0, 0.42, 0);

    const petalMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x065f46,
      emissiveIntensity: 0.32,
      roughness: 0.32,
      metalness: 0.25,
    });

    const petalPivots: THREE.Group[] = [];
    for (let i = 0; i < 8; i++) {
      const yawGroup = new THREE.Group();
      yawGroup.rotation.y = (i / 8) * Math.PI * 2;

      const tiltPivot = new THREE.Group();
      tiltPivot.position.set(0, 0, 0.26);

      const petalMesh = new THREE.Mesh(petalGeo, petalMat);
      petalMesh.castShadow = true;
      tiltPivot.add(petalMesh);
      yawGroup.add(tiltPivot);
      lotusGroup.add(yawGroup);
      petalPivots.push(tiltPivot);
    }

    // Floating luminous Breath Orb inside the lotus
    const orbGeo = new THREE.IcosahedronGeometry(0.36, 3);
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x059669,
      emissiveIntensity: 0.52,
      roughness: 0.16,
      metalness: 0.42,
    });
    const breathOrb = new THREE.Mesh(orbGeo, orbMat);
    breathOrb.position.y = 1.44;
    breathOrb.castShadow = true;
    monument.add(breathOrb);

    // Outer emerald meditation torus ring
    const outerRingGeo = new THREE.TorusGeometry(1.08, 0.036, 16, 64);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x0f766e,
      emissiveIntensity: 0.4,
      roughness: 0.22,
      metalness: 0.84,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.position.y = 1.48;
    monument.add(outerRing);

    // Inner violet dawn gimbal ring
    const innerRingGeo = new THREE.TorusGeometry(0.8, 0.028, 16, 56);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.82,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.position.y = 1.48;
    innerRing.rotation.x = Math.PI / 3;
    monument.add(innerRing);

    // Streak river pebbles circling island base
    const pebbleCount = Math.min(14, Math.max(4, currentStreak || 4));
    const pebbleGeo = new THREE.DodecahedronGeometry(0.11, 1);
    pebbleGeo.scale(1.15, 0.65, 1.0);
    const pebbleMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x064e3b,
      emissiveIntensity: 0.42,
      roughness: 0.35,
      metalness: 0.55,
    });
    for (let i = 0; i < pebbleCount; i++) {
      const a = (i / pebbleCount) * Math.PI * 2;
      const pebble = new THREE.Mesh(pebbleGeo, pebbleMat);
      pebble.position.set(Math.cos(a) * 1.56, 0.06, Math.sin(a) * 1.56);
      pebble.rotation.y = a;
      monument.add(pebble);
    }

    // Perimeter Pine Forest Grove (InstancedMesh trunks + 2-tier cones framing horizon naturally)
    const TREE_COUNT = 34;
    const trunkGeo = new THREE.CylinderGeometry(0.08, 0.14, 1.2, 8);
    trunkGeo.translate(0, 0.6, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x3b2a22,
      roughness: 0.92,
      metalness: 0.02,
    });
    const foliageLowerGeo = new THREE.ConeGeometry(0.85, 2.0, 9);
    foliageLowerGeo.translate(0, 1.85, 0);
    const foliageUpperGeo = new THREE.ConeGeometry(0.62, 1.6, 9);
    foliageUpperGeo.translate(0, 2.85, 0);
    const foliageMat = new THREE.MeshStandardMaterial({
      color: 0x16382b,
      roughness: 0.85,
      metalness: 0.05,
    });

    const trunksMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, TREE_COUNT);
    const lowerMesh = new THREE.InstancedMesh(foliageLowerGeo, foliageMat, TREE_COUNT);
    const upperMesh = new THREE.InstancedMesh(foliageUpperGeo, foliageMat, TREE_COUNT);

    for (let i = 0; i < TREE_COUNT; i++) {
      const angle = (i / TREE_COUNT) * Math.PI * 2 + ((i % 3) - 1) * 0.07;
      const dist = 5.4 + ((i * 29) % 10) * 0.58;
      const scaleH = 0.85 + ((i * 17) % 10) * 0.08;
      _scratchVec3.set(Math.cos(angle) * dist, -0.05, Math.sin(angle) * dist);
      _scratchEuler.set(0, angle, 0);
      _scratchQuat.setFromEuler(_scratchEuler);
      _scratchScale.set(scaleH, scaleH, scaleH);
      _scratchMat4.compose(_scratchVec3, _scratchQuat, _scratchScale);
      trunksMesh.setMatrixAt(i, _scratchMat4);
      lowerMesh.setMatrixAt(i, _scratchMat4);
      upperMesh.setMatrixAt(i, _scratchMat4);
    }
    trunksMesh.instanceMatrix.needsUpdate = true;
    lowerMesh.instanceMatrix.needsUpdate = true;
    upperMesh.instanceMatrix.needsUpdate = true;
    scene.add(trunksMesh, lowerMesh, upperMesh);

    // 60 Golden-emerald Forest Fireflies drifting peacefully (InstancedMesh)
    const FIREFLY_COUNT = 60;
    const fireflyGeo = new THREE.SphereGeometry(0.028, 8, 8);
    const fireflyMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0x34d399,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const fireflies = new THREE.InstancedMesh(fireflyGeo, fireflyMat, FIREFLY_COUNT);
    fireflies.frustumCulled = false;
    const fireflySeeds = Array.from({ length: FIREFLY_COUNT }, (_, idx) => ({
      angle: (idx / FIREFLY_COUNT) * Math.PI * 2 * 4,
      radius: 1.1 + ((idx * 19) % 100) / 22,
      speed: 0.14 + ((idx * 11) % 10) * 0.022,
      phase: (idx * 0.41) % 1,
    }));
    scene.add(fireflies);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.addEventListener('start', () => {
      presetTargetRef.current.active = false;
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let disposed = false;
    let frameId = 0;
    let breathScale = 1.0;
    let petalOpen = 0.65;
    let lastTimeMs = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const nowMs = performance.now();
      const dt = Math.min((nowMs - lastTimeMs) / 1000, 0.1);
      lastTimeMs = nowMs;
      elapsed += dt;

      breathScale = THREE.MathUtils.damp(
        breathScale,
        targetBreathScaleRef.current,
        2.8,
        dt
      );
      petalOpen = THREE.MathUtils.damp(
        petalOpen,
        targetPetalOpenRef.current,
        2.4,
        dt
      );

      // Lotus petals tilt open on inhale and fold gently on exhale
      const tiltAngle = 0.25 + petalOpen * 0.72;
      for (let i = 0; i < petalPivots.length; i++) {
        petalPivots[i].rotation.x = tiltAngle;
      }
      lotusGroup.rotation.y += dt * 0.12;

      breathOrb.scale.setScalar(breathScale);
      breathOrb.position.y = 1.48 + Math.sin(elapsed * 1.1) * 0.045;
      breathOrb.rotation.y += dt * 0.28;

      outerRing.scale.setScalar(0.94 + (breathScale - 1) * 0.82);
      innerRing.scale.setScalar(0.94 + (breathScale - 1) * 0.62);
      outerRing.rotation.y += dt * 0.2;
      outerRing.rotation.x = Math.sin(elapsed * 0.42) * 0.16;
      innerRing.rotation.z -= dt * 0.26;

      // Water ripple rings cycle smoothly across the lake surface
      for (let i = 0; i < ripples.length; i++) {
        const phase = (elapsed * 0.22 + i / ripples.length) % 1;
        const s = 1 + phase * 2.2;
        ripples[i].scale.setScalar(s);
        rippleMats[i].opacity = (1 - phase) * 0.28;
      }

      // Forest fireflies (zero GC)
      for (let i = 0; i < FIREFLY_COUNT; i++) {
        const s = fireflySeeds[i];
        const cycleY = 0.35 + ((elapsed * s.speed + s.phase) % 1) * 2.9;
        const a = s.angle + elapsed * 0.14;
        _scratchVec3.set(Math.cos(a) * s.radius, cycleY, Math.sin(a) * s.radius);
        const fade = Math.sin(((cycleY - 0.35) / 2.9) * Math.PI);
        _scratchScale.setScalar(Math.max(0.1, fade));
        _scratchQuat.identity();
        _scratchMat4.compose(_scratchVec3, _scratchQuat, _scratchScale);
        fireflies.setMatrixAt(i, _scratchMat4);
      }
      fireflies.instanceMatrix.needsUpdate = true;

      if (presetTargetRef.current.active) {
        const camAlpha = 1 - Math.exp(-5 * dt);
        camera.position.lerp(presetTargetRef.current.pos, camAlpha);
        controls.target.lerp(presetTargetRef.current.lookAt, camAlpha);
        if (
          camera.position.distanceTo(presetTargetRef.current.pos) < 0.03 &&
          controls.target.distanceTo(presetTargetRef.current.lookAt) < 0.03
        ) {
          presetTargetRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      [
        lakeGeo,
        rippleGeo,
        shadowDiscGeo,
        islandGeo,
        pedestalGeo,
        petalGeo,
        orbGeo,
        outerRingGeo,
        innerRingGeo,
        pebbleGeo,
        trunkGeo,
        foliageLowerGeo,
        foliageUpperGeo,
        fireflyGeo,
      ].forEach((g) => g.dispose());
      [
        lakeMat,
        ...rippleMats,
        shadowDiscMat,
        islandMat,
        pedestalMat,
        petalMat,
        orbMat,
        outerRingMat,
        innerRingMat,
        pebbleMat,
        trunkMat,
        foliageMat,
        fireflyMat,
      ].forEach((m) => m.dispose());
      stoneRoughMap.dispose();
      contactShadowMap.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isOpen, currentStreak]);

  if (!isOpen) return null;

  const phases = BREATH_CYCLES[breathMode];
  const currentPhase = phases[phaseIdx % phases.length];
  const phaseRemaining = Math.max(1, currentPhase.seconds - phaseElapsed);

  const handleSelectPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    presetTargetRef.current.pos.set(...CAMERA_PRESETS[preset].pos);
    presetTargetRef.current.lookAt.set(...CAMERA_PRESETS[preset].target);
    presetTargetRef.current.active = true;
  };

  const handleSelectSound = (preset: NatureSoundPreset) => {
    setSoundPreset(preset);
    natureAudio.setPreset(preset);
  };

  const handleMarkDone = () => {
    setCompletedDone(true);
    natureAudio.stopAmbient();
    onCompleteSession?.();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stayhard 3D Nature Breathing Sanctuary"
      className="fixed inset-0 z-50 bg-[#0A131A] overflow-hidden"
    >
      {/* Isolated WebGL canvas mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top HUD Bar (solid/rgba surface — no backdrop-blur over WebGL) */}
      <div className="fixed top-4 left-3 right-3 max-w-[460px] mx-auto flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto px-3.5 py-2 rounded-2xl bg-[#0F1B23]/92 border border-emerald-400/20 flex items-center gap-2.5 min-w-0">
          <span className="font-display text-xs sm:text-sm font-semibold text-white truncate">
            {modeTitle}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-emerald-300 shrink-0">
            {currentStreak}d
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            natureAudio.stopAmbient();
            onClose();
          }}
          aria-label="Exit 3D Sanctuary"
          className="pointer-events-auto min-h-[40px] px-3.5 rounded-2xl bg-[#0F1B23]/92 hover:bg-[#162733] border border-white/15 text-slate-100 text-xs font-medium flex items-center gap-1.5 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
          <span>Exit 3D</span>
        </button>
      </div>

      {/* Collapsible Mobile-First Bottom Dock (no backdrop-blur over WebGL) */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[min(448px,94vw)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="mb-1.5 min-h-[30px] px-3.5 rounded-t-xl bg-[#0F1B23]/95 border border-b-0 border-white/15 text-[11px] font-medium text-slate-300 hover:text-white flex items-center gap-1.5"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-[22px] bg-[#0F1B23]/95 border border-white/15 p-3 space-y-2.5">
            {/* Row 1: Play/Reset + Breath Phase Timer + Complete CTA */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsRunning((r) => !r)}
                  aria-label={isRunning ? 'Pause breathing timer' : 'Start breathing timer'}
                  className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shrink-0"
                >
                  {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsRunning(false);
                    setSecondsLeft(totalSeconds);
                    setPhaseIdx(0);
                    setPhaseElapsed(0);
                  }}
                  aria-label="Reset sanctuary timer"
                  className="w-10 h-10 rounded-xl bg-[#162530] hover:bg-[#1E3140] text-slate-200 flex items-center justify-center border border-white/10 shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <p className="font-mono text-base font-bold text-white tabular-nums leading-none">
                    {formatTimerSeconds(secondsLeft)}
                  </p>
                  <p className="text-[11px] text-emerald-300 mt-1 leading-none truncate">
                    {isRunning ? `${currentPhase.label} (${phaseRemaining}s)` : 'Paused'}
                  </p>
                </div>
              </div>

              {onCompleteSession && (
                <button
                  type="button"
                  onClick={handleMarkDone}
                  className="min-h-[38px] px-3 rounded-xl bg-white hover:bg-slate-100 text-neutral-950 text-xs font-bold flex items-center gap-1.5 shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{completedDone ? 'Logged' : 'Mark Done'}</span>
                </button>
              )}
            </div>

            {/* Row 2: Nature Soundscape Picker */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-300 flex items-center gap-1 shrink-0">
                {soundPreset === 'mute' ? (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                )}
                <span>Nature Sound</span>
              </span>
              <div className="flex items-center gap-1 bg-[#081016] p-1 rounded-xl border border-white/10">
                {SOUND_PRESETS.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => handleSelectSound(sp.id)}
                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                      soundPreset === sp.id
                        ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-400/40'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 3: Breath Rhythm & Camera Angle */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-[#081016] p-1 rounded-xl border border-white/10">
                {(['4-7-8', 'box', 'sigh'] as BreathMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setBreathMode(mode);
                      setPhaseIdx(0);
                      setPhaseElapsed(0);
                    }}
                    className={`min-h-[30px] px-2 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                      breathMode === mode
                        ? 'bg-emerald-600/25 text-emerald-200 border border-emerald-500/40'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    {mode === '4-7-8' ? '4-7-8' : mode === 'box' ? 'Box' : 'Sigh'}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-[#081016] p-1 rounded-xl border border-white/10">
                {(['hero', 'close', 'top'] as CameraPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`min-h-[30px] px-2 rounded-lg text-[11px] font-medium capitalize whitespace-nowrap ${
                      cameraPreset === preset
                        ? 'bg-violet-600/30 text-violet-100 border border-violet-500/40'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
