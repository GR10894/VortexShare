/**
 * ================================================================
 * QRVX — app.js  (GitHub Pages / CDN-safe version)
 *
 * KEY FIX: Everything runs inside window.addEventListener('load')
 * so all CDN scripts (GSAP, Three.js, Lenis, QRCode, html5-qrcode)
 * are guaranteed to be present before any code executes.
 * ================================================================
 */

'use strict';

window.addEventListener('load', function () {

/* ================================================================
   SAFETY CHECK — log any missing library
   ================================================================ */
const missing = [];
if (typeof gsap        === 'undefined') missing.push('GSAP');
if (typeof THREE       === 'undefined') missing.push('Three.js');
if (typeof Lenis       === 'undefined') missing.push('Lenis');
if (typeof QRCode      === 'undefined') missing.push('QRCode.js');
if (typeof Html5Qrcode === 'undefined') missing.push('Html5Qrcode');
if (missing.length) console.warn('QRVX: Missing CDN libraries —', missing.join(', '));

/* ================================================================
   1. LENIS — Smooth scroll
   ================================================================ */
let lenis;
let scrollVelocity = 0;

if (typeof Lenis !== 'undefined') {
  lenis = new Lenis({
    duration: 1.3,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    direction: 'vertical',
    gestureDirection: 'vertical',
    smooth: true,
    smoothTouch: false,
    touchMultiplier: 2,
  });

  if (typeof gsap !== 'undefined') {
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    (function loop(t) { lenis.raf(t); requestAnimationFrame(loop); })(0);
  }

  lenis.on('scroll', ({ velocity }) => { scrollVelocity = velocity; });
}

/* ================================================================
   2. CUSTOM CURSOR
   ================================================================ */
const cursorDot  = document.getElementById('cursor-dot');
const cursorRing = document.getElementById('cursor-ring');
let mouseX = 0, mouseY = 0, ringX = 0, ringY = 0;

if (cursorDot && cursorRing && window.matchMedia('(hover: hover)').matches) {
  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX; mouseY = e.clientY;
    cursorDot.style.left = mouseX + 'px';
    cursorDot.style.top  = mouseY + 'px';
  });
  (function animateRing() {
    ringX += (mouseX - ringX) * 0.14;
    ringY += (mouseY - ringY) * 0.14;
    cursorRing.style.left = ringX + 'px';
    cursorRing.style.top  = ringY + 'px';
    requestAnimationFrame(animateRing);
  })();
  document.querySelectorAll('a, button, [role="button"], input, textarea, [tabindex]').forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
  });
}

/* ================================================================
   3. NAVBAR
   ================================================================ */
