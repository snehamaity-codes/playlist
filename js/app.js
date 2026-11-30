(function () {
'use strict';
/* ---- data-loader.js ---- */
// js/data-loader.js
// Reads window.WEEKS (from data/weeks.js) and provides helpers for Home, Archive, and Week pages.

function getAllWeeks() {
  return Array.isArray(window.WEEKS) ? window.WEEKS : [];
}

function getLatestWeek() {
  const weeks = getAllWeeks();
  return weeks.length > 0 ? weeks[0] : null;
}

function getWeekByNumber(weekNum) {
  const num = Number(weekNum);
  if (!Number.isFinite(num)) return null;
  return getAllWeeks().find((item) => Number(item.week) === num) || null;
}

function getWeekFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("w");
  if (!raw) {
    return { weekData: getLatestWeek(), requested: null, isFallback: true };
  }
  const match = getWeekByNumber(raw);
  return {
    weekData: match,
    requested: raw,
    isFallback: false
  };
}

function getAdjacentWeeks(weekNum) {
  const weeks = getAllWeeks();
  const idx = weeks.findIndex((item) => Number(item.week) === Number(weekNum));
  if (idx === -1) return { newer: null, older: null };
  return {
    newer: idx > 0 ? weeks[idx - 1] : null,
    older: idx < weeks.length - 1 ? weeks[idx + 1] : null
  };
}

/* ---- render.js ---- */
// js/render.js
// Turns week & track data into accessible DOM elements.

const ALLOWED_COLORS = new Set(["lime", "maroon", "cream", "ink"]);

function normalizeColor(color) {
  return ALLOWED_COLORS.has(color) ? color : "lime";
}

function padNum(n) {
  return String(n).padStart(2, "0");
}

function buildGeneratedSleeve(track, index) {
  const color = normalizeColor(track.color);
  const patternIndex = index % 4;

  const art = document.createElement("div");
  art.className = `sleeve-art sleeve-art--${color} sleeve-art--pattern-${patternIndex}`;

  const disc = document.createElement("div");
  disc.className = "sleeve-disc";

  const label = document.createElement("div");
  label.className = "sleeve-disc__label";
  label.textContent = `#${padNum(index + 1)}`;
  disc.appendChild(label);

  const stamp = document.createElement("span");
  stamp.className = "sleeve-art__stamp";
  stamp.textContent = index % 2 === 0 ? "SIDE A" : "SIDE B";

  art.appendChild(disc);
  art.appendChild(stamp);
  return art;
}

// YouTube Music helpers: use "ytm" (link or video id). Falls back to link / search.
function ytId(track) {
  if (!track.ytm) return "";
  try { return new URL(track.ytm).searchParams.get("v") || ""; } catch (e) { return String(track.ytm); }
}
function trackLink(track) {
  const id = ytId(track);
  if (id) return "https://music.youtube.com/watch?v=" + id;
  if (track.link) return track.link;
  return "https://music.youtube.com/search?q=" + encodeURIComponent(track.title + " " + (track.artist || ""));
}
function trackCover(track) {
  if (track.cover && track.cover.trim() !== "") return track.cover;
  const id = ytId(track);
  return id ? "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg" : "";
}

function createTrackCard(track, index, total) {
  const card = document.createElement("article");
  card.className = "vinyl-card";
  card.dataset.trackIndex = String(index);
  card.setAttribute("aria-label", `Track ${index + 1} of ${total}: ${track.title}${track.artist ? " by " + track.artist : ""}`);

  const badge = document.createElement("span");
  badge.className = "vinyl-card__badge";
  badge.textContent = `${padNum(index + 1)} / ${padNum(total)}`;
  card.appendChild(badge);

  const coverWrap = document.createElement("div");
  coverWrap.className = "vinyl-card__cover";

  if (trackCover(track)) {
    const img = document.createElement("img");
    img.src = trackCover(track);
    img.alt = `${track.title} cover art`;
    img.loading = "lazy";
    img.draggable = false;
    img.addEventListener("error", () => {
      coverWrap.replaceChildren(buildGeneratedSleeve(track, index));
    });
    coverWrap.appendChild(img);
  } else {
    coverWrap.appendChild(buildGeneratedSleeve(track, index));
  }
  card.appendChild(coverWrap);

  const body = document.createElement("div");
  body.className = "vinyl-card__body";

  const title = document.createElement("h3");
  title.className = "vinyl-card__title";
  title.textContent = track.title;

  const artist = document.createElement("p");
  artist.className = "vinyl-card__artist";
  artist.textContent = track.artist || "";
    artist.hidden = !track.artist;

  const footer = document.createElement("div");
  footer.className = "vinyl-card__footer";

  const link = document.createElement("a");
  link.className = "listen-link";
  const href = trackLink(track);
  link.href = href;
  link.title = "Play on YouTube Music";
  if (href.startsWith("http")) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  link.textContent = "Listen ↗";
  // Keep Listen clickable without triggering card drag
  link.addEventListener("pointerdown", (e) => e.stopPropagation());

  const hint = document.createElement("span");
  hint.className = "vinyl-card__hint";
  hint.textContent = "Drag card";

  footer.appendChild(link);
  footer.appendChild(hint);

  body.appendChild(title);
  body.appendChild(artist);
  body.appendChild(footer);
  card.appendChild(body);

  return card;
}

function renderArchiveRow(week) {
  const row = document.createElement("article");
  row.className = "archive-row";

  const meta = document.createElement("div");
  meta.className = "archive-row__meta";

  const top = document.createElement("div");
  top.className = "archive-row__top";

  const weekEl = document.createElement("h2");
  weekEl.className = "archive-row__week";
  weekEl.textContent = `WEEK ${week.week}`;

  const datesEl = document.createElement("span");
  datesEl.className = "archive-row__dates";
  datesEl.textContent = week.dates;

  const countEl = document.createElement("span");
  countEl.className = "archive-row__dates";
  countEl.textContent = `${week.tracks.length} tracks`;

  top.appendChild(weekEl);
  top.appendChild(datesEl);
  top.appendChild(countEl);

  const note = document.createElement("p");
  note.className = "archive-row__note";
  note.textContent = week.note;

  meta.appendChild(top);
  meta.appendChild(note);

  const actions = document.createElement("div");
  actions.className = "archive-row__actions";

  // Mini stack of up to 3 peeking vinyl sleeves
  const miniStack = document.createElement("div");
  miniStack.className = "mini-stack";
  miniStack.setAttribute("aria-hidden", "true");

  const previewTracks = week.tracks.slice(0, 3);
  const miniTransforms = [
    "left: 4px; transform: rotate(-7deg); z-index: 1;",
    "left: 26px; transform: rotate(2deg); z-index: 2;",
    "left: 48px; transform: rotate(7deg); z-index: 3;"
  ];

  previewTracks.forEach((track, idx) => {
    const mini = document.createElement("div");
    const color = normalizeColor(track.color);
    mini.className = `mini-card sleeve-art--${color}`;
    mini.style.cssText = miniTransforms[idx] || "";

    if (trackCover(track)) {
      const img = document.createElement("img");
      img.src = trackCover(track);
      img.alt = "";
      mini.appendChild(img);
    } else {
      const dot = document.createElement("span");
      dot.className = "mini-card__dot";
      mini.appendChild(dot);
    }
    miniStack.appendChild(mini);
  });

  const openLink = document.createElement("a");
  openLink.className = "btn-pill";
  openLink.href = `week.html?w=${encodeURIComponent(week.week)}`;
  openLink.textContent = "Open Stack →";

  actions.appendChild(miniStack);
  actions.appendChild(openLink);

  row.appendChild(meta);
  row.appendChild(actions);
  return row;
}

function renderTracklist(container, tracks, activeTrackIndex, onSelect) {
  if (!container) return;
  container.replaceChildren();

  tracks.forEach((track, idx) => {
    const item = document.createElement("div");
    item.className = "tracklist-item";
    const cover = trackCover(track);
    if (cover) {
      item.dataset.cover = cover;
      const preload = new Image();
      preload.src = cover;
    }
    if (idx === activeTrackIndex) {
      item.classList.add("is-active");
    }

    const left = document.createElement("div");
    left.className = "tracklist-item__left";

    const num = document.createElement("span");
    num.className = "tracklist-item__num";
    num.textContent = padNum(idx + 1);

    const meta = document.createElement("div");
    meta.className = "tracklist-item__meta";

    const name = document.createElement("div");
    name.className = "tracklist-item__name";
    const nameLink = document.createElement("a");
    nameLink.href = trackLink(track);
    nameLink.target = "_blank";
    nameLink.rel = "noopener noreferrer";
    nameLink.title = "Play on YouTube Music";
    nameLink.textContent = track.title;
    name.appendChild(nameLink);

    const artist = document.createElement("div");
    artist.className = "tracklist-item__artist";
    artist.textContent = track.artist || "";
    artist.hidden = !track.artist;

    meta.appendChild(name);
    meta.appendChild(artist);
    left.appendChild(num);
    left.appendChild(meta);

    let actionEl;
    if (typeof onSelect === "function") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tracklist-item__go";
      btn.textContent = idx === activeTrackIndex ? "On Top" : "Bring Up";
      btn.disabled = idx === activeTrackIndex;
      btn.addEventListener("click", () => onSelect(idx));
      actionEl = btn;
    } else {
      const listenLink = document.createElement("a");
      listenLink.className = "tracklist-item__go";
      const href = trackLink(track);
      listenLink.href = href;
      if (href.startsWith("http")) {
        listenLink.target = "_blank";
        listenLink.rel = "noopener noreferrer";
      }
      listenLink.title = "Play on YouTube Music";
      listenLink.textContent = "Listen ↗";
      actionEl = listenLink;
    }

    item.appendChild(left);
    item.appendChild(actionEl);
    container.appendChild(item);
  });
}

