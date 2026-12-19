import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createHueWallGlowMaterial } from './shaders.js';
import {
  createPlasterPbrMaps,
  createWovenClothPbrMaps,
  createAnodizedMetalRoughnessMap,
  createContactShadow,
} from './realismHelpers.js';

function buildGalleryFrame({ width, height, artTexture, frameMat, matBoardMat, glassMat }) {
  const frameGroup = new THREE.Group();
  const depth = 0.022;
  const border = 0.014;

  // Soft wall contact ambient occlusion shadow behind frame
  const wallShadow = createContactShadow({
    width: width + 0.036,
    depth: height + 0.04,
    opacity: 0.6,
    roundness: 0.14,
    wallMode: true,
  });
  wallShadow.position.set(0.005, -0.007, -depth / 2 + 0.0005);
  frameGroup.add(wallShadow);

  // Matte-black aluminum outer frame box
  const backing = new THREE.Mesh(
    new RoundedBoxGeometry(width, height, depth, 2, 0.002),
    frameMat
  );
  backing.castShadow = true;
  backing.receiveShadow = true;
  frameGroup.add(backing);

  // Museum charcoal mat board inset
  const innerW = width - border * 2;
  const innerH = height - border * 2;
  const matBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(innerW, innerH),
    matBoardMat
  );
  matBoard.position.z = depth / 2 + 0.0004;
  frameGroup.add(matBoard);

  // Fine off-white museum bevel core line around the print
  const artPad = 0.018;
  const artW = innerW - artPad * 2;
  const artH = innerH - artPad * 2;

  const coreBevel = new THREE.Mesh(
    new THREE.PlaneGeometry(artW + 0.003, artH + 0.003),
    new THREE.MeshBasicMaterial({ color: '#cbd5e1' })
  );
  coreBevel.position.z = depth / 2 + 0.0008;
  frameGroup.add(coreBevel);

  // High-resolution poster print (MeshStandardMaterial so it responds subtly to Hue RGB bias light!)
  const artPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(artW, artH),
    new THREE.MeshStandardMaterial({
      map: artTexture,
      roughness: 0.58,
      metalness: 0.02,
    })
  );
  artPlane.position.z = depth / 2 + 0.0012;
  frameGroup.add(artPlane);

  // Low-iron gallery acrylic glaze catching soft specular highlights
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(innerW, innerH),
    glassMat
  );
  glass.position.z = depth / 2 + 0.0018;
  frameGroup.add(glass);

  return frameGroup;
}

