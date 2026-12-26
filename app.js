import { SITE_CONFIG } from "./config.js";
import { HeroCanvasEngine } from "./heroCanvas.js";

/* ==========================================================================
   HELPERS: STAGGERED CHARACTER SWAP HOVER ANIMATION
   ========================================================================== */

const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-*";

function buildScrambleSpans(container, text) {
  container.textContent = "";
  const chars = [...text];
  chars.forEach((ch) => {
    const span = document.createElement("span");
    span.className = "scramble-char";
    span.dataset.final = ch;
    span.textContent = ch === " " ? "\u00A0" : ch;
    container.appendChild(span);
  });
}

function attachScrambleHover(triggerEl, textContainer) {
  let timers = [];

  const runScramble = () => {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
    const spans = textContainer.querySelectorAll(".scramble-char");

    spans.forEach((span, idx) => {
      const finalChar = span.dataset.final || "";
      if (finalChar === " ") return;

      const startDelay = idx * 24;
      const swapDelay = startDelay + 48;
      const endDelay = swapDelay + 62;

      timers.push(
        setTimeout(() => {
          span.classList.add("is-popping");
          span.textContent = SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
        }, startDelay)
      );
      timers.push(
        setTimeout(() => {
          span.textContent = SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
        }, swapDelay)
      );
      timers.push(
        setTimeout(() => {
          span.textContent = finalChar;
          span.classList.remove("is-popping");
        }, endDelay)
      );
    });
  };

  triggerEl.addEventListener("mouseenter", runScramble);
  triggerEl.addEventListener("focus", runScramble);
}

/* ==========================================================================
   POPULATE DOM FROM SITE_CONFIG
   ========================================================================== */

function populateContent() {
  document.title = `${SITE_CONFIG.firstName} ${SITE_CONFIG.lastName} — Interactive Portfolio`;
  document.getElementById("hero-kicker").textContent = SITE_CONFIG.heroTagline;
  document.getElementById("hero-first-name").textContent = SITE_CONFIG.firstName;
  document.getElementById("hero-last-name").textContent = SITE_CONFIG.lastName;
  document.getElementById("hero-me-label").textContent = SITE_CONFIG.meLabel;

  // Bio section
  document.getElementById("bio-heading").textContent = SITE_CONFIG.bio.heading;

  const bioParaWrap = document.getElementById("bio-paragraphs");
  bioParaWrap.innerHTML = "";
  SITE_CONFIG.bio.paragraphs.forEach((text) => {
    const p = document.createElement("p");
    p.textContent = text;
    bioParaWrap.appendChild(p);
  });

  // Social links
  const socialWrap = document.getElementById("social-links");
  socialWrap.innerHTML = "";
  SITE_CONFIG.bio.links.forEach((item) => {
    const a = document.createElement("a");
    a.className = "drawer-action-link";
    a.href = item.url;
    if (item.external) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    const tri = document.createElement("span");
    tri.className = "action-tri";
    tri.setAttribute("aria-hidden", "true");
    tri.textContent = "▷";

    const label = document.createElement("span");
    label.className = "scramble-text";
    buildScrambleSpans(label, item.label);

    a.append(tri, label);
    attachScrambleHover(a, label);
    socialWrap.appendChild(a);
  });

  // Email copy button
  const emailTextEl = document.getElementById("copy-email-text");
  buildScrambleSpans(emailTextEl, SITE_CONFIG.bio.email);
  const copyBtn = document.getElementById("copy-email-btn");
  attachScrambleHover(copyBtn, emailTextEl);

  // 2-column project list (7 left, 3 right matching reference)
  const leftCol = document.getElementById("projects-col-left");
  const rightCol = document.getElementById("projects-col-right");
  leftCol.innerHTML = "";
  rightCol.innerHTML = "";

  SITE_CONFIG.projects.forEach((project, idx) => {
    const li = document.createElement("li");
    li.className = "project-row";

    const top = document.createElement("div");
    top.className = "project-row-top";

    const title = document.createElement("span");
    title.className = "project-title";
    title.textContent = project.title;

    const leader = document.createElement("span");
    leader.className = "project-leader";
    leader.setAttribute("aria-hidden", "true");

    let actionEl;
    if (project.action === "WATCH") {
      actionEl = document.createElement("button");
      actionEl.type = "button";
      actionEl.addEventListener("click", () => openVideoModal(project));
    } else {
      actionEl = document.createElement("a");
      actionEl.href = project.url || "#";
      if (/^https?:\/\//.test(actionEl.href)) {
        actionEl.target = "_blank";
        actionEl.rel = "noopener noreferrer";
      }
    }
    actionEl.className = "project-action";
    actionEl.setAttribute("aria-label", `${project.action} ${project.title}`);

    const tri = document.createElement("span");
    tri.className = "action-tri";
    tri.setAttribute("aria-hidden", "true");
    tri.textContent = "▷";

    const actionText = document.createElement("span");
    actionText.className = "scramble-text";
    buildScrambleSpans(actionText, project.action);

    actionEl.append(tri, actionText);
    attachScrambleHover(li, actionText);

    top.append(title, leader, actionEl);

    const meta = document.createElement("p");
    meta.className = "project-meta";
    meta.textContent = project.meta;

    li.append(top, meta);

    if (idx < 7) {
      leftCol.appendChild(li);
    } else {
      rightCol.appendChild(li);
    }
  });
}