/* ---- stack.js ---- */
// js/stack.js
// Builds the fanned vinyl card stack with Pointer Events drag + rAF spring physics.


// All fan tilts stay within -6deg to +6deg per blueprint tokens.
const FAN_ANGLES = [-2.2, 3.8, -4.6, 5.2, -3.5, 4.2, -5.5, 2.8];
const STIFFNESS = 180;
const DAMPING = 14;
const DRAG_THRESHOLD = 95;
const VELOCITY_THRESHOLD = 520;

function mountCardStack({
  stackEl,
  tracks,
  counterEl,
  nextBtn,
  shuffleBtn,
  onFrontChange,
  onFlip
}) {
  if (!stackEl || !Array.isArray(tracks) || tracks.length === 0) return null;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const total = tracks.length;
  stackEl.replaceChildren();

  // Create card DOM nodes and spring physics state per card
  const cards = tracks.map((track, idx) => {
    const el = createTrackCard(track, idx, total);
    stackEl.appendChild(el);
    return {
      index: idx,
      el,
      x: 0,
      y: 0,
      rot: FAN_ANGLES[idx % FAN_ANGLES.length],
      scale: 1,
      vx: 0,
      vy: 0,
      vrot: 0,
      vscale: 0,
      tx: 0,
      ty: 0,
      trot: 0,
      tscale: 1
    };
  });

  // order[0] is the front card
  let order = cards.map((_, i) => i);
  let activeDrag = null;
  let rafId = null;
  let lastTime = 0;

  function slotTargets(slot, cardIndex) {
    const capped = Math.min(slot, 5);
    const dir = slot % 2 === 0 ? -1 : 1;
    return {
      tx: slot === 0 ? 0 : dir * capped * 6,
      ty: capped * 7,
      trot: FAN_ANGLES[(slot + cardIndex) % FAN_ANGLES.length],
      tscale: Math.max(0.88, 1 - capped * 0.024)
    };
  }

  function applyTargets(kick = false) {
    order.forEach((cardIdx, slot) => {
      const card = cards[cardIdx];
      const target = slotTargets(slot, cardIdx);
      card.tx = target.tx;
      card.ty = target.ty;
      card.trot = target.trot;
      card.tscale = target.tscale;

      card.el.style.zIndex = String(total - slot);
      card.el.classList.toggle("is-front", slot === 0);
      card.el.setAttribute("aria-hidden", slot === 0 ? "false" : "true");

      if (kick && !prefersReducedMotion) {
        card.vx += (Math.random() - 0.5) * 420;
        card.vy += (Math.random() - 0.5) * 260;
        card.vrot += (Math.random() - 0.5) * 38;
      }

      if (prefersReducedMotion) {
        card.x = card.tx;
        card.y = card.ty;
        card.rot = card.trot;
        card.scale = card.tscale;
        renderCardTransform(card);
      }
    });

    const frontTrackIndex = order[0];
    if (counterEl) {
      counterEl.textContent = `${frontTrackIndex + 1} / ${total}`;
    }
    if (typeof onFrontChange === "function") {
      onFrontChange(frontTrackIndex);
    }
    startSpringLoop();
  }

  function renderCardTransform(card) {
    card.el.style.transform =
      `translate3d(${card.x.toFixed(2)}px, ${card.y.toFixed(2)}px, 0) ` +
      `rotate(${card.rot.toFixed(2)}deg) scale(${card.scale.toFixed(4)})`;
  }

  // ~40-line rAF spring physics loop (Hooke's law: F = -k(x - target) - c*v)
  function stepSpring(now) {
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.033) : 0.016;
    lastTime = now;
    let moving = false;

    for (const card of cards) {
      if (activeDrag && activeDrag.card === card) {
        renderCardTransform(card);
        moving = true;
        continue;
      }
      const ax = -STIFFNESS * (card.x - card.tx) - DAMPING * card.vx;
      const ay = -STIFFNESS * (card.y - card.ty) - DAMPING * card.vy;
      const arot = -STIFFNESS * (card.rot - card.trot) - DAMPING * card.vrot;
      const ascale = -STIFFNESS * (card.scale - card.tscale) - DAMPING * card.vscale;

      card.vx += ax * dt;
      card.vy += ay * dt;
      card.vrot += arot * dt;
      card.vscale += ascale * dt;

      card.x += card.vx * dt;
      card.y += card.vy * dt;
      card.rot += card.vrot * dt;
      card.scale += card.vscale * dt;

      renderCardTransform(card);

      if (
        Math.abs(card.x - card.tx) > 0.25 ||
        Math.abs(card.y - card.ty) > 0.25 ||
        Math.abs(card.rot - card.trot) > 0.08 ||
        Math.abs(card.vx) > 0.5 ||
        Math.abs(card.vy) > 0.5
      ) {
        moving = true;
      }
    }

    if (moving) {
      rafId = requestAnimationFrame(stepSpring);
    } else {
      rafId = null;
      lastTime = 0;
    }
  }

  function startSpringLoop() {
    if (prefersReducedMotion || rafId !== null) return;
    lastTime = 0;
    rafId = requestAnimationFrame(stepSpring);
  }

  function sendFrontToBack(throwVx = 680, throwVy = -140) {
    if (order.length <= 1) return;
    const frontCard = cards[order[0]];
    if (!prefersReducedMotion) {
      // Give the outgoing card a crisp flick arc as it slips to the back
      frontCard.vx = throwVx;
      frontCard.vy = throwVy;
      frontCard.vrot = throwVx > 0 ? 45 : -45;
    }
    order.push(order.shift());
    if (typeof onFlip === "function") onFlip();
    applyTargets(false);
  }

  function shuffleStack() {
    if (order.length <= 1) return;
    const prevFront = order[0];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order[0] === prevFront) {
      order.push(order.shift());
    }
    if (typeof onFlip === "function") onFlip();
    applyTargets(true);
  }

  function bringToFront(trackIndex) {
    const pos = order.indexOf(trackIndex);
    if (pos <= 0) return;
    order = [...order.slice(pos), ...order.slice(0, pos)];
    if (typeof onFlip === "function") onFlip();
    applyTargets(false);
  }

  // Pointer Events drag handling on the front card
  stackEl.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const frontCard = cards[order[0]];
    if (!frontCard || !frontCard.el.contains(e.target)) return;

    frontCard.el.setPointerCapture(e.pointerId);
    frontCard.el.classList.add("is-dragging");
    document.body.dispatchEvent(new CustomEvent("potw:dragstate", { detail: { dragging: true } }));

    activeDrag = {
      card: frontCard,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastMoveTime: performance.now(),
      vx: 0,
      vy: 0
    };
    startSpringLoop();
  });

  stackEl.addEventListener("pointermove", (e) => {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
    const now = performance.now();
    const dt = Math.max((now - activeDrag.lastMoveTime) / 1000, 0.008);
    const dx = e.clientX - activeDrag.startX;
    const dy = e.clientY - activeDrag.startY;

    activeDrag.vx = (e.clientX - activeDrag.lastX) / dt;
    activeDrag.vy = (e.clientY - activeDrag.lastY) / dt;
    activeDrag.lastX = e.clientX;
    activeDrag.lastY = e.clientY;
    activeDrag.lastMoveTime = now;

    const card = activeDrag.card;
    card.x = dx;
    card.y = dy;
    card.rot = card.trot + Math.max(-16, Math.min(16, dx * 0.055));
    card.scale = 1.02;
  });

  function endDrag(e) {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
    const { card, vx, vy } = activeDrag;
    card.el.classList.remove("is-dragging");
    document.body.dispatchEvent(new CustomEvent("potw:dragstate", { detail: { dragging: false } }));

    try {
      if (card.el.hasPointerCapture(e.pointerId)) {
        card.el.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore if capture already released
    }

    const dist = Math.hypot(card.x, card.y);
    const speed = Math.hypot(vx, vy);
    activeDrag = null;

    if (dist > DRAG_THRESHOLD || speed > VELOCITY_THRESHOLD) {
      const flickX = Math.abs(vx) > 120 ? vx * 0.75 : (card.x >= 0 ? 720 : -720);
      const flickY = Math.abs(vy) > 120 ? vy * 0.65 : -120;
      sendFrontToBack(flickX, flickY);
    } else {
      card.vx = vx * 0.25;
      card.vy = vy * 0.25;
      startSpringLoop();
    }
  }

  stackEl.addEventListener("pointerup", endDrag);
  stackEl.addEventListener("pointercancel", endDrag);

  // Keyboard support when stack or controls are used
  stackEl.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === " ") {
      e.preventDefault();
      sendFrontToBack(760, -140);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      order.unshift(order.pop());
      if (typeof onFlip === "function") onFlip();
      applyTargets(false);
    }
  });

  if (nextBtn) {
    nextBtn.addEventListener("click", () => sendFrontToBack(780, -160));
  }

  if (shuffleBtn) {
    shuffleBtn.addEventListener("click", shuffleStack);
  }

  // Initial snap without spring bounce on first paint
  order.forEach((cardIdx, slot) => {
    const card = cards[cardIdx];
    const target = slotTargets(slot, cardIdx);
    card.x = card.tx = target.tx;
    card.y = card.ty = target.ty;
    card.rot = card.trot = target.trot;
    card.scale = card.tscale = target.tscale;
    renderCardTransform(card);
  });
  applyTargets(false);

  return {
    next: () => sendFrontToBack(780, -160),
    shuffle: shuffleStack,
    bringToFront
  };
}

