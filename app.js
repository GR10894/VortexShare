/**
 * ================================================================
 * QRVX — app.js
 * Complete vanilla JS application
 *
 * Sections:
 *  1.  Lenis smooth scroll
 *  2.  Custom cursor
 *  3.  Navbar scroll state
 *  4.  Mobile menu
 *  5.  Three.js 3D particle background
 *  6.  GSAP + ScrollTrigger animations
 *  7.  Tab switching
 *  8.  Drag & drop / file input
 *  9.  QR code generation
 * 10.  File upload to catbox.moe
 * 11.  QR code scanner (html5-qrcode)
 * 12.  Toast notifications
 * 13.  Utility helpers
 * 14.  Page init
 * ================================================================
 */

'use strict';

/* ================================================================
   1. LENIS — Smooth scroll initialisation
   ================================================================ */
const lenis = new Lenis({
  duration:         1.3,
  easing:           (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // expo ease-out
  direction:        'vertical',
  gestureDirection: 'vertical',
  smooth:           true,
  smoothTouch:      false,   // keep native touch inertia on mobile
  touchMultiplier:  2,
});

// Pipe Lenis RAF into GSAP ticker for synchronisation
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

// Track scroll velocity for the 3D warp effect
let scrollVelocity = 0;
lenis.on('scroll', ({ velocity }) => {
  scrollVelocity = velocity;
});

/* ================================================================
   2. CUSTOM CURSOR
   ================================================================ */
const cursorDot  = document.getElementById('cursor-dot');
const cursorRing = document.getElementById('cursor-ring');

let mouseX = 0, mouseY = 0;
let ringX  = 0, ringY  = 0;

if (cursorDot && cursorRing && window.matchMedia('(hover: hover)').matches) {
  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursorDot.style.left = mouseX + 'px';
    cursorDot.style.top  = mouseY + 'px';
  });

  // Smooth ring follows dot with lerp
  (function animateRing() {
    ringX += (mouseX - ringX) * 0.14;
    ringY += (mouseY - ringY) * 0.14;
    cursorRing.style.left = ringX + 'px';
    cursorRing.style.top  = ringY + 'px';
    requestAnimationFrame(animateRing);
  })();

  // Expand cursor on interactive elements
  document.querySelectorAll('a, button, [role="button"], input, textarea, [tabindex]').forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
  });
}

/* ================================================================
   3. NAVBAR — scroll-triggered glass effect
   ================================================================ */
const navbar = document.getElementById('navbar');

if (navbar) {
  window.addEventListener('scroll', () => {
    // Use scrollY threshold instead of IntersectionObserver for reliability
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });
}

/* ================================================================
   4. MOBILE MENU
   ================================================================ */
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const mobileMenu    = document.getElementById('mobile-menu');
const menuBars      = document.querySelectorAll('.menu-bar');

let menuOpen = false;

function toggleMenu() {
  menuOpen = !menuOpen;

  // Toggle visibility — use translate instead of the Tailwind class
  if (mobileMenu) {
    if (menuOpen) {
      mobileMenu.style.transform = 'translateY(0)';
    } else {
      mobileMenu.style.transform = 'translateY(-100%)';
    }
  }

  if (mobileMenuBtn) {
    mobileMenuBtn.setAttribute('aria-expanded', String(menuOpen));
  }

  // Animate hamburger → X
  if (menuBars.length >= 3) {
    if (menuOpen) {
      gsap.to(menuBars[0], { rotation: 45,  y:  8, duration: 0.3, ease: 'power2.inOut' });
      gsap.to(menuBars[1], { opacity: 0,    x: -10, duration: 0.2 });
      gsap.to(menuBars[2], { rotation: -45, y: -8, width: 24, duration: 0.3, ease: 'power2.inOut' });
      lenis.stop();
    } else {
      gsap.to(menuBars[0], { rotation: 0, y: 0, duration: 0.3, ease: 'power2.inOut' });
      gsap.to(menuBars[1], { opacity: 1, x: 0, duration: 0.2, delay: 0.1 });
      gsap.to(menuBars[2], { rotation: 0, y: 0, width: 16, duration: 0.3, ease: 'power2.inOut' });
      lenis.start();
    }
  }
}

if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', toggleMenu);

// Close menu when a nav link is clicked
document.querySelectorAll('[data-close-menu]').forEach(link => {
  link.addEventListener('click', () => { if (menuOpen) toggleMenu(); });
});

/* ================================================================
   5. THREE.JS — Interactive 3D Particle Background
   ================================================================ */
