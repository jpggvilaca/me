import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// ============================================================================
// 1. EXACT PARAMETRIC XBOX SERIES X|S WIRELESS CONTROLLER (MODEL 1914 - ROBOT WHITE)
//    Real dimensions: 153 mm wide x 102 mm tall x 61 mm 3D ergonomic depth.
//    Zero voxelization — pure C2 smooth analytical surface over exact 2D planform!
// ============================================================================
function buildSmoothPlanformShell({ uSteps, vSteps, evalPoint }) {
  // Structured polar/grid sheet wrapping top + rounded perimeter + bottom seamlessly
  // Parameter s in [0..1] goes from top-center -> outer perimeter rim (s=0.5) -> bottom-center (s=1.0)
  // Or clean grid (ix, iz) over bounding box clipped/projected smoothly onto planform!
  // Even cleaner: structured (u, theta) tube/shell or top+bottom stitched grid over exact signed 2D planform distance!
  const positions = [];
  const indices = [];

  for (let iv = 0; iv <= vSteps; iv++) {
    const v = iv / vSteps;
    for (let iu = 0; iu <= uSteps; iu++) {
      const u = iu / uSteps;
      const p = evalPoint(u, v);
      positions.push(p[0], p[1], p[2]);
    }
  }

  const row = uSteps + 1;
  for (let iv = 0; iv < vSteps; iv++) {
    for (let iu = 0; iu < uSteps; iu++) {
      const a = iv * row + iu;
      const b = a + 1;
      const c = a + row + 1;
      const d = a + row;
      indices.push(a, d, c, a, c, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Signed 2D distance to exact Xbox Series X|S (Model 1914) top-down silhouette!
// Coordinates in meters: x in [-0.077, +0.077], z in [-0.048 (top/back), +0.055 (grip tips)]
function sd2dSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const t = THREE.MathUtils.clamp((wx * vx + wz * vz) / (vx * vx + vz * vz), 0, 1);
  return {
    dist: Math.hypot(wx - vx * t, wz - vz * t),
    t,
  };
}

function smin2(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax2(a, b, k) {
  return -smin2(-a, -b, k);
}

function sd2dRoundBox(px, pz, bx, bz, r) {
  const qx = Math.abs(px) - bx;
  const qz = Math.abs(pz) - bz;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
}

function xboxPlanform2D(x, z) {
  const ax = Math.abs(x);

  // 1. Center trapezoidal main body (108mm across shoulders, 60mm tall)
  const taper = (z + 0.014) * 0.16;
  const dBody = sd2dRoundBox(ax, z + 0.014, 0.045 + taper, 0.021, 0.009);

  // 2. Top central Xbox Nexus arch crown (subtle semicircular rise at z = -0.044)
  const dCrown = Math.hypot(ax / 1.35, z + 0.028) - 0.0175;

  // 3. Left & Right Ergonomic Grips raking outward at authentic 16.5 deg!
  //    Spine from shoulder (0.047, -0.024) down to rounded palm tip (0.061, +0.041)
  const seg = sd2dSegment(ax, z, 0.0465, -0.025, 0.0605, 0.0405);
  // Grip half-width tapers smoothly from 18.5mm at shoulder/palm to 13.8mm at rounded tip
  const gripRadius = 0.0185 - seg.t * 0.0046 + Math.sin(seg.t * Math.PI) * 0.0018;
  const dGrip = seg.dist - gripRadius;

  let d = smin2(smin2(dBody, dCrown, 0.012), dGrip, 0.014);

  // 4. Crisp inverted-U lower bridge arch between the two handles!
  const dLowerCut = -(Math.hypot(ax / 0.88, z - 0.048) - 0.0355);
  d = smax2(d, dLowerCut, 0.009);

  return { d, gripT: seg.t };
}

export function buildXboxControllerModel() {
  const root = new THREE.Group();

  const robotWhiteMat = new THREE.MeshPhysicalMaterial({
    color: '#f2f4f8',
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
  });

  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: '#16181e',
    roughness: 0.52,
    metalness: 0.1,
  });

  // Build clean high-res top + bottom closed organic shell directly from exact 2D planform!
  // Using polar-like boundary parameterization? No: Marching Squares / 2.5D smooth heightfield dome!
  // Wait: for ANY 2D SDF d(x,z) <= 0, if we parameterize a grid (x, z) and clamp outside points onto the exact d(x,z)=0 contour via 2D gradient projection,
  // then EVERY vertex outside d<=0 lands cleanly ON the exact smooth 2D Bezier silhouette d(x,z)=0, with ZERO jagged edges and ZERO voxels!
  const nx = 96;
  const nz = 72;
  const minX = -0.08, maxX = 0.08;
  const minZ = -0.048, maxZ = 0.058;

  const projectToPlanform = (x0, z0) => {
    let px = x0;
    let pz = z0;
    const eps = 0.0004;
    for (let it = 0; it < 5; it++) {
      const { d } = xboxPlanform2D(px, pz);
      if (d <= 0) break;
      const gx = (xboxPlanform2D(px + eps, pz).d - xboxPlanform2D(px - eps, pz).d) / (2 * eps);
      const gz = (xboxPlanform2D(px, pz + eps).d - xboxPlanform2D(px, pz - eps).d) / (2 * eps);
      const gLen = Math.hypot(gx, gz) || 1;
      px -= (gx / gLen) * (d + 0.00002);
      pz -= (gz / gLen) * (d + 0.00002);
    }
    const info = xboxPlanform2D(px, pz);
    return { x: px, z: pz, insideDist: Math.max(0, -info.d), gripT: info.gripT };
  };

  // Precompute projected (x, z) grid
  const gridPts = [];
  for (let iz = 0; iz <= nz; iz++) {
    const z0 = minZ + (iz / nz) * (maxZ - minZ);
    for (let ix = 0; ix <= nx; ix++) {
      const x0 = minX + (ix / nx) * (maxX - minX);
      gridPts.push(projectToPlanform(x0, z0));
    }
  }

  // Evaluate smooth 3D top & bottom heights Y_top(x,z) and Y_bot(x,z)
  // Edge profile uses sqrt(insideDist) roundover so top and bottom meet at a smooth G1 elliptical edge!
  const positions = [];
  const indices = [];

  const evalHeights = (pt) => {
    const { x, z, insideDist } = pt;
    const ax = Math.abs(x);

    // Ergonomic downward sweep along the palm horns (z > -0.005 -> drops up to 17mm at grip tips!)
    const hornFactor = THREE.MathUtils.smoothstep(z, -0.012, 0.052);
    const spineY = 0.024 - hornFactor * 0.0145;

    // Thickness profile: 15.5mm half-thickness across body/palms, tapering to 11mm at horn tips
    const halfThick = 0.0155 - hornFactor * 0.0038;

    // Smooth elliptical edge rollover (r_edge = 13mm)
    const edgeR = 0.0135;
    const u = Math.min(1.0, insideDist / edgeR);
    const profile = Math.sqrt(Math.max(0, 2 * u - u * u)); // exact quarter-ellipse!

    // Subtle faceplate flatten on top deck, plump round underside on grips
    let yTop = spineY + halfThick * (0.22 + 0.78 * Math.pow(profile, 0.78));
    let yBot = spineY - halfThick * (0.22 + 0.78 * profile);

    // Center faceplate crown leveling
    const deckMask =
      (1.0 - THREE.MathUtils.smoothstep(ax, 0.036, 0.056)) *
      (1.0 - THREE.MathUtils.smoothstep(z, 0.004, 0.022));
    yTop = THREE.MathUtils.lerp(yTop, 0.0375 * Math.pow(profile, 0.45) + 0.006 * (1 - profile), deckMask * 0.55);

    // Recessed circular wells for Left Stick (-0.033, -0.011), Right Stick (+0.021, +0.011), and D-Pad (-0.019, +0.012)
    const rSL = Math.hypot(x - -0.033, z - -0.011);
    if (rSL < 0.0105) {
      yTop -= (1 - (rSL / 0.0105) ** 2) * 0.0048;
    }
    const rSR = Math.hypot(x - 0.021, z - 0.011);
    if (rSR < 0.0105) {
      yTop -= (1 - (rSR / 0.0105) ** 2) * 0.0048;
    }
    const rDP = Math.hypot(x - -0.019, z - 0.012);
    if (rDP < 0.0122) {
      yTop -= (1 - (rDP / 0.0122) ** 2) * 0.0042;
    }

    const seamY = spineY;
    if (insideDist <= 0.00005) {
      return { yTop: seamY, yBot: seamY };
    }
    return { yTop, yBot };
  };

  const stride = nx + 1;
  const totalGrid = (nx + 1) * (nz + 1);

  // Layer 0: Top shell vertices [0 .. totalGrid-1]
  // Layer 1: Bottom shell vertices [totalGrid .. 2*totalGrid-1]
  const topHeights = new Float32Array(totalGrid);
  for (let i = 0; i < totalGrid; i++) {
    const pt = gridPts[i];
    const { yTop } = evalHeights(pt);
    topHeights[i] = yTop;
    positions.push(pt.x, yTop, pt.z);
  }
  for (let i = 0; i < totalGrid; i++) {
    const pt = gridPts[i];
    const { yBot } = evalHeights(pt);
    positions.push(pt.x, yBot, pt.z);
  }

  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride + 1;
      const d = a + stride;

      // Skip degenerate zero-area triangles outside projected contour
      const pA = gridPts[a], pB = gridPts[b], pC = gridPts[c], pD = gridPts[d];
      const allBorder =
        pA.insideDist === 0 &&
        pB.insideDist === 0 &&
        pC.insideDist === 0 &&
        pD.insideDist === 0;
      if (allBorder) continue;

      // Top face (outward +Y)
      indices.push(a, d, c, a, c, b);
      // Bottom face (outward -Y)
      const ba = a + totalGrid;
      const bb = b + totalGrid;
      const bc = c + totalGrid;
      const bd = d + totalGrid;
      indices.push(ba, bb, bc, ba, bc, bd);
    }
  }

  const shellGeo = new THREE.BufferGeometry();
  shellGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shellGeo.setIndex(indices);
  shellGeo.computeVertexNormals();

  const whiteShell = new THREE.Mesh(shellGeo, robotWhiteMat);
  whiteShell.castShadow = true;
  whiteShell.receiveShadow = true;
  root.add(whiteShell);

  // Helper to query exact top surface height at any (x, z) on the faceplate!
  const surfaceY = (x, z) => evalHeights(projectToPlanform(x, z)).yTop;

  // --- Sculpted Matte-Black Shoulder Bumper & Trigger Manifold (LB / RB / LT / RT) ---
  const centerTrim = new THREE.Mesh(
    new RoundedBoxGeometry(0.056, 0.015, 0.014, 3, 0.004),
    matteBlackMat
  );
  centerTrim.position.set(0, 0.023, -0.041);
  root.add(centerTrim);

  [-1, 1].forEach((side) => {
    // Curved LB / RB shoulder bumper hugging the top corner contour
    const bumperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.022, 0.025, -0.041),
      new THREE.Vector3(side * 0.04, 0.024, -0.038),
      new THREE.Vector3(side * 0.055, 0.021, -0.031),
    ]);
    const bumper = new THREE.Mesh(
      new THREE.TubeGeometry(bumperCurve, 16, 0.0058, 12, false),
      matteBlackMat
    );
    bumper.scale.set(1, 0.85, 1);
    bumper.castShadow = true;
    root.add(bumper);

    // Curved downward-flared LT / RT Trigger Hooks (rest on the tablet!)
    const trigCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.041, 0.02, -0.037),
      new THREE.Vector3(side * 0.042, 0.009, -0.044),
      new THREE.Vector3(side * 0.042, -0.001, -0.047),
    ]);
    const trigger = new THREE.Mesh(
      new THREE.TubeGeometry(trigCurve, 14, 0.0056, 12, false),
      matteBlackMat
    );
    trigger.scale.set(1.25, 1, 0.85);
    trigger.castShadow = true;
    root.add(trigger);
  });

  // --- Concave Knurled Asymmetric Xbox Thumbsticks ---
  const stickPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.0085, 0.0),
    new THREE.Vector2(0.007, 0.004),
    new THREE.Vector2(0.0031, 0.0048),
    new THREE.Vector2(0.0031, 0.0102),
    new THREE.Vector2(0.0082, 0.012),
    new THREE.Vector2(0.0086, 0.014),
    new THREE.Vector2(0.0074, 0.0144),
    new THREE.Vector2(0.0052, 0.013),
    new THREE.Vector2(0.0, 0.0126),
  ];
  const stickGeo = new THREE.LatheGeometry(stickPts, 36);

  [
    [-0.033, -0.011],
    [0.021, 0.011],
  ].forEach(([sx, sz]) => {
    const sy = surfaceY(sx, sz) - 0.0012;
    const stick = new THREE.Mesh(stickGeo, matteBlackMat);
    stick.position.set(sx, sy, sz);
    stick.castShadow = true;
    root.add(stick);
  });

  // --- Xbox Series X|S Circular Faceted Hybrid Dish D-Pad ---
  const dpX = -0.019;
  const dpZ = 0.012;
  const dpY = surfaceY(dpX, dpZ) + 0.0004;
  const dpadGroup = new THREE.Group();
  dpadGroup.position.set(dpX, dpY, dpZ);

  const dishPts = [
    new THREE.Vector2(0.0, 0.0008),
    new THREE.Vector2(0.0058, 0.0012),
    new THREE.Vector2(0.011, 0.0036),
    new THREE.Vector2(0.0114, 0.0018),
    new THREE.Vector2(0.0, 0.0),
  ];
  const dpadDish = new THREE.Mesh(
    new THREE.LatheGeometry(dishPts, 16),
    new THREE.MeshStandardMaterial({
      color: '#181a20',
      roughness: 0.34,
      metalness: 0.32,
      flatShading: true,
    })
  );
  dpadGroup.add(dpadDish);

  const crossMat = new THREE.MeshStandardMaterial({
    color: '#0d0f13',
    roughness: 0.3,
    metalness: 0.35,
  });
  const crossH = new THREE.Mesh(
    new RoundedBoxGeometry(0.02, 0.0022, 0.0058, 2, 0.0008),
    crossMat
  );
  crossH.position.y = 0.0028;
  dpadGroup.add(crossH);

  const crossV = new THREE.Mesh(
    new RoundedBoxGeometry(0.0058, 0.0022, 0.02, 2, 0.0008),
    crossMat
  );
  crossV.position.y = 0.0028;
  dpadGroup.add(crossV);
  root.add(dpadGroup);

  // --- Glossy Double-Shot A / B / X / Y Face Buttons ---
  const makeAbxyTex = (letter, col) => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = col;
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 32, 34);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  [
    { bx: 0.034, bz: -0.0015, letter: 'A', col: '#22c55e' },
    { bx: 0.0435, bz: -0.011, letter: 'B', col: '#ef4444' },
    { bx: 0.0245, bz: -0.011, letter: 'X', col: '#3b82f6' },
    { bx: 0.034, bz: -0.0205, letter: 'Y', col: '#eab308' },
  ].forEach((b) => {
    const sy = surfaceY(b.bx, b.bz);
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.0042, 0.0042, 24),
      new THREE.MeshPhysicalMaterial({ color: '#111318', roughness: 0.1, clearcoat: 1.0 })
    );
    btn.position.set(b.bx, sy + 0.0004, b.bz);
    root.add(btn);

    const cap = new THREE.Mesh(
      new THREE.CircleGeometry(0.0038, 24),
      new THREE.MeshBasicMaterial({ map: makeAbxyTex(b.letter, b.col) })
    );
    cap.rotation.x = -Math.PI / 2;
    cap.position.set(b.bx, sy + 0.0026, b.bz);
    root.add(cap);
  });

  // --- Authentic Robot-White Flush Xbox Nexus 'X' Button + View / Menu / Share ---
  const makeWhiteNexusTex = () => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e5e9f0';
    ctx.beginPath();
    ctx.arc(32, 32, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(17, 15);
    ctx.quadraticCurveTo(32, 29, 47, 49);
    ctx.moveTo(47, 15);
    ctx.quadraticCurveTo(32, 29, 17, 49);
    ctx.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const ny = surfaceY(0, -0.025);
  const nexusFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.0049, 28),
    new THREE.MeshStandardMaterial({
      map: makeWhiteNexusTex(),
      emissive: '#ffffff',
      emissiveIntensity: 0.25,
      roughness: 0.2,
    })
  );
  nexusFace.rotation.x = -Math.PI / 2;
  nexusFace.position.set(0, ny + 0.0008, -0.025);
  root.add(nexusFace);

  [-0.0105, 0.0105].forEach((vx) => {
    const vy = surfaceY(vx, -0.01);
    const vBtn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0021, 0.0022, 0.0024, 16),
      matteBlackMat
    );
    vBtn.position.set(vx, vy + 0.0004, -0.01);
    root.add(vBtn);
  });

  const shY = surfaceY(0, -0.001);
  const shareBtn = new THREE.Mesh(
    new RoundedBoxGeometry(0.0052, 0.0022, 0.0026, 2, 0.0008),
    matteBlackMat
  );
  shareBtn.position.set(0, shY + 0.0004, -0.001);
  root.add(shareBtn);

  // Tilt controller slightly up at front (+X rot = -0.14 rad) so back triggers & lower palm horn tips rest naturally on the tablet!
  const restingWrapper = new THREE.Group();
  root.position.y = 0.0095;
  root.rotation.x = -0.13;
  restingWrapper.add(root);

  return restingWrapper;
}

