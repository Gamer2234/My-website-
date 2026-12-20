import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { OFFICIAL_LOGO_SRC, THEME_OPTIONS } from '../data/ranks';
import { ThemeAccent, ThreeDQuality } from '../types/store';

interface ApexHero3DProps {
  themeAccent: ThemeAccent;
  reducedMotion: boolean;
  threeDQuality: ThreeDQuality;
  onChangeQuality: (q: ThreeDQuality) => void;
  onToggleMotion: () => void;
}

const _dummy = new THREE.Object3D();
const _tempColor = new THREE.Color();

function createVoxelNoiseTexture(baseHex: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 64, 64);
    const step = 8;
    for (let y = 0; y < 64; y += step) {
      for (let x = 0; x < 64; x += step) {
        const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const frac = hash - Math.floor(hash);
        if (frac > 0.72) {
          ctx.fillStyle = accentHex;
          ctx.globalAlpha = 0.28;
          ctx.fillRect(x, y, step, step);
        } else if (frac < 0.25) {
          ctx.fillStyle = '#000000';
          ctx.globalAlpha = 0.16;
          ctx.fillRect(x, y, step, step);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export const ApexHero3D: React.FC<ApexHero3DProps> = ({
  themeAccent,
  reducedMotion,
  threeDQuality,
  onChangeQuality,
  onToggleMotion,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [crystalPulse, setCrystalPulse] = useState(0);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const accentColorRef = useRef<string>('#f59e0b');
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const qualityRef = useRef<ThreeDQuality>(threeDQuality);
  const pulseRef = useRef<number>(0);

  const activeTheme = THEME_OPTIONS.find((t) => t.id === themeAccent) ?? THEME_OPTIONS[0];
  accentColorRef.current = activeTheme.swatchHex;
  reducedMotionRef.current = reducedMotion;
  qualityRef.current = threeDQuality;

  useEffect(() => {
    if (threeDQuality === 'off') {
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    // Probe software WebGL status cleanly
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && threeDQuality === 'high',
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 420;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio, threeDQuality === 'high' ? 2 : 1.25),
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl && threeDQuality === 'high';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvasEl = renderer.domElement;
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    canvasEl.style.display = 'block';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => {
      setWebglFailed(false);
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    container.innerHTML = '';
    container.appendChild(canvasEl);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b0d10, 0.055);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(4.6, 3.3, 5.2);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, canvasEl);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.8;
    controls.maxDistance = 9.5;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.set(0, 0.45, 0);
    controlsRef.current = controls;

    // 3-point + Hemisphere lighting
    const hemiLight = new THREE.HemisphereLight(0xbfd4ff, 0x1a1510, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(5, 8, 4);
    keyLight.castShadow = !isSoftwareGl && threeDQuality === 'high';
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(accentColorRef.current, 1.4);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    // Procedural voxel textures
    const stoneTex = createVoxelNoiseTexture('#2b313d', '#434b5c');
    const grassTex = createVoxelNoiseTexture('#1e4d36', '#34a867');
    const dirtTex = createVoxelNoiseTexture('#573c28', '#78553b');
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    stoneTex.anisotropy = maxAniso;
    grassTex.anisotropy = maxAniso;
    dirtTex.anisotropy = maxAniso;

    // Composite multi-part Island Group (9+ parts)
    const islandGroup = new THREE.Group();
    scene.add(islandGroup);

    const stoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.85,
      metalness: 0.08,
    });
    const dirtMat = new THREE.MeshStandardMaterial({
      map: dirtTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const grassMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.78,
      metalness: 0.04,
    });
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f5b942'),
      roughness: 0.22,
      metalness: 0.92,
      clearcoat: 0.6,
    });
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(accentColorRef.current),
      emissive: new THREE.Color(accentColorRef.current),
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.12,
      transmission: isSoftwareGl ? 0 : 0.6,
      transparent: true,
      opacity: isSoftwareGl ? 0.85 : 1,
      ior: 1.75,
      thickness: 1.2,
    });

    // 1. Deep bedrock tip
    const tipGeo = new THREE.BoxGeometry(0.95, 0.85, 0.95);
    const tipMesh = new THREE.Mesh(tipGeo, stoneMat);
    tipMesh.position.set(0, -1.25, 0);
    tipMesh.castShadow = true;
    tipMesh.receiveShadow = true;
    islandGroup.add(tipMesh);

    // 2. Lower tapered stone core
    const lowerStoneGeo = new THREE.BoxGeometry(1.9, 0.75, 1.9);
    const lowerStone = new THREE.Mesh(lowerStoneGeo, stoneMat);
    lowerStone.position.set(0, -0.62, 0);
    lowerStone.castShadow = true;
    lowerStone.receiveShadow = true;
    islandGroup.add(lowerStone);

    // 3. Dirt under-layer
    const dirtLayerGeo = new THREE.BoxGeometry(2.7, 0.45, 2.7);
    const dirtLayer = new THREE.Mesh(dirtLayerGeo, dirtMat);
    dirtLayer.position.set(0, -0.1, 0);
    dirtLayer.castShadow = true;
    dirtLayer.receiveShadow = true;
    islandGroup.add(dirtLayer);

    // 4. Grass surface cap
    const grassCapGeo = new THREE.BoxGeometry(2.85, 0.26, 2.85);
    const grassCap = new THREE.Mesh(grassCapGeo, grassMat);
    grassCap.position.set(0, 0.25, 0);
    grassCap.castShadow = true;
    grassCap.receiveShadow = true;
    islandGroup.add(grassCap);

    // 5. Stepped stone altar plinth
    const plinthGeo = new THREE.BoxGeometry(1.45, 0.22, 1.45);
    const plinth = new THREE.Mesh(plinthGeo, stoneMat);
    plinth.position.set(0, 0.49, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    islandGroup.add(plinth);

    // 6. Four corner gilded obelisk pillars
    const pillarGeo = new THREE.BoxGeometry(0.24, 0.72, 0.24);
    const pillarCapGeo = new THREE.BoxGeometry(0.28, 0.1, 0.28);
    const pillarOffsets = [
      [-1.02, 0.74, -1.02],
      [1.02, 0.74, -1.02],
      [-1.02, 0.74, 1.02],
      [1.02, 0.74, 1.02],
    ];
    pillarOffsets.forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(pillarGeo, stoneMat);
      p.position.set(px, py, pz);
      p.castShadow = true;
      p.receiveShadow = true;
      islandGroup.add(p);

      const cap = new THREE.Mesh(pillarCapGeo, goldMat);
      cap.position.set(px, py + 0.41, pz);
      cap.castShadow = true;
      islandGroup.add(cap);
    });

    // 7. Central Apex Crown Crystal
    const crystalGroup = new THREE.Group();
    crystalGroup.position.set(0, 1.35, 0);
    islandGroup.add(crystalGroup);

    const crystalGeo = new THREE.OctahedronGeometry(0.58, 0);
    crystalGeo.scale(0.85, 1.45, 0.85);
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    crystalMesh.castShadow = true;
    crystalGroup.add(crystalMesh);

    // 8. Rotating orbital crown ring
    const ringGeo = new THREE.TorusGeometry(0.95, 0.045, 12, 32);
    const ringMesh = new THREE.Mesh(ringGeo, goldMat);
    ringMesh.rotation.x = Math.PI * 0.42;
    crystalGroup.add(ringMesh);

    // 9. Instanced floating voxel shards
    const shardCount = 32;
    const shardGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.45,
      emissive: new THREE.Color(accentColorRef.current),
      emissiveIntensity: 0.25,
    });
    const shards = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    const shardSeeds = Array.from({ length: shardCount }, (_, i) => ({
      angle: (i / shardCount) * Math.PI * 2,
      radius: 1.7 + (i % 5) * 0.28,
      height: -0.2 + ((i * 7) % 10) * 0.24,
      speed: 0.25 + (i % 4) * 0.12,
      scale: 0.75 + (i % 3) * 0.32,
    }));

    for (let i = 0; i < shardCount; i++) {
      _tempColor.set(i % 3 === 0 ? '#f5b942' : accentColorRef.current);
      shards.setColorAt(i, _tempColor);
    }
    if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
    shards.frustumCulled = false;
    scene.add(shards);

    // Raycaster for interactive crystal click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (ev: PointerEvent) => {
      const rect = canvasEl.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(crystalMesh, false);
      if (hits.length > 0) {
        pulseRef.current = 1;
        setCrystalPulse((prev) => prev + 1);
      }
    };
    canvasEl.addEventListener('pointerdown', onPointerDown);

    if (!isSoftwareGl && threeDQuality === 'high') {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let renderBusy = false;
    let renderDirty = false;

    const updateScene = (dt: number) => {
      const activeHex = accentColorRef.current;
      crystalMat.color.set(activeHex);
      crystalMat.emissive.set(activeHex);
      rimLight.color.set(activeHex);
      shardMat.emissive.set(activeHex);

      if (!reducedMotionRef.current) {
        elapsed += dt;
        islandGroup.position.y = Math.sin(elapsed * 1.1) * 0.1;
        islandGroup.rotation.y += dt * 0.16;
        crystalGroup.rotation.y -= dt * 0.65;
        ringMesh.rotation.z += dt * 0.45;
      }

      if (pulseRef.current > 0.001) {
        pulseRef.current = THREE.MathUtils.damp(pulseRef.current, 0, 5.5, dt);
        const s = 1 + pulseRef.current * 0.25;
        crystalGroup.scale.setScalar(s);
        crystalMat.emissiveIntensity = 0.35 + pulseRef.current * 1.1;
      } else {
        crystalGroup.scale.setScalar(1);
        crystalMat.emissiveIntensity = 0.35;
      }

      for (let i = 0; i < shardCount; i++) {
        const seed = shardSeeds[i];
        const a = seed.angle + elapsed * seed.speed;
        _dummy.position.set(
          Math.cos(a) * seed.radius,
          seed.height + Math.sin(elapsed * 1.5 + i) * 0.14,
          Math.sin(a) * seed.radius,
        );
        _dummy.rotation.set(a, a * 0.7, 0);
        _dummy.scale.setScalar(seed.scale);
        _dummy.updateMatrix();
        shards.setMatrixAt(i, _dummy.matrix);
      }
      shards.instanceMatrix.needsUpdate = true;
    };

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        updateScene(dt);
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const tick = () => {
      if (disposed) return;
      if (reducedMotionRef.current) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      updateScene(dt);
      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    const onControlsChange = () => {
      if (reducedMotionRef.current) requestRender();
    };
    controls.addEventListener('change', onControlsChange);

    // Initial render / start loop
    updateScene(0);
    if (reducedMotionRef.current) {
      requestRender();
    } else {
      tick();
    }

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (reducedMotionRef.current) requestRender();
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('change', onControlsChange);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      [tipGeo, lowerStoneGeo, dirtLayerGeo, grassCapGeo, plinthGeo, pillarGeo, pillarCapGeo, crystalGeo, ringGeo, shardGeo].forEach((g) => g.dispose());
      [stoneMat, dirtMat, grassMat, goldMat, crystalMat, shardMat].forEach((m) => m.dispose());
      [stoneTex, grassTex, dirtTex].forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [threeDQuality, reducedMotion]);

  // Update shard tint immediately when theme changes even in paused mode
  useEffect(() => {
    if (threeDQuality !== 'off' && !webglFailed) {
      // Trigger pulse feedback on theme switch
      pulseRef.current = 0.7;
    }
  }, [themeAccent, threeDQuality, webglFailed]);

  const handleResetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(4.6, 3.3, 5.2);
      controlsRef.current.target.set(0, 0.45, 0);
      controlsRef.current.update();
    }
  };

  const showFallback = webglFailed || threeDQuality === 'off';

  return (
    <div className="relative w-full h-[380px] sm:h-[440px] lg:h-[520px] rounded-2xl border border-[#242A36] bg-[#101319] overflow-hidden">
      {showFallback ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#151A23] to-[#0B0D10]">
          <img
            src={OFFICIAL_LOGO_SRC}
            alt="APEX SMP S1 Official Crest"
            referrerPolicy="no-referrer"
            className="w-48 h-48 sm:w-56 sm:h-56 object-contain rounded-xl mb-4"
          />
          <p className="text-sm font-medium text-[#F5F6F8]">
            Static Crest Mode {webglFailed ? '(WebGL Unavailable)' : '(3D Disabled)'}
          </p>
          <p className="text-xs text-[#9AA3B2] mt-1 max-w-xs">
            Re-enable High or Balanced 3D rendering below to inspect the interactive Season 1 island.
          </p>
        </div>
      ) : (
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          aria-label="Interactive 3D APEX SMP Season 1 floating island showcase"
        />
      )}

      {/* Top subtle hint without obstructing center */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-xs text-[#9AA3B2]">
        <span className="px-2.5 py-1 rounded-md bg-[#0B0D10]/85 border border-[#242A36]">
          {showFallback ? '2D Crest Preview' : 'Drag to orbit · Click crystal to pulse'}
        </span>
        {crystalPulse > 0 && !showFallback && (
          <span className="px-2.5 py-1 rounded-md bg-[#0B0D10]/85 border border-[var(--accent-border)] text-[var(--accent-primary)] font-mono tabular-nums">
            Resonance x{crystalPulse}
          </span>
        )}
      </div>

      {/* Unified bottom control dock (no backdrop-blur over WebGL) */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#0B0D10]/92 border border-[#242A36]">
        <div className="flex items-center gap-1" role="group" aria-label="3D render quality">
          {(['high', 'balanced', 'off'] as ThreeDQuality[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeQuality(mode)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 capitalize ${
                threeDQuality === mode
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                  : 'text-[#9AA3B2] hover:text-[#F5F6F8] hover:bg-[#171B23]'
              }`}
            >
              {mode === 'off' ? '3D Off' : mode}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleMotion}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-[#F5F6F8] bg-[#171B23] hover:bg-[#212734] border border-[#2A3140] transition-colors whitespace-nowrap shrink-0"
            aria-pressed={reducedMotion}
          >
            {reducedMotion ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{reducedMotion ? 'Resume Motion' : 'Reduce Motion'}</span>
          </button>

          {!showFallback && (
            <button
              type="button"
              onClick={handleResetCamera}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-[#9AA3B2] hover:text-[#F5F6F8] bg-[#171B23] hover:bg-[#212734] border border-[#2A3140] transition-colors whitespace-nowrap shrink-0"
              title="Reset 3D camera"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// Keep unused icon import clean if needed, or remove Sparkles
void Sparkles;