(function initThreeJS() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 0, 4);

  /* ── Particle matrix ─────────────────────────────────────────── */
  const PARTICLE_COUNT = window.innerWidth < 768 ? 2500 : 6000;
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const colors    = new Float32Array(PARTICLE_COUNT * 3);

  // Palette: cyan, magenta, white, amber (probability-weighted)
  const palette  = [
    new THREE.Color('#00f5ff'),
    new THREE.Color('#ff00aa'),
    new THREE.Color('#ffffff'),
    new THREE.Color('#ffaa00'),
  ];
  const weights  = [0.55, 0.25, 0.15, 0.05];

  function weightedRandom() {
    const r = Math.random();
    let cumulative = 0;
    for (let i = 0; i < weights.length; i++) {
      cumulative += weights[i];
      if (r < cumulative) return palette[i];
    }
    return palette[0];
  }

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    positions[i3]     = (Math.random() - 0.5) * 20;
    positions[i3 + 1] = (Math.random() - 0.5) * 12;
    positions[i3 + 2] = (Math.random() - 0.5) * 14;

    const col = weightedRandom();
    colors[i3]     = col.r;
    colors[i3 + 1] = col.g;
    colors[i3 + 2] = col.b;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute('color',    new THREE.BufferAttribute(colors,    3));

  const particleMat = new THREE.PointsMaterial({
    size:           0.03,
    vertexColors:   true,
    transparent:    true,
    opacity:        0.65,
    sizeAttenuation: true,
    blending:       THREE.AdditiveBlending,
    depthWrite:     false,
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  /* ── Wireframe torus knot ────────────────────────────────────── */
  const knotGeo  = new THREE.TorusKnotGeometry(1.2, 0.35, 140, 20, 2, 3);
  const knotMat  = new THREE.MeshBasicMaterial({
    color:       new THREE.Color('#00f5ff'),
    wireframe:   true,
    transparent: true,
    opacity:     0.06,
  });
  const knotMesh = new THREE.Mesh(knotGeo, knotMat);
  knotMesh.position.set(3.5, -1, -2);
  scene.add(knotMesh);

  /* ── Wireframe icosahedron ───────────────────────────────────── */
  const icoGeo  = new THREE.IcosahedronGeometry(0.8, 1);
  const icoMat  = new THREE.MeshBasicMaterial({
    color:       new THREE.Color('#ff00aa'),
    wireframe:   true,
    transparent: true,
    opacity:     0.08,
  });
  const icoMesh = new THREE.Mesh(icoGeo, icoMat);
  icoMesh.position.set(-3.5, 1.5, -1.5);
  scene.add(icoMesh);

  /* ── Grid plane (digital terrain feel) ──────────────────────── */
  const gridHelper = new THREE.GridHelper(30, 40, 0x00f5ff, 0x00f5ff);
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.04;
  gridHelper.position.y = -3;
  scene.add(gridHelper);

  /* ── Mouse / touch tracking ──────────────────────────────────── */
  const mouse          = new THREE.Vector2(0, 0);
  const targetRotation = new THREE.Vector2(0, 0);

  window.addEventListener('mousemove', (e) => {
    mouse.x =  (e.clientX / window.innerWidth  - 0.5) * 2;
    mouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
  });

  window.addEventListener('touchmove', (e) => {
    const touch = e.touches[0];
    mouse.x =  (touch.clientX / window.innerWidth  - 0.5) * 2;
    mouse.y = -(touch.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  /* ── Resize handler ──────────────────────────────────────────── */
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  });

  /* ── Global scroll speed for GSAP to modify ─────────────────── */
  window.__threeScrollSpeed = 1;

  /* ── Animation loop ──────────────────────────────────────────── */
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();
    const speed   = window.__threeScrollSpeed || 1;

    // Smooth mouse parallax
    targetRotation.x += (mouse.y * 0.15 - targetRotation.x) * 0.05;
    targetRotation.y += (mouse.x * 0.15 - targetRotation.y) * 0.05;

    // Particle field drift + scroll warp
    particles.rotation.y = elapsed * 0.015 * speed + targetRotation.y;
    particles.rotation.x = elapsed * 0.008 * speed + targetRotation.x;
    particles.position.z = Math.sin(elapsed * 0.3) * 0.2;

    // Wireframe objects rotate
    knotMesh.rotation.x = elapsed * 0.12 * speed;
    knotMesh.rotation.y = elapsed * 0.07 * speed;
    knotMesh.rotation.z = elapsed * 0.04 * speed;

    icoMesh.rotation.x = -elapsed * 0.09 * speed;
    icoMesh.rotation.y =  elapsed * 0.13 * speed;

    // Grid undulates
    gridHelper.rotation.y = elapsed * 0.02;

    // Camera subtle bob + parallax
    camera.position.y = Math.sin(elapsed * 0.2) * 0.06 + targetRotation.x * 0.3;
    camera.position.x = Math.cos(elapsed * 0.15) * 0.04 + targetRotation.y * 0.3;

    // Blend Lenis scroll velocity into particle speed
    window.__threeScrollSpeed = 1 + Math.abs(scrollVelocity) * 0.3;

    renderer.render(scene, camera);
  }

  animate();
})();

