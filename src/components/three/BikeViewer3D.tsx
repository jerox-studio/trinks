import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Bike, ColorOption } from '../../types.ts';
import { createContactShadowTexture } from './textures.ts';

const DEFAULT_CARBON_BIKE_URL = '/models/carbon_frame_bike/scene.gltf';

function detectSoftwareGl(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

type CameraPresetKey = 'hero' | 'side' | 'drivetrain' | 'cockpit' | 'rear';

const CAMERA_PRESETS: Record<
  CameraPresetKey,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { label: '3/4', pos: [1.85, 1.0, 2.75], target: [0.02, 0.56, 0] },
  side: { label: 'Side', pos: [0.0, 0.68, 3.1], target: [0.0, 0.56, 0] },
  drivetrain: { label: 'Drive', pos: [-0.25, 0.52, 1.5], target: [-0.22, 0.36, 0.04] },
  cockpit: { label: 'Cockpit', pos: [1.15, 1.42, 1.0], target: [0.32, 0.85, 0] },
  rear: { label: 'Rear', pos: [-1.9, 0.94, -1.75], target: [-0.1, 0.55, 0] },
};

const _targetCamPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (!m) return;
        for (const key of Object.keys(m)) {
          const val = (m as unknown as Record<string, unknown>)[key];
          if (val instanceof THREE.Texture) val.dispose();
        }
        m.dispose();
      });
    }
  });
}

function normalizeAndPlaceModel(
  model: THREE.Object3D,
  isSoftwareGl: boolean,
  targetSpan = 2.15
): { wrapper: THREE.Group; frameMaterials: THREE.MeshStandardMaterial[]; accentMaterials: THREE.MeshStandardMaterial[] } {
  const frameMaterials: THREE.MeshStandardMaterial[] = [];
  const accentMaterials: THREE.MeshStandardMaterial[] = [];

  model.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const mat = child.material;
      const matName = Array.isArray(mat)
        ? mat.map((m) => m.name).join(' ')
        : mat?.name ?? '';
      if (/shadow/i.test(matName) || /shadow/i.test(child.name)) {
        child.visible = false;
        return;
      }
      child.castShadow = !isSoftwareGl;
      child.receiveShadow = !isSoftwareGl;
      const mats = Array.isArray(mat) ? mat : [mat];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.envMapIntensity = 1.4;
          if (m.name === 'Rahmen' && !frameMaterials.includes(m)) {
            frameMaterials.push(m);
          } else if (
            (m.name === 'FelgeInnen' || m.name === 'GriffSeiten') &&
            !accentMaterials.includes(m)
          ) {
            accentMaterials.push(m);
          }
        }
      });
    }
  });

  model.updateMatrixWorld(true);
  const box = new THREE.Box3();
  model.traverse((child) => {
    if (child instanceof THREE.Mesh && child.visible) {
      box.expandByObject(child);
    }
  });

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Orient longest horizontal dimension along X so side profile reads clearly
  if (size.z > size.x) {
    model.rotation.y = Math.PI / 2;
    model.updateMatrixWorld(true);
    box.makeEmpty();
    model.traverse((child) => {
      if (child instanceof THREE.Mesh && child.visible) {
        box.expandByObject(child);
      }
    });
    box.getSize(size);
    box.getCenter(center);
  }

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetSpan / maxDim;

  const wrapper = new THREE.Group();
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  wrapper.add(model);

  return { wrapper, frameMaterials, accentMaterials };
}

interface BikeViewer3DProps {
  bike: Bike;
  selectedColor: ColorOption;
  onColorChange: (color: ColorOption) => void;
  heightClass?: string;
  compact?: boolean;
}

