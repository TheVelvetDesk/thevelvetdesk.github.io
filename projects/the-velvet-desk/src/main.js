import './styles.css';
import { setupMagneticControls, setupReveals, clamp } from '../../../toolkit/src/motion.js';
import { setupCrowdFooter } from './crowd-footer.js';
import { setupCursorCarousel } from './cursor-carousel.js';
import { setupPracticeActs, setupCurtain } from './practice-acts.js';
import { setupMethodThread } from './method-thread.js';

document.documentElement.classList.add('js');

const root = document.documentElement;
const entrance = document.querySelector('[data-entrance]');
const entranceVideo = document.querySelector('[data-entrance-video]');
const perspective = document.querySelector('[data-perspective]');
const perspectiveVideo = document.querySelector('[data-perspective-video]');
const progressBar = document.querySelector('[data-entrance-progress]');
const progressLabel = document.querySelector('[data-entrance-percent]');
const nav = document.querySelector('[data-nav]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const smoothstep = (value) => {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
};

const range = (progress, start, end) => smoothstep((progress - start) / (end - start));

const sectionProgress = (element) => {
  if (!element) return 0;
  const travel = Math.max(1, element.offsetHeight - window.innerHeight);
  return clamp(-element.getBoundingClientRect().top / travel);
};

let entranceProgress = 0;
let videoDuration = 0;
let renderedTime = 0;
let perspectiveProgress = 0;
let perspectiveVideoDuration = 0;
let perspectiveRenderedTime = 0;
let perspectiveMediaActive = false;
let previousScroll = window.scrollY;
let entranceUnlockPromise = null;
let perspectiveUnlockPromise = null;

const readScroll = () => {
  entranceProgress = sectionProgress(entrance);
  if (perspective) {
    const perspectiveBounds = perspective.getBoundingClientRect();
    // Scrub across the section's entire visible journey: entering from the hero,
    // passing through the viewport, and disappearing into section 02.
    perspectiveProgress = clamp(
      (window.innerHeight - perspectiveBounds.top) /
      Math.max(1, window.innerHeight + perspectiveBounds.height),
    );
    perspectiveMediaActive = perspectiveBounds.bottom > 0 && perspectiveBounds.top < window.innerHeight;
  }
  const current = window.scrollY;
  const pastOpening = current > (entrance?.offsetHeight || 0) + window.innerHeight * 0.7;
  nav?.classList.toggle('is-compact', current > 70);
  nav?.classList.toggle('is-hidden', current > previousScroll && pastOpening);
  previousScroll = current;
};

const renderEntrance = () => {
  const progress = reducedMotion.matches ? 1 : entranceProgress;
  const videoProgress = range(progress, 0.035, 0.79);
  const welcomeExit = range(progress, 0.045, 0.2);
  const arrival = range(progress, 0.77, 0.94);
  const arrivalThe = range(progress, 0.765, 0.845);
  const arrivalVelvet = range(progress, 0.79, 0.89);
  const arrivalDesk = range(progress, 0.82, 0.925);
  root.style.setProperty('--entrance-progress', progress.toFixed(4));
  root.style.setProperty('--entrance-welcome-exit', welcomeExit.toFixed(4));
  root.style.setProperty('--entrance-arrival', arrival.toFixed(4));
  root.style.setProperty('--arrival-the', arrivalThe.toFixed(4));
  root.style.setProperty('--arrival-velvet', arrivalVelvet.toFixed(4));
  root.style.setProperty('--arrival-desk', arrivalDesk.toFixed(4));
  const entranceBottom = entrance?.getBoundingClientRect().bottom || 0;
  document.body.classList.toggle('has-entered', entranceBottom < window.innerHeight - 48 || reducedMotion.matches);

  if (progressBar) progressBar.style.transform = `scaleX(${Math.max(0.015, progress)})`;
  if (progressLabel) progressLabel.textContent = String(Math.round(progress * 100)).padStart(2, '0');
  if (entranceVideo && videoDuration > 0 && !entranceVideo.seeking) {
    const targetTime = Math.min(videoDuration - 0.025, videoDuration * videoProgress);
    renderedTime += (targetTime - renderedTime) * 0.2;
    if (Math.abs(targetTime - renderedTime) < 0.0025) renderedTime = targetTime;
    if (Math.abs(entranceVideo.currentTime - renderedTime) > 0.004) {
      entranceVideo.currentTime = renderedTime;
    }
  }

  if (!reducedMotion.matches && perspectiveMediaActive && perspectiveVideo && perspectiveVideoDuration > 0 && !perspectiveVideo.seeking) {
    const targetTime = Math.min(perspectiveVideoDuration - .025, perspectiveVideoDuration * perspectiveProgress);
    perspectiveRenderedTime += (targetTime - perspectiveRenderedTime) * .22;
    if (Math.abs(targetTime - perspectiveRenderedTime) < .0025) perspectiveRenderedTime = targetTime;
    if (Math.abs(perspectiveVideo.currentTime - perspectiveRenderedTime) > .004) {
      perspectiveVideo.currentTime = perspectiveRenderedTime;
    }
  }

  requestAnimationFrame(renderEntrance);
};