/* ================================================================
   6. GSAP + ScrollTrigger — Scroll Animations
   ================================================================ */
gsap.registerPlugin(ScrollTrigger);

// Keep ScrollTrigger in sync with Lenis
lenis.on('scroll', ScrollTrigger.update);

/* ── Set initial hidden states for hero elements ─────────────────── */
gsap.set('.hero-eyebrow',   { opacity: 0, y: 20 });
gsap.set('.hero-word',      { opacity: 0, y: 80, skewY: 5 });
gsap.set('.hero-sub',       { opacity: 0, y: 30 });
gsap.set('.hero-ctas',      { opacity: 0, y: 20 });
gsap.set('.hero-scroll',    { opacity: 0 });
gsap.set('.stat-chip-left', { opacity: 0, x: -30 });
gsap.set('.stat-chip-right',{ opacity: 0, x:  30 });

/* ── Hero entrance sequence ──────────────────────────────────────── */
const heroTl = gsap.timeline({ delay: 0.3 });

heroTl
  .to('.hero-eyebrow', {
    opacity: 1, y: 0, duration: 0.8, ease: 'power3.out',
  })
  .to('.hero-word', {
    opacity: 1, y: 0, skewY: 0,
    duration: 0.9, ease: 'expo.out',
    stagger: 0.12,
  }, '-=0.4')
  .to('.hero-sub', {
    opacity: 1, y: 0, duration: 0.7, ease: 'power3.out',
  }, '-=0.3')
  .to('.hero-ctas', {
    opacity: 1, y: 0, duration: 0.6, ease: 'power3.out',
  }, '-=0.2')
  .to('.hero-scroll', {
    opacity: 1, duration: 0.6, ease: 'power2.out',
  }, '-=0.1')
  .to('.stat-chip-left', {
    opacity: 1, x: 0, duration: 0.7, ease: 'power3.out',
  }, '-=0.5')
  .to('.stat-chip-right', {
    opacity: 1, x: 0, duration: 0.7, ease: 'power3.out',
  }, '-=0.7');

/* ── Section labels ──────────────────────────────────────────────── */
document.querySelectorAll('.section-label').forEach(el => {
  gsap.fromTo(el,
    { opacity: 0, y: 20 },
    {
      opacity: 1, y: 0, duration: 0.6, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' },
    }
  );
});

/* ── Section titles ──────────────────────────────────────────────── */
document.querySelectorAll('.section-title').forEach(el => {
  gsap.fromTo(el,
    { opacity: 0, y: 50 },
    {
      opacity: 1, y: 0, duration: 0.9, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none none' },
    }
  );
});

/* ── Step cards — staggered fade-up ─────────────────────────────── */
gsap.fromTo('.step-card',
  { opacity: 0, y: 60 },
  {
    opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.18,
    scrollTrigger: {
      trigger: '.steps-grid',
      start:   'top 80%',
      toggleActions: 'play none none none',
    },
  }
);

/* ── Dashboard panels slide in from sides ────────────────────────── */
gsap.fromTo('.send-panel',
  { opacity: 0, x: -60 },
  {
    opacity: 1, x: 0, duration: 0.9, ease: 'expo.out',
    scrollTrigger: {
      trigger: '.dashboard-grid',
      start:   'top 78%',
      toggleActions: 'play none none none',
    },
  }
);

gsap.fromTo('.output-panel',
  { opacity: 0, x: 60 },
  {
    opacity: 1, x: 0, duration: 0.9, ease: 'expo.out', delay: 0.15,
    scrollTrigger: {
      trigger: '.dashboard-grid',
      start:   'top 78%',
      toggleActions: 'play none none none',
    },
  }
);

/* ── Feature cards — staggered scale-up ─────────────────────────── */
gsap.fromTo('.feature-card',
  { opacity: 0, y: 50, scale: 0.97 },
  {
    opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out', stagger: 0.1,
    scrollTrigger: {
      trigger: '.features-grid',
      start:   'top 80%',
      toggleActions: 'play none none none',
    },
  }
);

/* ── Scroll-driven 3D warp speed ─────────────────────────────────── */
ScrollTrigger.create({
  trigger: 'body',
  start:   'top top',
  end:     'bottom bottom',
  onUpdate: (self) => {
    const v = self.getVelocity();
    window.__threeScrollSpeed = 1 + Math.min(Math.abs(v) / 1000, 3);
  },
});