/* ---- main.js ---- */
// js/main.js
// Shared navigation, week pill, custom cursor, optional SFX, and page booters.


const SFX_KEY = "potw_sfx_enabled";
let audioCtx = null;

function isSfxEnabled() {
  return localStorage.getItem(SFX_KEY) === "true";
}

function playCardFlickSound() {
  if (!isSfxEnabled()) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.085);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  } catch {
    // Ignore audio errors when blocked
  }
}

function initHeader(activeWeekNumber) {
  const path = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-link").forEach((link) => {
    const href = link.getAttribute("href");
    const isActive = href === path || (path === "" && href === "index.html");
    link.classList.toggle("is-active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  const latest = getLatestWeek();
  const displayWeek = activeWeekNumber ?? latest?.week;
  const pill = document.getElementById("header-week-pill");
  if (pill && displayWeek !== undefined) {
    const label = pill.querySelector(".week-pill__label");
    if (label) {
      label.textContent = `WEEK ${displayWeek}`;
    } else {
      pill.textContent = `WEEK ${displayWeek}`;
    }
    pill.href = `week.html?w=${encodeURIComponent(displayWeek)}`;
  }
}

function initSfxToggle() {
  const btn = document.getElementById("sfx-toggle");
  if (!btn) return;

  const updateLabel = () => {
    const on = isSfxEnabled();
    btn.textContent = on ? "SFX: ON" : "SFX: OFF";
    btn.setAttribute("aria-pressed", String(on));
  };

  updateLabel();
  btn.addEventListener("click", () => {
    const next = !isSfxEnabled();
    localStorage.setItem(SFX_KEY, String(next));
    updateLabel();
    if (next) playCardFlickSound();
  });
}

function initCustomCursor() {
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!finePointer || reducedMotion) return;

  const cursor = document.createElement("div");
  cursor.className = "custom-cursor";
  cursor.setAttribute("aria-hidden", "true");

  const cursorImg = document.createElement("img");
  cursorImg.className = "custom-cursor__img";
  cursorImg.alt = "";
  cursorImg.hidden = true;
  cursorImg.addEventListener("error", () => {
    cursorImg.hidden = true;
  });

  const cursorLabel = document.createElement("span");
  cursorLabel.className = "custom-cursor__label";

  cursor.appendChild(cursorImg);
  cursor.appendChild(cursorLabel);
  document.body.appendChild(cursor);
  document.body.classList.add("has-custom-cursor");

  let isDragging = false;
  let lastCover = "";

  document.addEventListener("pointermove", (e) => {
    cursor.style.left = `${e.clientX}px`;
    cursor.style.top = `${e.clientY}px`;
    cursor.classList.add("is-visible");

    if (isDragging) {
      cursor.className = "custom-cursor is-visible is-card is-grabbing";
      cursorImg.hidden = true;
      cursorLabel.textContent = "✊";
      return;
    }

    const target = e.target;
    if (target instanceof Element) {
      const trackRow = target.closest(".tracklist-item[data-cover]");
      if (trackRow) {
        const coverUrl = trackRow.dataset.cover;
        if (coverUrl && lastCover !== coverUrl) {
          lastCover = coverUrl;
          cursorImg.src = coverUrl;
        }
        cursor.className = "custom-cursor is-visible is-cover";
        cursorImg.hidden = false;
        cursorLabel.textContent = "";
      } else if (target.closest(".listen-link, a, button")) {
        cursor.className = "custom-cursor is-visible is-link";
        cursorImg.hidden = true;
        cursorLabel.textContent = "";
      } else if (target.closest(".vinyl-card.is-front")) {
        cursor.className = "custom-cursor is-visible is-card";
        cursorImg.hidden = true;
        cursorLabel.textContent = "✋";
      } else {
        cursor.className = "custom-cursor is-visible";
        cursorImg.hidden = true;
        cursorLabel.textContent = "";
      }
    }
  });

  document.addEventListener("mouseleave", () => {
    cursor.classList.remove("is-visible");
  });

  document.body.addEventListener("potw:dragstate", (e) => {
    isDragging = Boolean(e.detail?.dragging);
    if (!isDragging) {
      cursor.classList.remove("is-grabbing");
    }
  });
}