export function createEnvironment({ walnutTex, posters }) {
  const group = new THREE.Group();

  const walnutMat = new THREE.MeshPhysicalMaterial({
    map: walnutTex,
    bumpMap: walnutTex,
    bumpScale: 0.0038,
    roughnessMap: walnutTex,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.2,
    clearcoatRoughness: 0.38,
  });

  const darkTimberMat = new THREE.MeshStandardMaterial({
    map: walnutTex,
    bumpMap: walnutTex,
    bumpScale: 0.005,
    roughnessMap: walnutTex,
    color: '#756050',
    roughness: 0.62,
  });

  const clothMaps = createWovenClothPbrMaps();
  const plasterMaps = createPlasterPbrMaps();
  const metalRoughness = createAnodizedMetalRoughnessMap();

  const wallMat = new THREE.MeshStandardMaterial({
    color: '#13161f',
    normalMap: plasterMaps.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: plasterMaps.roughnessMap,
    roughness: 0.92,
    metalness: 0.02,
  });

  // --- 1. Solid Micro-Textured Wall Behind Monitors & Surrounding Room ---
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 3.8),
    wallMat
  );
  backWall.position.set(0, 1.8, -0.42);
  backWall.receiveShadow = true;
  group.add(backWall);

  const sideLeft = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3.8), wallMat);
  sideLeft.rotation.y = Math.PI / 2;
  sideLeft.position.set(-3.1, 1.8, 1.4);
  group.add(sideLeft);

  const sideRight = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3.8), wallMat);
  sideRight.rotation.y = -Math.PI / 2;
  sideRight.position.set(3.1, 1.8, 1.4);
  group.add(sideRight);

  const floorPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 4.5),
    darkTimberMat
  );
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.set(0, 0, 1.4);
  floorPlane.receiveShadow = true;
  group.add(floorPlane);

  // --- 2. 5-Frame Gallery Wall Behind the Monitors ---
  //   Left: Evangelion (EVA-01)        | Middle-Top: Cyberpunk 2077 (16:9)     | Right: Evangelion (EVA-02/EoE)
  //                                    | Middle-Bottom: Alien & Donnie Darko   |
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#0d0f14',
    roughness: 0.38,
    metalness: 0.55,
  });
  const matBoardMat = new THREE.MeshStandardMaterial({
    color: '#171922',
    roughness: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.055,
    roughness: 0.1,
    metalness: 0.1,
    clearcoat: 1.0,
  });

  const frameSpecs = [
    // Left: Evangelion Unit-01 (vertical 3:4)
    { x: -0.585, y: 1.585, w: 0.43, h: 0.573, tex: posters.evaLeft },
    // Right: Evangelion Unit-02 / End of Evangelion (vertical 3:4)
    { x: 0.585, y: 1.585, w: 0.43, h: 0.573, tex: posters.evaRight },
    // Middle-Top: Cyberpunk 2077 (wide 16:9)
    { x: 0.0, y: 1.795, w: 0.64, h: 0.36, tex: posters.cyberpunk },
    // Middle-Bottom-Left: Alien (vertical 3:4)
    { x: -0.17, y: 1.385, w: 0.3, h: 0.395, tex: posters.alien },
    // Middle-Bottom-Right: Donnie Darko (vertical 3:4)
    { x: 0.17, y: 1.385, w: 0.3, h: 0.395, tex: posters.donnie },
  ];

  frameSpecs.forEach((spec) => {
    const f = buildGalleryFrame({
      width: spec.w,
      height: spec.h,
      artTexture: spec.tex,
      frameMat,
      matBoardMat,
      glassMat,
    });
    f.position.set(spec.x, spec.y, -0.408);
    group.add(f);
  });

  // --- 3. Philips Hue RGB Ambient Bias Lighting Behind the Monitors ---
  // Diffused dual-zone wall aura plane flush against back wall behind the monitors
  const hueWallMat = createHueWallGlowMaterial();
  const hueWallPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 1.55),
    hueWallMat
  );
  hueWallPlane.position.set(0, 1.18, -0.417);
  group.add(hueWallPlane);

  // Real subtle PointLights behind Left & Right monitors (soft ambient bias light, not blinding!)
  const hueLightLeft = new THREE.PointLight('#8b5cf6', 1.1, 2.2, 1.5);
  hueLightLeft.position.set(-0.36, 1.06, -0.29);
  group.add(hueLightLeft);

  const hueLightRight = new THREE.PointLight('#0ea5e9', 1.1, 2.2, 1.5);
  hueLightRight.position.set(0.36, 1.06, -0.29);
  group.add(hueLightRight);

  const hueLightTop = new THREE.PointLight('#d946ef', 0.65, 2.0, 1.5);
  hueLightTop.position.set(0.0, 1.22, -0.31);
  group.add(hueLightTop);

  // --- 4. Walnut Desk (1.64m x 0.80m) + Full-Table XXL Desk Mousepad ---
  const deskGroup = new THREE.Group();

  const tabletop = new THREE.Mesh(
    new RoundedBoxGeometry(1.64, 0.04, 0.8, 6, 0.01),
    walnutMat
  );
  tabletop.position.set(0, 0.72, 0.04);
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  deskGroup.add(tabletop);

  const legMetalMat = new THREE.MeshStandardMaterial({
    color: '#14161c',
    roughness: 0.42,
    metalness: 0.78,
  });
  [
    [-0.73, -0.28],
    [0.73, -0.28],
    [-0.73, 0.36],
    [0.73, 0.36],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(
      new RoundedBoxGeometry(0.048, 0.7, 0.048, 3, 0.008),
      legMetalMat
    );
    leg.position.set(lx, 0.35, lz);
    leg.castShadow = true;
    deskGroup.add(leg);
  });

  // Big Full-Table Mousepad covering ~93% of the walnut table
  const bigPadShadow = createContactShadow({
    width: 1.575,
    depth: 0.76,
    opacity: 0.42,
    roundness: 0.08,
    y: 0.7403,
  });
  bigPadShadow.position.z = 0.04;
  deskGroup.add(bigPadShadow);

  const bigPadStitch = new THREE.Mesh(
    new RoundedBoxGeometry(1.55, 0.0038, 0.736, 4, 0.012),
    new THREE.MeshStandardMaterial({ color: '#1b1e26', roughness: 0.88 })
  );
  bigPadStitch.position.set(0, 0.7419, 0.04);
  bigPadStitch.receiveShadow = true;
  deskGroup.add(bigPadStitch);

  const bigPadCloth = new THREE.Mesh(
    new RoundedBoxGeometry(1.536, 0.0042, 0.722, 4, 0.01),
    new THREE.MeshStandardMaterial({
      color: '#111318',
      normalMap: clothMaps.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: clothMaps.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  bigPadCloth.position.set(0, 0.742, 0.04);
  bigPadCloth.receiveShadow = true;
  deskGroup.add(bigPadCloth);

  group.add(deskGroup);

  // --- 5. Soft Key & Rim Room Lighting (Warm Desk Key + Cool Fill so 3D form pops!) ---
  const keySpot = new THREE.SpotLight(
    '#ffd8b8',
    4.6,
    7.5,
    Math.PI / 2.5,
    0.78,
    1.35
  );
  keySpot.position.set(-1.35, 1.95, 1.45);
  keySpot.target.position.set(0.08, 0.76, 0.05);
  keySpot.castShadow = true;
  keySpot.shadow.mapSize.set(2048, 2048);
  keySpot.shadow.camera.near = 0.6;
  keySpot.shadow.camera.far = 4.2;
  keySpot.shadow.bias = -0.00025;
  keySpot.shadow.normalBias = 0.012;
  keySpot.shadow.radius = 2.6;
  group.add(keySpot);
  group.add(keySpot.target);

  const rightRim = new THREE.DirectionalLight('#93c5fd', 0.55);
  rightRim.position.set(1.8, 1.7, 1.3);
  group.add(rightRim);

  const colL = new THREE.Color();
  const colR = new THREE.Color();
  const colC = new THREE.Color();

  const update = (elapsed) => {
    // Smooth Philips Hue dual-zone RGB ambient cycle behind the monitors
    const h1 = (0.76 + elapsed * 0.032) % 1.0; // Violet -> Magenta -> Cyan -> Blue
    const h2 = (h1 + 0.24) % 1.0;
    const hMid = (h1 + 0.12) % 1.0;

    colL.setHSL(h1, 0.88, 0.56);
    colR.setHSL(h2, 0.88, 0.54);
    colC.setHSL(hMid, 0.85, 0.55);

    const pulse = 0.92 + 0.12 * Math.sin(elapsed * 1.3);

    hueLightLeft.color.copy(colL);
    hueLightRight.color.copy(colR);
    hueLightTop.color.copy(colC);

    hueLightLeft.intensity = 1.1 * pulse;
    hueLightRight.intensity = 1.1 * pulse;
    hueLightTop.intensity = 0.65 * pulse;

    hueWallMat.uniforms.uColorLeft.value.copy(colL);
    hueWallMat.uniforms.uColorRight.value.copy(colR);
    hueWallMat.uniforms.uColorCenter.value.copy(colC);
    hueWallMat.uniforms.uIntensity.value = pulse;

    return colC;
  };

  return { group, clothMaps, metalRoughness, update };
}