/* ── Hero orb parallax ───────────────────────────────────────────── */
const heroOrb = document.querySelector('.hero-orb');
if (heroOrb) {
  gsap.to('.hero-orb', {
    y: 120, ease: 'none',
    scrollTrigger: {
      trigger: '#hero',
      start:   'top top',
      end:     'bottom top',
      scrub:   1.5,
    },
  });
}

/* ================================================================
   7. TAB SWITCHING
   ================================================================ */
const tabBtns   = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');
let   activeTab = 'text';

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    if (target === activeTab) return;
    activeTab = target;

    // Update tab button states
    tabBtns.forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');

    // Fade panels
    tabPanels.forEach(panel => {
      if (panel.id === `tab-${target}`) {
        panel.classList.remove('hidden');
        gsap.fromTo(panel,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }
        );
      } else {
        panel.classList.add('hidden');
      }
    });

    resetQRState();
    updateGenerateBtn();
  });
});

/* ================================================================
   8. DRAG & DROP + FILE INPUT
   ================================================================ */

/* ── Text input — live QR generation ─────────────────────────────── */
const textInput    = document.getElementById('text-input');
const charCount    = document.getElementById('text-char-count');
const clearTextBtn = document.getElementById('clear-text-btn');

let textDebounce = null;

if (textInput) {
  textInput.addEventListener('input', () => {
    const len = textInput.value.length;
    if (charCount) {
      charCount.textContent = `${len} / 2048`;
      charCount.style.color = len > 1800 ? '#ff4444' : '';
    }

    clearTimeout(textDebounce);
    textDebounce = setTimeout(() => {
      if (len > 0 && len <= 2048) {
        generateQRFromText(textInput.value.trim());
      } else {
        resetQRState();
      }
    }, 400);

    updateGenerateBtn();
  });
}

if (clearTextBtn) {
  clearTextBtn.addEventListener('click', () => {
    if (textInput) textInput.value = '';
    if (charCount) charCount.textContent = '0 / 2048';
    resetQRState();
    updateGenerateBtn();
  });
}

/* ── Image drop zone ──────────────────────────────────────────────── */
const imageDropZone         = document.getElementById('image-drop-zone');
const imageFileInput        = document.getElementById('image-file-input');
const imagePreviewContainer = document.getElementById('image-preview-container');
const imagePreview          = document.getElementById('image-preview');
const removeImageBtn        = document.getElementById('remove-image-btn');

if (imageDropZone && imageFileInput) {
  setupDropZone(imageDropZone, imageFileInput, handleImageFile);

  imageDropZone.addEventListener('click', () => imageFileInput.click());
  imageDropZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') imageFileInput.click();
  });

  imageFileInput.addEventListener('change', () => {
    if (imageFileInput.files[0]) handleImageFile(imageFileInput.files[0]);
  });
}

if (removeImageBtn) {
  removeImageBtn.addEventListener('click', () => {
    if (imageFileInput)        imageFileInput.value = '';
    if (imagePreviewContainer) imagePreviewContainer.classList.add('hidden');
    if (imageDropZone)         imageDropZone.classList.remove('hidden');
    resetQRState();
    updateGenerateBtn();
    currentUploadedUrl = null;
    currentFile = null;
  });
}

function handleImageFile(file) {
  if (!file.type.startsWith('image/')) {
    showToast('Please select an image file', 'error');
    return;
  }

  currentFile = file;

  const reader = new FileReader();
  reader.onload = (e) => {
    if (imagePreview)          imagePreview.src = e.target.result;
    if (imagePreviewContainer) imagePreviewContainer.classList.remove('hidden');
    if (imageDropZone)         imageDropZone.classList.add('hidden');
  };
  reader.readAsDataURL(file);

  resetQRState();
  updateGenerateBtn();
}

/* ── Generic file drop zone ──────────────────────────────────────── */
const fileDropZone      = document.getElementById('file-drop-zone');
const fileInput         = document.getElementById('file-input');
const fileInfoContainer = document.getElementById('file-info-container');
const fileNameEl        = document.getElementById('file-name');
const fileSizeEl        = document.getElementById('file-size');
const removeFileBtn     = document.getElementById('remove-file-btn');

if (fileDropZone && fileInput) {
  setupDropZone(fileDropZone, fileInput, handleGenericFile);

  fileDropZone.addEventListener('click', () => fileInput.click());
  fileDropZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') fileInput.click();
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files[0]) handleGenericFile(fileInput.files[0]);
  });
}

if (removeFileBtn) {
  removeFileBtn.addEventListener('click', () => {
    if (fileInput)         fileInput.value = '';
    if (fileInfoContainer) fileInfoContainer.classList.add('hidden');
    if (fileDropZone)      fileDropZone.classList.remove('hidden');
    resetQRState();
    updateGenerateBtn();
    currentUploadedUrl = null;
    currentFile = null;
  });
}