export const BikeViewer3D: React.FC<BikeViewer3DProps> = ({
  bike,
  selectedColor,
  onColorChange,
  heightClass = 'h-[560px]',
  compact = false,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [backdrop, setBackdrop] = useState<'orange' | 'obsidian'>('orange');
  const [activePreset, setActivePreset] = useState<CameraPresetKey>('hero');
  const [controlsOpen, setControlsOpen] = useState(!compact);
  const [autoRotate, setAutoRotate] = useState(false);

  const [modelName, setModelName] = useState<string>('Carbon Frame Bike');
  const [isCustomModel, setIsCustomModel] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [modelReady, setModelReady] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const presetRef = useRef<{ pos: [number, number, number]; target: [number, number, number] } | null>(
    null
  );
  const sceneRef = useRef<THREE.Scene | null>(null);
  const floorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const hemiRef = useRef<THREE.HemisphereLight | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const activeRootRef = useRef<THREE.Group | null>(null);
  const frameMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const accentMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const customUrlRef = useRef<string | null>(null);
  const isSoftwareGlRef = useRef(false);
  const colorRef = useRef<ColorOption>(selectedColor);
  const requestRenderRef = useRef<(() => void) | null>(null);

  const applyColorToActiveModel = useCallback((color: ColorOption) => {
    frameMaterialsRef.current.forEach((m) => {
      m.color.set(color.hex);
      m.roughness = color.roughness;
      m.metalness = color.metalness;
    });
    accentMaterialsRef.current.forEach((m) => {
      m.color.set(color.accentHex || '#ff6214');
    });
  }, []);

  useEffect(() => {
    colorRef.current = selectedColor;
    applyColorToActiveModel(selectedColor);
    requestRenderRef.current?.();
  }, [selectedColor, applyColorToActiveModel]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
      requestRenderRef.current?.();
    }
  }, [autoRotate]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (backdrop === 'orange') {
      const hex = 0xff6214;
      scene.background = new THREE.Color(hex);
      scene.fog = new THREE.Fog(hex, 7.5, 18);
      if (floorMatRef.current) {
        floorMatRef.current.color.setHex(0xe8520b);
        floorMatRef.current.roughness = 0.62;
        floorMatRef.current.metalness = 0.08;
      }
      if (ringMatRef.current) {
        ringMatRef.current.color.setHex(0x0a0a0c);
        ringMatRef.current.opacity = 0.22;
      }
      if (hemiRef.current) {
        hemiRef.current.color.setHex(0xf5f7fc);
        hemiRef.current.groundColor.setHex(0xff5a0a);
        hemiRef.current.intensity = 1.25;
      }
    } else {
      const hex = 0x0b0b0e;
      scene.background = new THREE.Color(hex);
      scene.fog = new THREE.Fog(hex, 6.2, 16);
      if (floorMatRef.current) {
        floorMatRef.current.color.setHex(0x111216);
        floorMatRef.current.roughness = 0.42;
        floorMatRef.current.metalness = 0.24;
      }
      if (ringMatRef.current) {
        ringMatRef.current.color.setHex(0xff6214);
        ringMatRef.current.opacity = 0.36;
      }
      if (hemiRef.current) {
        hemiRef.current.color.setHex(0xcdd6e6);
        hemiRef.current.groundColor.setHex(0x18181d);
        hemiRef.current.intensity = 0.85;
      }
    }
    requestRenderRef.current?.();
  }, [backdrop]);

  // Keyboard shortcut H to toggle Cinema Mode HUD
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setControlsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const loadGltfFromUrl = useCallback(
    (url: string, label: string, isCustom: boolean) => {
      const scene = sceneRef.current;
      if (!scene) return;

      setModelError(null);
      setModelReady(false);
      setLoadProgress(0);

      const loader = new GLTFLoader();
      loader.load(
        url,
        (gltf) => {
          if (sceneRef.current !== scene) {
            disposeObject3D(gltf.scene);
            return;
          }
          if (activeRootRef.current) {
            scene.remove(activeRootRef.current);
            disposeObject3D(activeRootRef.current);
            activeRootRef.current = null;
          }

          const { wrapper, frameMaterials, accentMaterials } = normalizeAndPlaceModel(
            gltf.scene,
            isSoftwareGlRef.current,
            2.15
          );
          frameMaterialsRef.current = frameMaterials;
          accentMaterialsRef.current = accentMaterials;

          if (!isCustom) {
            applyColorToActiveModel(colorRef.current);
          }

          scene.add(wrapper);
          activeRootRef.current = wrapper;

          presetRef.current = CAMERA_PRESETS.hero;
          setActivePreset('hero');
          setModelName(label);
          setIsCustomModel(isCustom);
          setLoadProgress(100);
          setModelReady(true);
          requestRenderRef.current?.();
        },
        (xhr) => {
          if (xhr.total > 0) {
            setLoadProgress(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
          }
        },
        () => {
          setModelReady(true);
          setModelError(
            'Could not load this 3D file. Ensure it is a valid binary .glb or self-contained .gltf.'
          );
        }
      );
    },
    [applyColorToActiveModel]
  );

  const handleFileLoad = useCallback(
    (file: File) => {
      const lower = file.name.toLowerCase();
      if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
        setModelError('Select a .glb or .gltf 3D mountain bike model file.');
        return;
      }
      if (customUrlRef.current) {
        URL.revokeObjectURL(customUrlRef.current);
      }
      const objectUrl = URL.createObjectURL(file);
      customUrlRef.current = objectUrl;
      loadGltfFromUrl(objectUrl, file.name, true);
    },
    [loadGltfFromUrl]
  );

  const resetToDefaultModel = useCallback(() => {
    if (customUrlRef.current) {
      URL.revokeObjectURL(customUrlRef.current);
      customUrlRef.current = null;
    }
    loadGltfFromUrl(DEFAULT_CARBON_BIKE_URL, 'Carbon Frame Bike', false);
  }, [loadGltfFromUrl]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    isSoftwareGlRef.current = isSoftwareGl;
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const bgHex = 0xff6214;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 7.5, 18);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.05;
    controls.maxDistance = 6.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.autoRotateSpeed = 0.9;
    controls.update();

    controls.addEventListener('start', () => {
      presetRef.current = null;
    });

    // Studio Lighting Rig
    const keyLight = new THREE.DirectionalLight(0xfffaf2, 3.0);
    keyLight.position.set(4.5, 6.5, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -2.6;
      keyLight.shadow.camera.right = 2.6;
      keyLight.shadow.camera.top = 2.4;
      keyLight.shadow.camera.bottom = -2.4;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xf5f7fc, 0xff5a0a, 1.25);
    hemiRef.current = hemiLight;
    scene.add(hemiLight);

    const backRim = new THREE.DirectionalLight(0xeef4ff, 2.2);
    backRim.position.set(-4.2, 3.0, -3.6);
    scene.add(backRim);

    const orangeAccentRim = new THREE.DirectionalLight(0xff6214, 1.3);
    orangeAccentRim.position.set(3.4, 2.0, -4.4);
    scene.add(orangeAccentRim);

    // Studio floor
    const floorGeo = new THREE.CircleGeometry(14, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xe8520b,
      roughness: 0.62,
      metalness: 0.08,
    });
    floorMatRef.current = floorMat;
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.8, 1.25);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0.0, 0.004, 0);
    scene.add(shadowPlane);

    const ringGeo = new THREE.RingGeometry(1.26, 1.274, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x0a0a0c,
      transparent: true,
      opacity: 0.22,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    ringMatRef.current = ringMat;
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.007;
    scene.add(ring);

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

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

        let needsMore = false;
        if (controls.autoRotate) needsMore = true;

        if (presetRef.current) {
          _targetCamPos.set(...presetRef.current.pos);
          _targetLook.set(...presetRef.current.target);
          camera.position.lerp(_targetCamPos, 1 - Math.exp(-6.5 * dt));
          controls.target.lerp(_targetLook, 1 - Math.exp(-6.5 * dt));
          if (
            camera.position.distanceTo(_targetCamPos) < 0.015 &&
            controls.target.distanceTo(_targetLook) < 0.015
          ) {
            presetRef.current = null;
          } else {
            needsMore = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    // Load the user's real Carbon Frame Bike GLTF by default
    loadGltfFromUrl(DEFAULT_CARBON_BIKE_URL, 'Carbon Frame Bike', false);
    requestRender();

    return () => {
      disposed = true;
      requestRenderRef.current = null;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      if (activeRootRef.current) {
        scene.remove(activeRootRef.current);
        disposeObject3D(activeRootRef.current);
        activeRootRef.current = null;
      }
      if (customUrlRef.current) {
        URL.revokeObjectURL(customUrlRef.current);
        customUrlRef.current = null;
      }
      sceneRef.current = null;
      controlsRef.current = null;
      controls.dispose();
      envTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [loadGltfFromUrl]);

  const selectPreset = (key: CameraPresetKey) => {
    setActivePreset(key);
    presetRef.current = CAMERA_PRESETS[key];
    requestRenderRef.current?.();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileLoad(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={handleDrop}
      className={`relative w-full ${heightClass} ${
        backdrop === 'orange' ? 'bg-[#ff6214]' : 'bg-[#0b0b0e]'
      } overflow-hidden border rounded-[8px] select-none transition-colors ${
        isDraggingFile ? 'border-white' : 'border-black/15'
      }`}
    >
      {/* Isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 3D view of ${modelName}`}
      />

      {/* Loading Indicator */}
      {!modelReady && !modelError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-black/20">
          <div className="w-40 h-[2px] bg-black/25 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                backdrop === 'orange' ? 'bg-[#0a0a0c]' : 'bg-[#ff6214]'
              }`}
              style={{ width: `${Math.max(12, loadProgress)}%` }}
            />
          </div>
          <p
            className={`font-mono-tech text-[11px] uppercase tracking-[0.12em] ${
              backdrop === 'orange' ? 'text-[#0a0a0c]' : 'text-white'
            }`}
          >
            Loading 3D Model · {loadProgress}%
          </p>
        </div>
      )}

      {/* Drag-and-drop overlay indicator */}
      {isDraggingFile && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/65 border-2 border-dashed border-[#ff6214] rounded-[8px]">
          <p className="font-display text-xl font-semibold text-white">
            Drop .GLB or .GLTF bike model to load
          </p>
        </div>
      )}

      {/* Hidden GLB/GLTF File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileLoad(file);
          e.target.value = '';
        }}
      />

      {/* Top-Left Readout (zero backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex items-center gap-2 text-xs text-white bg-[rgba(12,12,15,0.92)] border border-white/12 px-3.5 py-1.5 rounded-full">
        <span className="font-mono-tech font-medium text-[#ff6214]">
          {isCustomModel ? 'Custom GLB' : 'Real 3D GLTF'}
        </span>
        <span aria-hidden="true" className="text-white/30">
          ·
        </span>
        <span className="text-white/80 truncate max-w-[200px]">{modelName}</span>
      </div>

      {/* Top-Right Studio Backdrop + Upload Action */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <div className="flex items-center bg-[rgba(12,12,15,0.92)] border border-white/12 rounded-full p-0.5">
          <button
            onClick={() => setBackdrop('orange')}
            className={`px-2.5 py-1 text-[11px] font-mono-tech rounded-full cursor-pointer transition-colors ${
              backdrop === 'orange' ? 'bg-[#ff6214] text-[#0a0a0c] font-semibold' : 'text-white/70 hover:text-white'
            }`}
          >
            Orange
          </button>
          <button
            onClick={() => setBackdrop('obsidian')}
            className={`px-2.5 py-1 text-[11px] font-mono-tech rounded-full cursor-pointer transition-colors ${
              backdrop === 'obsidian' ? 'bg-white text-[#0a0a0c] font-semibold' : 'text-white/70 hover:text-white'
            }`}
          >
            Black
          </button>
        </div>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-3.5 py-1.5 text-xs font-medium rounded-full bg-[rgba(12,12,15,0.92)] text-white border border-white/15 hover:border-[#ff6214] hover:text-[#ff6214] cursor-pointer transition-colors whitespace-nowrap"
        >
          Replace .GLB
        </button>

        {isCustomModel && (
          <button
            onClick={resetToDefaultModel}
            className="px-3 py-1.5 text-xs font-semibold rounded-full bg-[#ff6214] text-[#0a0a0c] hover:bg-[#ff7a33] cursor-pointer transition-colors whitespace-nowrap"
          >
            Reset
          </button>
        )}
      </div>

      {/* Error Toast */}
      {modelError && (
        <div className="absolute top-14 right-4 z-20 max-w-xs bg-[#2a0c0a] border border-red-500/40 text-red-200 text-xs px-3.5 py-2.5 rounded-[6px] flex items-start justify-between gap-3">
          <span>{modelError}</span>
          <button
            onClick={() => setModelError(null)}
            className="text-red-300 hover:text-white cursor-pointer shrink-0"
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center w-[min(96%,740px)]">
        <button
          onClick={() => setControlsOpen((v) => !v)}
          className="mb-1.5 px-3.5 py-1 text-[11px] font-mono-tech text-white/90 bg-[rgba(12,12,15,0.92)] border border-white/12 rounded-full cursor-pointer hover:border-[#ff6214] transition-colors"
        >
          {controlsOpen ? 'Hide Controls (H)' : 'Show Controls (H)'}
        </button>

        {controlsOpen && (
          <div className="w-full bg-[rgba(12,12,15,0.94)] text-white border border-white/12 rounded-full px-4 py-2 flex flex-wrap items-center justify-between gap-3">
            {/* Live Frame Paint Swatches */}
            {!isCustomModel && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-white/65 whitespace-nowrap">Frame</span>
                <div className="flex items-center gap-1.5">
                  {bike.colors.map((c) => {
                    const active = c.id === selectedColor.id;
                    return (
                      <button
                        key={c.id}
                        onClick={() => onColorChange(c)}
                        title={c.name}
                        aria-label={`Select color ${c.name}`}
                        className={`w-4 h-4 rounded-full cursor-pointer border transition-transform ${
                          active
                            ? 'border-[#ff6214] scale-115'
                            : 'border-white/30 hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Camera Angle Presets */}
            <div className="flex items-center gap-1">
              {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
                <button
                  key={key}
                  onClick={() => selectPreset(key)}
                  className={`px-2.5 py-1 text-[11px] font-mono-tech rounded-full cursor-pointer whitespace-nowrap transition-colors ${
                    activePreset === key
                      ? 'bg-[#ff6214] text-[#0a0a0c] font-semibold'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  {CAMERA_PRESETS[key].label}
                </button>
              ))}
            </div>

            {/* Auto-Rotate Toggle */}
            <button
              onClick={() => setAutoRotate((s) => !s)}
              className={`px-3 py-1 text-[11px] font-mono-tech rounded-full border cursor-pointer whitespace-nowrap transition-colors ${
                autoRotate
                  ? 'border-[#ff6214] text-[#ff6214]'
                  : 'border-white/20 text-white/75 hover:text-white'
              }`}
            >
              {autoRotate ? 'Pause Orbit' : 'Auto Orbit'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
