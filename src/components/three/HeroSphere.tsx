import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  createBrushedMetalTexture,
  createCarbonWeaveTexture,
  createContactShadowTexture,
} from './textures.ts';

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

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1);
const _up = new THREE.Vector3(0, 1, 0);

interface HeroSphereProps {
  className?: string;
}

export const HeroSphere: React.FC<HeroSphereProps> = ({ className = '' }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio IBL environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 0.4, 7.6);

    // Three-point warm/cool studio lighting rig
    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.7);
    keyLight.position.set(5, 7, 6);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xdce6f2, 0x3b3f45, 0.9);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xb6f542, 1.35);
    rimLight.position.set(-6, 3.5, -5);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxLeft = new THREE.RectAreaLight(0xffffff, 2.2, 5, 2.2);
      softboxLeft.position.set(-5, 2.5, 4);
      softboxLeft.lookAt(0, 0, 0);
      scene.add(softboxLeft);
    }

    // Procedural PBR textures
    const carbonTex = createCarbonWeaveTexture(renderer);
    const brushedTex = createBrushedMetalTexture(renderer);
    const shadowTex = createContactShadowTexture();

    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    const disposables: Array<{ dispose: () => void }> = [
      envTex,
      carbonTex.map,
      carbonTex.bumpMap,
      brushedTex,
      shadowTex,
    ];

    // 1. Inner precision carbon-twill sculpted core with dynamic shader ripple
    const shaderTimeUniform = { value: 0 };
    const shaderPulseUniform = { value: 0 };

    const coreGeo = new THREE.IcosahedronGeometry(1.42, isSoftwareGl ? 3 : 5);
    disposables.push(coreGeo);

    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x26292e,
      map: carbonTex.map,
      bumpMap: carbonTex.bumpMap,
      bumpScale: 0.024,
      roughness: 0.34,
      metalness: 0.45,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
    });
    coreMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shaderTimeUniform;
      shader.uniforms.uPulse = shaderPulseUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          uniform float uPulse;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float ridge = sin(position.x * 5.2 + uTime * 0.7) * cos(position.y * 5.2 - uTime * 0.5) * sin(position.z * 5.2 + uTime * 0.4);
          float wave = 0.042 * ridge + uPulse * 0.075 * sin(length(position.xy) * 9.0 - uTime * 6.0);
          transformed += normal * wave;`
        );
    };
    disposables.push(coreMat);

    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.castShadow = !isSoftwareGl;
    coreMesh.receiveShadow = !isSoftwareGl;
    heroGroup.add(coreMesh);

    // 2. Electric green energy latitude rings recessed into core grooves
    const greenRingMat = new THREE.MeshStandardMaterial({
      color: 0xa9ef32,
      emissive: 0x76b810,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.5,
    });
    disposables.push(greenRingMat);

    const innerBandGeo = new THREE.TorusGeometry(1.485, 0.024, 16, 96);
    disposables.push(innerBandGeo);
    const innerBandA = new THREE.Mesh(innerBandGeo, greenRingMat);
    innerBandA.rotation.x = Math.PI / 2;
    heroGroup.add(innerBandA);

    const innerBandB = new THREE.Mesh(innerBandGeo, greenRingMat);
    innerBandB.rotation.set(Math.PI / 3.4, Math.PI / 5, 0);
    innerBandB.scale.setScalar(1.01);
    heroGroup.add(innerBandB);

    // 3. Machined brushed titanium outer equatorial gimbal ring
    const titaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0xd0d4da,
      roughnessMap: brushedTex,
      roughness: 0.26,
      metalness: 0.92,
      anisotropy: 0.75,
      clearcoat: 0.35,
    });
    disposables.push(titaniumMat);

    const gimbalGroupA = new THREE.Group();
    const ringGeoA = new THREE.TorusGeometry(1.92, 0.048, 24, 128);
    disposables.push(ringGeoA);
    const ringMeshA = new THREE.Mesh(ringGeoA, titaniumMat);
    ringMeshA.rotation.x = Math.PI / 2;
    ringMeshA.castShadow = !isSoftwareGl;
    gimbalGroupA.add(ringMeshA);

    // 48 Instanced CNC micro-studs along the outer equatorial ring
    const studGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.075, 10);
    const studMat = new THREE.MeshStandardMaterial({
      color: 0x3b4047,
      roughness: 0.22,
      metalness: 0.95,
    });
    disposables.push(studGeo, studMat);

    const studCount = 48;
    const studs = new THREE.InstancedMesh(studGeo, studMat, studCount);
    for (let i = 0; i < studCount; i++) {
      const a = (i / studCount) * Math.PI * 2;
      _pos.set(Math.cos(a) * 1.98, 0, Math.sin(a) * 1.98);
      const dir = _pos.clone().normalize();
      _quat.setFromUnitVectors(_up, dir);
      _scale.setScalar(i % 4 === 0 ? 1.25 : 0.85);
      _mat4.compose(_pos, _quat, _scale);
      studs.setMatrixAt(i, _mat4);
    }
    studs.instanceMatrix.needsUpdate = true;
    studs.computeBoundingSphere();
    gimbalGroupA.add(studs);
    heroGroup.add(gimbalGroupA);

    // 4. Secondary inclined graphite meridian ring
    const darkAlloyMat = new THREE.MeshStandardMaterial({
      color: 0x3c4149,
      roughness: 0.32,
      metalness: 0.88,
    });
    disposables.push(darkAlloyMat);

    const gimbalGroupB = new THREE.Group();
    const ringGeoB = new THREE.TorusGeometry(2.14, 0.026, 18, 128);
    disposables.push(ringGeoB);
    const ringMeshB = new THREE.Mesh(ringGeoB, darkAlloyMat);
    gimbalGroupB.add(ringMeshB);

    // 3 precision counterweight / sensor nodes on meridian ring
    const nodeGeo = new THREE.BoxGeometry(0.11, 0.07, 0.11);
    disposables.push(nodeGeo);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const node = new THREE.Mesh(nodeGeo, i === 0 ? greenRingMat : titaniumMat);
      node.position.set(Math.cos(a) * 2.14, Math.sin(a) * 2.14, 0);
      node.rotation.z = a;
      gimbalGroupB.add(node);
    }
    heroGroup.add(gimbalGroupB);

    // 5. Outer optical frosted-glass precision shell
    const glassGeo = new THREE.SphereGeometry(1.66, 48, 48);
    disposables.push(glassGeo);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f7fa,
      roughness: 0.09,
      metalness: 0.0,
      transmission: isSoftwareGl ? 0 : 0.72,
      thickness: 0.45,
      ior: 1.48,
      transparent: true,
      opacity: isSoftwareGl ? 0.18 : 0.9,
      depthWrite: false,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    disposables.push(glassMat);
    const glassShell = new THREE.Mesh(glassGeo, glassMat);
    glassShell.renderOrder = 2;
    heroGroup.add(glassShell);

    // 6. Floating orbital graphite micro-nodes (InstancedMesh)
    const orbGeo = new THREE.OctahedronGeometry(0.036, 0);
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x767e88,
      roughness: 0.25,
      metalness: 0.85,
    });
    disposables.push(orbGeo, orbMat);
    const orbCount = 32;
    const orbs = new THREE.InstancedMesh(orbGeo, orbMat, orbCount);
    const orbSeeds: Array<{ radius: number; theta: number; phi: number; speed: number }> = [];
    for (let i = 0; i < orbCount; i++) {
      const radius = 2.42 + (i % 5) * 0.19;
      const theta = (i / orbCount) * Math.PI * 2;
      const phi = ((i * 7) % 11) / 11 * Math.PI - Math.PI / 2;
      const speed = 0.08 + (i % 4) * 0.035;
      orbSeeds.push({ radius, theta, phi, speed });
      _pos.set(
        Math.cos(theta) * Math.cos(phi) * radius,
        Math.sin(phi) * radius,
        Math.sin(theta) * Math.cos(phi) * radius
      );
      _quat.identity();
      _scale.setScalar(i % 6 === 0 ? 1.55 : 0.8);
      _mat4.compose(_pos, _quat, _scale);
      orbs.setMatrixAt(i, _mat4);
      if (i % 8 === 0) {
        orbs.setColorAt(i, new THREE.Color(0xa9ef32));
      } else {
        orbs.setColorAt(i, new THREE.Color(0x6e757f));
      }
    }
    orbs.instanceMatrix.needsUpdate = true;
    if (orbs.instanceColor) orbs.instanceColor.needsUpdate = true;
    orbs.computeBoundingSphere();
    heroGroup.add(orbs);

    // Soft radial contact shadow grounded beneath sphere
    const shadowGeo = new THREE.PlaneGeometry(4.8, 4.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    });
    disposables.push(shadowGeo, shadowMat);
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.45;
    scene.add(shadowPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer interaction state (drag to spin + hover tilt + click pulse)
    let pointerX = 0;
    let pointerY = 0;
    let isDragging = false;
    let lastClientX = 0;
    let lastClientY = 0;
    let dragRotY = 0;
    let dragRotX = 0;
    let velY = 0;
    let velX = 0;
    let pulse = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      pointerY = -(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
      if (isDragging) {
        const dx = e.clientX - lastClientX;
        const dy = e.clientY - lastClientY;
        velY = dx * 0.008;
        velX = dy * 0.008;
        dragRotY += velY;
        dragRotX += velX;
        lastClientX = e.clientX;
        lastClientY = e.clientY;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      pulse = 1;
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const applyResponsiveOffset = () => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      if (w >= 1024) {
        camera.position.set(0, 0.25, 7.6);
        heroGroup.position.x = 1.45;
        shadowPlane.position.x = 1.45;
        heroGroup.scale.setScalar(1.0);
      } else {
        camera.position.set(0, 0.25, 8.2);
        heroGroup.position.x = 0;
        shadowPlane.position.x = 0;
        heroGroup.scale.setScalar(0.84);
      }
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    applyResponsiveOffset();

    const resizeObserver = new ResizeObserver(() => applyResponsiveOffset());
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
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

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!prefersReducedMotion) {
        elapsed += dt;
        shaderTimeUniform.value = elapsed;
        pulse = THREE.MathUtils.damp(pulse, 0, 3.2, dt);
        shaderPulseUniform.value = pulse;

        if (!isDragging) {
          dragRotY += velY;
          dragRotX += velX;
          velY *= Math.pow(0.92, dt * 60);
          velX *= Math.pow(0.92, dt * 60);
        }

        const targetRotY = dragRotY + elapsed * 0.16 + pointerX * 0.35;
        const targetRotX = dragRotX + Math.sin(elapsed * 0.45) * 0.08 - pointerY * 0.25;

        heroGroup.rotation.y = THREE.MathUtils.damp(heroGroup.rotation.y, targetRotY, 4.5, dt);
        heroGroup.rotation.x = THREE.MathUtils.damp(heroGroup.rotation.x, targetRotX, 4.5, dt);
        heroGroup.position.y = Math.sin(elapsed * 0.85) * 0.16;

        gimbalGroupA.rotation.z = elapsed * 0.22;
        gimbalGroupA.rotation.x = Math.sin(elapsed * 0.35) * 0.18;
        gimbalGroupB.rotation.y = -elapsed * 0.28;
        gimbalGroupB.rotation.x = 0.72 + Math.cos(elapsed * 0.3) * 0.1;

        for (let i = 0; i < orbCount; i++) {
          const s = orbSeeds[i];
          const t = s.theta + elapsed * s.speed;
          _pos.set(
            Math.cos(t) * Math.cos(s.phi) * s.radius,
            Math.sin(s.phi) * s.radius + Math.sin(elapsed + i) * 0.08,
            Math.sin(t) * Math.cos(s.phi) * s.radius
          );
          _quat.setFromAxisAngle(_up, elapsed + i);
          _scale.setScalar(i % 6 === 0 ? 1.55 : 0.8);
          _mat4.compose(_pos, _quat, _scale);
          orbs.setMatrixAt(i, _mat4);
        }
        orbs.instanceMatrix.needsUpdate = true;
      }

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
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`w-full h-full cursor-grab active:cursor-grabbing ${className}`}
      aria-label="Interactive 3D precision engineering sphere — drag to rotate or click to pulse"
    />
  );
};
