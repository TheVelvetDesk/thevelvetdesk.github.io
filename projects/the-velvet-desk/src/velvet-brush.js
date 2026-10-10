import * as THREE from 'three';

// Section 03 — a field of velvet the visitor can brush. Like the real fabric,
// stroking it one way lifts the pile into light; stroking it back darkens it.
// The pile direction lives in a small 2D canvas that slowly relaxes to rest.

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const fragmentShader = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uNap;
  uniform float uTime;
  uniform vec2 uResolution;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y);
  }

  float fbm(vec2 p) {
    float value = 0.;
    float amplitude = .5;
    for (int i = 0; i < 5; i++) {
      value += noise(p) * amplitude;
      p = p * 2.03 + 7.1;
      amplitude *= .5;
    }
    return value;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.), 1.);
    vec2 p = (vUv - .5) * aspect;
    float t = uTime * .045;

    // the drape: soft folds that breathe very slowly
    float n = fbm(p * 1.8 + vec2(t, -t * .6));
    float folds = sin((p.x * 3.4 + n * 2.2) * 4.6) * .5 + .5;
    folds = mix(folds, sin((p.x * 1.7 - p.y * 1.2 + n * 1.4 - t) * 6.0) * .5 + .5, .35);

    // the pile, brushed by the visitor
    vec2 nap = texture2D(uNap, vUv).rg * 2. - 1.;
    float pile = length(nap);
    vec2 light = normalize(vec2(.82, .38));
    float brushed = dot(nap, light);

    float shade = .2 + folds * .42 + brushed * .6 + pile * .05;
    vec3 deep = vec3(.035, .008, .016);
    vec3 wine = vec3(.33, .045, .1);
    vec3 lit = vec3(.48, .085, .15);
    vec3 color = mix(deep, wine, smoothstep(0., .7, shade));
    color = mix(color, lit, smoothstep(.62, 1.15, shade));

    // velvet sheen catches at grazing angles where the pile has been lifted
    float sheen = pow(max(brushed, 0.), 1.6) * pile;
    color += vec3(.9, .62, .46) * sheen * .16;
    color *= 1. - max(-brushed, 0.) * pile * .55;

    // fine fibres
    float fibre = hash(floor(vUv * uResolution * .9));
    color += (fibre - .5) * .022;

    float vignette = smoothstep(1.15, .15, length(p * vec2(.75, 1.15)));
    color *= .55 + vignette * .55;
    gl_FragColor = vec4(color, 1.);
  }
`;

export const setupVelvetBrush = () => {
  const stage = document.querySelector('[data-velvet]');
  const canvas = stage?.querySelector('[data-velvet-canvas]');
  const hint = stage?.querySelector('[data-velvet-hint]');
  if (!stage || !canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch {
    stage.classList.add('velvet-fallback');
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  // The pile map: red/green encode direction, 128 is "at rest".
  const nap = document.createElement('canvas');
  const napContext = nap.getContext('2d');
  const texture = new THREE.CanvasTexture(nap);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const uniforms = {
    uNap: { value: texture },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
  };
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms })));

  const resize = () => {
    const rect = stage.getBoundingClientRect();
    renderer.setSize(rect.width, rect.height, false);
    uniforms.uResolution.value.set(rect.width, rect.height);
    nap.width = 256;
    nap.height = Math.max(64, Math.round(256 * rect.height / Math.max(rect.width, 1)));
    napContext.fillStyle = 'rgb(128,128,128)';
    napContext.fillRect(0, 0, nap.width, nap.height);
    texture.needsUpdate = true;
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  const brush = (fromX, fromY, toX, toY, strength = 1) => {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const length = Math.hypot(dx, dy);
    if (length < .5) return;
    // canvas y runs down, texture v runs up: flip vertical direction
    const r = Math.round(128 + dx / length * 127);
    const g = Math.round(128 - dy / length * 127);
    const radius = nap.width * .075;
    const steps = Math.ceil(length / (radius * .35));
    for (let i = 1; i <= steps; i++) {
      const x = fromX + dx * i / steps;
      const y = fromY + dy * i / steps;
      const stroke = napContext.createRadialGradient(x, y, 0, x, y, radius);
      stroke.addColorStop(0, `rgba(${r},${g},128,${.7 * strength})`);
      stroke.addColorStop(1, `rgba(${r},${g},128,0)`);
      napContext.fillStyle = stroke;
      napContext.beginPath();
      napContext.arc(x, y, radius, 0, Math.PI * 2);
      napContext.fill();
    }
  };

  const toNap = (clientX, clientY) => {
    const rect = stage.getBoundingClientRect();
    return [(clientX - rect.left) / rect.width * nap.width, (clientY - rect.top) / rect.height * nap.height];
  };

  let last = null;
  let touched = false;
  stage.addEventListener('pointermove', (event) => {
    const point = toNap(event.clientX, event.clientY);
    if (last) brush(last[0], last[1], point[0], point[1]);
    last = point;
    if (!touched) {
      touched = true;
      hint?.classList.add('is-hidden');
    }
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { last = null; });

  // When the section first arrives, an invisible hand draws one long stroke,
  // so the fabric is seen to respond before anyone touches it.
  let ghost = null;
  const ghostStroke = () => {
    if (reducedMotion.matches) return;
    const startTime = performance.now();
    let previous = null;
    ghost = (now) => {
      const k = Math.min(1, (now - startTime) / 2600);
      const x = (.08 + k * .84) * nap.width;
      const y = (.55 + Math.sin(k * Math.PI * 2) * .2) * nap.height;
      if (previous) brush(previous[0], previous[1], x, y, .9);
      previous = [x, y];
      if (k >= 1) ghost = null;
    };
  };

  let inView = false;
  let introduced = false;
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView && !introduced && entry.intersectionRatio > .45) {
      introduced = true;
      ghostStroke();
    }
  }, { threshold: [0, .45] }).observe(stage);

  const start = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!inView) return;
    ghost?.(now);
    // the pile relaxes back toward rest
    napContext.fillStyle = 'rgba(128,128,128,0.009)';
    napContext.fillRect(0, 0, nap.width, nap.height);
    texture.needsUpdate = true;
    uniforms.uTime.value = reducedMotion.matches ? 0 : (now - start) / 1000;
    renderer.render(scene, camera);
  };
  requestAnimationFrame(frame);
  stage.classList.add('velvet-ready');
};