function bootWeekView(isWeekRoute) {
  let weekData;
  let requested = null;

  if (isWeekRoute) {
    const res = getWeekFromQuery();
    weekData = res.weekData;
    requested = res.requested;
  } else {
    weekData = getLatestWeek();
  }

  const missingEl = document.getElementById("week-missing");
  const contentEl = document.getElementById("week-content");

  if (!weekData) {
    if (contentEl) contentEl.hidden = true;
    if (missingEl) {
      missingEl.hidden = false;
      const msg = missingEl.querySelector("[data-missing-msg]");
      if (msg && requested) {
        msg.textContent = `Week "${requested}" isn't in the crate yet.`;
      }
    }
    return null;
  }

  if (isWeekRoute) {
    document.title = `Week ${weekData.week} — Playlist of the Week`;
  }

  const eyebrow = document.getElementById("week-eyebrow");
  const titleNum = document.getElementById("week-title-number");
  const datesEl = document.getElementById("week-dates");
  const noteEl = document.getElementById("week-note");
  const stackEl = document.getElementById("card-stack");
  const counterEl = document.getElementById("stack-counter");
  const nextBtn = document.getElementById("btn-next");
  const shuffleBtn = document.getElementById("btn-shuffle");
  const tracklistEl = document.getElementById("tracklist-grid");

  if (eyebrow) eyebrow.textContent = weekData.dates;
  if (titleNum) titleNum.textContent = `WEEK ${weekData.week}`;
  if (datesEl) datesEl.textContent = "iss hafte ka vichar";
  if (noteEl) noteEl.textContent = weekData.note;

  // Adjacent week navigation (on week.html and home)
  const newerLink = document.getElementById("nav-newer-week");
  const olderLink = document.getElementById("nav-older-week");
  const { newer, older } = getAdjacentWeeks(weekData.week);

  if (newerLink) {
    if (newer) {
      newerLink.hidden = false;
      newerLink.href = `week.html?w=${encodeURIComponent(newer.week)}`;
      newerLink.textContent = `← Week ${newer.week}`;
    } else {
      newerLink.hidden = true;
    }
  }

  if (olderLink) {
    if (older) {
      olderLink.hidden = false;
      olderLink.href = `week.html?w=${encodeURIComponent(older.week)}`;
      olderLink.textContent = `Week ${older.week} →`;
    } else {
      olderLink.hidden = true;
    }
  }

  let stackApi = null;
  const syncTracklist = (frontIdx) => {
    renderTracklist(tracklistEl, weekData.tracks, frontIdx, (idx) => {
      stackApi?.bringToFront(idx);
    });
  };

  if (stackEl) {
    stackApi = mountCardStack({
      stackEl,
      tracks: weekData.tracks,
      counterEl,
      nextBtn,
      shuffleBtn,
      onFrontChange: syncTracklist,
      onFlip: playCardFlickSound
    });
  } else {
    renderTracklist(tracklistEl, weekData.tracks, -1, null);
  }

  return weekData.week;
}

function bootArchiveView() {
  const listEl = document.getElementById("archive-list");
  if (!listEl) return;
  const weeks = getAllWeeks();
  listEl.replaceChildren();
  weeks.forEach((week) => {
    listEl.appendChild(renderArchiveRow(week));
  });
}

function boot404Game() {
  const arena = document.getElementById("crate-arena");
  const basket = document.getElementById("crate-basket");
  const scoreEl = document.getElementById("crate-score");
  const bestEl = document.getElementById("crate-best");
  const overlay = document.getElementById("crate-overlay");
  const startBtn = document.getElementById("crate-start");
  if (!arena || !basket || !startBtn) return;

  const BEST_KEY = "potw_crate_best";
  let best = Number(localStorage.getItem(BEST_KEY) || "0");
  if (bestEl) bestEl.textContent = String(best);

  let running = false;
  let score = 0;
  let basketX = 0.5;
  let records = [];
  let lastSpawn = 0;
  let lastFrame = 0;
  let raf = null;

  function setBasket(normX) {
    basketX = Math.max(0.12, Math.min(0.88, normX));
    basket.style.left = `${(basketX * 100).toFixed(2)}%`;
  }

  arena.addEventListener("pointermove", (e) => {
    if (!running) return;
    const rect = arena.getBoundingClientRect();
    setBasket((e.clientX - rect.left) / rect.width);
  });

  function stopGame(message) {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    records.forEach((r) => r.el.remove());
    records = [];
    if (score > best) {
      best = score;
      localStorage.setItem(BEST_KEY, String(best));
      if (bestEl) bestEl.textContent = String(best);
    }
    if (overlay) {
      overlay.hidden = false;
      const msg = overlay.querySelector("[data-game-msg]");
      if (msg) msg.textContent = message;
      startBtn.textContent = "Play Again";
    }
  }

  function loop(now) {
    if (!running) return;
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0.016;
    lastFrame = now;

    const width = arena.clientWidth;
    const height = arena.clientHeight;

    if (now - lastSpawn > Math.max(460, 950 - score * 22)) {
      lastSpawn = now;
      const el = document.createElement("div");
      el.className = "falling-record";
      const x = 24 + Math.random() * (width - 48);
      el.style.left = `${x}px`;
      el.style.top = "-34px";
      arena.appendChild(el);
      records.push({
        el,
        x,
        y: -34,
        speed: 135 + Math.min(180, score * 9)
      });
    }

    const basketCenterPx = basketX * width;
    for (let i = records.length - 1; i >= 0; i--) {
      const rec = records[i];
      rec.y += rec.speed * dt;
      rec.el.style.top = `${rec.y.toFixed(1)}px`;

      const caughtY = rec.y >= height - 44 && rec.y <= height - 10;
      const caughtX = Math.abs(rec.x + 17 - basketCenterPx) <= 52;
      if (caughtY && caughtX) {
        rec.el.remove();
        records.splice(i, 1);
        score += 1;
        if (scoreEl) scoreEl.textContent = String(score);
        playCardFlickSound();
      } else if (rec.y > height + 8) {
        stopGame(`Dropped a sleeve! Final score: ${score}`);
        return;
      }
    }

    raf = requestAnimationFrame(loop);
  }

  startBtn.addEventListener("click", () => {
    records.forEach((r) => r.el.remove());
    records = [];
    score = 0;
    if (scoreEl) scoreEl.textContent = "0";
    if (overlay) overlay.hidden = true;
    setBasket(0.5);
    running = true;
    lastSpawn = 0;
    lastFrame = 0;
    raf = requestAnimationFrame(loop);
  });
}

