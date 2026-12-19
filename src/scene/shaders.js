import * as THREE from 'three';

const FBM_CHUNKS = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * vnoise(p);
      p = rot * p * 2.03 + vec2(3.1, 7.4);
      a *= 0.5;
    }
    return v;
  }
`;

// Soft, tasteful Philips Hue ambient bias light behind the monitors (never blinding!)
export function createHueWallGlowMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColorLeft: { value: new THREE.Color('#8b5cf6') },
      uColorRight: { value: new THREE.Color('#0ea5e9') },
      uColorCenter: { value: new THREE.Color('#d946ef') },
      uIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform vec3 uColorLeft;
      uniform vec3 uColorRight;
      uniform vec3 uColorCenter;
      uniform float uIntensity;

      void main() {
        vec2 pL = (vUv - vec2(0.36, 0.32)) * vec2(2.1, 1.75);
        vec2 pR = (vUv - vec2(0.64, 0.32)) * vec2(2.1, 1.75);
        vec2 pC = (vUv - vec2(0.50, 0.35)) * vec2(1.7, 1.55);

        float gL = exp(-dot(pL, pL) * 3.2);
        float gR = exp(-dot(pR, pR) * 3.2);
        float gC = exp(-dot(pC, pC) * 2.6) * 0.55;

        vec3 col = uColorLeft * gL + uColorRight * gR + uColorCenter * gC;
        float alpha = clamp((gL + gR + gC) * 0.24 * uIntensity, 0.0, 0.38);
        if (alpha < 0.003) discard;

        gl_FragColor = vec4(col * 0.78, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

// Half-cup hot coffee surface shader inside the blueish IKEA mug
export function createEspressoMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHueTint: { value: new THREE.Color('#8b5cf6') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uHueTint;
      ${FBM_CHUNKS}

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        float swirl = fbm(p * 3.5 + vec2(uTime * 0.05, -uTime * 0.035));
        float micro = fbm(p * 11.0 - vec2(uTime * 0.07));

        vec3 darkRoast = vec3(0.035, 0.015, 0.006);
        vec3 cremaMid  = vec3(0.28, 0.14, 0.055);
        vec3 cremaRim  = vec3(0.52, 0.30, 0.12);

        float cremaBand = smoothstep(0.62, 0.96, r + (swirl - 0.5) * 0.14);
        vec3 col = mix(darkRoast, cremaMid, cremaBand);
        col = mix(col, cremaRim, smoothstep(0.86, 0.99, r) * (0.55 + micro * 0.45));

        float spec = smoothstep(0.32, 0.03, length(p - vec2(0.0, -0.38))) * 0.16;
        col += uHueTint * spec;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// Steaming hot curling coffee vapour rising visibly out of the half-full IKEA mug
export function createCoffeeSteamMaterial(seed = 0.0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uHueTint: { value: new THREE.Color('#a855f7') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uSeed;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.x += sin(uTime * 1.45 + uv.y * 5.2 + uSeed) * 0.028 * pow(uv.y, 1.15);
        pos.z += cos(uTime * 1.15 + uv.y * 4.4 + uSeed) * 0.022 * pow(uv.y, 1.15);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uSeed;
      uniform vec3 uHueTint;
      ${FBM_CHUNKS}

      void main() {
        vec2 uv = vUv;
        float t = uTime * 0.48;

        float warp = fbm(vec2(uv.x * 2.8 + uSeed, uv.y * 2.4 - t));
        float wisp = fbm(vec2(uv.x * 4.8 - uSeed + (warp - 0.5) * 1.2, uv.y * 3.5 - t * 1.35));

        float xCenter = abs(uv.x - 0.5 + (warp - 0.5) * 0.34 * uv.y) * 2.0;
        float ribbon = 1.0 - smoothstep(0.0, mix(0.28, 0.9, uv.y), xCenter);
        float vFade = smoothstep(0.0, 0.14, uv.y) * (1.0 - smoothstep(0.35, 1.0, uv.y));

        float alpha = ribbon * vFade * smoothstep(0.24, 0.76, wisp) * 0.36;
        if (alpha < 0.004) discard;

        vec3 steamCol = mix(vec3(0.92, 0.94, 0.98), uHueTint * 1.1, 0.22);
        gl_FragColor = vec4(steamCol, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