function handleGenericFile(file) {
  if (file.size > 200 * 1024 * 1024) {
    showToast('File exceeds 200MB limit', 'error');
    return;
  }

  currentFile = file;
  if (fileNameEl) fileNameEl.textContent = file.name;
  if (fileSizeEl) fileSizeEl.textContent = formatBytes(file.size);
  if (fileInfoContainer) fileInfoContainer.classList.remove('hidden');
  if (fileDropZone)      fileDropZone.classList.add('hidden');

  resetQRState();
  updateGenerateBtn();
}

/**
 * Attach drag-and-drop events to a drop zone element.
 * @param {HTMLElement} zone
 * @param {HTMLInputElement} _input  (reserved — pass for symmetry)
 * @param {Function} handler
 */
function setupDropZone(zone, _input, handler) {
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('drag-over');
  });

  zone.addEventListener('dragleave', (e) => {
    if (!zone.contains(e.relatedTarget)) {
      zone.classList.remove('drag-over');
    }
  });

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handler(file);
  });
}

/* ================================================================
   9. QR CODE GENERATION
   ================================================================ */

let currentQR          = null;  // QRCode instance
let currentUploadedUrl = null;  // URL returned from catbox upload
let currentFile        = null;  // Currently selected File object

const generateBtn       = document.getElementById('generate-btn');
const generateBtnText   = document.getElementById('generate-btn-text');
const qrPlaceholder     = document.getElementById('qr-placeholder');
const qrOutput          = document.getElementById('qr-output');
const qrCanvasContainer = document.getElementById('qr-canvas-container');
const qrActions         = document.getElementById('qr-actions');
const qrStatusDot       = document.getElementById('qr-status-dot');
const qrStatusLabel     = document.getElementById('qr-status-label');
const expiryNote        = document.getElementById('expiry-note');
const downloadQRBtn     = document.getElementById('download-qr-btn');
const copyUrlBtn        = document.getElementById('copy-url-btn');

/* ── Main generate button ─────────────────────────────────────────── */
if (generateBtn) {
  generateBtn.addEventListener('click', async () => {
    if (activeTab === 'text') {
      const val = textInput ? textInput.value.trim() : '';
      if (val) generateQRFromText(val);
    } else {
      if (!currentFile) {
        showToast('Please select a file first', 'error');
        return;
      }
      await uploadFileAndGenerateQR(currentFile);
    }
  });
}

/**
 * Enable / disable generate button based on current state.
 */
function updateGenerateBtn() {
  if (!generateBtn) return;
  let enabled = false;

  if (activeTab === 'text') {
    enabled = !!(textInput && textInput.value.trim().length > 0);
  } else {
    enabled = currentFile !== null;
  }

  generateBtn.disabled = !enabled;
}

/**
 * Directly generate a QR code from a text string or URL.
 * @param {string} text
 */
function generateQRFromText(text) {
  setQRStatus('loading', 'GENERATING');
  showQROutput();

  // Small timeout so the UI repaints before QR rendering
  setTimeout(() => {
    renderQR(text);
    setQRStatus('ready', 'READY');
    if (qrActions)    qrActions.classList.remove('hidden');
    if (expiryNote)   expiryNote.classList.add('hidden');
    currentUploadedUrl = text;
    setupQRActions(text);
  }, 60);
}

/**
 * Upload a file to catbox.moe, then generate a QR from the returned URL.
 * @param {File} file
 */
async function uploadFileAndGenerateQR(file) {
  setQRStatus('loading', 'UPLOADING');
  showQRLoading();

  const uploadStatusEl = document.getElementById('upload-status');
  const statusText     = document.getElementById('upload-status-text');
  const progressFill   = document.getElementById('progress-bar-fill');
  const percentLabel   = document.getElementById('upload-percent');

  if (uploadStatusEl) uploadStatusEl.classList.remove('hidden');
  if (statusText)     statusText.textContent = 'UPLOADING TO SECURE SERVER...';
  if (generateBtn)    generateBtn.disabled = true;
  if (generateBtnText) generateBtnText.textContent = 'UPLOADING...';

  try {
    const url = await uploadToCatbox(file, (percent) => {
      if (progressFill) progressFill.style.width = percent + '%';
      if (percentLabel) percentLabel.textContent  = percent + '%';
    });

    if (statusText)     statusText.textContent = 'ENCODING QR...';
    if (percentLabel)   percentLabel.textContent = '100%';
    if (progressFill)   progressFill.style.width = '100%';

    currentUploadedUrl = url;

    await sleep(300);  // brief pause so user reads "ENCODING QR..."

    showQROutput();
    renderQR(url);
    setQRStatus('ready', 'READY');

    if (qrActions)  qrActions.classList.remove('hidden');
    if (expiryNote) expiryNote.classList.remove('hidden');
    setupQRActions(url);
    showToast('File uploaded — QR ready to scan!', 'success');

  } catch (err) {
    console.error('Upload error:', err);
    setQRStatus('error', 'ERROR');
    if (qrPlaceholder) qrPlaceholder.classList.remove('hidden');
    if (qrOutput)      qrOutput.classList.add('hidden');
    showToast(err.message || 'Upload failed. Please try again.', 'error');
    resetGenerateBtn();
  } finally {
    if (uploadStatusEl) uploadStatusEl.classList.add('hidden');
    if (generateBtn)    generateBtn.disabled = false;
    if (generateBtnText) generateBtnText.textContent = 'GENERATE QR CODE';
    if (progressFill)   progressFill.style.width = '0%';
    if (percentLabel)   percentLabel.textContent  = '0%';
  }
}