/* ==========================================================================
   INITIALIZE HERO CANVAS & DRAWER CONTROLLER
   ========================================================================== */

populateContent();

const canvas = document.getElementById("hero-canvas");
const heroEngine = new HeroCanvasEngine(canvas, SITE_CONFIG);

window.addEventListener("resize", () => heroEngine.resize());

// Accessible keyboard bounce on avatar handle
document.getElementById("avatar-a11y-handle").addEventListener("click", () => {
  heroEngine.triggerBounce();
});

const pullHandWrap = document.getElementById("pull-hand-wrap");
const pullHandBtn = document.getElementById("pull-hand-btn");
const pullHint = document.getElementById("pull-hint");
const drawerLayer = document.getElementById("drawer-layer");
const drawerEl = document.getElementById("portfolio-drawer");
const drawerCloseBtn = document.getElementById("drawer-close-btn");

let isDrawerOpen = false;
let isDraggingHand = false;
let dragStartX = 0;
let dragDeltaX = 0;

function getPullThreshold() {
  const { pullThresholdRatio, pullThresholdMin, pullThresholdMax } = SITE_CONFIG.physics;
  return Math.max(pullThresholdMin, Math.min(pullThresholdMax, window.innerWidth * pullThresholdRatio));
}

function openDrawer() {
  isDrawerOpen = true;
  document.body.classList.add("drawer-open");
  drawerLayer.classList.add("is-visible");
  drawerLayer.setAttribute("aria-hidden", "false");
  pullHandBtn.setAttribute("aria-expanded", "true");
  drawerEl.classList.remove("is-peeking");
  drawerEl.style.transform = "";
  pullHandWrap.style.transform = "";
  heroEngine.setPullingHand(false);
  heroEngine.setDrawerTarget(1);
  setTimeout(() => drawerCloseBtn.focus({ preventScroll: true }), 320);
}

function closeDrawer() {
  isDrawerOpen = false;
  document.body.classList.remove("drawer-open");
  drawerLayer.setAttribute("aria-hidden", "true");
  pullHandBtn.setAttribute("aria-expanded", "false");
  drawerEl.classList.remove("is-peeking");
  drawerEl.style.transform = "";
  pullHandWrap.style.transform = "";
  heroEngine.setPullingHand(false);
  heroEngine.setDrawerTarget(0);
  setTimeout(() => {
    if (!isDrawerOpen) drawerLayer.classList.remove("is-visible");
  }, 520);
}

function nudgePullHint() {
  pullHandBtn.classList.remove("is-nudging");
  pullHint.classList.remove("is-shaking");
  void pullHandBtn.offsetWidth; // trigger reflow to restart animation
  pullHandBtn.classList.add("is-nudging");
  pullHint.classList.add("is-shaking");
}