// ============================================================================
// 2. MULTI-PANEL PARAMETRIC RAZER WIRELESS MOUSE (VIPER / COBRA PRO)
//    Distinct rear palm shell, V-parting gap, separate overhanging L/R click
//    paddles with concave finger grooves, rubberized grip waist, ribbed scroll
//    wheel, triple-snake Razer RGB palm logo, and subtle non-blinding Chroma!
// ============================================================================
function createRazerSnakeLogoAlphaTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  // Draw crisp 3-fold intertwined Razer serpent emblem in white on transparent background
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';

  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(64, 66);
    ctx.rotate((i * Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.bezierCurveTo(-22, -18, -24, -44, -4, -48);
    ctx.bezierCurveTo(10, -50, 14, -34, 4, -22);
    ctx.stroke();

    // Serpent head flare
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(4, -22);
    ctx.lineTo(12, -26);
    ctx.lineTo(6, -15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return new THREE.CanvasTexture(c);
}

export function buildRazerWirelessMouseModel() {
  const root = new THREE.Group();

  const stealthMatteMat = new THREE.MeshPhysicalMaterial({
    color: '#14161b',
    roughness: 0.44,
    metalness: 0.08,
    clearcoat: 0.06,
    clearcoatRoughness: 0.45,
  });

  const rubberGripMat = new THREE.MeshStandardMaterial({
    color: '#0d0f13',
    roughness: 0.78,
    metalness: 0.02,
  });

  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: '#07080b',
    roughness: 0.6,
  });

  // Shared subtle non-blinding RGB material (kept strictly below bloom blowout!)
  const subtleRgbMat = new THREE.MeshBasicMaterial({
    color: '#22c55e',
    transparent: true,
    opacity: 0.85,
  });

  // Helper: Half-width hourglass contour W(z) for z in [-0.060 (front) .. +0.060 (rear)]
  const halfWidthAtZ = (z) => {
    const u = THREE.MathUtils.clamp(z / 0.06, -1, 1);
    let endCap = 1.0;
    if (u > 0.35) {
      // Smooth rounded elliptical rear palm tail
      const t = (u - 0.35) / 0.65;
      endCap = Math.sqrt(Math.max(0.02, 1 - t * t * 0.96));
    } else if (u < -0.78) {
      // Aggressive angular Razer front nose taper (not round egg!)
      const t = (-u - 0.78) / 0.22;
      endCap = 1.0 - t * 0.24;
    }
    const waistPinch = -0.0044 * Math.exp(-(((u + 0.08) / 0.34) ** 2));
    const rearSwell = 0.0026 * Math.exp(-(((u - 0.38) / 0.35) ** 2));
    return (0.0302 + waistPinch + rearSwell) * endCap;
  };

  // Longitudinal ergonomic height profile H(z)
  const heightAtZ = (z) => {
    const u = THREE.MathUtils.clamp(z / 0.06, -1, 1);
    if (u >= 0.1) {
      // Steep smooth rear palm dome dropping cleanly to z = +0.060
      const t = (u - 0.1) / 0.9;
      return 0.0045 + 0.034 * Math.sqrt(Math.max(0, 1 - t ** 2.15));
    }
    // Sleek low-slung front trigger ramp from peak (u=0.1 -> 0.0385m) down to sharp front lip (u=-1 -> 0.0115m)
    const t = (0.1 - u) / 1.1;
    return 0.0385 - 0.027 * Math.pow(t, 1.18);
  };

  // --- A. Inner Lower Chassis & Textured Side Rubber Grips (z in [-0.056 .. +0.058]) ---
  const baseStepsZ = 44;
  const baseStepsU = 36;
  const basePos = [];
  const baseIdx = [];

  for (let iz = 0; iz <= baseStepsZ; iz++) {
    const z = -0.055 + (iz / baseStepsZ) * 0.113;
    const hw = halfWidthAtZ(z) * 0.965;
    const hMax = heightAtZ(z) * 0.88;
    for (let iu = 0; iu <= baseStepsU; iu++) {
      const ang = (iu / baseStepsU) * Math.PI; // 0 (right) -> PI (left) over arch
      const x = Math.cos(ang) * hw;
      const y = 0.0022 + Math.sin(ang) * (hMax - 0.0022);
      basePos.push(x, y, z);
    }
  }
  const bStride = baseStepsU + 1;
  for (let iz = 0; iz < baseStepsZ; iz++) {
    for (let iu = 0; iu < baseStepsU; iu++) {
      const a = iz * bStride + iu;
      const b = a + 1;
      const c = a + bStride + 1;
      const d = a + bStride;
      baseIdx.push(a, c, d, a, b, c);
    }
  }
  const baseGeo = new THREE.BufferGeometry();
  baseGeo.setAttribute('position', new THREE.Float32BufferAttribute(basePos, 3));
  baseGeo.setIndex(baseIdx);
  baseGeo.computeVertexNormals();
  const baseTub = new THREE.Mesh(baseGeo, rubberGripMat);
  baseTub.castShadow = true;
  root.add(baseTub);

  // Subtle Frosted Bottom Underglow Trim Line (Cobra Pro signature thin base rim!)
  const underPts = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const z = Math.sin(a) * 0.055;
    const hw = halfWidthAtZ(z) * 0.95;
    const x = Math.cos(a) * hw;
    underPts.push(new THREE.Vector3(x, 0.0014, z));
  }
  const underLoop = new THREE.CatmullRomCurve3(underPts, true);
  const underStrip = new THREE.Mesh(
    new THREE.TubeGeometry(underLoop, 56, 0.0008, 6, true),
    subtleRgbMat
  );
  root.add(underStrip);

  // --- B. Rear Sculpted Palm Shell (z from -0.005 back to +0.060, crisp V-seam at front!) ---
  const pStepsZ = 32;
  const pStepsX = 32;
  const palmPos = [];
  const palmIdx = [];
  for (let iz = 0; iz <= pStepsZ; iz++) {
    const tz = iz / pStepsZ;
    for (let ix = 0; ix <= pStepsX; ix++) {
      const sx = (ix / pStepsX) * 2 - 1; // -1 .. +1
      // V-shaped front parting line: center dips back slightly to z = -0.002, sides reach z = -0.008
      const zFront = -0.002 - Math.abs(sx) * 0.006;
      const z = THREE.MathUtils.lerp(zFront, 0.0598, tz);
      const hw = halfWidthAtZ(z);
      const x = sx * hw;
      const hPeak = heightAtZ(z);
      const sideDrop = (sx * sx) * (hPeak - 0.0065);
      const y = Math.max(0.003, hPeak - sideDrop);
      palmPos.push(x, y, z);
    }
  }
  const pStride = pStepsX + 1;
  for (let iz = 0; iz < pStepsZ; iz++) {
    for (let ix = 0; ix < pStepsX; ix++) {
      const a = iz * pStride + ix;
      const b = a + 1;
      const c = a + pStride + 1;
      const d = a + pStride;
      palmIdx.push(a, d, c, a, c, b);
    }
  }
  const palmGeo = new THREE.BufferGeometry();
  palmGeo.setAttribute('position', new THREE.Float32BufferAttribute(palmPos, 3));
  palmGeo.setIndex(palmIdx);
  palmGeo.computeVertexNormals();
  const palmShell = new THREE.Mesh(palmGeo, stealthMatteMat);
  palmShell.castShadow = true;
  palmShell.receiveShadow = true;
  root.add(palmShell);

  // --- C. Separate Overhanging Left & Right Click Trigger Paddles (z from -0.009 to -0.060) ---
  [-1, 1].forEach((side) => {
    const cStepsZ = 24;
    const cStepsX = 16;
    const cPos = [];
    const cIdx = [];

    for (let iz = 0; iz <= cStepsZ; iz++) {
      const tz = iz / cStepsZ;
      for (let ix = 0; ix <= cStepsX; ix++) {
        const tx = ix / cStepsX; // 0 (inner wheel gap) -> 1 (outer edge)
        const zBack = -0.0035 - tx * 0.0055; // Matches V-seam with 1.5mm dark gap!
        const zFront = -0.0595 + (1 - tx) * 0.002; // Slight angular Razer flare!
        const z = THREE.MathUtils.lerp(zBack, zFront, tz);

        const innerX = z < -0.015 ? 0.0062 : 0.0012; // Widens around scroll wheel island!
        const outerX = halfWidthAtZ(z) * 0.98;
        const xAbs = THREE.MathUtils.lerp(innerX, outerX, tx);
        const x = side * xAbs;

        const hPeak = heightAtZ(z);
        const normX = xAbs / Math.max(0.01, outerX);
        // Subtle concave Razer comfort finger trough centered at tx ~ 0.48
        const fingerGroove = Math.sin(tx * Math.PI) * 0.0016 * (0.3 + 0.7 * tz);
        const y = hPeak - normX * normX * 0.0095 - fingerGroove;
        cPos.push(x, y, z);
      }
    }
    const cStride = cStepsX + 1;
    for (let iz = 0; iz < cStepsZ; iz++) {
      for (let ix = 0; ix < cStepsX; ix++) {
        const a = iz * cStride + ix;
        const b = a + 1;
        const c = a + cStride + 1;
        const d = a + cStride;
        if (side > 0) {
          cIdx.push(a, c, d, a, b, c);
        } else {
          cIdx.push(a, d, c, a, c, b);
        }
      }
    }
    const clickGeo = new THREE.BufferGeometry();
    clickGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    clickGeo.setIndex(cIdx);
    clickGeo.computeVertexNormals();
    const paddle = new THREE.Mesh(clickGeo, stealthMatteMat);
    paddle.castShadow = true;
    paddle.receiveShadow = true;
    root.add(paddle);
  });

  // --- D. Center Scroll-Wheel Island, Tactile Ribbed Wheel & DPI Button ---
  const wheelBay = new THREE.Mesh(
    new RoundedBoxGeometry(0.011, 0.008, 0.042, 2, 0.0015),
    darkRecessMat
  );
  wheelBay.position.set(0, 0.018, -0.035);
  wheelBay.rotation.x = -0.36;
  root.add(wheelBay);

  const wheelRubber = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0086, 0.0086, 0.0058, 24),
    rubberGripMat
  );
  wheelRubber.rotation.z = Math.PI / 2;
  wheelRubber.position.set(0, 0.0195, -0.037);
  root.add(wheelRubber);

  [-0.003, 0.003].forEach((wx) => {
    const wheelRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.0076, 0.00055, 8, 24),
      subtleRgbMat
    );
    wheelRing.rotation.y = Math.PI / 2;
    wheelRing.position.set(wx, 0.0195, -0.037);
    root.add(wheelRing);
  });

  // Tiny glossy DPI cycle button behind scroll wheel
  const dpiBtn = new THREE.Mesh(
    new RoundedBoxGeometry(0.0042, 0.0025, 0.0075, 2, 0.0008),
    new THREE.MeshPhysicalMaterial({ color: '#0b0d11', roughness: 0.15, clearcoat: 0.9 })
  );
  dpiBtn.position.set(0, 0.0342, -0.014);
  dpiBtn.rotation.x = -0.25;
  root.add(dpiBtn);

  // Two Glossy Contoured Left-Side Thumb Buttons
  [-0.016, 0.003].forEach((tz) => {
    const hw = halfWidthAtZ(tz) * 0.965;
    const sideBtn = new THREE.Mesh(
      new RoundedBoxGeometry(0.0022, 0.0042, 0.0155, 2, 0.0009),
      new THREE.MeshPhysicalMaterial({ color: '#0b0d12', roughness: 0.14, clearcoat: 0.9 })
    );
    sideBtn.position.set(-hw, 0.0185, tz);
    root.add(sideBtn);
  });

  // --- E. Crisp Razer Triple-Headed Serpent RGB Logo on Rear Palm Slope ---
  const logoZ = 0.029;
  const logoY = heightAtZ(logoZ) + 0.00035;
  const dzSlope = (heightAtZ(logoZ - 0.002) - heightAtZ(logoZ + 0.002)) / 0.004;
  const slopeAngle = Math.atan(dzSlope);

  const logoRgbMat = new THREE.MeshBasicMaterial({
    map: createRazerSnakeLogoAlphaTexture(),
    color: '#22c55e',
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const palmLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.0125, 0.0125),
    logoRgbMat
  );
  palmLogo.rotation.x = -Math.PI / 2 + slopeAngle;
  palmLogo.position.set(0, logoY, logoZ);
  root.add(palmLogo);

  const setRgbColor = (color, pulseOpacity) => {
    subtleRgbMat.color.copy(color);
    subtleRgbMat.opacity = 0.25 + 0.58 * pulseOpacity;
    logoRgbMat.color.copy(color);
    logoRgbMat.opacity = 0.32 + 0.62 * pulseOpacity;
  };

  return { group: root, setRgbColor };
}

