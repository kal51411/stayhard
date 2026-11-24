import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw, X } from 'lucide-react';
import { formatTimerSeconds } from '../utils/recoveryEngine';

interface FocusSanctuary3DProps {
  isOpen: boolean;
  currentStreak: number;
  onClose: () => void;
}

type CameraPreset = 'hero' | 'close' | 'top';
type BreathMode = '4-7-8' | 'box' | 'sigh';

const BREATH_CYCLES: Record<
  BreathMode,
  Array<{ label: string; seconds: number; targetScale: number }>
> = {
  '4-7-8': [
    { label: 'Inhale gently', seconds: 4, targetScale: 1.24 },
    { label: 'Hold', seconds: 7, targetScale: 1.24 },
    { label: 'Exhale slowly', seconds: 8, targetScale: 0.92 },
  ],
  box: [
    { label: 'Inhale', seconds: 4, targetScale: 1.22 },
    { label: 'Hold', seconds: 4, targetScale: 1.22 },
    { label: 'Exhale', seconds: 4, targetScale: 0.92 },
    { label: 'Hold empty', seconds: 4, targetScale: 0.92 },
  ],
  sigh: [
    { label: 'Deep inhale', seconds: 3, targetScale: 1.15 },
    { label: 'Top-off inhale', seconds: 2, targetScale: 1.28 },
    { label: 'Long exhale', seconds: 6, targetScale: 0.9 },
  ],
};

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [4.2, 2.7, 5.4], target: [0, 1.45, 0] },
  close: { pos: [2.2, 1.85, 2.8], target: [0, 1.65, 0] },
  top: { pos: [0.2, 6.2, 2.2], target: [0, 1.2, 0] },
};

// Pre-allocated scratch math helpers outside the render loop (zero per-frame GC)
const _scratchVec3 = new THREE.Vector3();
const _scratchTarget = new THREE.Vector3();
const _scratchScale = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchMat4 = new THREE.Matrix4();