const SOCIAL_ICONS = {
  ytmusic: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24zm0 4.3a7.7 7.7 0 1 1 0 15.4 7.7 7.7 0 0 1 0-15.4zm-2.4 3.4v8.6l7-4.3z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.2 3.6z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3zm5 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM17.3 5.8a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2z"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 2.6V17h16V7.6l-8 5.4z"/></svg>'
};

function initFooter() {
  if (!document.querySelector(".site-footer")) return;
  const yr = document.getElementById("footer-year");
  if (yr) yr.textContent = String(new Date().getFullYear());

  const socials = (window.SITE && window.SITE.socials) || [];
  const iconRow = document.getElementById("footer-socials");
  const linkList = document.getElementById("footer-social-links");
  if (iconRow) iconRow.replaceChildren();
  if (linkList) linkList.replaceChildren();
  socials.forEach((s) => {
    if (!s.url) return;
    const isMail = s.url.startsWith("mailto:");
    const tooltip = isMail ? s.url.replace(/^mailto:/, "") : s.name;
    if (iconRow) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = s.url;
      if (!isMail) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      a.setAttribute("aria-label", s.name);
      a.title = tooltip;
      a.innerHTML = SOCIAL_ICONS[s.icon] || SOCIAL_ICONS.mail; // constant strings only
      li.appendChild(a);
      iconRow.appendChild(li);
    }
    if (linkList) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = s.url;
      if (!isMail) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      a.title = tooltip;
      a.textContent = s.name;
      li.appendChild(a);
      linkList.appendChild(li);
    }
  });

  const latest = getLatestWeek();
  if (!latest) return;
  const wk = document.getElementById("footer-week");
  if (wk) {
    wk.href = `week.html?w=${encodeURIComponent(latest.week)}`;
    wk.textContent = `Week ${latest.week}`;
  }
  const list = document.getElementById("footer-songs");
  if (list) {
    list.replaceChildren();
    latest.tracks.slice(0, 4).forEach((t) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = trackLink(t); a.target = "_blank"; a.rel = "noopener noreferrer";
      a.textContent = t.title;
      li.appendChild(a);
      list.appendChild(li);
    });
  }
}

// Rotating card wheel: cards sit on an endless circle; the wheel turns continuously with the cursor / swipe.
function mountWheel(tracks) {
  const wheel = document.getElementById("wheel");
  if (!wheel || !tracks.length) return null;
  const n = tracks.length;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STEP = 13;            // degrees between neighbouring cards
  const EASE = reduced ? 1 : 0.09;
  const slots = tracks.map((t, i) => {
    const slot = document.createElement("div");
    slot.className = "wslot";
    const card = createTrackCard(t, i, n);
    card.classList.remove("vinyl-card");
    card.classList.add("wcard");
    card.querySelector(".vinyl-card__badge")?.remove();
    card.querySelector(".vinyl-card__hint")?.remove();
    slot.appendChild(card);
    wheel.appendChild(slot);
    return slot;
  });

  const nowEl = document.getElementById("wheel-now");
  const prevBtn = document.getElementById("wheel-prev");
  const nextBtn = document.getElementById("wheel-next");
  const wrapIndex = (idx) => ((idx % n) + n) % n;
  const signedDist = (from, to) => {
    let d = ((to - from) % n + n) % n;
    if (d > n / 2) d -= n;
    return d;
  };

  let pos = 0, target = 0, raf = null, centre = -1;

  function layout() {
    slots.forEach((slot, i) => {
      const d = signedDist(pos, i), ad = Math.abs(d);
      slot.style.transform = `rotate(${d * STEP}deg) rotateY(${-d * 7}deg)`;
      slot.style.zIndex = String(100 - Math.round(ad * 10));
      slot.style.opacity = String(Math.max(0, Math.min(1, 1 - (ad - 3) / 1.4)));
      slot.style.filter = `brightness(${1 - 0.11 * Math.min(ad, 3)})`;
      slot.style.pointerEvents = ad > 3.4 ? "none" : "";
    });
    const c = wrapIndex(Math.round(pos));
    if (c !== centre) {
      centre = c;
      slots.forEach((s, i) => s.classList.toggle("is-center", i === c));
      if (nowEl) nowEl.textContent = tracks[c].title;
    }
  }

  function tick() {
    pos += (target - pos) * EASE;
    if (Math.abs(target - pos) < 0.002) pos = target;
    layout();
    raf = pos === target ? null : requestAnimationFrame(tick);
  }
  function go(v) { target = v; if (!raf) raf = requestAnimationFrame(tick); }

  // mouse: cursor position across the wheel turns full circle seamlessly
  wheel.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || dragging) return;
    const r = wheel.getBoundingClientRect();
    const mapped = ((e.clientX - r.left) / r.width) * n;
    go(target + signedDist(target, mapped));
  });
  wheel.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") go(Math.round(target)); });

  // touch / pen / mouse drag: swipe to rotate endlessly
  let dragging = false, startX = 0, startT = 0, moved = 0;
  wheel.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    dragging = true; startX = e.clientX; startT = target; moved = 0;
  });
  wheel.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    go(startT - dx / 150);
  });
  const endDrag = () => { if (!dragging) return; dragging = false; go(Math.round(target)); };
  wheel.addEventListener("pointerup", endDrag);
  wheel.addEventListener("pointercancel", endDrag);

  // click a side card to bring it to the middle (links still work)
  wheel.addEventListener("click", (e) => {
    if (moved > 6) { moved = 0; e.preventDefault(); return; }
    const slot = e.target.closest(".wslot");
    if (!slot) return;
    const i = slots.indexOf(slot);
    const c = wrapIndex(Math.round(pos));
    if (i !== c) {
      e.preventDefault();
      go(Math.round(pos + signedDist(pos, i)));
    }
  });

  wheel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(Math.round(target) + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(Math.round(target) - 1); }
  });
  prevBtn?.addEventListener("click", () => go(Math.round(target) - 1));
  nextBtn?.addEventListener("click", () => go(Math.round(target) + 1));

  layout();
  return { go };
}

function getAllTimeTracks() {
  return Array.isArray(window.ALL_TIME_COLLECTION) ? window.ALL_TIME_COLLECTION : [];
}

