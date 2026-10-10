import { clamp, lerp } from '../../../toolkit/src/motion.js';

// Section 02 — a pinned, three-act stage. Each service demonstrates itself:
// an opportunity map that sorts itself, a tangled operation that settles into
// one calm system, and the flagship gallery lit like a room.

const GOLD = '200, 163, 109';
const CREAM = '241, 232, 220';
const WINE = '141, 27, 58';

const ease = (x) => {
  const t = clamp(x);
  return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);

const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const setupCanvas = (canvas) => {
  const context = canvas.getContext('2d');
  const size = { width: 0, height: 0 };
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    size.width = rect.width;
    size.height = rect.height;
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  return { context, size };
};

const localPointer = (canvas, pointer) => {
  const rect = canvas.getBoundingClientRect();
  return { x: pointer.x - rect.left, y: pointer.y - rect.top };
};

/* ---------- Act 1: the opportunity map ---------- */
const createOpportunityMap = (canvas) => {
  const { context: ctx, size } = setupCanvas(canvas);
  const random = seeded(7);
  const count = window.innerWidth < 700 ? 46 : 72;
  const points = Array.from({ length: count }, (_, index) => {
    const winner = index < 6;
    return {
      winner,
      effort: winner ? .08 + random() * .26 : .1 + random() * .86,
      value: winner ? .7 + random() * .24 : random() * .78,
      sx: random(),
      sy: random(),
      phase: random() * Math.PI * 2,
      delay: random() * .2,
      push: { x: 0, y: 0 },
    };
  });
  const winners = points.filter((point) => point.winner).sort((a, b) => a.effort - b.effort);

  return (t, time, pointer) => {
    const { width: w, height: h } = size;
    if (!w) return;
    ctx.clearRect(0, 0, w, h);
    const pad = { left: w * .1, right: w * .06, top: h * .1, bottom: h * .13 };
    const chartW = w - pad.left - pad.right;
    const chartH = h - pad.top - pad.bottom;
    const ox = pad.left;
    const oy = pad.top + chartH;
    const axes = easeOut((t - .08) / .3);
    const quadrant = ease((t - .5) / .18);
    const blueprint = ease((t - .68) / .24);
    const mouse = pointer ? localPointer(canvas, pointer) : null;

    // faint survey grid
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${CREAM}, ${.045 * axes})`;
    for (let i = 1; i < 10; i++) {
      ctx.beginPath(); ctx.moveTo(ox + chartW * i / 10, pad.top); ctx.lineTo(ox + chartW * i / 10, oy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox, pad.top + chartH * i / 10); ctx.lineTo(ox + chartW, pad.top + chartH * i / 10); ctx.stroke();
    }

    // the quadrant worth starting in
    if (quadrant > 0) {
      const qx = ox + chartW * .21;
      const qy = pad.top + chartH * .2;
      const glow = ctx.createRadialGradient(qx, qy, 0, qx, qy, chartW * .42);
      glow.addColorStop(0, `rgba(${WINE}, ${.42 * quadrant})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(ox, pad.top, chartW * .5, chartH * .5);
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = `rgba(${GOLD}, ${.45 * quadrant})`;
      ctx.strokeRect(ox + .5, pad.top + .5, chartW * .5, chartH * .5);
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(${GOLD}, ${quadrant})`;
      ctx.font = '500 11px "DM Mono", monospace';
      ctx.fillText('START HERE', ox + 14, pad.top + 22);
    }

    // axes
    ctx.strokeStyle = `rgba(${CREAM}, .5)`;
    ctx.beginPath();
    ctx.moveTo(ox, oy); ctx.lineTo(ox + chartW * axes, oy);
    ctx.moveTo(ox, oy); ctx.lineTo(ox, oy - chartH * axes);
    ctx.stroke();
    ctx.fillStyle = `rgba(${CREAM}, ${.6 * axes})`;
    ctx.font = '400 11px "DM Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('EFFORT →', ox + chartW, oy + 26);
    ctx.save();
    ctx.translate(ox - 18, pad.top);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('LEVERAGE →', 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';

    // the points
    points.forEach((point) => {
      const settle = ease((t - .1 - point.delay) / .42);
      const driftX = Math.sin(time * .35 + point.phase) * 10 * (1 - settle);
      const driftY = Math.cos(time * .28 + point.phase * 1.3) * 10 * (1 - settle);
      const scatterX = w * (.05 + point.sx * .9) + driftX;
      const scatterY = h * (.05 + point.sy * .9) + driftY;
      const targetX = ox + point.effort * chartW;
      const targetY = oy - point.value * chartH;
      let x = lerp(scatterX, targetX, settle);
      let y = lerp(scatterY, targetY, settle);

      // points step aside for the cursor
      if (mouse) {
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const distance = Math.hypot(dx, dy);
        const force = distance < 90 ? (1 - distance / 90) * 22 : 0;
        point.push.x = lerp(point.push.x, distance ? dx / distance * force : 0, .12);
        point.push.y = lerp(point.push.y, distance ? dy / distance * force : 0, .12);
      } else {
        point.push.x *= .9;
        point.push.y *= .9;
      }
      x += point.push.x;
      y += point.push.y;
      point.x = x;
      point.y = y;

      const twinkle = .75 + Math.sin(time * 1.4 + point.phase * 3) * .25;
      if (point.winner) {
        const radius = 2.4 + quadrant * 3.2;
        if (quadrant > 0) {
          const halo = ctx.createRadialGradient(x, y, 0, x, y, 26 * quadrant);
          halo.addColorStop(0, `rgba(${GOLD}, ${.5 * quadrant})`);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo;
          ctx.beginPath(); ctx.arc(x, y, 26 * quadrant, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = quadrant > 0 ? `rgba(233, 204, 150, ${.6 + .4 * quadrant})` : `rgba(${CREAM}, ${.62 * twinkle})`;
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = `rgba(${CREAM}, ${(.6 - quadrant * .4) * twinkle})`;
        ctx.beginPath(); ctx.arc(x, y, 2.1, 0, Math.PI * 2); ctx.fill();
      }
    });

    // the blueprint: a path through the few moves that matter
    if (blueprint > 0) {
      const segments = winners.length - 1;
      const drawn = blueprint * segments;
      ctx.strokeStyle = `rgba(233, 204, 150, .9)`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(winners[0].x, winners[0].y);
      for (let i = 1; i <= segments; i++) {
        const amount = clamp(drawn - (i - 1));
        if (amount <= 0) break;
        const from = winners[i - 1];
        const to = winners[i];
        ctx.lineTo(lerp(from.x, to.x, amount), lerp(from.y, to.y, amount));
      }
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  };
};

/* ---------- Act 2: the operation settles into one system ---------- */
const createSystemMap = (canvas) => {
  const { context: ctx, size } = setupCanvas(canvas);
  const labels = ['Calls', 'Inboxes', 'CRM', 'Knowledge', 'Scheduling', 'Reporting'];
  const random = seeded(31);
  const nodes = labels.map((label, index) => ({
    label,
    index,
    cx: .12 + random() * .76,
    cy: .14 + random() * .72,
    phase: random() * Math.PI * 2,
    glow: 0,
  }));
  const tangles = [];
  for (let i = 0; i < 16; i++) {
    const a = Math.floor(random() * nodes.length);
    let b = Math.floor(random() * nodes.length);
    if (a === b) b = (b + 2) % nodes.length;
    tangles.push({ a, b, bend: (random() - .5) * 1.6, phase: random() * Math.PI * 2 });
  }

  return (t, time, pointer, still) => {
    const { width: w, height: h } = size;
    if (!w) return;
    ctx.clearRect(0, 0, w, h);
    const calm = ease((t - .12) / .46);
    const flow = still ? 1 : clamp((t - .55) / .15);
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * .31;
    const mouse = pointer ? localPointer(canvas, pointer) : null;

    nodes.forEach((node) => {
      const angle = -Math.PI / 2 + node.index / nodes.length * Math.PI * 2;
      node.angle = angle;
      const jitter = (1 - calm) * 9;
      const chaosX = w * node.cx + Math.sin(time * 2.1 + node.phase) * jitter;
      const chaosY = h * node.cy + Math.cos(time * 1.7 + node.phase) * jitter;
      node.x = lerp(chaosX, cx + Math.cos(angle) * radius, calm);
      node.y = lerp(chaosY, cy + Math.sin(angle) * radius, calm);
      if (mouse) {
        const distance = Math.hypot(node.x - mouse.x, node.y - mouse.y);
        if (distance < 120) node.glow = Math.max(node.glow, 1 - distance / 120);
      }
    });

    // the tangle: crossed wires and flicker
    if (calm < 1) {
      tangles.forEach((edge) => {
        const a = nodes[edge.a];
        const b = nodes[edge.b];
        const midX = (a.x + b.x) / 2 + (b.y - a.y) * edge.bend * (.6 + Math.sin(time * 3 + edge.phase) * .15);
        const midY = (a.y + b.y) / 2 - (b.x - a.x) * edge.bend * (.6 + Math.cos(time * 2.6 + edge.phase) * .15);
        const flicker = .7 + Math.sin(time * 9 + edge.phase * 5) * .3;
        ctx.strokeStyle = `rgba(${WINE}, ${.75 * (1 - calm) * flicker})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(midX, midY, b.x, b.y); ctx.stroke();
      });
    }

    // the calm system: one ring, one center
    if (calm > 0) {
      ctx.strokeStyle = `rgba(${GOLD}, ${.55 * calm})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * calm); ctx.stroke();
      ctx.setLineDash([2, 6]);
      ctx.strokeStyle = `rgba(${CREAM}, ${.22 * calm})`;
      nodes.forEach((node) => {
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(lerp(cx, node.x, calm), lerp(cy, node.y, calm)); ctx.stroke();
      });
      ctx.setLineDash([]);

      // the desk at the center
      const gem = 13 * calm;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = `rgba(${WINE}, ${.85 * calm})`;
      ctx.strokeStyle = `rgba(${GOLD}, ${calm})`;
      ctx.fillRect(-gem / 2, -gem / 2, gem, gem);
      ctx.strokeRect(-gem / 2, -gem / 2, gem, gem);
      ctx.restore();
    }

    // work flowing through: a pulse travels the ring, waking each node
    if (flow > 0) {
      const speed = .16;
      for (let k = 0; k < 2; k++) {
        const head = ((time * speed + k * .5) % 1);
        const headAngle = -Math.PI / 2 + head * Math.PI * 2;
        for (let s = 0; s < 18; s++) {
          const angle = headAngle - s * .035;
          const alpha = (1 - s / 18) * flow;
          ctx.fillStyle = `rgba(233, 204, 150, ${alpha})`;
          ctx.beginPath(); ctx.arc(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, 3.2 - s * .14, 0, Math.PI * 2); ctx.fill();
        }
        nodes.forEach((node) => {
          let delta = Math.abs(((headAngle - node.angle) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
          if (delta < .18) node.glow = Math.max(node.glow, flow);
        });
      }
    }

    // nodes and their names
    nodes.forEach((node) => {
      node.glow *= .95;
      if (node.glow > .02) {
        const halo = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 30);
        halo.addColorStop(0, `rgba(${GOLD}, ${.45 * node.glow})`);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(node.x, node.y, 30, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#0d0a0b';
      ctx.strokeStyle = node.glow > .1 ? `rgba(233, 204, 150, ${.6 + node.glow * .4})` : `rgba(${CREAM}, .72)`;
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(node.x, node.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      const outward = calm > .5;
      const lx = outward ? node.x + Math.cos(node.angle) * 20 : node.x + 13;
      const ly = outward ? node.y + Math.sin(node.angle) * 20 : node.y + 4;
      ctx.font = '400 11px "DM Mono", monospace';
      ctx.textAlign = outward ? (Math.cos(node.angle) > .3 ? 'left' : Math.cos(node.angle) < -.3 ? 'right' : 'center') : 'left';
      ctx.textBaseline = outward ? (Math.sin(node.angle) > .3 ? 'top' : Math.sin(node.angle) < -.3 ? 'bottom' : 'middle') : 'alphabetic';
      ctx.fillStyle = `rgba(${CREAM}, ${.62 + node.glow * .38})`;
      ctx.fillText(node.label.toUpperCase(), lx, ly);
    });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  };
};

/* ---------- Act 3: the gallery, lit by the visitor ---------- */
const createGalleryLight = (figure) => {
  const light = { x: .5, y: .45, tx: .5, ty: .45, active: false };
  figure.addEventListener('pointermove', (event) => {
    const rect = figure.getBoundingClientRect();
    light.tx = (event.clientX - rect.left) / rect.width;
    light.ty = (event.clientY - rect.top) / rect.height;
    light.active = true;
  });
  figure.addEventListener('pointerleave', () => { light.active = false; });

  return (t, time, pointer, still) => {
    if (!light.active) {
      // with no hand on it, the light wanders across the canvas on its own
      light.tx = .5 + Math.sin(time * .32) * .22;
      light.ty = .42 + Math.cos(time * .23) * .12;
    }
    light.x = still ? .5 : lerp(light.x, light.tx, .08);
    light.y = still ? .45 : lerp(light.y, light.ty, .08);
    const reveal = ease(t / .45);
    figure.style.setProperty('--light-x', `${(light.x * 100).toFixed(2)}%`);
    figure.style.setProperty('--light-y', `${(light.y * 100).toFixed(2)}%`);
    figure.style.setProperty('--light-size', `${(14 + reveal * 26).toFixed(2)}%`);
    figure.style.setProperty('--gallery-zoom', (1.16 - ease(t) * .16).toFixed(4));
  };
};

export const setupPracticeActs = () => {
  const acts = document.querySelector('[data-acts]');
  if (!acts) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const copies = [...acts.querySelectorAll('[data-act-copy]')];
  const visuals = [...acts.querySelectorAll('[data-act-visual]')];
  const number = acts.querySelector('[data-act-number]');
  const bar = acts.querySelector('[data-act-bar]');
  const renderers = [
    createOpportunityMap(acts.querySelector('[data-opportunity-map]')),
    createSystemMap(acts.querySelector('[data-system-map]')),
    createGalleryLight(acts.querySelector('[data-gallery]')),
  ];

  let pointer = null;
  window.addEventListener('pointermove', (event) => { pointer = { x: event.clientX, y: event.clientY }; }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { pointer = null; });

  let inView = false;
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }, { rootMargin: '20% 0px' }).observe(acts);

  let smooth = 0;
  let activeIndex = -1;
  const start = performance.now();

  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!inView) return;
    const still = reducedMotion.matches;
    const rect = acts.getBoundingClientRect();
    const travel = Math.max(1, acts.offsetHeight - window.innerHeight);
    const progress = clamp(-rect.top / travel);
    smooth = still ? progress : lerp(smooth, progress, .14);
    const time = still ? 0 : (now - start) / 1000;
    const position = smooth * copies.length;
    const index = Math.min(copies.length - 1, Math.floor(position));

    if (index !== activeIndex) {
      copies.forEach((copy, i) => {
        copy.classList.toggle('is-active', i === index);
        copy.classList.toggle('is-past', i < index);
      });
      visuals.forEach((visual, i) => visual.classList.toggle('is-active', i === index));
      if (number) number.textContent = String(index + 1).padStart(2, '0');
      activeIndex = index;
    }
    if (bar) bar.style.transform = `scaleX(${Math.max(.02, smooth)})`;

    renderers.forEach((render, i) => {
      // each act finishes its demonstration before handing over to the next
      const local = still ? 1 : clamp((position - i) / .82);
      if (Math.abs(i - index) <= 1) render(local, time, pointer, still);
    });
  };
  requestAnimationFrame(frame);
};

/* ---------- The velvet curtain that opens onto section 02 ---------- */
export const setupCurtain = () => {
  const curtain = document.querySelector('[data-curtain]');
  if (!curtain) return;
  const section = curtain.parentElement;
  const update = () => {
    const top = section.getBoundingClientRect().top;
    const open = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 1
      : clamp((window.innerHeight * .92 - top) / (window.innerHeight * .78));
    curtain.style.setProperty('--curtain-open', ease(open).toFixed(4));
    curtain.classList.toggle('is-open', open >= 1);
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
};
