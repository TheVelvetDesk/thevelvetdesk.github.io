import { clamp, lerp } from '../../../toolkit/src/motion.js';

// Section 03 — one gold thread runs through the method. It listens (a wave),
// frames (a rectangle), makes (a built structure) and compounds (a rising curve),
// morphing continuously as the visitor scrolls through the four steps.

const SAMPLES = 220;
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};

// Resample any polyline to evenly spaced points so shapes morph cleanly.
const resample = (polyline) => {
  const lengths = [0];
  for (let i = 1; i < polyline.length; i++) {
    const [ax, ay] = polyline[i - 1];
    const [bx, by] = polyline[i];
    lengths.push(lengths[i - 1] + Math.hypot(bx - ax, by - ay));
  }
  const total = lengths[lengths.length - 1];
  const points = [];
  let segment = 1;
  for (let i = 0; i < SAMPLES; i++) {
    const target = total * i / (SAMPLES - 1);
    while (segment < lengths.length - 1 && lengths[segment] < target) segment++;
    const span = lengths[segment] - lengths[segment - 1] || 1;
    const k = (target - lengths[segment - 1]) / span;
    const [ax, ay] = polyline[segment - 1];
    const [bx, by] = polyline[segment];
    points.push([lerp(ax, bx, k), lerp(ay, by, k)]);
  }
  return points;
};

const listen = (time) => resample(Array.from({ length: 160 }, (_, i) => {
  const s = i / 159;
  const x = 60 + s * 480;
  const envelope = Math.sin(s * Math.PI) ** 1.4;
  const voice = Math.sin(s * 34 + time * 3.2) * .7 + Math.sin(s * 13 - time * 1.9) * .3;
  return [x, 300 + voice * envelope * (95 + Math.sin(time * 1.3) * 18)];
}));

const FRAME = resample([[300, 150], [470, 150], [470, 450], [130, 450], [130, 150], [300, 150]]);
const MAKE_VERTICES = [[130, 450], [470, 450], [470, 330], [130, 330], [130, 210], [470, 210], [300, 110], [130, 210]];
const MAKE = resample(MAKE_VERTICES);

const compound = (time) => resample(Array.from({ length: 120 }, (_, i) => {
  const s = i / 119;
  const k = 3.4;
  const growth = (Math.exp(k * s) - 1) / (Math.exp(k) - 1);
  return [80 + s * 450, 500 - growth * 400 + Math.sin(s * 9 - time * 2) * 2.5 * s];
}));

const toPath = (points) => points.reduce((d, [x, y], i) => `${d}${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`, '');

export const setupMethodThread = () => {
  const layout = document.querySelector('[data-thread]');
  if (!layout) return;

  const line = layout.querySelector('[data-thread-line]');
  const glow = layout.querySelector('[data-thread-glow]');
  const tip = layout.querySelector('[data-thread-tip]');
  const joints = layout.querySelector('[data-thread-joints]');
  const grid = layout.querySelector('[data-thread-grid]');
  const indexLabel = layout.querySelector('[data-thread-index]');
  const steps = [...layout.querySelectorAll('[data-step]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const svgNS = 'http://www.w3.org/2000/svg';

  // a faint drafting grid behind the thread
  for (let i = 1; i < 6; i++) {
    const v = document.createElementNS(svgNS, 'line');
    v.setAttribute('x1', i * 100); v.setAttribute('x2', i * 100); v.setAttribute('y1', 40); v.setAttribute('y2', 560);
    const h = document.createElementNS(svgNS, 'line');
    h.setAttribute('y1', i * 100); h.setAttribute('y2', i * 100); h.setAttribute('x1', 40); h.setAttribute('x2', 560);
    grid.append(v, h);
  }
  const jointDots = MAKE_VERTICES.slice(0, -1).map(([x, y]) => {
    const dot = document.createElementNS(svgNS, 'circle');
    dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', 4.5);
    joints.append(dot);
    return dot;
  });

  let inView = false;
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }, { rootMargin: '10% 0px' }).observe(layout);

  let current = 0;
  let activeIndex = -1;
  const start = performance.now();

  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!inView) return;
    const time = reducedMotion.matches ? 0 : (now - start) / 1000;

    // Which step is at the reading line? A fractional answer drives the morph.
    // On narrow screens the thread panel sits on top, so read lower on the page.
    const readingLine = window.innerHeight * (window.innerWidth < 900 ? .7 : .5);
    let position = 0;
    steps.forEach((step, i) => {
      const rect = step.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      if (center < readingLine) position = i + clamp((readingLine - center) / Math.max(rect.height, 1));
    });
    position = clamp(position, 0, steps.length - 1);
    current = reducedMotion.matches ? position : lerp(current, position, .12);

    const shapes = [listen(time), FRAME, MAKE, compound(time)];
    const from = Math.floor(current);
    const to = Math.min(shapes.length - 1, from + 1);
    const mix = smooth((current - from - .15) / .7);
    const points = shapes[from].map(([x, y], i) => [lerp(x, shapes[to][i][0], mix), lerp(y, shapes[to][i][1], mix)]);

    const d = toPath(points);
    line.setAttribute('d', d);
    glow.setAttribute('d', d);
    const [tx, ty] = points[points.length - 1];
    tip.setAttribute('cx', tx.toFixed(1));
    tip.setAttribute('cy', ty.toFixed(1));
    tip.style.opacity = String(clamp(current - 2.2));

    const makeWeight = clamp(1 - Math.abs(current - 2) * 1.6);
    jointDots.forEach((dot) => { dot.style.opacity = makeWeight.toFixed(3); });

    const index = Math.round(current);
    if (index !== activeIndex) {
      steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
      if (indexLabel) indexLabel.textContent = String(index + 1).padStart(2, '0');
      activeIndex = index;
    }
  };
  requestAnimationFrame(frame);
};