const initializeEntranceMedia = () => {
  if (!entranceVideo || videoDuration > 0 || !Number.isFinite(entranceVideo.duration)) return;
  videoDuration = entranceVideo.duration;
  renderedTime = reducedMotion.matches ? Math.max(0, videoDuration - 0.025) : 0.001;
  entranceVideo.currentTime = renderedTime;
  document.body.classList.add('entrance-media-ready');
};

const removeEntranceUnlockListeners = () => {
  window.removeEventListener('touchstart', unlockEntranceMedia);
  window.removeEventListener('pointerdown', unlockEntranceMedia);
};

const primeEntranceMedia = () => {
  if (!entranceVideo) return Promise.resolve(false);
  if (entranceUnlockPromise) return entranceUnlockPromise;

  // Mobile browsers may ignore preload for paused media. Briefly starting this
  // muted, inline video makes its metadata and frames available for scroll seeking.
  entranceVideo.muted = true;
  entranceVideo.playsInline = true;
  entranceUnlockPromise = entranceVideo.play()
    .then(() => {
      entranceVideo.pause();
      initializeEntranceMedia();
      removeEntranceUnlockListeners();
      return true;
    })
    .catch(() => false)
    .finally(() => {
      entranceUnlockPromise = null;
    });

  return entranceUnlockPromise;
};

function unlockEntranceMedia() {
  void primeEntranceMedia();
}

const initializePerspectiveMedia = () => {
  if (!perspectiveVideo || perspectiveVideoDuration > 0 || !Number.isFinite(perspectiveVideo.duration)) return;
  perspectiveVideoDuration = perspectiveVideo.duration;
  perspectiveRenderedTime = reducedMotion.matches ? 0 : perspectiveVideoDuration * perspectiveProgress;
  perspectiveVideo.currentTime = Math.min(perspectiveVideoDuration - .025, perspectiveRenderedTime);
  document.body.classList.add('perspective-media-ready');
};

const removePerspectiveUnlockListeners = () => {
  window.removeEventListener('touchstart', unlockPerspectiveMedia);
  window.removeEventListener('pointerdown', unlockPerspectiveMedia);
};

const primePerspectiveMedia = () => {
  if (!perspectiveVideo) return Promise.resolve(false);
  if (perspectiveUnlockPromise) return perspectiveUnlockPromise;

  perspectiveVideo.muted = true;
  perspectiveVideo.playsInline = true;
  perspectiveUnlockPromise = perspectiveVideo.play()
    .then(() => {
      perspectiveVideo.pause();
      initializePerspectiveMedia();
      removePerspectiveUnlockListeners();
      return true;
    })
    .catch(() => false)
    .finally(() => {
      perspectiveUnlockPromise = null;
    });

  return perspectiveUnlockPromise;
};

function unlockPerspectiveMedia() {
  void primePerspectiveMedia();
}

if (entranceVideo?.readyState >= 1) initializeEntranceMedia();
else entranceVideo?.addEventListener('loadedmetadata', initializeEntranceMedia, { once: true });