/**
 * Upload a file to catbox.moe (anonymous, up to 200 MB).
 * @param {File} file
 * @param {Function} onProgress  callback(percent: number)
 * @returns {Promise<string>} Uploaded file URL
 */
function uploadToCatbox(file, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('reqtype',     'fileupload');
    formData.append('fileToUpload', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', 'https://catbox.moe/user.php', true);

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.onload = () => {
      if (xhr.status === 200) {
        const responseUrl = xhr.responseText.trim();
        if (responseUrl.startsWith('https://')) {
          resolve(responseUrl);
        } else {
          reject(new Error('Invalid response from upload server'));
        }
      } else {
        reject(new Error(`Upload server error: ${xhr.status}`));
      }
    };

    xhr.onerror   = () => reject(new Error('Network error during upload'));
    xhr.ontimeout = () => reject(new Error('Upload timed out'));
    xhr.timeout   = 120_000; // 2 minutes

    xhr.send(formData);
  });
}

/**
 * Render a QR code into #qr-canvas-container.
 * @param {string} text  Content to encode
 */
function renderQR(text) {
  if (!qrCanvasContainer) return;
  qrCanvasContainer.innerHTML = '';

  try {
    currentQR = new QRCode(qrCanvasContainer, {
      text,
      width:        256,
      height:       256,
      colorDark:    '#000000',
      colorLight:   '#ffffff',
      correctLevel: QRCode.CorrectLevel.H,
    });
  } catch {
    // Text too long: fall back to lower error-correction and truncation
    showToast('Content very long — using lower error correction', 'warning');
    currentQR = new QRCode(qrCanvasContainer, {
      text:         text.substring(0, 2048),
      width:        256,
      height:       256,
      colorDark:    '#000000',
      colorLight:   '#ffffff',
      correctLevel: QRCode.CorrectLevel.M,
    });
  }

  // Animate QR in with a perspective flip
  if (qrOutput) {
    gsap.fromTo(qrOutput,
      { opacity: 0, scale: 0.85, rotateY: -15 },
      { opacity: 1, scale: 1, rotateY: 0, duration: 0.6, ease: 'back.out(1.4)' }
    );
  }
}

/**
 * Wire up Download and Copy URL action buttons.
 * @param {string} url
 */
function setupQRActions(url) {
  if (downloadQRBtn) {
    downloadQRBtn.onclick = () => {
      const canvas = qrCanvasContainer ? qrCanvasContainer.querySelector('canvas') : null;
      if (!canvas) { showToast('QR not ready yet', 'error'); return; }
      const link = document.createElement('a');
      link.download = 'qrvx-code.png';
      link.href     = canvas.toDataURL('image/png');
      link.click();
      showToast('QR code saved!', 'success');
    };
  }

  if (copyUrlBtn) {
    copyUrlBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        showToast('URL copied to clipboard!', 'success');
      } catch {
        // Fallback for browsers that block clipboard API
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('URL copied!', 'success');
      }
    };
  }
}

/** Show QR output area, hide placeholder. */
function showQROutput() {
  if (qrPlaceholder) qrPlaceholder.classList.add('hidden');
  if (qrOutput)      qrOutput.classList.remove('hidden');
}

/** Show a loading spinner inside the QR area (during upload). */
function showQRLoading() {
  if (qrCanvasContainer) {
    qrCanvasContainer.innerHTML = `
      <div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(255,255,255,0.03);border-radius:12px;">
        <div style="width:32px;height:32px;border:2px solid rgba(0,245,255,0.3);border-top-color:#00f5ff;border-radius:50%;animation:spin 0.8s linear infinite;"></div>
        <p style="color:rgba(255,255,255,0.4);font-size:11px;font-family:'Orbitron',monospace;letter-spacing:0.2em;">PROCESSING...</p>
      </div>
      <style>@keyframes spin{to{transform:rotate(360deg)}}</style>
    `;
  }
  showQROutput();
}