function initHomeExtras(weekData) {
  if (weekData) {
    // Scrolling tape of this week's song titles (two identical halves for a seamless loop)
    const tape = document.getElementById("tape-track");
    if (tape) {
      for (let copy = 0; copy < 2; copy++) {
        for (let r = 0; r < 2; r++) {
          weekData.tracks.forEach((t) => {
            const s = document.createElement("span");
            s.className = "tape__item";
            s.textContent = t.title;
            tape.appendChild(s);
          });
        }
      }
    }
  }

  const allTimeTracks = getAllTimeTracks();
  const wheelTracks = allTimeTracks.length > 0 ? allTimeTracks : (weekData ? weekData.tracks : []);
  return mountWheel(wheelTracks);
}

/* ---- sequencer.js ---- */
// 16-step Web Audio drum + bass sequencer with lookahead scheduling, swing, per-row mute/vol, presets, and URL sharing.

const SEQ_STEPS = 16;
const SEQ_BASS_NOTES = [
  { label: "A1", freq: 55.0 },
  { label: "C2", freq: 65.41 },
  { label: "D2", freq: 73.42 },
  { label: "E2", freq: 82.41 },
  { label: "G2", freq: 98.0 },
  { label: "A2", freq: 110.0 }
];

const SEQ_TRACKS = [
  { id: "kick", name: "Kick", defaultVol: 95 },
  { id: "snare", name: "Snare", defaultVol: 85 },
  { id: "clap", name: "Clap", defaultVol: 80 },
  { id: "ch", name: "Closed Hat", defaultVol: 70 },
  { id: "oh", name: "Open Hat", defaultVol: 65 },
  { id: "bass", name: "Bass", defaultVol: 82, isBass: true }
];

