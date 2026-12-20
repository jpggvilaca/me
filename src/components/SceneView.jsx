import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import walnutUrl from '../assets/walnut.webp';
import evaLeftUrl from '../assets/poster-eva-left.webp';
import evaRightUrl from '../assets/poster-eva-right.webp';
import cyberpunkUrl from '../assets/poster-cyberpunk.webp';
import alienUrl from '../assets/poster-alien.webp';
import donnieUrl from '../assets/poster-donnie.webp';

import { createEnvironment } from '../scene/createEnvironment';
import { createMonitorsAndMac } from '../scene/createMonitorsAndMac';
import { createDeskGear } from '../scene/createDeskGear';

const PRESET_VIEWS = {
  full: { dist: 1.84, yaw: 0.0, pitch: 1.37, targetY: 1.14, targetZ: -0.14 },
  monitors: { dist: 1.14, yaw: 0.0, pitch: 1.48, targetY: 1.07, targetZ: -0.16 },
  desk: { dist: 0.94, yaw: 0.16, pitch: 1.08, targetY: 0.78, targetZ: 0.12 },
};

const SceneView = ({
  audioPlaying,
  drawerOpen,
  cameraPreset,
  onManualCamera,
  onLaptopClick,
  onToggleAudio,
}) => {
  const containerRef = useRef(null);
  const presetTriggerRef = useRef(null);
  const liveStateRef = useRef({
    audioPlaying,
    drawerOpen,
    onManualCamera,
    onLaptopClick,
    onToggleAudio,
  });

  useEffect(() => {
    liveStateRef.current = {
      audioPlaying,
      drawerOpen,
      onManualCamera,
      onLaptopClick,
      onToggleAudio,
    };
  }, [audioPlaying, drawerOpen, onManualCamera, onLaptopClick, onToggleAudio]);

  useEffect(() => {
    if (cameraPreset && presetTriggerRef.current) {
      presetTriggerRef.current(cameraPreset);
    }
  }, [cameraPreset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. High-Fidelity WebGL Renderer & Filmic Tone Mapping
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#07080d');
    scene.fog = new THREE.FogExp2('#07080d', 0.045);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.24;

    // Framing the Full Dual-Monitor Desk + All 5 Wall Posters
    const camera = new THREE.PerspectiveCamera(
      41,
      container.clientWidth / container.clientHeight,
      0.08,
      25
    );

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.12,
      0.42,
      0.96
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    const hemi = new THREE.HemisphereLight('#64748b', '#181310', 0.42);
    scene.add(hemi);

    // 2. Load PBR Walnut & 5 Gallery Frame Artworks (smooth canvas fade-in once ready)
    renderer.domElement.style.opacity = '0';
    renderer.domElement.style.transition = 'opacity 0.32s ease';

    const fadeTimer = window.setTimeout(() => {
      renderer.domElement.style.opacity = '1';
    }, 900);
    const loadingManager = new THREE.LoadingManager(() => {
      window.clearTimeout(fadeTimer);
      renderer.domElement.style.opacity = '1';
    });
    const loader = new THREE.TextureLoader(loadingManager);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const loadSRGB = (url) => {
      const t = loader.load(url);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      return t;
    };

    const walnutTex = loadSRGB(walnutUrl);
    walnutTex.wrapS = THREE.RepeatWrapping;
    walnutTex.wrapT = THREE.RepeatWrapping;
    walnutTex.repeat.set(1.8, 1.1);

    const posters = {
      evaLeft: loadSRGB(evaLeftUrl),
      evaRight: loadSRGB(evaRightUrl),
      cyberpunk: loadSRGB(cyberpunkUrl),
      alien: loadSRGB(alienUrl),
      donnie: loadSRGB(donnieUrl),
    };

    // 3. Build Environment, 5 Wall Frames, Hue RGB Lights, Monitors & Desk Gear
    const environment = createEnvironment({ walnutTex, posters });
    scene.add(environment.group);

    const displays = createMonitorsAndMac({
      metalRoughness: environment.metalRoughness,
    });
    scene.add(displays.group);

    const gear = createDeskGear({
      clothMaps: environment.clothMaps,
      metalRoughness: environment.metalRoughness,
    });
    scene.add(gear.group);

    // 4. Camera Framing: Smooth Parallax + Clamped Drag/Touch-to-Look, Scroll/Pinch-to-Zoom & Presets
    const baseTarget = new THREE.Vector3(0.0, 1.14, -0.14);
    let portraitScale = 1.0;
    let isPortrait = false;
    let camDist = 1.84;
    let targetDist = 1.84;
    let yaw = 0.0;
    let targetYaw = 0.0;
    let pitch = 1.37;
    let targetPitch = 1.37;
    let presetLookOverride = null;

    const computePortraitScale = (w, h, fovDeg) => {
      const aspect = w / Math.max(h, 1);
      if (aspect >= 0.95) return 1.0;
      const halfV = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
      const halfH = halfV * aspect;
      const neededDist = 0.88 / Math.max(halfH, 0.16);
      return THREE.MathUtils.clamp(neededDist / 1.84, 1.0, 2.15);
    };

    presetTriggerRef.current = (presetId) => {
      const p = PRESET_VIEWS[presetId];
      if (!p) return;
      targetDist = p.dist * portraitScale;
      targetYaw = p.yaw;
      targetPitch = p.pitch;
      presetLookOverride = { y: p.targetY, z: p.targetZ };
    };

    const pointer = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    const activePointers = new Map();
    let isDragging = false;
    let dragMoved = false;
    let dragOrigin = { x: 0, y: 0 };
    let lastPinchDist = null;

    const getPinchDistance = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return null;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const onPointerDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        isDragging = true;
        dragMoved = false;
        dragOrigin = { x: e.clientX, y: e.clientY };
        lastPinchDist = null;
        renderer.domElement.style.cursor = 'grabbing';
      } else if (activePointers.size === 2) {
        isDragging = false;
        dragMoved = true;
        lastPinchDist = getPinchDistance();
      }
    };

    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (e.pointerType !== 'touch') {
        pointer.set(nx, ny);
      }

      const prev = activePointers.get(e.pointerId);
      if (prev) {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        prev.x = e.clientX;
        prev.y = e.clientY;

        if (activePointers.size === 2) {
          const dist = getPinchDistance();
          if (dist != null && lastPinchDist != null) {
            const deltaPinch = lastPinchDist - dist;
            presetLookOverride = null;
            liveStateRef.current.onManualCamera?.();
            targetDist = THREE.MathUtils.clamp(
              targetDist + deltaPinch * 0.0085,
              0.72,
              2.35 * portraitScale
            );
          }
          lastPinchDist = dist;
          return;
        }

        if (isDragging) {
          if (Math.hypot(e.clientX - dragOrigin.x, e.clientY - dragOrigin.y) > 4) {
            dragMoved = true;
            presetLookOverride = null;
            liveStateRef.current.onManualCamera?.();
          }
          const rotSpeed = e.pointerType === 'touch' ? 0.0052 : 0.0038;
          const pitchSpeed = e.pointerType === 'touch' ? 0.0042 : 0.0032;
          targetYaw = THREE.MathUtils.clamp(
            targetYaw - dx * rotSpeed,
            -0.52,
            0.52
          );
          targetPitch = THREE.MathUtils.clamp(
            targetPitch - dy * pitchSpeed,
            0.92,
            1.52
          );
          return;
        }
      }

      if (e.pointerType !== 'touch') {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(displays.clickableScreens, false);
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const wasSingleTap = activePointers.size === 1 && !dragMoved;
      activePointers.delete(e.pointerId);

      if (wasSingleTap) {
        const rect = renderer.domElement.getBoundingClientRect();
        const tapVec = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(tapVec, camera);
        const hits = raycaster.intersectObjects(displays.clickableScreens, false);
        if (hits.length > 0) {
          const role = hits[0].object.userData?.screenRole;
          if (role === 'spotify') {
            liveStateRef.current.onToggleAudio?.();
          } else {
            liveStateRef.current.onLaptopClick?.();
          }
        }
      }

      if (activePointers.size < 2) {
        lastPinchDist = null;
      }
      if (activePointers.size === 0) {
        isDragging = false;
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onWheel = (e) => {
      e.preventDefault();
      presetLookOverride = null;
      liveStateRef.current.onManualCamera?.();
      targetDist = THREE.MathUtils.clamp(
        targetDist + e.deltaY * 0.0015,
        0.68,
        2.35 * portraitScale
      );
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    let initializedResize = false;
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      const aspect = w / Math.max(h, 1);
      isPortrait = aspect < 0.9;
      const fov = isPortrait ? 56 : w < 680 ? 50 : 41;
      const nextScale = computePortraitScale(w, h, fov);

      if (!initializedResize) {
        portraitScale = nextScale;
        camDist = 1.84 * portraitScale;
        targetDist = camDist;
        initializedResize = true;
      } else if (Math.abs(nextScale - portraitScale) > 0.01) {
        const ratio = nextScale / portraitScale;
        portraitScale = nextScale;
        targetDist = THREE.MathUtils.clamp(
          targetDist * ratio,
          0.68,
          2.35 * portraitScale
        );
      }

      camera.aspect = aspect;
      camera.fov = fov;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, isPortrait ? 1.5 : 2));
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloomPass.setSize(w, h);
    };
    onResize();
    window.addEventListener('resize', onResize);

    // 5. 60fps Render Loop
    const clock = new THREE.Clock();
    let rafId = null;
    const currentLook = baseTarget.clone();
    if (isPortrait) currentLook.y -= 0.34;
    const desiredLook = new THREE.Vector3();
    const sphericalOffset = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const state = liveStateRef.current;

      smoothPointer.lerp(pointer, Math.min(1, delta * 3.5));

      const damp = Math.min(1, delta * 6.0);
      yaw += (targetYaw - yaw) * damp;
      pitch += (targetPitch - pitch) * damp;
      camDist += (targetDist - camDist) * damp;

      const drawerShift =
        state.drawerOpen && container.clientWidth > 900 ? -0.24 : 0.0;

      // On portrait phones, lower lookAt slightly so the full desk & 5 posters sit cleanly in the upper ~58% above the hero card
      const normalizedDist = camDist / portraitScale;
      const zoomFocusT = THREE.MathUtils.clamp((1.5 - normalizedDist) / 0.75, 0, 1);
      const portraitOffsetY = isPortrait ? -0.34 * (1.0 - zoomFocusT * 0.75) : 0.0;

      const focusY = (presetLookOverride
        ? presetLookOverride.y
        : THREE.MathUtils.lerp(baseTarget.y, 0.84, zoomFocusT)) + portraitOffsetY;
      const focusZ = presetLookOverride
        ? presetLookOverride.z
        : THREE.MathUtils.lerp(baseTarget.z, 0.06, zoomFocusT);

      const parallaxScale = isPortrait ? 0.0 : 1.0;
      desiredLook.set(
        baseTarget.x + drawerShift + smoothPointer.x * 0.025 * parallaxScale,
        focusY + smoothPointer.y * 0.02 * parallaxScale,
        focusZ
      );
      currentLook.lerp(desiredLook, Math.min(1, delta * 3.8));

      sphericalOffset.setFromSphericalCoords(
        camDist,
        pitch - smoothPointer.y * 0.022 * parallaxScale,
        yaw + smoothPointer.x * 0.032 * parallaxScale
      );
      camera.position.copy(currentLook).add(sphericalOffset);
      camera.lookAt(currentLook);

      const hueTint = environment.update(elapsed);
      displays.update(elapsed, state.audioPlaying);
      gear.update(elapsed, hueTint);

      composer.render();
    };

    animate();

    return () => {
      presetTriggerRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      window.clearTimeout(fadeTimer);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      walnutTex.dispose();
      Object.values(posters).forEach((t) => t.dispose());
      envTex.dispose();
      pmrem.dispose();
      composer.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return <div className="scene-canvas" ref={containerRef} />;
};

export default SceneView;
