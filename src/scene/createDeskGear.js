import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createEspressoMaterial,
  createCoffeeSteamMaterial,
} from './shaders.js';
import {
  buildXboxControllerModel,
  buildRazerWirelessMouseModel,
  buildRazerKeyboardModel,
} from './hardwareModels.js';
import { createContactShadow } from './realismHelpers.js';

export function createDeskGear({ clothMaps, metalRoughness }) {
  const group = new THREE.Group();

  // =========================================================================
  // 1. IN BETWEEN THE MONITORS: Single-Color Blueish IKEA Mug (Half-Full & Steaming Hot!)
  // =========================================================================
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.set(0.0, 0.744, -0.105);

  coffeeGroup.add(
    createContactShadow({
      width: 0.126,
      depth: 0.126,
      opacity: 0.55,
      roundness: 0.92,
      y: 0.00035,
    })
  );
  coffeeGroup.add(
    createContactShadow({
      width: 0.092,
      depth: 0.092,
      opacity: 0.5,
      roundness: 0.92,
      y: 0.0056,
    })
  );

  const coasterCork = new THREE.Mesh(
    new THREE.CylinderGeometry(0.053, 0.053, 0.0022, 36),
    new THREE.MeshStandardMaterial({ color: '#6e492d', roughness: 0.88 })
  );
  coasterCork.position.y = 0.0011;
  coffeeGroup.add(coasterCork);

  const coasterTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0525, 0.053, 0.0032, 36),
    new THREE.MeshStandardMaterial({ color: '#1b1e26', roughness: 0.65 })
  );
  coasterTop.position.y = 0.0038;
  coasterTop.castShadow = true;
  coasterTop.receiveShadow = true;
  coffeeGroup.add(coasterTop);

  const ikeaBlueMat = new THREE.MeshPhysicalMaterial({
    color: '#51718a',
    roughnessMap: metalRoughness,
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28,
  });

  // IKEA FÄRGKLAR 37cl mug with deep inner cavity sculpted down to y = 0.044m (for Half-Cup coffee!)
  const mugProfile = [
    new THREE.Vector2(0.0, 0.0055),
    new THREE.Vector2(0.0385, 0.0055),
    new THREE.Vector2(0.04, 0.012),
    new THREE.Vector2(0.0435, 0.095),
    new THREE.Vector2(0.0415, 0.0975),
    new THREE.Vector2(0.0392, 0.095),
    new THREE.Vector2(0.0355, 0.045), // Deep inner blue stoneware wall visible above half-cup coffee!
    new THREE.Vector2(0.0, 0.045),
  ];
  const ikeaMug = new THREE.Mesh(
    new THREE.LatheGeometry(mugProfile, 64),
    ikeaBlueMat
  );
  ikeaMug.castShadow = true;
  ikeaMug.receiveShadow = true;
  coffeeGroup.add(ikeaMug);

  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0422, 0.081, 0),
    new THREE.Vector3(0.064, 0.08, 0),
    new THREE.Vector3(0.068, 0.054, 0),
    new THREE.Vector3(0.061, 0.028, 0),
    new THREE.Vector3(0.0398, 0.026, 0),
  ]);
  const mugHandle = new THREE.Mesh(
    new THREE.TubeGeometry(handleCurve, 36, 0.0055, 16, false),
    ikeaBlueMat
  );
  mugHandle.castShadow = true;
  ikeaMug.rotation.y = -0.38;
  mugHandle.rotation.y = -0.38;
  coffeeGroup.add(mugHandle);

  // Half-cup hot dark coffee at y = 0.049m (halfway inside the 0.0975m tall mug!)
  const espressoMat = createEspressoMaterial();
  const espressoDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.0365, 48),
    espressoMat
  );
  espressoDisc.rotation.x = -Math.PI / 2;
  espressoDisc.position.y = 0.049;
  coffeeGroup.add(espressoDisc);

  // 4 Steaming-Hot Volumetric Vapour Plumes rising from inside the half-cup up past the monitors!
  const steamMats = [
    createCoffeeSteamMaterial(0.0),
    createCoffeeSteamMaterial(1.9),
    createCoffeeSteamMaterial(3.8),
    createCoffeeSteamMaterial(5.4),
  ];
  [0, Math.PI / 4, Math.PI / 2, (Math.PI * 3) / 4].forEach((ry, idx) => {
    const steam = new THREE.Mesh(
      new THREE.PlaneGeometry(0.095, 0.31, 8, 20),
      steamMats[idx]
    );
    steam.position.set(0, 0.205, 0);
    steam.rotation.y = ry;
    coffeeGroup.add(steam);
  });

  group.add(coffeeGroup);

  // =========================================================================
  // 2. SMALL MOUSEPAD + MULTI-PANEL WIRELESS RAZER MOUSE (Subtle Pulsing RGB)
  // =========================================================================
  const smallPadGroup = new THREE.Group();
  smallPadGroup.position.set(0.315, 0.7442, 0.21);

  smallPadGroup.add(
    createContactShadow({
      width: 0.276,
      depth: 0.236,
      opacity: 0.48,
      roundness: 0.16,
      y: 0.0003,
    })
  );

  const smallPadBase = new THREE.Mesh(
    new RoundedBoxGeometry(0.255, 0.0032, 0.215, 4, 0.006),
    new THREE.MeshStandardMaterial({
      color: '#0b0d12',
      normalMap: clothMaps?.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: clothMaps?.roughnessMap,
      roughness: 0.72,
    })
  );
  smallPadBase.position.y = 0.0016;
  smallPadBase.receiveShadow = true;
  smallPadBase.castShadow = true;
  smallPadGroup.add(smallPadBase);

  const smallPadEdge = new THREE.Mesh(
    new RoundedBoxGeometry(0.259, 0.0026, 0.219, 4, 0.007),
    new THREE.MeshStandardMaterial({ color: '#1b1f29', roughness: 0.85 })
  );
  smallPadEdge.position.y = 0.0013;
  smallPadGroup.add(smallPadEdge);

  const mouseAo = createContactShadow({
    width: 0.076,
    depth: 0.132,
    opacity: 0.65,
    roundness: 0.82,
    y: 0.0035,
  });
  mouseAo.position.set(0.004, 0.0035, -0.004);
  mouseAo.rotation.z = 0.05;
  smallPadGroup.add(mouseAo);

  const razerMouse = buildRazerWirelessMouseModel();
  razerMouse.group.position.set(0.004, 0.0032, -0.004);
  razerMouse.group.rotation.y = 0.05;
  smallPadGroup.add(razerMouse.group);

  // Very subtle mousepad ambient micro-light under the mouse (never blinding!)
  const mouseMicroLight = new THREE.PointLight('#22c55e', 0.14, 0.16, 1.8);
  mouseMicroLight.position.set(0.004, 0.01, 0.01);
  smallPadGroup.add(mouseMicroLight);

  group.add(smallPadGroup);

  // =========================================================================
  // 3. CLOSED TABLET + PARAMETRIC XBOX SERIES X|S WHITE CONTROLLER ON TOP
  //    (Right between mouse and right monitor: x = +0.475, z = -0.025)
  // =========================================================================
  const tabletXboxGroup = new THREE.Group();
  tabletXboxGroup.position.set(0.485, 0.7442, 0.004);
  tabletXboxGroup.rotation.y = -0.16;

  tabletXboxGroup.add(
    createContactShadow({
      width: 0.268,
      depth: 0.184,
      opacity: 0.58,
      roundness: 0.14,
      y: 0.00035,
    })
  );

  const tabChassis = new THREE.Mesh(
    new RoundedBoxGeometry(0.248, 0.0055, 0.164, 4, 0.0025),
    new THREE.MeshPhysicalMaterial({
      color: '#2e333d',
      metalness: 0.85,
      roughnessMap: metalRoughness,
      roughness: 0.26,
    })
  );
  tabChassis.position.y = 0.0028;
  tabChassis.castShadow = true;
  tabChassis.receiveShadow = true;
  tabletXboxGroup.add(tabChassis);

  const tabFolioCover = new THREE.Mesh(
    new RoundedBoxGeometry(0.25, 0.0024, 0.166, 3, 0.0012),
    new THREE.MeshStandardMaterial({
      color: '#181b21',
      roughnessMap: clothMaps?.roughnessMap,
      roughness: 0.78,
    })
  );
  tabFolioCover.position.y = 0.0066;
  tabFolioCover.castShadow = true;
  tabFolioCover.receiveShadow = true;
  tabletXboxGroup.add(tabFolioCover);

  // Soft contact AO under the white Xbox controller grips & rear triggers on top of the tablet folio
  const controllerAoGroup = new THREE.Group();
  controllerAoGroup.position.set(0.004, 0.0081, 0.002);
  controllerAoGroup.rotation.y = -0.24;

  const ctrlBodyAo = createContactShadow({
    width: 0.148,
    depth: 0.098,
    opacity: 0.56,
    roundness: 0.65,
    y: 0,
  });
  controllerAoGroup.add(ctrlBodyAo);
  tabletXboxGroup.add(controllerAoGroup);

  const xboxController = buildXboxControllerModel();
  xboxController.position.set(0.004, 0.0078, 0.002);
  xboxController.rotation.y = -0.24;
  tabletXboxGroup.add(xboxController);

  group.add(tabletXboxGroup);

  // =========================================================================
  // 4. SMALL NOTEBOOK AND A PEN (Front-Left: x = -0.325, z = +0.21)
  // =========================================================================
  const noteGroup = new THREE.Group();
  noteGroup.position.set(-0.325, 0.7442, 0.21);
  noteGroup.rotation.y = 0.09;

  noteGroup.add(
    createContactShadow({
      width: 0.142,
      depth: 0.194,
      opacity: 0.58,
      roundness: 0.14,
      y: 0.00035,
    })
  );

  const coverMat = new THREE.MeshStandardMaterial({
    color: '#171920',
    roughnessMap: clothMaps?.roughnessMap,
    roughness: 0.76,
  });
  const pagesMat = new THREE.MeshStandardMaterial({
    color: '#e5dccb',
    roughness: 0.88,
  });

  const botCover = new THREE.Mesh(
    new RoundedBoxGeometry(0.124, 0.0022, 0.176, 3, 0.001),
    coverMat
  );
  botCover.position.y = 0.0011;
  botCover.castShadow = true;
  noteGroup.add(botCover);

  const paperBlock = new THREE.Mesh(
    new RoundedBoxGeometry(0.119, 0.011, 0.17, 2, 0.001),
    pagesMat
  );
  paperBlock.position.set(-0.0015, 0.0077, 0);
  paperBlock.castShadow = true;
  noteGroup.add(paperBlock);

  const topCover = new THREE.Mesh(
    new RoundedBoxGeometry(0.124, 0.0022, 0.176, 3, 0.001),
    coverMat
  );
  topCover.position.y = 0.0143;
  topCover.castShadow = true;
  topCover.receiveShadow = true;
  noteGroup.add(topCover);

  const spine = new THREE.Mesh(
    new RoundedBoxGeometry(0.003, 0.0154, 0.176, 2, 0.001),
    coverMat
  );
  spine.position.set(-0.061, 0.0077, 0);
  noteGroup.add(spine);

  const elasticStrap = new THREE.Mesh(
    new THREE.BoxGeometry(0.006, 0.016, 0.1775),
    new THREE.MeshStandardMaterial({ color: '#272a34', roughness: 0.85 })
  );
  elasticStrap.position.set(0.044, 0.0078, 0);
  noteGroup.add(elasticStrap);

  const pen = new THREE.Group();
  pen.position.set(0.004, 0.0198, 0.005);
  pen.rotation.y = 0.54;

  const penBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0044, 0.0044, 0.118, 20),
    new THREE.MeshPhysicalMaterial({
      color: '#14161b',
      roughness: 0.32,
      metalness: 0.4,
      clearcoat: 0.3,
    })
  );
  penBarrel.rotation.x = Math.PI / 2;
  penBarrel.castShadow = true;
  pen.add(penBarrel);

  const penMetalMat = new THREE.MeshStandardMaterial({
    color: '#b8c0cc',
    metalness: 0.92,
    roughness: 0.2,
  });

  const penTipCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.0044, 0.018, 20),
    penMetalMat
  );
  penTipCone.rotation.x = Math.PI / 2;
  penTipCone.position.z = 0.068;
  pen.add(penTipCone);

  const penClicker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0032, 0.0034, 0.01, 16),
    penMetalMat
  );
  penClicker.rotation.x = Math.PI / 2;
  penClicker.position.z = -0.063;
  pen.add(penClicker);

  const penClip = new THREE.Mesh(
    new RoundedBoxGeometry(0.0022, 0.002, 0.036, 2, 0.0005),
    penMetalMat
  );
  penClip.position.set(0, 0.0052, -0.038);
  pen.add(penClip);

  const penAo = createContactShadow({
    width: 0.017,
    depth: 0.132,
    opacity: 0.45,
    roundness: 0.75,
    y: 0.0156,
  });
  penAo.position.set(0.004, 0.0156, 0.005);
  penAo.rotation.z = -0.54;
  noteGroup.add(penAo);

  noteGroup.add(pen);
  group.add(noteGroup);

  // =========================================================================
  // 5. RAZER SHINE-THROUGH MECHANICAL KEYBOARD (In the Middle: x = -0.02, z = +0.168)
  // =========================================================================
  const razerKeyboard = buildRazerKeyboardModel();
  razerKeyboard.group.position.set(-0.02, 0.7442, 0.168);

  const kbChassisAo = createContactShadow({
    width: 0.378,
    depth: 0.156,
    opacity: 0.62,
    roundness: 0.14,
    y: 0.00035,
  });
  kbChassisAo.position.z = -0.014;
  razerKeyboard.group.add(kbChassisAo);

  const kbWristAo = createContactShadow({
    width: 0.378,
    depth: 0.082,
    opacity: 0.56,
    roundness: 0.2,
    y: 0.00035,
  });
  kbWristAo.position.z = 0.088;
  razerKeyboard.group.add(kbWristAo);

  group.add(razerKeyboard.group);

  // =========================================================================
  // 60fps Update: Subtle, Tasteful Synchronized RGB Breathing on Keys & Mouse
  // =========================================================================
  const rgbPrimary = new THREE.Color();
  const rgbSecondary = new THREE.Color();

  const update = (elapsed, hueTintColor) => {
    espressoMat.uniforms.uTime.value = elapsed;
    if (hueTintColor) {
      espressoMat.uniforms.uHueTint.value.copy(hueTintColor);
    }

    steamMats.forEach((m) => {
      m.uniforms.uTime.value = elapsed;
      if (hueTintColor) m.uniforms.uHueTint.value.copy(hueTintColor);
    });

    // Smooth, calm sinusoidal RGB pulse (0.2 -> 1.0, never blowing out HDR bloom!)
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.0);
    const baseHue = (elapsed * 0.065) % 1.0;
    const nextHue = (baseHue + 0.18) % 1.0;

    rgbPrimary.setHSL(baseHue, 0.9, 0.52);
    rgbSecondary.setHSL(nextHue, 0.9, 0.52);

    razerKeyboard.updateRgb(
      elapsed,
      `#${rgbPrimary.getHexString()}`,
      `#${rgbSecondary.getHexString()}`,
      pulse
    );

    razerMouse.setRgbColor(rgbPrimary, pulse);
    mouseMicroLight.color.copy(rgbPrimary);
    mouseMicroLight.intensity = 0.05 + 0.12 * pulse;
  };

  return { group, update };
}