const SEQ_PRESETS = {
  house: {
    bpm: 124,
    swing: 14,
    grid: [
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      [1, 0, 1, 0, 0, 0, 4, 0, 1, 0, 1, 0, 0, 0, 5, 0]
    ]
  },
  hiphop: {
    bpm: 90,
    swing: 34,
    grid: [
      [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 1, 0, 0, 0, 2, 0, 0, 4, 0, 0, 0, 5, 0]
    ]
  },
  lofi: {
    bpm: 78,
    swing: 44,
    grid: [
      [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [1, 0, 0, 0, 0, 3, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0]
    ]
  }
};

function bootStepSequencer() {
  const root = document.getElementById("sequencer");
  const gridEl = document.getElementById("seq-grid");
  const playBtn = document.getElementById("seq-play");
  const bpmInput = document.getElementById("seq-bpm");
  const bpmValEl = document.getElementById("seq-bpm-val");
  const swingKnob = document.getElementById("seq-swing-knob");
  const swingValEl = document.getElementById("seq-swing-val");
  const shareBtn = document.getElementById("seq-share");
  if (!root || !gridEl || !playBtn || !bpmInput || !swingKnob) return;

  const state = {
    bpm: 124,
    swing: 14,
    volumes: SEQ_TRACKS.map((t) => t.defaultVol),
    mutes: SEQ_TRACKS.map(() => false),
    grid: SEQ_PRESETS.house.grid.map((row) => row.slice()),
    activeBassNote: 1
  };

  let seqCtx = null;
  let masterGain = null;
  let noiseBuffer = null;
  let activeOpenHatGain = null;

  let isPlaying = false;
  let currentStep = 0;
  let nextNoteTime = 0;
  let schedulerId = null;
  let uiRafId = null;
  let activeUiStep = -1;
  const playheadQueue = [];

  function ensureAudio() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!seqCtx) {
      seqCtx = new AudioCtx();
      masterGain = seqCtx.createGain();
      masterGain.gain.value = 0.85;
      masterGain.connect(seqCtx.destination);

      const len = seqCtx.sampleRate;
      noiseBuffer = seqCtx.createBuffer(1, len, seqCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (seqCtx.state === "suspended") {
      seqCtx.resume();
    }
    return seqCtx;
  }

  function synthKick(time, vol) {
    const osc = seqCtx.createOscillator();
    const gain = seqCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(155, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(Math.max(0.001, 0.95 * vol), time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.32);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.34);
  }

  function synthSnare(time, vol) {
    const noise = seqCtx.createBufferSource();
    noise.buffer = noiseBuffer;
    const hp = seqCtx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(1050, time);
    const noiseGain = seqCtx.createGain();
    noiseGain.gain.setValueAtTime(Math.max(0.001, 0.65 * vol), time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    noise.connect(hp);
    hp.connect(noiseGain);
    noiseGain.connect(masterGain);
    noise.start(time);
    noise.stop(time + 0.17);

    const tone = seqCtx.createOscillator();
    const toneGain = seqCtx.createGain();
    tone.type = "triangle";
    tone.frequency.setValueAtTime(190, time);
    tone.frequency.exponentialRampToValueAtTime(115, time + 0.08);
    toneGain.gain.setValueAtTime(Math.max(0.001, 0.42 * vol), time);
    toneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    tone.connect(toneGain);
    toneGain.connect(masterGain);
    tone.start(time);
    tone.stop(time + 0.12);
  }

  function synthClap(time, vol) {
    const offsets = [0, 0.011, 0.022, 0.034];
    offsets.forEach((off, idx) => {
      const t = time + off;
      const noise = seqCtx.createBufferSource();
      noise.buffer = noiseBuffer;

      const bp = seqCtx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1350, t);
      bp.Q.setValueAtTime(1.4, t);

      const gain = seqCtx.createGain();
      const dur = idx === offsets.length - 1 ? 0.16 : 0.024;
      gain.gain.setValueAtTime(Math.max(0.001, 0.55 * vol), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      noise.connect(bp);
      bp.connect(gain);
      gain.connect(masterGain);
      noise.start(t);
      noise.stop(t + dur + 0.01);
    });
  }

  function synthHiHat(time, vol, isOpen) {
    if (!isOpen && activeOpenHatGain) {
      try {
        activeOpenHatGain.gain.cancelScheduledValues(time);
        activeOpenHatGain.gain.setValueAtTime(Math.max(0.001, activeOpenHatGain.gain.value), time);
        activeOpenHatGain.gain.exponentialRampToValueAtTime(0.001, time + 0.015);
      } catch {
        // Ignore if previous node already finished
      }
    }

    const noise = seqCtx.createBufferSource();
    noise.buffer = noiseBuffer;

    const hp = seqCtx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(isOpen ? 6800 : 7600, time);

    const gain = seqCtx.createGain();
    const decay = isOpen ? 0.34 : 0.055;
    gain.gain.setValueAtTime(Math.max(0.001, (isOpen ? 0.42 : 0.38) * vol), time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(masterGain);
    noise.start(time);
    noise.stop(time + decay + 0.02);

    if (isOpen) {
      activeOpenHatGain = gain;
    }
  }

  function synthBass(time, vol, noteIndex) {
    const note = SEQ_BASS_NOTES[Math.max(0, Math.min(SEQ_BASS_NOTES.length - 1, noteIndex - 1))];
    const osc = seqCtx.createOscillator();
    const filter = seqCtx.createBiquadFilter();
    const gain = seqCtx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(note.freq, time);

    filter.type = "lowpass";
    filter.Q.setValueAtTime(3.5, time);
    filter.frequency.setValueAtTime(580, time);
    filter.frequency.exponentialRampToValueAtTime(165, time + 0.22);

    gain.gain.setValueAtTime(Math.max(0.001, 0.5 * vol), time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.27);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.29);
  }

  function triggerTrack(trackIdx, time, cellValue) {
    if (state.mutes[trackIdx] || !cellValue) return;
    const vol = state.volumes[trackIdx] / 100;
    if (vol <= 0.001) return;
    const id = SEQ_TRACKS[trackIdx].id;

    if (id === "kick") synthKick(time, vol);
    else if (id === "snare") synthSnare(time, vol);
    else if (id === "clap") synthClap(time, vol);
    else if (id === "ch") synthHiHat(time, vol, false);
    else if (id === "oh") synthHiHat(time, vol, true);
    else if (id === "bass") synthBass(time, vol, cellValue);
  }

  function previewCell(trackIdx, cellValue) {
    if (isPlaying || !cellValue) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    triggerTrack(trackIdx, ctx.currentTime + 0.005, cellValue);
  }

  function scheduleStep(step, stepBaseTime, stepSec) {
    const swingOffset = step % 2 === 1 ? (state.swing / 100) * stepSec : 0;
    const eventTime = stepBaseTime + swingOffset;

    for (let r = 0; r < SEQ_TRACKS.length; r++) {
      const val = state.grid[r][step];
      if (val) triggerTrack(r, eventTime, val);
    }
    playheadQueue.push({ step, time: eventTime });
  }

  function schedulerTick() {
    if (!isPlaying || !seqCtx) return;
    const stepSec = 60 / state.bpm / 4;
    while (nextNoteTime < seqCtx.currentTime + 0.1) {
      scheduleStep(currentStep, nextNoteTime, stepSec);
      nextNoteTime += stepSec;
      currentStep = (currentStep + 1) % SEQ_STEPS;
    }
  }

  const headerNums = [];
  const rowCellEls = SEQ_TRACKS.map(() => []);
  const rowEls = [];
  const muteEls = [];
  const volEls = [];
  let bassNoteEls = [];

  function setUiStep(step) {
    if (step === activeUiStep) return;
    if (activeUiStep >= 0) {
      headerNums[activeUiStep]?.classList.remove("is-current");
      rowCellEls.forEach((cells) => cells[activeUiStep]?.classList.remove("is-playing"));
    }
    activeUiStep = step;
    if (activeUiStep >= 0) {
      headerNums[activeUiStep]?.classList.add("is-current");
      rowCellEls.forEach((cells) => cells[activeUiStep]?.classList.add("is-playing"));
    }
  }

  function syncPlayheadUi() {
    if (!isPlaying || !seqCtx) return;
    const now = seqCtx.currentTime;
    while (playheadQueue.length && playheadQueue[0].time <= now + 0.01) {
      setUiStep(playheadQueue.shift().step);
    }
    uiRafId = requestAnimationFrame(syncPlayheadUi);
  }

  function startPlayback() {
    const ctx = ensureAudio();
    if (!ctx) return;
    isPlaying = true;
    currentStep = 0;
    playheadQueue.length = 0;
    nextNoteTime = ctx.currentTime + 0.04;
    playBtn.textContent = "■ Stop";
    playBtn.setAttribute("aria-pressed", "true");
    schedulerId = setInterval(schedulerTick, 25);
    schedulerTick();
    uiRafId = requestAnimationFrame(syncPlayheadUi);
  }

  function stopPlayback() {
    isPlaying = false;
    if (schedulerId) clearInterval(schedulerId);
    schedulerId = null;
    if (uiRafId) cancelAnimationFrame(uiRafId);
    uiRafId = null;
    playheadQueue.length = 0;
    setUiStep(-1);
    playBtn.textContent = "▶ Play";
    playBtn.setAttribute("aria-pressed", "false");
  }

  function updateSwingUi() {
    if (swingValEl) swingValEl.textContent = `${state.swing}%`;
    swingKnob.setAttribute("aria-valuenow", String(state.swing));
    const dial = swingKnob.querySelector(".seq-knob__dial");
    if (dial) {
      const angle = -135 + (state.swing / 60) * 270;
      dial.style.transform = `rotate(${angle.toFixed(1)}deg)`;
    }
  }

  function updateBpmUi() {
    bpmInput.value = String(state.bpm);
    if (bpmValEl) bpmValEl.textContent = `${state.bpm} BPM`;
  }

  function clearPresetHighlights() {
    root.querySelectorAll("[data-preset]").forEach((btn) => btn.classList.remove("is-active"));
  }

  function refreshGridUi() {
    for (let r = 0; r < SEQ_TRACKS.length; r++) {
      const isBass = Boolean(SEQ_TRACKS[r].isBass);
      rowEls[r]?.classList.toggle("is-muted", state.mutes[r]);
      if (muteEls[r]) {
        muteEls[r].classList.toggle("is-muted", state.mutes[r]);
        muteEls[r].setAttribute("aria-pressed", String(state.mutes[r]));
      }
      if (volEls[r]) volEls[r].value = String(state.volumes[r]);

      for (let s = 0; s < SEQ_STEPS; s++) {
        const val = state.grid[r][s];
        const cell = rowCellEls[r][s];
        if (!cell) continue;
        cell.classList.toggle("is-on", val > 0);
        cell.setAttribute("aria-pressed", String(val > 0));
        if (isBass) {
          cell.textContent = val > 0 ? SEQ_BASS_NOTES[val - 1]?.label || "A1" : "";
        }
      }
    }
    bassNoteEls.forEach((btn, idx) => {
      btn.classList.toggle("is-active", idx + 1 === state.activeBassNote);
    });
  }

  function buildGridDom() {
    gridEl.replaceChildren();

    const header = document.createElement("div");
    header.className = "seq-header";
    const headLabel = document.createElement("span");
    headLabel.className = "seq-header__label";
    headLabel.textContent = "Track / Vol";
    header.appendChild(headLabel);

    for (let s = 0; s < SEQ_STEPS; s++) {
      const num = document.createElement("span");
      num.className = "seq-step-num" + (s % 4 === 0 ? " is-downbeat" : "");
      num.textContent = String(s + 1);
      header.appendChild(num);
      headerNums.push(num);
    }
    gridEl.appendChild(header);

    SEQ_TRACKS.forEach((track, r) => {
      const row = document.createElement("div");
      row.className = "seq-row";
      row.dataset.track = track.id;

      const ctrl = document.createElement("div");
      ctrl.className = "seq-track-ctrl";

      const top = document.createElement("div");
      top.className = "seq-track-ctrl__top";

      const name = document.createElement("span");
      name.className = "seq-track-name";
      name.textContent = track.name;

      const muteBtn = document.createElement("button");
      muteBtn.type = "button";
      muteBtn.className = "seq-mute";
      muteBtn.textContent = "M";
      muteBtn.title = `Mute ${track.name}`;
      muteBtn.setAttribute("aria-pressed", "false");
      muteBtn.addEventListener("click", () => {
        state.mutes[r] = !state.mutes[r];
        refreshGridUi();
      });

      const volSlider = document.createElement("input");
      volSlider.type = "range";
      volSlider.min = "0";
      volSlider.max = "100";
      volSlider.value = String(state.volumes[r]);
      volSlider.className = "seq-vol";
      volSlider.setAttribute("aria-label", `${track.name} volume`);
      volSlider.addEventListener("input", () => {
        state.volumes[r] = Number(volSlider.value);
      });

      top.appendChild(name);
      top.appendChild(muteBtn);
      top.appendChild(volSlider);
      ctrl.appendChild(top);

      if (track.isBass) {
        const notesRow = document.createElement("div");
        notesRow.className = "seq-bass-notes";
        bassNoteEls = SEQ_BASS_NOTES.map((note, idx) => {
          const nBtn = document.createElement("button");
          nBtn.type = "button";
          nBtn.className = "seq-note-btn";
          nBtn.textContent = note.label;
          nBtn.title = `Select bass note ${note.label}`;
          nBtn.addEventListener("click", () => {
            state.activeBassNote = idx + 1;
            refreshGridUi();
            previewCell(r, state.activeBassNote);
          });
          notesRow.appendChild(nBtn);
          return nBtn;
        });
        ctrl.appendChild(notesRow);
      }

      row.appendChild(ctrl);

      for (let s = 0; s < SEQ_STEPS; s++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "seq-cell" + (Math.floor(s / 4) % 2 === 1 ? " is-bar-alt" : "");
        cell.setAttribute("aria-label", `${track.name} step ${s + 1}`);
        cell.setAttribute("aria-pressed", "false");

        cell.addEventListener("click", (e) => {
          clearPresetHighlights();
          if (track.isBass) {
            const cur = state.grid[r][s];
            if (e.shiftKey && cur > 0) {
              state.grid[r][s] = (cur % SEQ_BASS_NOTES.length) + 1;
            } else if (cur === 0 || cur !== state.activeBassNote) {
              state.grid[r][s] = state.activeBassNote;
            } else {
              state.grid[r][s] = 0;
            }
          } else {
            state.grid[r][s] = state.grid[r][s] ? 0 : 1;
          }
          refreshGridUi();
          previewCell(r, state.grid[r][s]);
        });

        if (track.isBass) {
          cell.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            clearPresetHighlights();
            const cur = state.grid[r][s];
            state.grid[r][s] = cur ? (cur % SEQ_BASS_NOTES.length) + 1 : state.activeBassNote;
            refreshGridUi();
            previewCell(r, state.grid[r][s]);
          });
        }

        row.appendChild(cell);
        rowCellEls[r].push(cell);
      }

      rowEls.push(row);
      muteEls.push(muteBtn);
      volEls.push(volSlider);
      gridEl.appendChild(row);
    });
  }

  function encodeBeat() {
    const payload = {
      b: state.bpm,
      s: state.swing,
      v: state.volumes,
      m: state.mutes.map((m) => (m ? 1 : 0)),
      g: state.grid
    };
    return btoa(JSON.stringify(payload)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function tryLoadBeatFromUrl() {
    const raw = new URLSearchParams(window.location.search).get("beat");
    if (!raw) return false;
    try {
      const b64 = raw.replace(/-/g, "+").replace(/_/g, "/");
      const parsed = JSON.parse(atob(b64));
      if (!parsed || !Array.isArray(parsed.g) || parsed.g.length !== SEQ_TRACKS.length) return false;
      state.bpm = Math.max(60, Math.min(160, Number(parsed.b) || 124));
      state.swing = Math.max(0, Math.min(60, Number(parsed.s) || 0));
      if (Array.isArray(parsed.v) && parsed.v.length === SEQ_TRACKS.length) {
        state.volumes = parsed.v.map((v) => Math.max(0, Math.min(100, Number(v) || 0)));
      }
      if (Array.isArray(parsed.m) && parsed.m.length === SEQ_TRACKS.length) {
        state.mutes = parsed.m.map((m) => Boolean(m));
      }
      state.grid = parsed.g.map((row, r) =>
        Array.from({ length: SEQ_STEPS }, (_, s) => {
          const val = Number(Array.isArray(row) ? row[s] : 0) || 0;
          return SEQ_TRACKS[r].isBass ? Math.max(0, Math.min(SEQ_BASS_NOTES.length, val)) : (val ? 1 : 0);
        })
      );
      clearPresetHighlights();
      return true;
    } catch {
      return false;
    }
  }

  playBtn.addEventListener("click", () => {
    if (isPlaying) stopPlayback();
    else startPlayback();
  });

  bpmInput.addEventListener("input", () => {
    state.bpm = Number(bpmInput.value);
    updateBpmUi();
  });

  // Swing knob drag, scroll, and keyboard interaction
  let knobDrag = null;
  swingKnob.addEventListener("pointerdown", (e) => {
    swingKnob.setPointerCapture(e.pointerId);
    knobDrag = { pointerId: e.pointerId, startY: e.clientY, startX: e.clientX, startSwing: state.swing };
  });
  swingKnob.addEventListener("pointermove", (e) => {
    if (!knobDrag || e.pointerId !== knobDrag.pointerId) return;
    const delta = (knobDrag.startY - e.clientY) + (e.clientX - knobDrag.startX) * 0.5;
    state.swing = Math.max(0, Math.min(60, Math.round(knobDrag.startSwing + delta * 0.45)));
    updateSwingUi();
  });
  const endKnob = (e) => {
    if (!knobDrag || e.pointerId !== knobDrag.pointerId) return;
    knobDrag = null;
  };
  swingKnob.addEventListener("pointerup", endKnob);
  swingKnob.addEventListener("pointercancel", endKnob);
  swingKnob.addEventListener("wheel", (e) => {
    e.preventDefault();
    state.swing = Math.max(0, Math.min(60, state.swing + (e.deltaY < 0 ? 2 : -2)));
    updateSwingUi();
  }, { passive: false });
  swingKnob.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowRight") {
      e.preventDefault();
      state.swing = Math.min(60, state.swing + 2);
      updateSwingUi();
    } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
      e.preventDefault();
      state.swing = Math.max(0, state.swing - 2);
      updateSwingUi();
    }
  });

  root.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = SEQ_PRESETS[btn.dataset.preset];
      if (!preset) return;
      state.bpm = preset.bpm;
      state.swing = preset.swing;
      state.grid = preset.grid.map((row) => row.slice());
      state.mutes = SEQ_TRACKS.map(() => false);
      clearPresetHighlights();
      btn.classList.add("is-active");
      updateBpmUi();
      updateSwingUi();
      refreshGridUi();
    });
  });

  root.querySelector('[data-seq-action="clear"]')?.addEventListener("click", () => {
    clearPresetHighlights();
    state.grid = SEQ_TRACKS.map(() => Array(SEQ_STEPS).fill(0));
    refreshGridUi();
  });

  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      const url = new URL(window.location.href);
      url.searchParams.set("beat", encodeBeat());
      url.hash = "sequencer";
      window.history.replaceState(null, "", url.toString());
      try {
        await navigator.clipboard?.writeText(url.toString());
        shareBtn.textContent = "Copied Link!";
      } catch {
        shareBtn.textContent = "URL Updated!";
      }
      setTimeout(() => {
        shareBtn.textContent = "Share Beat ↗";
      }, 1800);
    });
  }

  buildGridDom();
  tryLoadBeatFromUrl();
  updateBpmUi();
  updateSwingUi();
  refreshGridUi();
}

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  let activeWeekNum;

  if (page === "home") {
    activeWeekNum = bootWeekView(false);
    initHomeExtras(getLatestWeek());
    bootStepSequencer();
  } else if (page === "week") {
    activeWeekNum = bootWeekView(true);
  } else if (page === "archive") {
    bootArchiveView();
  } else if (page === "404") {
    boot404Game();
  }

  initHeader(activeWeekNum);
  initFooter();
  initSfxToggle();
  initCustomCursor();
});

})();
