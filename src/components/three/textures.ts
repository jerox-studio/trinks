import * as THREE from 'three';

function applySharpness(tex: THREE.CanvasTexture, renderer?: THREE.WebGLRenderer, isColor = false) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (renderer) {
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural 2x2 twill carbon fiber weave for frames, rims, and hero sphere core.
 */
export function createCarbonWeaveTexture(renderer?: THREE.WebGLRenderer): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const cell = 16;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const ix = x / cell;
      const iy = y / cell;
      const over = ((ix + iy) % 4) < 2;

      const grad = over
        ? ctx.createLinearGradient(x, y, x + cell, y)
        : ctx.createLinearGradient(x, y, x, y + cell);
      grad.addColorStop(0, '#1e2024');
      grad.addColorStop(0.5, over ? '#393d44' : '#32363d');
      grad.addColorStop(1, '#1a1c20');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cell, cell);

      const bGrad = over
        ? bCtx.createLinearGradient(x, y, x + cell, y)
        : bCtx.createLinearGradient(x, y, x, y + cell);
      bGrad.addColorStop(0, '#404040');
      bGrad.addColorStop(0.5, '#d8d8d8');
      bGrad.addColorStop(1, '#404040');
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(x, y, cell, cell);
    }
  }

  const map = applySharpness(new THREE.CanvasTexture(colorCanvas), renderer, true);
  map.repeat.set(6, 6);

  const bumpMap = applySharpness(new THREE.CanvasTexture(bumpCanvas), renderer, false);
  bumpMap.repeat.set(6, 6);

  return { map, bumpMap };
}

/**
 * Brushed metal streaks for anodized aluminum, titanium, and gimbal rings.
 */
export function createBrushedMetalTexture(renderer?: THREE.WebGLRenderer): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 600; i++) {
    const y = (i * 37) % size;
    const shade = 110 + ((i * 53) % 75);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, y, size, 1 + (i % 2));
  }
  ctx.globalAlpha = 1;

  const tex = applySharpness(new THREE.CanvasTexture(canvas), renderer, false);
  tex.repeat.set(2, 4);
  return tex;
}

/**
 * Knobby mountain bike tire tread bump map.
 */
export function createTireTreadTexture(renderer?: THREE.WebGLRenderer): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#242424';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ececec';
  for (let x = 0; x < w; x += 24) {
    // Center knobs
    ctx.fillRect(x + 2, 46, 12, 12);
    ctx.fillRect(x + 12, 70, 12, 12);
    // Side transition knobs
    ctx.fillRect(x + 4, 18, 10, 16);
    ctx.fillRect(x + 10, 94, 10, 16);
  }

  const tex = applySharpness(new THREE.CanvasTexture(canvas), renderer, false);
  tex.repeat.set(16, 1);
  return tex;
}

/**
 * Radial CNC-slotted brake rotor texture.
 */
export function createRotorTexture(renderer?: THREE.WebGLRenderer): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.fillStyle = '#b4b8be';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#6f747b';
  ctx.lineWidth = 1.5;
  for (let r = 68; r < 120; r += 4) {
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#222428';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.save();
    ctx.translate(c + Math.cos(a) * 96, c + Math.sin(a) * 96);
    ctx.rotate(a + 0.5);
    ctx.fillRect(-3, -10, 6, 20);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (renderer) {
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft radial contact shadow canvas texture so grounded 3D objects never float.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(22, 24, 29, 0.52)');
  grad.addColorStop(0.45, 'rgba(22, 24, 29, 0.22)');
  grad.addColorStop(0.8, 'rgba(22, 24, 29, 0.05)');
  grad.addColorStop(1, 'rgba(22, 24, 29, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
