import * as THREE from 'three';

// Deterministic periodic 2D value noise (wraps seamlessly at period `per`)
function hashPeriodic(ix, iy, per, seed) {
  const x = ((ix % per) + per) % per;
  const y = ((iy % per) + per) % per;
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function periodicNoise2D(u, v, freq, seed) {
  const x = u * freq;
  const y = v * freq;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const n00 = hashPeriodic(ix, iy, freq, seed);
  const n10 = hashPeriodic(ix + 1, iy, freq, seed);
  const n01 = hashPeriodic(ix, iy + 1, freq, seed);
  const n11 = hashPeriodic(ix + 1, iy + 1, freq, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function heightFieldToPbrMaps(size, heightFn, normalStrength, roughMin, roughMax) {
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      heights[y * size + x] = heightFn(x / size, v, x, y);
    }
  }

  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d');
  const nImg = nCtx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const hL = heights[y * size + xm];
      const hR = heights[y * size + xp];
      const hD = heights[ym * size + x];
      const hU = heights[yp * size + x];
      const hC = heights[y * size + x];

      const dx = (hR - hL) * normalStrength;
      const dy = (hU - hD) * normalStrength;
      const invLen = 1.0 / Math.hypot(dx, dy, 1.0);

      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;

      const rv = Math.round(
        THREE.MathUtils.clamp(roughMin + hC * (roughMax - roughMin), 0, 1) * 255
      );
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return { normalMap, roughnessMap };
}

// Multi-octave architectural matte painted plaster normal + roughness maps
// (Preserves medium-scale trowel undulations at 1.8m distance instead of mipmapping flat!)
export function createPlasterPbrMaps() {
  const maps = heightFieldToPbrMaps(
    256,
    (u, v) => {
      const n1 = periodicNoise2D(u, v, 4, 11) * 0.52;
      const n2 = periodicNoise2D(u, v, 10, 29) * 0.28;
      const n3 = periodicNoise2D(u, v, 24, 53) * 0.13;
      const n4 = periodicNoise2D(u, v, 64, 97) * 0.07;
      return n1 + n2 + n3 + n4;
    },
    2.4,
    0.78,
    0.96
  );
  maps.normalMap.repeat.set(5, 3);
  maps.roughnessMap.repeat.set(5, 3);
  return maps;
}

// High-density woven Cordura / speed-cloth mousepad normal + roughness maps
export function createWovenClothPbrMaps() {
  const maps = heightFieldToPbrMaps(
    256,
    (u, v, x, y) => {
      // Interlocking warp & weft threads + subtle soft cloth sheen variation
      const warp = Math.sin((x / 256) * Math.PI * 128) * 0.5 + 0.5;
      const weft = Math.sin((y / 256) * Math.PI * 128) * 0.5 + 0.5;
      const weave = ((x >> 1) + (y >> 1)) % 2 === 0 ? warp * 0.65 : weft * 0.65;
      const macroSheen =
        periodicNoise2D(u, v, 6, 71) * 0.22 + periodicNoise2D(u, v, 18, 113) * 0.13;
      return weave * 0.45 + macroSheen;
    },
    1.85,
    0.72,
    0.94
  );
  maps.normalMap.repeat.set(22, 11);
  maps.roughnessMap.repeat.set(22, 11);
  return maps;
}

// Bead-blasted anodized aluminum micro-roughness map (MacBook Pro, tablet, monitor stands)
export function createAnodizedMetalRoughnessMap() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const g =
        periodicNoise2D(u, v, 32, 17) * 0.6 + periodicNoise2D(u, v, 64, 43) * 0.4;
      const val = Math.round((0.78 + g * 0.22) * 255);
      const idx = (y * size + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  return tex;
}

// Soft Contact Ambient Occlusion (AO) Shadow Decal
// Grounds resting desk objects & wall frames by occluding HemisphereLight + IBL in tight crevices!
const aoTextureCache = new Map();

function getContactShadowTexture(roundness = 0.38) {
  const key = roundness.toFixed(2);
  if (aoTextureCache.has(key)) return aoTextureCache.get(key);

  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);

  const rCorner = THREE.MathUtils.clamp(roundness, 0.05, 0.95) * 0.72;
  const boxHalf = 0.74 - rCorner;

  for (let y = 0; y < size; y++) {
    const py = ((y + 0.5) / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const px = ((x + 0.5) / size) * 2 - 1;
      const qx = Math.max(Math.abs(px) - boxHalf, 0);
      const qy = Math.max(Math.abs(py) - boxHalf, 0);
      const dist = Math.hypot(qx, qy) - rCorner;

      // Smooth Gaussian contact core + soft penumbra falloff to 0 at edges
      const norm = THREE.MathUtils.clamp((dist + rCorner * 0.85) / (0.28 + rCorner * 0.85), 0, 1);
      const alpha = Math.pow(1.0 - norm, 2.15);

      const idx = (y * size + x) * 4;
      img.data[idx] = 4;
      img.data[idx + 1] = 5;
      img.data[idx + 2] = 9;
      img.data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  aoTextureCache.set(key, tex);
  return tex;
}

export function createContactShadow({
  width,
  depth,
  opacity = 0.52,
  roundness = 0.36,
  y = 0.00035,
  wallMode = false,
}) {
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(roundness),
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  if (!wallMode) {
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
  }
  mesh.renderOrder = 1;
  return mesh;
}