// Strict drag-to-open pointer handling (clicking alone MUST NOT open drawer!)
pullHandBtn.addEventListener("pointerdown", (e) => {
  if (isDrawerOpen) return;
  isDraggingHand = true;
  dragStartX = e.clientX;
  dragDeltaX = 0;

  pullHandBtn.classList.add("is-dragging");
  drawerLayer.classList.add("is-visible");
  drawerEl.classList.add("is-peeking");
  heroEngine.setPullingHand(true);

  try {
    pullHandBtn.setPointerCapture(e.pointerId);
  } catch (_) {
    /* ignore */
  }
});

pullHandBtn.addEventListener("pointermove", (e) => {
  if (!isDraggingHand) return;
  const rawDx = e.clientX - dragStartX;
  dragDeltaX = Math.min(0, rawDx); // only allow pulling left
  const threshold = getPullThreshold();
  const pullProgress = Math.min(1.12, Math.abs(dragDeltaX) / threshold);

  // Move the hand smoothly left
  const handOffset = Math.max(-threshold * 1.35, dragDeltaX);
  pullHandWrap.style.transform = `translate3d(${handOffset}px, -50%, 0)`;

  // Peek the dark drawer panel in synced to hand drag
  const drawerPct = 108 - Math.min(1, pullProgress) * 42;
  drawerEl.style.transform = `translate3d(${drawerPct}%, 0, 0)`;
  heroEngine.setDrawerTarget(Math.min(0.65, pullProgress * 0.65));
});

const finishHandDrag = () => {
  if (!isDraggingHand) return;
  isDraggingHand = false;
  pullHandBtn.classList.remove("is-dragging");
  heroEngine.setPullingHand(false);

  const threshold = getPullThreshold();
  const draggedEnough = Math.abs(dragDeltaX) >= threshold;

  if (draggedEnough) {
    openDrawer();
  } else {
    // Snap back cleanly; if it was just a tap/click, playfully wiggle the hand!
    drawerEl.classList.remove("is-peeking");
    drawerEl.style.transform = "";
    pullHandWrap.style.transform = "";
    heroEngine.setDrawerTarget(0);
    setTimeout(() => {
      if (!isDrawerOpen && !isDraggingHand) drawerLayer.classList.remove("is-visible");
    }, 520);
    if (Math.abs(dragDeltaX) < 30) {
      nudgePullHint();
    }
  }
};

pullHandBtn.addEventListener("pointerup", finishHandDrag);
pullHandBtn.addEventListener("pointercancel", finishHandDrag);

// Clicking alone does NOT open the drawer (explicitly prevented)
pullHandBtn.addEventListener("click", (e) => {
  // Pointer clicks with zero drag are handled above; ignore mouse click open
  if (e.detail !== 0) {
    e.preventDefault();
  } else if (!isDrawerOpen) {
    // Keyboard activation (Enter / Space) stays accessible
    openDrawer();
  }
});

pullHandBtn.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" && !isDrawerOpen) {
    e.preventDefault();
    openDrawer();
  }
});

drawerCloseBtn.addEventListener("click", closeDrawer);

// Copy email to clipboard + "COPIED!" badge
const copyEmailBtn = document.getElementById("copy-email-btn");
let copiedTimer = null;
copyEmailBtn.addEventListener("click", async () => {
  const email = SITE_CONFIG.bio.email;
  try {
    await navigator.clipboard.writeText(email);
  } catch (_) {
    // Fallback for restricted contexts
    const tmp = document.createElement("textarea");
    tmp.value = email;
    tmp.style.position = "fixed";
    tmp.style.opacity = "0";
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand("copy");
    tmp.remove();
  }
  copyEmailBtn.classList.add("is-copied");
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => copyEmailBtn.classList.remove("is-copied"), 2200);
});

/* ==========================================================================
   FULLSCREEN CRIMSON VIDEO MODAL OVERLAY
   ========================================================================== */