/** Reset QR panel to its initial idle state. */
function resetQRState() {
  if (qrPlaceholder) qrPlaceholder.classList.remove('hidden');
  if (qrOutput)      qrOutput.classList.add('hidden');
  if (qrActions)     qrActions.classList.add('hidden');
  if (expiryNote)    expiryNote.classList.add('hidden');
  if (qrCanvasContainer) qrCanvasContainer.innerHTML = '';
  currentQR          = null;
  currentUploadedUrl = null;
  setQRStatus('idle', 'IDLE');
}

/** Reset the generate button to its default label and enabled state. */
function resetGenerateBtn() {
  if (generateBtn)     generateBtn.disabled = false;
  if (generateBtnText) generateBtnText.textContent = 'GENERATE QR CODE';
}

/**
 * Update the QR status indicator dot and label.
 * @param {'idle'|'loading'|'ready'|'error'} state
 * @param {string} label
 */
function setQRStatus(state, label) {
  if (!qrStatusLabel || !qrStatusDot) return;

  qrStatusLabel.textContent = label;
  qrStatusDot.className = 'w-2 h-2 rounded-full';

  const styles = {
    idle:    { bg: 'rgba(255,255,255,0.2)', labelClass: 'status-idle' },
    loading: { bg: 'rgba(255,170,0,0.9)',   labelClass: 'status-loading' },
    ready:   { bg: 'rgba(170,255,0,0.9)',   labelClass: 'status-ready',   pulse: true },
    error:   { bg: 'rgba(255,68,68,0.9)',   labelClass: 'status-error' },
  };

  const s = styles[state] || styles.idle;
  qrStatusDot.style.background = s.bg;
  if (s.pulse) qrStatusDot.classList.add('animate-pulse');
  qrStatusLabel.className = `${s.labelClass} text-xs font-display tracking-wider`;
}

/* ================================================================
   10. QR CODE SCANNER — html5-qrcode
   ================================================================ */

const scanBtn           = document.getElementById('scan-btn');
const stopScanBtn       = document.getElementById('stop-scan-btn');
const rescanBtn         = document.getElementById('rescan-btn');
const openScanResultBtn = document.getElementById('open-scan-result-btn');
const scannerIdle       = document.getElementById('scanner-idle');
const scannerActive     = document.getElementById('scanner-active');
const scannerResult     = document.getElementById('scanner-result');
const scanResultText    = document.getElementById('scan-result-text');

let html5QrCode  = null;
let scannedValue = null;

/* ── Start scanner ────────────────────────────────────────────────── */
if (scanBtn) scanBtn.addEventListener('click', startScanner);

async function startScanner() {
  // Check camera permission first
  try {
    await navigator.mediaDevices.getUserMedia({ video: true });
  } catch {
    showToast('Camera access denied — please allow camera permission.', 'error');
    return;
  }

  if (scannerIdle)   scannerIdle.classList.add('hidden');
  if (scannerResult) scannerResult.classList.add('hidden');
  if (scannerActive) {
    scannerActive.classList.remove('hidden');
    gsap.fromTo(scannerActive,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }
    );
  }

  html5QrCode = new Html5Qrcode('qr-reader');

  const config = {
    fps: 15,
    qrbox: (vw, vh) => {
      const edge = Math.min(Math.floor(Math.min(vw, vh) * 0.7), 200);
      return { width: edge, height: edge };
    },
    aspectRatio: 1.0,
  };

  try {
    await html5QrCode.start(
      { facingMode: 'environment' }, // rear camera preferred
      config,
      onScanSuccess,
      () => {} // silent per-frame failure (normal when no QR in frame)
    );
  } catch (err) {
    console.error('Scanner start error:', err);
    showToast('Could not start camera', 'error');
    resetScanner();
  }
}

/** Called once the library successfully decodes a QR. */
function onScanSuccess(decodedText) {
  scannedValue = decodedText;
  stopQRCodeScanner();

  if (scannerActive) scannerActive.classList.add('hidden');
  if (scannerIdle)   scannerIdle.classList.add('hidden');
  if (scannerResult) {
    scannerResult.classList.remove('hidden');
    gsap.fromTo(scannerResult,
      { opacity: 0, scale: 0.95 },
      { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.3)' }
    );
  }

  if (scanResultText) scanResultText.textContent = decodedText;

  // Notify user based on content type
  if (isURL(decodedText)) {
    showToast('QR detected — tap OPEN to proceed', 'success');
  } else {
    showToast('Text QR detected!', 'success');
  }
}