// ============================================================================
// 3. RAZER SHINE-THROUGH MECHANICAL KEYBOARD
//    - Tapered pyramid-frustum OEM keycaps!
//    - RGB shines strictly THROUGH the laser-etched letters on top of each key!
//    - Space between keys is dark matte aluminum (NOT a blinding neon puddle!)
// ============================================================================
export function buildRazerKeyboardModel() {
  const kbGroup = new THREE.Group();

  const aluminumDeckMat = new THREE.MeshPhysicalMaterial({
    color: '#101217',
    roughness: 0.42,
    metalness: 0.68,
    clearcoat: 0.06,
  });

  // Main TKL Anodized Aluminum Chassis
  const kbCase = new THREE.Mesh(
    new RoundedBoxGeometry(0.358, 0.016, 0.138, 4, 0.0035),
    aluminumDeckMat
  );
  kbCase.position.set(0, 0.0085, -0.014);
  kbCase.rotation.x = 0.065;
  kbCase.castShadow = true;
  kbCase.receiveShadow = true;
  kbGroup.add(kbCase);

  // Dark matte switch plate well (NO glowing puddle between keys!)
  const darkSwitchPlate = new THREE.Mesh(
    new PlaneOrBoxWell(0.34, 0.118),
    new THREE.MeshStandardMaterial({ color: '#08090c', roughness: 0.85 })
  );
  darkSwitchPlate.rotation.x = -Math.PI / 2 + 0.065;
  darkSwitchPlate.position.set(0, 0.0168, -0.014);
  kbGroup.add(darkSwitchPlate);

  // Plush Magnetic Black Leatherette Wrist Rest
  const wristRest = new THREE.Mesh(
    new RoundedBoxGeometry(0.358, 0.013, 0.066, 5, 0.0055),
    new THREE.MeshStandardMaterial({ color: '#14161c', roughness: 0.74 })
  );
  wristRest.position.set(0, 0.0062, 0.088);
  wristRest.rotation.x = 0.05;
  wristRest.castShadow = true;
  wristRest.receiveShadow = true;
  kbGroup.add(wristRest);

  // Top-Right Knurled Razer Media Volume Roller + Media Mute Buttons
  const rollerMat = new THREE.MeshStandardMaterial({
    color: '#262a33',
    metalness: 0.88,
    roughness: 0.28,
  });
  const mediaRoller = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0052, 0.0052, 0.03, 24),
    rollerMat
  );
  mediaRoller.rotation.z = Math.PI / 2;
  mediaRoller.position.set(0.148, 0.0215, -0.065);
  kbGroup.add(mediaRoller);

  [0.108, 0.121].forEach((mx) => {
    const mBtn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.0038, 16),
      rollerMat
    );
    mBtn.position.set(mx, 0.0205, -0.065);
    kbGroup.add(mBtn);
  });

  // Define Full TKL Key Layout with Actual Legends!
  const rowsSpec = [
    {
      z: -0.065,
      keys: [
        ['ESC', -0.158, 1.0],
        ['F1', -0.126, 0.95], ['F2', -0.109, 0.95], ['F3', -0.092, 0.95], ['F4', -0.075, 0.95],
        ['F5', -0.05, 0.95], ['F6', -0.033, 0.95], ['F7', -0.016, 0.95], ['F8', 0.001, 0.95],
        ['F9', 0.026, 0.95], ['F10', 0.043, 0.95], ['F11', 0.06, 0.95], ['F12', 0.077, 0.95],
      ],
    },
    {
      z: -0.042,
      keys: [
        ['~', -0.159, 1.0], ['1', -0.141, 1.0], ['2', -0.123, 1.0], ['3', -0.105, 1.0],
        ['4', -0.087, 1.0], ['5', -0.069, 1.0], ['6', -0.051, 1.0], ['7', -0.033, 1.0],
        ['8', -0.015, 1.0], ['9', 0.003, 1.0], ['0', 0.021, 1.0], ['-', 0.039, 1.0],
        ['=', 0.057, 1.0], ['BKSP', 0.084, 1.85],
        ['INS', 0.123, 0.95], ['HM', 0.141, 0.95], ['PU', 0.159, 0.95],
      ],
    },
    {
      z: -0.023,
      keys: [
        ['TAB', -0.154, 1.45], ['Q', -0.131, 1.0], ['W', -0.113, 1.0], ['E', -0.095, 1.0],
        ['R', -0.077, 1.0], ['T', -0.059, 1.0], ['Y', -0.041, 1.0], ['U', -0.023, 1.0],
        ['I', -0.005, 1.0], ['O', 0.013, 1.0], ['P', 0.031, 1.0], ['[', 0.049, 1.0],
        [']', 0.067, 1.0], ['\\', 0.088, 1.35],
        ['DEL', 0.123, 0.95], ['END', 0.141, 0.95], ['PD', 0.159, 0.95],
      ],
    },
    {
      z: -0.004,
      keys: [
        ['CAPS', -0.151, 1.75], ['A', -0.125, 1.0], ['S', -0.107, 1.0], ['D', -0.089, 1.0],
        ['F', -0.071, 1.0], ['G', -0.053, 1.0], ['H', -0.035, 1.0], ['J', -0.017, 1.0],
        ['K', 0.001, 1.0], ['L', 0.019, 1.0], [';', 0.037, 1.0], ["'", 0.055, 1.0],
        ['ENTER', 0.082, 1.95],
      ],
    },
    {
      z: 0.015,
      keys: [
        ['SHIFT', -0.147, 2.15], ['Z', -0.117, 1.0], ['X', -0.099, 1.0], ['C', -0.081, 1.0],
        ['V', -0.063, 1.0], ['B', -0.045, 1.0], ['N', -0.027, 1.0], ['M', -0.009, 1.0],
        [',', 0.009, 1.0], ['.', 0.027, 1.0], ['/', 0.045, 1.0], ['SHIFT', 0.078, 2.4],
        ['↑', 0.141, 0.98],
      ],
    },
    {
      z: 0.034,
      keys: [
        ['CTRL', -0.156, 1.25], ['WIN', -0.133, 1.15], ['ALT', -0.111, 1.15],
        ['—', -0.038, 5.8],
        ['ALT', 0.036, 1.15], ['FN', 0.058, 1.15], ['≡', 0.079, 1.1], ['CTRL', 0.1, 1.15],
        ['←', 0.123, 0.98], ['↓', 0.141, 0.98], ['→', 0.159, 0.98],
      ],
    },
  ];

  // Build ONE combined single-draw-call BufferGeometry of tapered OEM frustum keycaps,
  // plus a crisp high-DPI Shine-Through Legend Atlas mapped ONLY onto the keycap top dishes!
  const atlasW = 1024;
  const atlasH = 384;
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = atlasW;
  maskCanvas.height = atlasH;
  const mCtx = maskCanvas.getContext('2d');
  mCtx.fillStyle = '#000000';
  mCtx.fillRect(0, 0, atlasW, atlasH);

  // Dynamic colored emissive canvas driven by maskCanvas * RGB gradient!
  const liveCanvas = document.createElement('canvas');
  liveCanvas.width = atlasW;
  liveCanvas.height = atlasH;
  const lCtx = liveCanvas.getContext('2d');
  const emissiveTex = new THREE.CanvasTexture(liveCanvas);
  emissiveTex.colorSpace = THREE.SRGBColorSpace;
  emissiveTex.anisotropy = 8;

  const xMin = -0.172, xMax = 0.172;
  const zMin = -0.076, zMax = 0.046;

  const toU = (x) => (x - xMin) / (xMax - xMin);
  const toV = (z) => 1.0 - (z - zMin) / (zMax - zMin);

  mCtx.fillStyle = '#ffffff';
  mCtx.textAlign = 'center';
  mCtx.textBaseline = 'middle';

  const keyPos = [];
  const keyUvs = [];
  const keyIdx = [];

  rowsSpec.forEach((row) => {
    row.keys.forEach(([label, kx, kw]) => {
      // Paint crisp shine-through legend into maskCanvas at exact (kx, row.z)
      const px = toU(kx) * atlasW;
      const py = (1.0 - toV(row.z)) * atlasH;
      mCtx.font = label.length > 2 ? 'bold 11px sans-serif' : 'bold 16px sans-serif';
      mCtx.fillText(label, px, py);

      // Build tapered pyramid-frustum OEM keycap at (kx, row.z) tilted by 0.065 rad!
      const baseHalfW = (0.0156 * kw) / 2;
      const baseHalfD = 0.0156 / 2;
      const topHalfW = Math.max(0.004, baseHalfW - 0.0022);
      const topHalfD = baseHalfD - 0.0022;
      const kh = 0.0074;

      const cy0 = 0.0168 - (row.z + 0.014) * 0.065;
      const cosT = Math.cos(0.065);
      const sinT = Math.sin(0.065);

      const xform = (lx, ly, lz) => [
        kx + lx,
        cy0 + ly * cosT - lz * sinT,
        row.z + ly * sinT + lz * cosT,
      ];

      const b0 = xform(-baseHalfW, 0, -baseHalfD);
      const b1 = xform(baseHalfW, 0, -baseHalfD);
      const b2 = xform(baseHalfW, 0, baseHalfD);
      const b3 = xform(-baseHalfW, 0, baseHalfD);

      const t0 = xform(-topHalfW, kh, -topHalfD);
      const t1 = xform(topHalfW, kh, -topHalfD);
      const t2 = xform(topHalfW, kh, topHalfD);
      const t3 = xform(-topHalfW, kh, topHalfD);

      const baseV = keyPos.length / 3;

      // 4 dark side-skirt quads (UV mapped to corner (0,0) which is pure black -> ZERO side bleed!)
      const sideQuads = [
        [b0, b1, t1, t0], // back
        [b1, b2, t2, t1], // right
        [b2, b3, t3, t2], // front
        [b3, b0, t0, t3], // left
      ];
      sideQuads.forEach(([q0, q1, q2, q3], sIdx) => {
        const vi = baseV + sIdx * 4;
        keyPos.push(...q0, ...q1, ...q2, ...q3);
        keyUvs.push(0, 0, 0, 0, 0, 0, 0, 0);
        keyIdx.push(vi, vi + 2, vi + 1, vi, vi + 3, vi + 2);
      });

      // Top face quad (UV mapped directly to the shine-through legend atlas!)
      const topVi = baseV + 16;
      keyPos.push(...t0, ...t1, ...t2, ...t3);
      keyUvs.push(
        toU(kx - topHalfW), toV(row.z - topHalfD),
        toU(kx + topHalfW), toV(row.z - topHalfD),
        toU(kx + topHalfW), toV(row.z + topHalfD),
        toU(kx - topHalfW), toV(row.z + topHalfD)
      );
      keyIdx.push(topVi, topVi + 3, topVi + 2, topVi, topVi + 2, topVi + 1);
    });
  });

  const allKeysGeo = new THREE.BufferGeometry();
  allKeysGeo.setAttribute('position', new THREE.Float32BufferAttribute(keyPos, 3));
  allKeysGeo.setAttribute('uv', new THREE.Float32BufferAttribute(keyUvs, 2));
  allKeysGeo.setIndex(keyIdx);
  allKeysGeo.computeVertexNormals();

  const keycapPbtMat = new THREE.MeshStandardMaterial({
    color: '#161920',
    roughness: 0.54,
    metalness: 0.05,
    emissive: '#ffffff',
    emissiveMap: emissiveTex,
    emissiveIntensity: 0.75,
  });

  const keysMesh = new THREE.Mesh(allKeysGeo, keycapPbtMat);
  keysMesh.castShadow = true;
  keysMesh.receiveShadow = true;
  kbGroup.add(keysMesh);

  // Subtle front Razer 3-snake pip on bevel above wrist rest
  const frontLogoMat = new THREE.MeshBasicMaterial({
    map: createRazerSnakeLogoAlphaTexture(),
    color: '#22c55e',
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const frontLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.0085, 0.0085),
    frontLogoMat
  );
  frontLogo.rotation.x = -Math.PI / 2 + 0.065;
  frontLogo.position.set(0, 0.0176, 0.047);
  kbGroup.add(frontLogo);

  let lastUpdate = -1;
  const updateRgb = (elapsed, c1Hex, c2Hex, pulseFactor) => {
    keycapPbtMat.emissiveIntensity = 0.28 + 0.62 * pulseFactor;
    frontLogoMat.color.set(c1Hex);
    frontLogoMat.opacity = 0.28 + 0.58 * pulseFactor;

    if (elapsed - lastUpdate > 0.06) {
      lastUpdate = elapsed;
      lCtx.globalCompositeOperation = 'source-over';
      lCtx.clearRect(0, 0, atlasW, atlasH);
      lCtx.drawImage(maskCanvas, 0, 0);

      // Tint ONLY the white key legends with the smooth Chroma RGB gradient!
      lCtx.globalCompositeOperation = 'source-in';
      const grad = lCtx.createLinearGradient(0, 0, atlasW, 0);
      grad.addColorStop(0, c1Hex);
      grad.addColorStop(0.5, c2Hex);
      grad.addColorStop(1, c1Hex);
      lCtx.fillStyle = grad;
      lCtx.fillRect(0, 0, atlasW, atlasH);

      lCtx.globalCompositeOperation = 'destination-over';
      lCtx.fillStyle = '#000000';
      lCtx.fillRect(0, 0, atlasW, atlasH);
      emissiveTex.needsUpdate = true;
    }
  };

  return { group: kbGroup, updateRgb };
}

function PlaneOrBoxWell(w, h) {
  return new THREE.PlaneGeometry(w, h);
}