const videoModal = document.getElementById("video-modal");
const videoModalBackdrop = document.getElementById("video-modal-backdrop");
const videoModalClose = document.getElementById("video-modal-close");
const modalVideo = document.getElementById("modal-video");
const modalDemoCanvas = document.getElementById("modal-demo-canvas");
const modalTitle = document.getElementById("video-modal-title");
const modalSubtitle = document.getElementById("video-modal-subtitle");

let demoRafId = null;
let demoStartTime = 0;

function stopDemoReel() {
  if (demoRafId) {
    cancelAnimationFrame(demoRafId);
    demoRafId = null;
  }
}

function startDemoReel(project) {
  stopDemoReel();
  const ctx = modalDemoCanvas.getContext("2d");
  const w = modalDemoCanvas.width;
  const h = modalDemoCanvas.height;
  demoStartTime = performance.now();

  const draw = (now) => {
    const t = (now - demoStartTime) / 1000;

    // Vibrant animated halftone comic backdrop
    ctx.fillStyle = "#161616";
    ctx.fillRect(0, 0, w, h);

    // Moving diagonal stripes
    ctx.save();
    ctx.strokeStyle = "#FA1428";
    ctx.lineWidth = 18;
    for (let x = -h; x < w + h; x += 64) {
      const offset = (t * 48) % 64;
      ctx.beginPath();
      ctx.moveTo(x + offset, 0);
      ctx.lineTo(x + offset - h * 0.65, h);
      ctx.stroke();
    }
    ctx.restore();

    // Floating cartoon sticker cards
    const labels = project.reelStickers || ["GROWTH", "STRATEGY", "BRAND", "DATA"];
    for (let i = 0; i < 4; i++) {
      const cx = w * 0.2 + i * (w * 0.2) + Math.sin(t * 2 + i) * 14;
      const cy = h * 0.56 + Math.cos(t * 2.4 + i * 1.4) * 18;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(t * 1.6 + i) * 0.14);
      ctx.fillStyle = i % 2 === 0 ? "#FFFFFF" : "#FA1428";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(-48, -62, 96, 124, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? "#000000" : "#FFFFFF";
      ctx.font = '700 16px "Permanent Marker", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(labels[i], 0, 0);
      ctx.restore();
    }

    // Center badge showing project title
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    ctx.beginPath();
    ctx.roundRect(w * 0.16, h * 0.18, w * 0.68, 52, 12);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 20px "Space Grotesk", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(project.title, w * 0.5, h * 0.18 + 26);
    ctx.restore();

    // Small helper bar mimicking video playback progress
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(24, h - 22, w - 48, 6);
    const prog = (t % 12) / 12;
    ctx.fillStyle = "#FA1428";
    ctx.fillRect(24, h - 22, (w - 48) * prog, 6);

    demoRafId = requestAnimationFrame(draw);
  };

  demoRafId = requestAnimationFrame(draw);
}

function openVideoModal(project) {
  modalTitle.textContent = project.title;
  modalSubtitle.textContent = project.videoSubtitle || "DEMO PREVIEW";

  if (project.videoUrl) {
    modalVideo.style.display = "block";
    modalDemoCanvas.style.display = "none";
    modalVideo.src = project.videoUrl;
    modalVideo.play().catch(() => {
      /* Autoplay may wait for user interaction */
    });
  } else {
    modalVideo.pause();
    modalVideo.removeAttribute("src");
    modalVideo.load();
    modalVideo.style.display = "none";
    modalDemoCanvas.style.display = "block";
    startDemoReel(project);
  }

  videoModal.classList.add("is-open");
  videoModal.setAttribute("aria-hidden", "false");
  setTimeout(() => videoModalClose.focus({ preventScroll: true }), 260);
}

function closeVideoModal() {
  videoModal.classList.remove("is-open");
  videoModal.setAttribute("aria-hidden", "true");
  stopDemoReel();
  modalVideo.pause();
}

videoModalClose.addEventListener("click", closeVideoModal);
videoModalBackdrop.addEventListener("click", closeVideoModal);

// Global Escape key closes modal first, then drawer
window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (videoModal.classList.contains("is-open")) {
    closeVideoModal();
  } else if (isDrawerOpen) {
    closeDrawer();
  }
});