/* ── Open / download scanned result ──────────────────────────────── */
if (openScanResultBtn) {
  openScanResultBtn.addEventListener('click', () => {
    if (!scannedValue) return;

    if (isURL(scannedValue)) {
      // Detect direct file links and force a download
      const fileExts = /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|zip|rar|tar\.gz|7z|mp4|mp3|avi|mov|png|jpg|jpeg|gif|webp|svg|txt|csv)(\?.*)?$/i;

      if (fileExts.test(scannedValue)) {
        const a = document.createElement('a');
        a.href     = scannedValue;
        a.download = '';
        a.target   = '_blank';
        a.rel      = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('Download started!', 'success');
      } else {
        window.open(scannedValue, '_blank', 'noopener,noreferrer');
      }
    } else {
      // Plain text — copy to clipboard
      navigator.clipboard.writeText(scannedValue)
        .then(()  => showToast('Text copied to clipboard!', 'success'))
        .catch(()  => showToast('Could not copy text', 'error'));
    }
  });
}

/* ── Cancel / Rescan ─────────────────────────────────────────────── */
if (stopScanBtn) {
  stopScanBtn.addEventListener('click', () => {
    stopQRCodeScanner();
    resetScanner();
  });
}

if (rescanBtn) {
  rescanBtn.addEventListener('click', () => {
    scannedValue = null;
    if (scannerResult) scannerResult.classList.add('hidden');
    startScanner();
  });
}

/** Gracefully stop the html5-qrcode instance. */
async function stopQRCodeScanner() {
  if (html5QrCode && html5QrCode.isScanning) {
    try {
      await html5QrCode.stop();
      html5QrCode.clear();
    } catch (e) {
      console.warn('Scanner stop (non-critical):', e);
    }
    html5QrCode = null;
  }
}

/** Reset scanner UI to idle state. */
function resetScanner() {
  if (scannerActive) scannerActive.classList.add('hidden');
  if (scannerResult) scannerResult.classList.add('hidden');
  if (scannerIdle)   scannerIdle.classList.remove('hidden');
}

/* ================================================================
   11. TOAST NOTIFICATIONS
   ================================================================ */

const toast    = document.getElementById('toast');
const toastMsg = document.getElementById('toast-msg');
const toastIcon= document.getElementById('toast-icon');

let toastTimeout = null;

const ICONS = {
  success: `<svg fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" style="width:16px;height:16px;color:#aaff00"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`,
  error:   `<svg fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" style="width:16px;height:16px;color:#ff4444"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>`,
  warning: `<svg fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" style="width:16px;height:16px;color:#ffaa00"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z"/></svg>`,
  info:    `<svg fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" style="width:16px;height:16px;color:#00f5ff"><path stroke-linecap="round" stroke-linejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"/></svg>`,
};

/**
 * Display a toast notification.
 * @param {string} message
 * @param {'success'|'error'|'warning'|'info'} type
 * @param {number} duration  milliseconds before auto-dismiss
 */
function showToast(message, type = 'info', duration = 3500) {
  if (!toast || !toastMsg || !toastIcon) return;

  clearTimeout(toastTimeout);

  toastMsg.textContent = message;
  toastIcon.innerHTML  = ICONS[type] || ICONS.info;

  gsap.killTweensOf(toast);
  gsap.to(toast, {
    opacity: 1,
    y: 0,
    duration: 0.4,
    ease: 'back.out(1.4)',
    onStart: () => toast.classList.add('show'),
  });

  toastTimeout = setTimeout(() => {
    gsap.to(toast, {
      opacity: 0,
      y: 10,
      duration: 0.35,
      ease: 'power2.in',
      onComplete: () => toast.classList.remove('show'),
    });
  }, duration);
}

/* ================================================================
   12. UTILITY HELPERS
   ================================================================ */

/**
 * Return true if `str` is a valid http(s) URL.
 * @param {string} str
 * @returns {boolean}
 */
function isURL(str) {
  try {
    const url = new URL(str);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Convert bytes to a human-readable string.
 * @param {number} bytes
 * @returns {string}
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Async sleep helper.
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/* ================================================================
   13. REDUCED MOTION
   ================================================================ */
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  gsap.globalTimeline.timeScale(50); // collapse all animation durations
}

/* ================================================================
   14. PAGE INIT
   ================================================================ */

// Initialise the generate button state on load
updateGenerateBtn();

// Stop the scanner if the user navigates away
window.addEventListener('beforeunload', () => {
  stopQRCodeScanner();
});

// Developer console branding
console.log(
  '%cQRVX — Quantum Transfer Protocol',
  'color:#00f5ff;font-family:monospace;font-size:16px;font-weight:bold;'
);
console.log(
  '%cBuilt with Three.js + GSAP + Lenis',
  'color:#ff00aa;font-family:monospace;font-size:12px;'
);