function createProceduralRoughnessMap(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#888888';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const shade = 95 + ((i * 29) % 70);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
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
  onClose,
}: FocusSanctuary3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [breathMode, setBreathMode] = useState<BreathMode>('4-7-8');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [isRunning, setIsRunning] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseElapsed, setPhaseElapsed] = useState(0);

  // Refs synced into the 3D render loop without recreating the WebGL context
  const targetBreathScaleRef = useRef(1.0);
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
  }, [isOpen, breathMode, phaseIdx, isRunning]);

  // 1-second timer & breathing phase ticker
  useEffect(() => {
    if (!isOpen || !isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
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

  // Mount Three.js scene once when sanctuary opens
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
    const bgHex = 0x090b0e;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.055);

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
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0x8b9dc3, 0x101820, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8b5cf6, 1.3);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    // Procedural surface maps
    const stoneRoughMap = createProceduralRoughnessMap();
    stoneRoughMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const contactShadowMap = createContactShadowTexture();

    // Ground plane
    const groundGeo = new THREE.CircleGeometry(18, 48);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0e1218,
      roughness: 0.88,
      metalness: 0.08,
      roughnessMap: stoneRoughMap,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Subtle radial contact shadow disc (+0.015m above floor to prevent Z-fighting)
    const shadowDiscGeo = new THREE.CircleGeometry(1.9, 32);
    const shadowDiscMat = new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const shadowDisc = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.015;
    scene.add(shadowDisc);

    // Composite 7-Part Procedural Discipline Monument (pivoted at bottom-center y=0)
    const monument = new THREE.Group();
    scene.add(monument);

    // Part 1: Octagonal beveled basalt plinth
    const octShape = new THREE.Shape();
    const octRadius = 1.28;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * octRadius;
      const y = Math.sin(a) * octRadius;
      if (i === 0) octShape.moveTo(x, y);
      else octShape.lineTo(x, y);
    }
    octShape.closePath();
    const plinthGeo = new THREE.ExtrudeGeometry(octShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.05,
      bevelThickness: 0.05,
    });
    plinthGeo.rotateX(-Math.PI / 2);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x1a202c,
      roughness: 0.86,
      metalness: 0.12,
      roughnessMap: stoneRoughMap,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = 0.05;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    monument.add(plinth);

    // Part 2: Stepped titanium collar (LatheGeometry)
    const collarPoints = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.85, 0),
      new THREE.Vector2(0.82, 0.12),
      new THREE.Vector2(0.64, 0.18),
      new THREE.Vector2(0.62, 0.28),
      new THREE.Vector2(0.01, 0.28),
    ];
    const collarGeo = new THREE.LatheGeometry(collarPoints, 24);
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.24,
      metalness: 0.88,
    });
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.y = 0.34;
    collar.castShadow = true;
    monument.add(collar);

    // Part 3: Hexagonal obsidian core pillar
    const pillarGeo = new THREE.CylinderGeometry(0.42, 0.52, 1.55, 6);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.52,
      metalness: 0.3,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = 0.62 + 1.55 / 2;
    pillar.castShadow = true;
    monument.add(pillar);

    // Part 4: Emerald beacon crystal crown (LatheGeometry)
    const crownPoints = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.36, 0.18),
      new THREE.Vector2(0.28, 0.58),
      new THREE.Vector2(0.001, 0.82),
    ];
    const crownGeo = new THREE.LatheGeometry(crownPoints, 6);
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.55,
      roughness: 0.16,
      metalness: 0.65,
    });
    const crown = new THREE.Mesh(crownGeo, crownMat);
    crown.position.y = 2.22;
    crown.castShadow = true;
    monument.add(crown);

    // Part 5: Outer breathing torus ring (Emerald metallic)
    const outerRingGeo = new THREE.TorusGeometry(1.12, 0.045, 16, 64);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x065f46,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.85,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.position.y = 1.65;
    monument.add(outerRing);

    // Part 6: Inner mindfulness gimbal ring (Violet metallic)
    const innerRingGeo = new THREE.TorusGeometry(0.84, 0.036, 16, 56);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.4,
      roughness: 0.22,
      metalness: 0.82,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.position.y = 1.65;
    innerRing.rotation.x = Math.PI / 3;
    monument.add(innerRing);

    // Part 7: Streak milestone stones around the plinth (up to 12 instanced markers)
    const milestoneCount = Math.min(12, Math.max(3, currentStreak || 3));
    const stoneGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.22, 6);
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.4,
      roughness: 0.3,
      metalness: 0.7,
    });
    for (let i = 0; i < milestoneCount; i++) {
      const angle = (i / milestoneCount) * Math.PI * 2;
      const marker = new THREE.Mesh(stoneGeo, stoneMat);
      marker.position.set(
        Math.cos(angle) * 1.48,
        0.11,
        Math.sin(angle) * 1.48
      );
      marker.castShadow = true;
      monument.add(marker);
    }

    // Instanced rising calm embers (48 instances)
    const PARTICLE_COUNT = 48;
    const emberGeo = new THREE.OctahedronGeometry(0.032, 0);
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 0.8,
      roughness: 0.3,
      metalness: 0.2,
    });
    const embers = new THREE.InstancedMesh(emberGeo, emberMat, PARTICLE_COUNT);
    embers.frustumCulled = false;
    const emberSeeds = Array.from({ length: PARTICLE_COUNT }, (_, idx) => ({
      angle: (idx / PARTICLE_COUNT) * Math.PI * 2 * 3,
      radius: 0.8 + ((idx * 17) % 100) / 45,
      speed: 0.18 + ((idx * 13) % 10) * 0.025,
      phase: (idx * 0.37) % 1,
    }));
    scene.add(embers);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 11;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.addEventListener('start', () => {
      presetTargetRef.current.active = false;
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize listener
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Render loop with software-WebGL afterDraw pacing
    let disposed = false;
    let frameId = 0;
    let breathScale = 1.0;
    const clock = new THREE.Clock();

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
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Exponentially damp breathing ring scale
      const dampAlpha = 1 - Math.exp(-3.2 * dt);
      breathScale = THREE.MathUtils.lerp(
        breathScale,
        targetBreathScaleRef.current,
        dampAlpha
      );

      outerRing.scale.setScalar(breathScale);
      innerRing.scale.setScalar(1 + (breathScale - 1) * 0.75);
      outerRing.rotation.y += dt * 0.22;
      outerRing.rotation.x = Math.sin(elapsed * 0.45) * 0.18;
      innerRing.rotation.z -= dt * 0.3;
      crown.rotation.y += dt * 0.35;
      crown.position.y = 2.22 + Math.sin(elapsed * 1.1) * 0.05;

      // Update instanced embers without GC allocations
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const s = emberSeeds[i];
        const cycleY = ((elapsed * s.speed + s.phase) % 1) * 3.4 + 0.2;
        const a = s.angle + elapsed * 0.18;
        _scratchVec3.set(Math.cos(a) * s.radius, cycleY, Math.sin(a) * s.radius);
        const fade = Math.sin(((cycleY - 0.2) / 3.4) * Math.PI);
        _scratchScale.setScalar(Math.max(0.05, fade));
        _scratchQuat.identity();
        _scratchMat4.compose(_scratchVec3, _scratchQuat, _scratchScale);
        embers.setMatrixAt(i, _scratchMat4);
      }
      embers.instanceMatrix.needsUpdate = true;

      // Smooth damped camera preset transitions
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
        groundGeo,
        shadowDiscGeo,
        plinthGeo,
        collarGeo,
        pillarGeo,
        crownGeo,
        outerRingGeo,
        innerRingGeo,
        stoneGeo,
        emberGeo,
      ].forEach((g) => g.dispose());
      [
        groundMat,
        shadowDiscMat,
        plinthMat,
        collarMat,
        pillarMat,
        crownMat,
        outerRingMat,
        innerRingMat,
        stoneMat,
        emberMat,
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stayhard 3D Focus Sanctuary"
      className="fixed inset-0 z-50 bg-[#090B0E] overflow-hidden"
    >
      {/* Isolated WebGL canvas mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal Top-Left Header Bar (solid/rgba surface — no backdrop-blur over WebGL) */}
      <div className="fixed top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto px-4 py-2 rounded-xl bg-[#11141A]/90 border border-white/[0.1] flex items-center gap-3">
          <span className="font-display text-sm font-semibold text-white">
            Stayhard Sanctuary
          </span>
          <span className="text-xs font-mono tabular-nums text-emerald-400">
            {currentStreak}d streak
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Exit 3D Sanctuary"
          className="pointer-events-auto min-h-[42px] px-3.5 rounded-xl bg-[#11141A]/90 hover:bg-[#1A202B] border border-white/[0.12] text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
        >
          <X className="w-4 h-4" />
          <span>Exit 3D</span>
        </button>
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion, no backdrop-filter) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[min(900px,94vw)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="mb-1.5 min-h-[32px] px-3.5 rounded-t-xl bg-[#11141A]/95 border border-b-0 border-white/[0.12] text-[11px] font-medium text-slate-300 hover:text-white flex items-center gap-1.5"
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
          <div className="w-full rounded-2xl bg-[#11141A]/95 border border-white/[0.12] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            {/* Timer & Breathing Status */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                aria-label={isRunning ? 'Pause breathing timer' : 'Start breathing timer'}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center"
              >
                {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setSecondsLeft(300);
                  setPhaseIdx(0);
                  setPhaseElapsed(0);
                }}
                aria-label="Reset 5-minute sanctuary timer"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#181D26] hover:bg-[#222936] text-slate-300 flex items-center justify-center border border-white/[0.08]"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <div>
                <p className="font-mono text-base font-semibold text-white tabular-nums leading-none">
                  {formatTimerSeconds(secondsLeft)}
                </p>
                <p className="text-[11px] text-emerald-300 mt-1 leading-none">
                  {isRunning ? `${currentPhase.label} (${phaseRemaining}s)` : 'Paused'}
                </p>
              </div>
            </div>

            {/* Breathing Modes */}
            <div className="flex items-center gap-1 bg-[#090B0E] p-1 rounded-xl border border-white/[0.08]">
              {(['4-7-8', 'box', 'sigh'] as BreathMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setBreathMode(mode);
                    setPhaseIdx(0);
                    setPhaseElapsed(0);
                  }}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                    breathMode === mode
                      ? 'bg-emerald-600/25 text-emerald-200 border border-emerald-500/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  {mode === '4-7-8' ? '4-7-8' : mode === 'box' ? 'Box' : 'Sigh'}
                </button>
              ))}
            </div>

            {/* Camera Views */}
            <div className="flex items-center gap-1 bg-[#090B0E] p-1 rounded-xl border border-white/[0.08]">
              {(['hero', 'close', 'top'] as CameraPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap ${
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
        )}
      </div>
    </div>
  );
}