const navbar = document.getElementById('navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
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

if (mobileMenu) mobileMenu.style.transform = 'translateY(-100%)';

function toggleMenu() {
  menuOpen = !menuOpen;
  if (mobileMenu) mobileMenu.style.transform = menuOpen ? 'translateY(0)' : 'translateY(-100%)';
  if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', String(menuOpen));

  if (menuBars.length >= 3 && typeof gsap !== 'undefined') {
    if (menuOpen) {
      gsap.to(menuBars[0], { rotation: 45,  y:  8, duration: 0.3, ease: 'power2.inOut' });
      gsap.to(menuBars[1], { opacity: 0,    x: -10, duration: 0.2 });
      gsap.to(menuBars[2], { rotation: -45, y: -8, width: 24, duration: 0.3, ease: 'power2.inOut' });
      if (lenis) lenis.stop();
    } else {
      gsap.to(menuBars[0], { rotation: 0, y: 0, duration: 0.3, ease: 'power2.inOut' });
      gsap.to(menuBars[1], { opacity: 1, x: 0, duration: 0.2, delay: 0.1 });
      gsap.to(menuBars[2], { rotation: 0, y: 0, width: 16, duration: 0.3, ease: 'power2.inOut' });
      if (lenis) lenis.start();
    }
  }
}

if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', toggleMenu);
document.querySelectorAll('[data-close-menu]').forEach(link => {
  link.addEventListener('click', () => { if (menuOpen) toggleMenu(); });
});

/* ================================================================
   5. THREE.JS — 3D Particle Background
   ================================================================ */
if (typeof THREE !== 'undefined') {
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

    const PARTICLE_COUNT = window.innerWidth < 768 ? 2500 : 6000;
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors    = new Float32Array(PARTICLE_COUNT * 3);
    const palette   = [new THREE.Color('#00f5ff'), new THREE.Color('#ff00aa'), new THREE.Color('#ffffff'), new THREE.Color('#ffaa00')];
    const weights   = [0.55, 0.25, 0.15, 0.05];

    function weightedRandom() {
      let r = Math.random(), c = 0;
      for (let i = 0; i < weights.length; i++) { c += weights[i]; if (r < c) return palette[i]; }
      return palette[0];
    }

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      positions[i3]     = (Math.random() - 0.5) * 20;
      positions[i3 + 1] = (Math.random() - 0.5) * 12;
      positions[i3 + 2] = (Math.random() - 0.5) * 14;
      const col = weightedRandom();
      colors[i3] = col.r; colors[i3+1] = col.g; colors[i3+2] = col.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color',    new THREE.BufferAttribute(colors, 3));

    const particles = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.03, vertexColors: true, transparent: true, opacity: 0.65,
      sizeAttenuation: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    scene.add(particles);

    const knotMesh = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.2, 0.35, 140, 20, 2, 3),
      new THREE.MeshBasicMaterial({ color: '#00f5ff', wireframe: true, transparent: true, opacity: 0.06 })
    );
    knotMesh.position.set(3.5, -1, -2);
    scene.add(knotMesh);

    const icoMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.8, 1),
      new THREE.MeshBasicMaterial({ color: '#ff00aa', wireframe: true, transparent: true, opacity: 0.08 })
    );
    icoMesh.position.set(-3.5, 1.5, -1.5);
    scene.add(icoMesh);

    const gridHelper = new THREE.GridHelper(30, 40, 0x00f5ff, 0x00f5ff);
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.04;
    gridHelper.position.y = -3;
    scene.add(gridHelper);

    const mouse = new THREE.Vector2(0, 0);
    const targetRotation = new THREE.Vector2(0, 0);

    window.addEventListener('mousemove', (e) => {
      mouse.x =  (e.clientX / window.innerWidth  - 0.5) * 2;
      mouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    });
    window.addEventListener('touchmove', (e) => {
      mouse.x =  (e.touches[0].clientX / window.innerWidth  - 0.5) * 2;
      mouse.y = -(e.touches[0].clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    });

    window.__threeScrollSpeed = 1;
    const clock = new THREE.Clock();

    (function animate() {
      requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const speed   = window.__threeScrollSpeed || 1;

      targetRotation.x += (mouse.y * 0.15 - targetRotation.x) * 0.05;
      targetRotation.y += (mouse.x * 0.15 - targetRotation.y) * 0.05;

      particles.rotation.y = elapsed * 0.015 * speed + targetRotation.y;
      particles.rotation.x = elapsed * 0.008 * speed + targetRotation.x;
      particles.position.z = Math.sin(elapsed * 0.3) * 0.2;
      knotMesh.rotation.x  = elapsed * 0.12 * speed;
      knotMesh.rotation.y  = elapsed * 0.07 * speed;
      knotMesh.rotation.z  = elapsed * 0.04 * speed;
      icoMesh.rotation.x   = -elapsed * 0.09 * speed;
      icoMesh.rotation.y   =  elapsed * 0.13 * speed;
      gridHelper.rotation.y = elapsed * 0.02;
      camera.position.y = Math.sin(elapsed * 0.2) * 0.06 + targetRotation.x * 0.3;
      camera.position.x = Math.cos(elapsed * 0.15) * 0.04 + targetRotation.y * 0.3;

      window.__threeScrollSpeed = 1 + Math.abs(scrollVelocity) * 0.3;
      renderer.render(scene, camera);
    })();
  })();
}

/* ================================================================
   6. GSAP + ScrollTrigger Animations
   ================================================================ */
