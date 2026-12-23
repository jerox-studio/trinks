import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createContactShadowTexture } from './textures.ts';

const CARBON_BIKE_URL = '/models/carbon_frame_bike/scene.gltf';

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

interface HeroCarbonBikeProps {
  className?: string;
}

export const HeroCarbonBike: React.FC<HeroCarbonBikeProps> = ({ className = '' }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);
    const applyCameraFraming = (aspect: number) => {
      if (aspect >= 1.15) {
        // Desktop: bike anchored dramatically on the right side, overlapping ahead of the text
        camera.position.set(1.35, 1.02, 3.55);
        controls.target.set(-0.78, 0.58, 0);
      } else {
        // Tablet/Mobile: keep centered and framed
        const dist = Math.max(4.6, 3.1 / Math.max(aspect, 0.55));
        camera.position.set(dist * 0.25, 0.96, dist);
        controls.target.set(0, 0.55, 0);
      }
    };

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.enableZoom = false; // Keep page scroll smooth over hero
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI * 0.24;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.autoRotate = !prefersReduced && !isSoftwareGl;
    controls.autoRotateSpeed = 0.55;
    applyCameraFraming(width / height);
    controls.update();

    let userInteracted = false;
    controls.addEventListener('start', () => {
      userInteracted = true;
      controls.autoRotate = false;
    });

    // High-contrast studio lighting to separate matte carbon weave cleanly from dark text behind it
    const keyLight = new THREE.DirectionalLight(0xfffaf2, 3.4);
    keyLight.position.set(4.5, 6.4, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -2.4;
      keyLight.shadow.camera.right = 2.4;
      keyLight.shadow.camera.top = 2.2;
      keyLight.shadow.camera.bottom = -2.2;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    // Crisp sky fill + subtle warm orange studio floor bounce
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xff5a0a, 1.35);
    scene.add(hemiLight);

    // Strong cool-white rear rim light outlines the bike cleanly in front of the headline
    const backRim = new THREE.DirectionalLight(0xf5f8ff, 3.2);
    backRim.position.set(-4.0, 3.8, -3.5);
    scene.add(backRim);

    const sideFill = new THREE.DirectionalLight(0xfff4ea, 1.45);
    sideFill.position.set(0.6, 2.0, 5.0);
    scene.add(sideFill);

    // Soft radial contact shadow plane floating cleanly beneath both tires
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.8, 0.9);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.38,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, 0.004, 0);
    scene.add(shadowPlane);

    // Real uploaded GLTF model root
    const modelPivot = new THREE.Group();
    scene.add(modelPivot);

    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let loadedRoot: THREE.Object3D | null = null;
    let entranceScale = prefersReduced ? 1 : 0.92;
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

        let keepTicking = false;
        if (loadedRoot && Math.abs(1 - entranceScale) > 0.002) {
          entranceScale = THREE.MathUtils.damp(entranceScale, 1, 4.5, dt);
          modelPivot.scale.setScalar(entranceScale);
          keepTicking = true;
        }

        if (controls.autoRotate && !userInteracted && loadedRoot) {
          keepTicking = true;
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || keepTicking) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);

    const loader = new GLTFLoader();
    loader.load(
      CARBON_BIKE_URL,
      (gltf) => {
        if (disposed) {
          disposeObject3D(gltf.scene);
          return;
        }
        const bike = gltf.scene;

        // Hide baked AR shadow planes so the bike floats cleanly over our orange studio
        bike.traverse((child) => {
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
                m.envMapIntensity = 1.75;
                if (m.name === 'Rahmen') {
                  // Sleek satin graphite carbon finish that catches highlights against black typography
                  m.color.setHex(0x23252a);
                  m.roughness = 0.28;
                  m.metalness = 0.45;
                } else if (m.name === 'FelgeInnen' || m.name === 'GriffSeiten') {
                  m.color.setHex(0xff6214);
                  m.roughness = 0.24;
                  m.metalness = 0.5;
                }
              }
            });
          }
        });

        bike.updateMatrixWorld(true);
        // Compute tight bounding box excluding hidden shadow planes
        const box = new THREE.Box3();
        bike.traverse((child) => {
          if (child instanceof THREE.Mesh && child.visible) {
            box.expandByObject(child);
          }
        });

        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        // Align longest horizontal axis along X so bike reads cleanly in profile
        if (size.z > size.x) {
          bike.rotation.y = Math.PI / 2;
          bike.updateMatrixWorld(true);
          box.makeEmpty();
          bike.traverse((child) => {
            if (child instanceof THREE.Mesh && child.visible) {
              box.expandByObject(child);
            }
          });
          box.getSize(size);
          box.getCenter(center);
        }

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const targetSpan = 2.52;
        const scale = targetSpan / maxDim;

        bike.scale.setScalar(scale);
        bike.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

        modelPivot.add(bike);
        modelPivot.scale.setScalar(entranceScale);
        modelPivot.rotation.y = -0.14;
        loadedRoot = bike;

        if (!isSoftwareGl) renderer.compile(scene, camera);
        setLoaded(true);
        setProgress(100);
        requestRender();
      },
      (xhr) => {
        if (xhr.total > 0) {
          setProgress(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
        }
      },
      () => {
        if (!disposed) {
          setFailed(true);
        }
      }
    );

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      if (!userInteracted) {
        applyCameraFraming(aspect);
        controls.update();
      }
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      if (loadedRoot) disposeObject3D(loadedRoot);
      envTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className={`relative w-full h-full ${className}`}>
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D Carbon Frame Mountain Bike"
      />

      {!loaded && !failed && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
          <div className="w-40 h-[2px] bg-black/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0a0a0c] transition-all duration-200"
              style={{ width: `${Math.max(12, progress)}%` }}
            />
          </div>
          <p className="font-mono-tech text-[11px] tracking-[0.12em] uppercase text-[#0a0a0c]/75">
            Loading 3D Carbon Bike · {progress}%
          </p>
        </div>
      )}

      {failed && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="text-xs font-mono-tech text-[#0a0a0c]/80">
            Could not load Carbon Frame Bike model.
          </p>
        </div>
      )}
    </div>
  );
};