// The first call covers muted autoplay-capable browsers. The gesture listeners
// are a fallback for iOS Low Power Mode and browsers with stricter media policy.
void primeEntranceMedia();
window.addEventListener('touchstart', unlockEntranceMedia, { passive: true });
window.addEventListener('pointerdown', unlockEntranceMedia, { passive: true });

if (perspectiveVideo?.readyState >= 1) initializePerspectiveMedia();
else perspectiveVideo?.addEventListener('loadedmetadata', initializePerspectiveMedia, { once: true });

window.addEventListener('touchstart', unlockPerspectiveMedia, { passive: true });
window.addEventListener('pointerdown', unlockPerspectiveMedia, { passive: true });

if (perspective) {
  const perspectiveMediaObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    void primePerspectiveMedia();
    perspectiveMediaObserver.disconnect();
  }, { rootMargin: '100% 0px' });
  perspectiveMediaObserver.observe(perspective);
}

entranceVideo?.addEventListener('error', () => {
  document.body.classList.add('entrance-media-error');
});

perspectiveVideo?.addEventListener('error', () => {
  document.body.classList.add('perspective-media-error');
});

window.addEventListener('scroll', readScroll, { passive: true });
window.addEventListener('resize', readScroll, { passive: true });
setupReveals();
setupMagneticControls();
setupCrowdFooter();
setupCursorCarousel();
setupCurtain();
setupPracticeActs();
setupMethodThread();
// The velvet needs WebGL (three.js); fetch it only as the visitor approaches.
const velvetStage = document.querySelector('[data-velvet]');
if (velvetStage) {
  const velvetLoader = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    velvetLoader.disconnect();
    import('./velvet-brush.js').then(({ setupVelvetBrush }) => setupVelvetBrush());
  }, { rootMargin: '150% 0px' });
  velvetLoader.observe(velvetStage);
}

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  });
});

// The inquiry is written on a letter. Once the desk confirms receipt, the
// letter slips into its envelope and is sealed with the V.
const letter = document.querySelector('[data-letter]');
const letterAgain = document.querySelector('[data-letter-again]');
const letterDate = document.querySelector('[data-letter-date]');
if (letterDate) letterDate.textContent = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sealLetter = async () => {
  if (!letter) return;
  if (reducedMotion.matches) {
    letter.classList.add('is-folding', 'is-enveloped', 'is-sealed');
  } else {
    letter.classList.add('is-folding');
    await wait(900);
    letter.classList.add('is-enveloped');
    await wait(750);
    letter.classList.add('is-sealed');
    await wait(650);
  }
  if (letterAgain) letterAgain.hidden = false;
};

letterAgain?.addEventListener('click', () => {
  letter?.classList.remove('is-folding', 'is-enveloped', 'is-sealed');
  letterAgain.hidden = true;
  const status = document.querySelector('[data-contact-status]');
  if (status) status.textContent = '';
  document.querySelector('#contact-email')?.focus({ preventScroll: true });
});

const contactForm = document.querySelector('[data-contact-form]');
contactForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const status = document.querySelector('[data-contact-status]');
  const button = contactForm.querySelector('button[type="submit"]');

  if (!contactForm.checkValidity()) {
    contactForm.reportValidity();
    return;
  }

  const data = new FormData(contactForm);
  const payload = {
    email: String(data.get('email') || '').trim(),
    message: String(data.get('message') || '').trim(),
    website: String(data.get('website') || '').trim(),
  };

  if (button) button.disabled = true;
  if (status) status.textContent = 'Sending your message…';

  try {
    const response = await fetch('https://market-this-morning-publisher.vercel.app/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to send your message.');
    contactForm.reset();
    if (status) status.textContent = '';
    await sealLetter();
    if (status) status.textContent = 'Message sent. We’ll be in touch.';
  } catch (error) {
    if (status) status.textContent = error instanceof Error ? error.message : 'Unable to send your message. Please try again.';
  } finally {
    if (button) button.disabled = false;
  }
});

const year = document.querySelector('[data-year]');
if (year) year.textContent = new Date().getFullYear();

readScroll();
requestAnimationFrame(renderEntrance);
document.body.classList.add('is-loaded');