if (typeof gsap !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
  if (lenis) lenis.on('scroll', ScrollTrigger.update);

  // Set initial hidden states
  gsap.set('.hero-eyebrow',    { opacity: 0, y: 20 });
  gsap.set('.hero-word',       { opacity: 0, y: 80, skewY: 5 });
  gsap.set('.hero-sub',        { opacity: 0, y: 30 });
  gsap.set('.hero-ctas',       { opacity: 0, y: 20 });
  gsap.set('.hero-scroll',     { opacity: 0 });
  gsap.set('.stat-chip-left',  { opacity: 0, x: -30 });
  gsap.set('.stat-chip-right', { opacity: 0, x:  30 });

  // Hero entrance
  gsap.timeline({ delay: 0.2 })
    .to('.hero-eyebrow',    { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' })
    .to('.hero-word',       { opacity: 1, y: 0, skewY: 0, duration: 0.9, ease: 'expo.out', stagger: 0.12 }, '-=0.4')
    .to('.hero-sub',        { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '-=0.3')
    .to('.hero-ctas',       { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, '-=0.2')
    .to('.hero-scroll',     { opacity: 1, duration: 0.6 }, '-=0.1')
    .to('.stat-chip-left',  { opacity: 1, x: 0, duration: 0.7, ease: 'power3.out' }, '-=0.5')
    .to('.stat-chip-right', { opacity: 1, x: 0, duration: 0.7, ease: 'power3.out' }, '-=0.7');

  // Section labels + titles on scroll
  document.querySelectorAll('.section-label').forEach(el => {
    gsap.fromTo(el, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' } });
  });
  document.querySelectorAll('.section-title').forEach(el => {
    gsap.fromTo(el, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none none' } });
  });

  if (document.querySelector('.steps-grid')) {
    gsap.fromTo('.step-card', { opacity: 0, y: 60 }, {
      opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.18,
      scrollTrigger: { trigger: '.steps-grid', start: 'top 80%', toggleActions: 'play none none none' },
    });
  }
  if (document.querySelector('.dashboard-grid')) {
    gsap.fromTo('.send-panel',   { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 0.9, ease: 'expo.out',
      scrollTrigger: { trigger: '.dashboard-grid', start: 'top 78%', toggleActions: 'play none none none' } });
    gsap.fromTo('.output-panel', { opacity: 0, x:  60 }, { opacity: 1, x: 0, duration: 0.9, ease: 'expo.out', delay: 0.15,
      scrollTrigger: { trigger: '.dashboard-grid', start: 'top 78%', toggleActions: 'play none none none' } });
  }
  if (document.querySelector('.features-grid')) {
    gsap.fromTo('.feature-card', { opacity: 0, y: 50, scale: 0.97 }, {
      opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out', stagger: 0.1,
      scrollTrigger: { trigger: '.features-grid', start: 'top 80%', toggleActions: 'play none none none' },
    });
  }

  ScrollTrigger.create({
    trigger: 'body', start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => { window.__threeScrollSpeed = 1 + Math.min(Math.abs(self.getVelocity()) / 1000, 3); },
  });

  if (document.querySelector('.hero-orb') && document.getElementById('hero')) {
    gsap.to('.hero-orb', { y: 120, ease: 'none',
      scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 1.5 } });
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.globalTimeline.timeScale(50);
  }

} else {
  // GSAP unavailable — show everything immediately
  ['.hero-eyebrow','.hero-word','.hero-sub','.hero-ctas','.hero-scroll',
   '.stat-chip-left','.stat-chip-right','.section-label','.section-title',
   '.step-card','.send-panel','.output-panel','.feature-card'].forEach(sel => {
    document.querySelectorAll(sel).forEach(el => {
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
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
    tabBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    tabPanels.forEach(panel => {
      if (panel.id === 'tab-' + target) {
        panel.classList.remove('hidden');
        if (typeof gsap !== 'undefined') gsap.fromTo(panel, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' });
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
const textInput    = document.getElementById('text-input');
const charCount    = document.getElementById('text-char-count');
const clearTextBtn = document.getElementById('clear-text-btn');
let textDebounce   = null;

if (textInput) {
  textInput.addEventListener('input', () => {
    const len = textInput.value.length;
    if (charCount) { charCount.textContent = len + ' / 2048'; charCount.style.color = len > 1800 ? '#ff4444' : ''; }
    clearTimeout(textDebounce);
    textDebounce = setTimeout(() => {
      if (len > 0 && len <= 2048) generateQRFromText(textInput.value.trim());
      else resetQRState();
    }, 400);
    updateGenerateBtn();
  });
}
if (clearTextBtn) {
  clearTextBtn.addEventListener('click', () => {
    if (textInput) textInput.value = '';
    if (charCount) charCount.textContent = '0 / 2048';
    resetQRState(); updateGenerateBtn();
  });
}

const imageDropZone         = document.getElementById('image-drop-zone');
const imageFileInput        = document.getElementById('image-file-input');
const imagePreviewContainer = document.getElementById('image-preview-container');
const imagePreview          = document.getElementById('image-preview');
const removeImageBtn        = document.getElementById('remove-image-btn');

if (imageDropZone && imageFileInput) {
  setupDropZone(imageDropZone, handleImageFile);
  imageDropZone.addEventListener('click', () => imageFileInput.click());
  imageDropZone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') imageFileInput.click(); });
  imageFileInput.addEventListener('change', () => { if (imageFileInput.files[0]) handleImageFile(imageFileInput.files[0]); });
}
if (removeImageBtn) {
  removeImageBtn.addEventListener('click', () => {
    if (imageFileInput)        imageFileInput.value = '';
    if (imagePreviewContainer) imagePreviewContainer.classList.add('hidden');
    if (imageDropZone)         imageDropZone.classList.remove('hidden');
    resetQRState(); updateGenerateBtn();
    currentUploadedUrl = null; currentFile = null;
  });
}

function handleImageFile(file) {
  if (!file.type.startsWith('image/')) { showToast('Please select an image file', 'error'); return; }
  currentFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    if (imagePreview)          imagePreview.src = e.target.result;
    if (imagePreviewContainer) imagePreviewContainer.classList.remove('hidden');
    if (imageDropZone)         imageDropZone.classList.add('hidden');
  };
  reader.readAsDataURL(file);
  resetQRState(); updateGenerateBtn();
}

const fileDropZone      = document.getElementById('file-drop-zone');
const fileInput         = document.getElementById('file-input');
const fileInfoContainer = document.getElementById('file-info-container');
const fileNameEl        = document.getElementById('file-name');
const fileSizeEl        = document.getElementById('file-size');
const removeFileBtn     = document.getElementById('remove-file-btn');

if (fileDropZone && fileInput) {
  setupDropZone(fileDropZone, handleGenericFile);
  fileDropZone.addEventListener('click', () => fileInput.click());
  fileDropZone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') fileInput.click(); });
  fileInput.addEventListener('change', () => { if (fileInput.files[0]) handleGenericFile(fileInput.files[0]); });
}
if (removeFileBtn) {
  removeFileBtn.addEventListener('click', () => {
    if (fileInput)         fileInput.value = '';
    if (fileInfoContainer) fileInfoContainer.classList.add('hidden');
    if (fileDropZone)      fileDropZone.classList.remove('hidden');
    resetQRState(); updateGenerateBtn();
    currentUploadedUrl = null; currentFile = null;
  });
}

function handleGenericFile(file) {
  if (file.size > 200 * 1024 * 1024) { showToast('File exceeds 200MB limit', 'error'); return; }
  currentFile = file;
  if (fileNameEl) fileNameEl.textContent = file.name;
  if (fileSizeEl) fileSizeEl.textContent = formatBytes(file.size);
  if (fileInfoContainer) fileInfoContainer.classList.remove('hidden');
  if (fileDropZone)      fileDropZone.classList.add('hidden');
  resetQRState(); updateGenerateBtn();
}

function setupDropZone(zone, handler) {
  zone.addEventListener('dragover',  e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', e => { if (!zone.contains(e.relatedTarget)) zone.classList.remove('drag-over'); });
  zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('drag-over'); const f = e.dataTransfer.files[0]; if (f) handler(f); });
}

/* ================================================================
   9. QR CODE GENERATION
   ================================================================ */
let currentQR          = null;
let currentUploadedUrl = null;
let currentFile        = null;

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

if (generateBtn) {
  generateBtn.addEventListener('click', async () => {
    if (activeTab === 'text') {
      const val = textInput ? textInput.value.trim() : '';
      if (val) generateQRFromText(val);
    } else {
      if (!currentFile) { showToast('Please select a file first', 'error'); return; }
      await uploadFileAndGenerateQR(currentFile);
    }
  });
}

function updateGenerateBtn() {
  if (!generateBtn) return;
  generateBtn.disabled = activeTab === 'text'
    ? !(textInput && textInput.value.trim().length > 0)
    : currentFile === null;
}

function generateQRFromText(text) {
  setQRStatus('loading', 'GENERATING');
  showQROutput();
  setTimeout(() => {
    renderQR(text);
    setQRStatus('ready', 'READY');
    if (qrActions)  qrActions.classList.remove('hidden');
    if (expiryNote) expiryNote.classList.add('hidden');
    currentUploadedUrl = text;
    setupQRActions(text);
  }, 60);
}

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
    const url = await uploadToCatbox(file, (pct) => {
      if (progressFill) progressFill.style.width = pct + '%';
      if (percentLabel) percentLabel.textContent  = pct + '%';
    });
    if (statusText)   statusText.textContent = 'ENCODING QR...';
    if (percentLabel) percentLabel.textContent = '100%';
    if (progressFill) progressFill.style.width = '100%';
    currentUploadedUrl = url;
    await sleep(300);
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
  } finally {
    if (uploadStatusEl)  uploadStatusEl.classList.add('hidden');
    if (generateBtn)     generateBtn.disabled = false;
    if (generateBtnText) generateBtnText.textContent = 'GENERATE QR CODE';
    if (progressFill)    progressFill.style.width = '0%';
    if (percentLabel)    percentLabel.textContent  = '0%';
  }
}

function uploadToCatbox(file, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('reqtype', 'fileupload');
    formData.append('fileToUpload', file);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', 'https://catbox.moe/user.php', true);
    xhr.upload.addEventListener('progress', e => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    });
    xhr.onload = () => {
      if (xhr.status === 200) {
        const url = xhr.responseText.trim();
        url.startsWith('https://') ? resolve(url) : reject(new Error('Invalid upload server response'));
      } else {
        reject(new Error('Server error: ' + xhr.status));
      }
    };
    xhr.onerror   = () => reject(new Error('Network error during upload'));
    xhr.ontimeout = () => reject(new Error('Upload timed out'));
    xhr.timeout   = 120000;
    xhr.send(formData);
  });
}

function renderQR(text) {
  if (!qrCanvasContainer || typeof QRCode === 'undefined') return;
  qrCanvasContainer.innerHTML = '';
  try {
    currentQR = new QRCode(qrCanvasContainer, {
      text, width: 256, height: 256,
      colorDark: '#000000', colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.H,
    });
  } catch {
    showToast('Content very long — using lower error correction', 'warning');
    currentQR = new QRCode(qrCanvasContainer, {
      text: text.substring(0, 2048), width: 256, height: 256,
      colorDark: '#000000', colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M,
    });
  }
  if (qrOutput && typeof gsap !== 'undefined') {
    gsap.fromTo(qrOutput, { opacity: 0, scale: 0.85, rotateY: -15 }, { opacity: 1, scale: 1, rotateY: 0, duration: 0.6, ease: 'back.out(1.4)' });
  }
}

function setupQRActions(url) {
  if (downloadQRBtn) {
    downloadQRBtn.onclick = () => {
      const canvas = qrCanvasContainer ? qrCanvasContainer.querySelector('canvas') : null;
      if (!canvas) { showToast('QR not ready yet', 'error'); return; }
      const a = document.createElement('a');
      a.download = 'qrvx-code.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
      showToast('QR code saved!', 'success');
    };
  }
  if (copyUrlBtn) {
    copyUrlBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        showToast('URL copied to clipboard!', 'success');
      } catch {
        const ta = document.createElement('textarea');
        ta.value = url; ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
        showToast('URL copied!', 'success');
      }
    };
  }
}

function showQROutput() {
  if (qrPlaceholder) qrPlaceholder.classList.add('hidden');
  if (qrOutput)      qrOutput.classList.remove('hidden');
}

function showQRLoading() {
  if (qrCanvasContainer) {
    qrCanvasContainer.innerHTML =
      '<div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;">' +
      '<div style="width:32px;height:32px;border:2px solid rgba(0,245,255,0.3);border-top-color:#00f5ff;border-radius:50%;animation:qvx-spin 0.8s linear infinite;"></div>' +
      '<p style="color:rgba(255,255,255,0.4);font-size:11px;font-family:Orbitron,monospace;letter-spacing:0.2em;">PROCESSING...</p>' +
      '</div><style>@keyframes qvx-spin{to{transform:rotate(360deg)}}</style>';
  }
  showQROutput();
}

function resetQRState() {
  if (qrPlaceholder)     qrPlaceholder.classList.remove('hidden');
  if (qrOutput)          qrOutput.classList.add('hidden');
  if (qrActions)         qrActions.classList.add('hidden');
  if (expiryNote)        expiryNote.classList.add('hidden');
  if (qrCanvasContainer) qrCanvasContainer.innerHTML = '';
  currentQR = null; currentUploadedUrl = null;
  setQRStatus('idle', 'IDLE');
}

function setQRStatus(state, label) {
  if (!qrStatusLabel || !qrStatusDot) return;
  qrStatusLabel.textContent = label;
  qrStatusDot.className = 'w-2 h-2 rounded-full';
  const map = {
    idle:    { bg: 'rgba(255,255,255,0.2)', cls: 'status-idle' },
    loading: { bg: 'rgba(255,170,0,0.9)',   cls: 'status-loading' },
    ready:   { bg: 'rgba(170,255,0,0.9)',   cls: 'status-ready', pulse: true },
    error:   { bg: 'rgba(255,68,68,0.9)',   cls: 'status-error' },
  };
  const s = map[state] || map.idle;
  qrStatusDot.style.background = s.bg;
  if (s.pulse) qrStatusDot.classList.add('animate-pulse');
  qrStatusLabel.className = s.cls + ' text-xs font-display tracking-wider';
}

/* ================================================================
   10. QR CODE SCANNER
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

if (scanBtn) scanBtn.addEventListener('click', startScanner);

async function startScanner() {
  if (typeof Html5Qrcode === 'undefined') { showToast('QR scanner library not loaded', 'error'); return; }
  try { await navigator.mediaDevices.getUserMedia({ video: true }); }
  catch { showToast('Camera access denied — allow camera permission.', 'error'); return; }

  if (scannerIdle)   scannerIdle.classList.add('hidden');
  if (scannerResult) scannerResult.classList.add('hidden');
  if (scannerActive) {
    scannerActive.classList.remove('hidden');
    if (typeof gsap !== 'undefined') gsap.fromTo(scannerActive, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' });
  }

  html5QrCode = new Html5Qrcode('qr-reader');
  const config = {
    fps: 15,
    qrbox: (vw, vh) => { const s = Math.min(Math.floor(Math.min(vw,vh)*0.7),200); return {width:s,height:s}; },
    aspectRatio: 1.0,
  };
  try {
    await html5QrCode.start({ facingMode: 'environment' }, config, onScanSuccess, () => {});
  } catch (err) {
    console.error('Scanner start error:', err);
    showToast('Could not start camera', 'error');
    resetScanner();
  }
}

function onScanSuccess(decodedText) {
  scannedValue = decodedText;
  stopQRCodeScanner();
  if (scannerActive) scannerActive.classList.add('hidden');
  if (scannerIdle)   scannerIdle.classList.add('hidden');
  if (scannerResult) {
    scannerResult.classList.remove('hidden');
    if (typeof gsap !== 'undefined') gsap.fromTo(scannerResult, { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.3)' });
  }
  if (scanResultText) scanResultText.textContent = decodedText;
  showToast(isURL(decodedText) ? 'QR detected — tap OPEN to proceed' : 'Text QR detected!', 'success');
}

if (openScanResultBtn) {
  openScanResultBtn.addEventListener('click', () => {
    if (!scannedValue) return;
    if (isURL(scannedValue)) {
      const fileExts = /\.(pdf|docx?|xlsx?|pptx?|zip|rar|7z|mp4|mp3|avi|mov|png|jpe?g|gif|webp|svg|txt|csv)(\?.*)?$/i;
      if (fileExts.test(scannedValue)) {
        const a = Object.assign(document.createElement('a'), { href: scannedValue, download: '', target: '_blank', rel: 'noopener noreferrer' });
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        showToast('Download started!', 'success');
      } else {
        window.open(scannedValue, '_blank', 'noopener,noreferrer');
      }
    } else {
      navigator.clipboard.writeText(scannedValue)
        .then(() => showToast('Text copied to clipboard!', 'success'))
        .catch(() => showToast('Could not copy text', 'error'));
    }
  });
}

if (stopScanBtn) stopScanBtn.addEventListener('click', () => { stopQRCodeScanner(); resetScanner(); });
if (rescanBtn)   rescanBtn.addEventListener('click',   () => { scannedValue = null; if (scannerResult) scannerResult.classList.add('hidden'); startScanner(); });

async function stopQRCodeScanner() {
  if (html5QrCode && html5QrCode.isScanning) {
    try { await html5QrCode.stop(); html5QrCode.clear(); } catch(e) { console.warn('Scanner stop:', e); }
    html5QrCode = null;
  }
}
function resetScanner() {
  if (scannerActive) scannerActive.classList.add('hidden');
  if (scannerResult) scannerResult.classList.add('hidden');
  if (scannerIdle)   scannerIdle.classList.remove('hidden');
}

/* ================================================================
   11. TOAST NOTIFICATIONS
   ================================================================ */
const toast     = document.getElementById('toast');
const toastMsg  = document.getElementById('toast-msg');
const toastIcon = document.getElementById('toast-icon');
let toastTimeout = null;

const ICONS = {
  success: '<svg fill="none" stroke="#aaff00" stroke-width="2.5" viewBox="0 0 24 24" style="width:16px;height:16px"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>',
  error:   '<svg fill="none" stroke="#ff4444" stroke-width="2.5" viewBox="0 0 24 24" style="width:16px;height:16px"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>',
  warning: '<svg fill="none" stroke="#ffaa00" stroke-width="2.5" viewBox="0 0 24 24" style="width:16px;height:16px"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z"/></svg>',
  info:    '<svg fill="none" stroke="#00f5ff" stroke-width="2.5" viewBox="0 0 24 24" style="width:16px;height:16px"><path stroke-linecap="round" stroke-linejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"/></svg>',
};

function showToast(message, type, duration) {
  type = type || 'info'; duration = duration || 3500;
  if (!toast || !toastMsg || !toastIcon) return;
  clearTimeout(toastTimeout);
  toastMsg.textContent = message;
  toastIcon.innerHTML  = ICONS[type] || ICONS.info;
  if (typeof gsap !== 'undefined') {
    gsap.killTweensOf(toast);
    gsap.set(toast, { y: 10 });
    gsap.to(toast, { opacity: 1, y: 0, duration: 0.4, ease: 'back.out(1.4)', onStart: () => toast.classList.add('show') });
    toastTimeout = setTimeout(() => {
      gsap.to(toast, { opacity: 0, y: 10, duration: 0.35, ease: 'power2.in', onComplete: () => toast.classList.remove('show') });
    }, duration);
  } else {
    toast.classList.add('show'); toast.style.opacity = '1';
    toastTimeout = setTimeout(() => { toast.classList.remove('show'); toast.style.opacity = '0'; }, duration);
  }
}

/* ================================================================
   12. UTILITY HELPERS
   ================================================================ */
function isURL(str) {
  try { const u = new URL(str); return u.protocol === 'http:' || u.protocol === 'https:'; }
  catch { return false; }
}
function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024, sizes = ['B','KB','MB','GB'], i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

/* ================================================================
   INIT
   ================================================================ */
updateGenerateBtn();
window.addEventListener('beforeunload', stopQRCodeScanner);

console.log('%cQRVX — Quantum Transfer Protocol', 'color:#00f5ff;font-family:monospace;font-size:16px;font-weight:bold;');
console.log('%cBuilt with Three.js + GSAP + Lenis', 'color:#ff00aa;font-family:monospace;');

}); // end window.addEventListener('load', ...)
