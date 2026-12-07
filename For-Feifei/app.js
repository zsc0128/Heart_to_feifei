(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const config = window.heartSettings;
  const photos = config.photos;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const stage = $("stage");
  const experience = $("experience");
  let opened = false;
  let current = 0;
  let photoVersion = 0;

  $("wish").textContent = config.wish;
  $("blessing").textContent = config.blessing;
  $("signature").textContent = config.signature;

  const digits = (value) => String(value).padStart(2, "0");
  const placeholder = "assets/photo-placeholder.svg";
  const layers = [$("backdrop-first"), $("backdrop-second")];
  const previews = [$("photo-first"), $("photo-second")];
  const photoButton = $("photo-preview");
  const viewer = $("viewer");
  const autoplay = $("autoplay");
  const interval = Math.max(2000, Number(config.slideInterval) || 5000);
  let layerIndex = 0;
  let currentSource = placeholder;
  let slideTimer;
  let autoPlaying = !motion.matches;

  function updateViewer() {
    $("viewer-image").src = currentSource;
    $("viewer-image").alt = currentSource === placeholder
      ? "星夜照片占位图" : photos[current].alt || "照片 " + digits(current + 1);
    $("viewer-counter").textContent = digits(current + 1) + " / " + digits(photos.length);
  }

  function updateAutoplay() {
    clearTimeout(slideTimer);
    const label = autoPlaying ? "暂停轮播" : "继续轮播";
    autoplay.setAttribute("aria-label", label);
    autoplay.title = label;
    autoplay.querySelector("use").setAttribute("href", autoPlaying ? "#icon-pause" : "#icon-play");
    if (autoPlaying && photos.length > 1 && !document.hidden && !viewer.open) {
      slideTimer = setTimeout(() => showPhoto(current + 1), interval);
    }
  }

  function paintPhoto(source) {
    currentSource = source;
    const previous = layers[layerIndex];
    const previousPreview = previews[layerIndex];
    layerIndex = 1 - layerIndex;
    const incoming = layers[layerIndex];
    const incomingPreview = previews[layerIndex];
    incoming.src = source;
    incomingPreview.src = source;
    incoming.classList.toggle("placeholder", source === placeholder);
    incoming.style.setProperty("--tint", (current * 29) % 110 + "deg");
    previous.classList.remove("current");
    incoming.classList.add("current");
    previousPreview.classList.remove("current");
    incomingPreview.classList.add("current");
    photoButton.setAttribute("aria-label", "查看第 " + (current + 1) + " 张完整照片");
    if (viewer.open) updateViewer();
  }

  function showPhoto(index) {
    if (!photos.length) return;
    current = (index + photos.length) % photos.length;
    const version = ++photoVersion;
    const entry = photos[current];
    const number = digits(current + 1);
    $("counter").textContent = number + " / " + digits(photos.length);
    $("caption").textContent = entry.caption || "";
    currentSource = placeholder;
    if (viewer.open) updateViewer();
    updateAutoplay();

    const image = new Image();
    image.onload = () => { if (version === photoVersion) paintPhoto(image.src); };
    image.onerror = () => { if (version === photoVersion) paintPhoto(placeholder); };
    if (entry.file) image.src = entry.file;
    else paintPhoto(placeholder);
  }

  function openViewer() {
    if (!photos.length || viewer.open) return;
    updateViewer();
    if (viewer.showModal) viewer.showModal();
    else viewer.setAttribute("open", "");
    updateAutoplay();
  }

  function closeViewer() {
    if (viewer.close) viewer.close();
    else {
      viewer.removeAttribute("open");
      updateAutoplay();
    }
  }

  const musicButton = $("music-button");
  const musicPanel = $("music-panel");
  const audio = $("audio");
  const status = $("music-status");
  let manuallyPaused = false;

  function setMusicPanel(visible) {
    musicButton.setAttribute("aria-expanded", String(visible));
    musicPanel.hidden = !visible;
  }

  function updateAudioControls() {
    const paused = audio.paused;
    musicButton.classList.toggle("playing", !paused && !audio.muted);
    $("play").setAttribute("aria-label", paused ? "播放" : "暂停");
    $("play").title = paused ? "播放" : "暂停";
    $("play").querySelector("use").setAttribute("href", paused ? "#icon-play" : "#icon-pause");
    $("mute").setAttribute("aria-label", audio.muted ? "取消静音" : "静音");
    $("mute").title = audio.muted ? "取消静音" : "静音";
    $("mute").querySelector("use").setAttribute("href", audio.muted ? "#icon-mute" : "#icon-volume");
  }

  function playAudio(userGesture = false) {
    audio.play().then(() => {
      status.textContent = "";
    }).catch((error) => {
      if (error.name === "AbortError" || !audio.paused) return;
      status.textContent = error.name === "NotAllowedError"
        ? "点爱心或播放按钮开启音乐。"
        : "音乐暂时无法加载，请检查 music/song.mp3。";
      if (userGesture) setMusicPanel(true);
    });
  }

  audio.src = config.audioFile;
  for (const event of ["play", "pause", "volumechange"]) audio.addEventListener(event, updateAudioControls);
  $("play").addEventListener("click", () => {
    manuallyPaused = !audio.paused;
    if (manuallyPaused) audio.pause();
    else playAudio(true);
  });
  $("mute").addEventListener("click", () => { audio.muted = !audio.muted; });
  playAudio();

  musicButton.addEventListener("click", () => setMusicPanel(musicButton.getAttribute("aria-expanded") !== "true"));
  $("close-music").addEventListener("click", () => { setMusicPanel(false); musicButton.focus(); });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".top-bar") && musicButton.getAttribute("aria-expanded") === "true") {
      setMusicPanel(false);
    }
  });

  let burstStarted = -Infinity;
  function reveal() {
    burstStarted = performance.now();
    if (audio.paused && !manuallyPaused) playAudio(true);
    if (opened) return;
    opened = true;
    const moveFocus = document.activeElement === $("start") || document.activeElement === $("heart-hit");
    experience.classList.add("opened");
    $("start").hidden = true;
    $("heart-hit").setAttribute("aria-label", "点亮星光");
    if (moveFocus) $("heart-hit").focus({ preventScroll: true });
  }

  $("start").addEventListener("click", reveal);
  $("heart-hit").addEventListener("click", reveal);
  $("expand").addEventListener("click", openViewer);
  photoButton.addEventListener("click", openViewer);
  autoplay.addEventListener("click", () => {
    autoPlaying = !autoPlaying;
    updateAutoplay();
  });
  $("close-viewer").addEventListener("click", closeViewer);
  viewer.addEventListener("click", (event) => { if (event.target === viewer) closeViewer(); });
  viewer.addEventListener("close", updateAutoplay);
  document.addEventListener("visibilitychange", updateAutoplay);
  function syncMotion() {
    autoPlaying = !motion.matches;
    updateAutoplay();
  }
  if (motion.addEventListener) motion.addEventListener("change", syncMotion);
  else motion.addListener(syncMotion);
  if (photos.length) {
    $("album").hidden = false;
    $("gallery").hidden = false;
    autoplay.disabled = photos.length < 2;
    showPhoto(0);
  }

  for (const [id, direction] of [["previous", -1], ["next", 1], ["viewer-previous", -1], ["viewer-next", 1]]) {
    $(id).addEventListener("click", () => showPhoto(current + direction));
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && musicButton.getAttribute("aria-expanded") === "true" && !viewer.open) {
      setMusicPanel(false);
      musicButton.focus();
    }
    if (photos.length && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
      showPhoto(current + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });

  for (const surface of [stage, photoButton]) {
    let touchStart;
    let lastSwipe = -Infinity;
    surface.addEventListener("touchstart", (event) => {
      touchStart = photos.length && event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    surface.addEventListener("touchcancel", () => { touchStart = null; });
    surface.addEventListener("touchend", (event) => {
      if (!touchStart) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - touchStart.clientX;
      const dy = touch.clientY - touchStart.clientY;
      touchStart = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        lastSwipe = performance.now();
        showPhoto(current + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });
    surface.addEventListener("click", (event) => {
      if (event.detail && performance.now() - lastSwipe < 400) event.stopImmediatePropagation();
    }, true);
  }

  const tapEffects = $("tap-effects");
  const svgNamespace = "http://www.w3.org/2000/svg";
  const heartColors = ["#f9abc7", "#ffdd9d", "#eee2ff", "#f389ad"];
  document.addEventListener("click", (event) => {
    if (event.detail === 0 || motion.matches || viewer.open ||
        event.target.closest("button:not(#heart-hit), a, dialog, .top-bar")) return;

    const count = 7;
    while (tapEffects.childElementCount > 42 - count) tapEffects.firstElementChild.remove();
    const hearts = document.createDocumentFragment();
    for (let index = 0; index < count; index++) {
      const heart = document.createElement("span");
      const svg = document.createElementNS(svgNamespace, "svg");
      const use = document.createElementNS(svgNamespace, "use");
      svg.setAttribute("viewBox", "0 0 24 24");
      use.setAttribute("href", "#icon-heart");
      svg.append(use);
      heart.append(svg);
      heart.className = "tap-heart";
      const duration = 780 + Math.random() * 440;
      Object.assign(heart.style, { left: event.clientX + "px", top: event.clientY + "px" });
      heart.style.setProperty("--size", 9 + Math.random() * 16 + "px");
      heart.style.setProperty("--life", duration + "ms");
      heart.style.setProperty("--color", heartColors[index % heartColors.length]);
      const drift = (index - (count - 1) / 2) * 18 + (Math.random() - .5) * 12;
      heart.style.setProperty("--dx", drift + "px");
      const vertical = (event.clientY < 105 ? 1 : -1) * (42 + Math.random() * 82);
      heart.style.setProperty("--dy", vertical + "px");
      heart.style.setProperty("--turn", (Math.random() - .5) * 55 + "deg");
      heart.addEventListener("animationend", () => heart.remove(), { once: true });
      hearts.append(heart);
    }
    tapEffects.append(hearts);
  });

  const canvas = $("heart-canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // These points match the heart-shaped click target.
  const segments = [
    [[.5, .901], [.409, .809], [.086, .593], [.086, .352]],
    [[.086, .352], [.086, .119], [.355, .052], [.5, .274]],
    [[.5, .274], [.645, .052], [.914, .119], [.914, .352]],
    [[.914, .352], [.914, .593], [.591, .809], [.5, .901]],
  ];

  function bezier(p, t) {
    const u = 1 - t;
    return [0, 1].map((axis) =>
      u ** 3 * p[0][axis] + 3 * u * u * t * p[1][axis] +
      3 * u * t * t * p[2][axis] + t ** 3 * p[3][axis]);
  }

  const contour = segments.flatMap((segment) =>
    Array.from({ length: 110 }, (_, index) => bezier(segment, index / 110)));
  const shape = new Path2D("M.5 .901 C.409 .809 .086 .593 .086 .352 C.086 .119 .355 .052 .5 .274 C.645 .052 .914 .119 .914 .352 C.914 .593 .591 .809 .5 .901 Z");
  let seed = 681;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const colors = ["#fff2d9", "#f6d6a4", "#f6a5c1", "#df719c", "#b889cf"];
  const particles = Array.from({ length: 690 }, (_, index) => {
    const [x, y] = contour[Math.floor(random() * contour.length)];
    const ring = index < 450;
    const angle = random() * Math.PI * 2;
    const jitter = random() * (ring ? .022 : .095);
    const spread = ring ? 1 : .76 + random() * .38;
    return {
      x: .5 + (x - .5) * spread + Math.cos(angle) * jitter,
      y: .49 + (y - .49) * spread + Math.sin(angle) * jitter,
      fromX: .5 + Math.cos(angle) * (.24 + random() * .48),
      fromY: .48 + Math.sin(angle) * (.23 + random() * .5),
      phase: random() * Math.PI * 2,
      delay: random() * .32,
      radius: .0008 + random() ** 2 * (ring ? .0051 : .0039),
      opacity: (ring ? .42 : .12) + random() * (ring ? .53 : .36),
      color: colors[Math.floor(random() * colors.length)],
    };
  });
  const drifting = Array.from({ length: 110 }, (_, index) => {
    const [x, y] = contour[Math.floor(random() * contour.length)];
    return { x, y, phase: random(), speed: .15 + random() * .18,
      drift: (random() - .5) * .11, r: .001 + random() * .003,
      color: colors[index % colors.length] };
  });
  const burst = Array.from({ length: 132 }, (_, index) => {
    const [x, y] = contour[Math.floor(random() * contour.length)];
    const angle = Math.atan2(y - .49, x - .5) + (random() - .5) * 1.5;
    return { x, y, dx: Math.cos(angle), dy: Math.sin(angle), travel: .045 + random() * .25,
      delay: random() * .12, r: .0018 + random() * .0032, color: colors[index % colors.length] };
  });

  let size = 0;
  let edge = 0;
  let ratio = 1;
  let animation = 0;
  const started = performance.now();

  function draw(now) {
    if (!size) return;
    const time = motion.matches ? 10 : (now - started) / 1000;
    const intro = Math.min(1, time / 1.35);
    const rhythm = time % 2.4;
    const pulse = Math.exp(-((rhythm - .52) ** 2) / .016)
      + .57 * Math.exp(-((rhythm - .82) ** 2) / .02);
    const beat = motion.matches ? 1 : 1 + pulse * .055 + Math.sin(time * 2) * .008;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(ratio, 0, 0, ratio, edge * ratio, edge * ratio);
    ctx.save();
    ctx.translate(size * (1 - beat) * .5, size * (1 - beat) * .49);
    ctx.scale(size * beat, size * beat);

    const aura = ctx.createRadialGradient(.5, .45, .07, .5, .49, .49);
    aura.addColorStop(0, "#d667a63c");
    aura.addColorStop(.64, "#ae5c9e24");
    aura.addColorStop(1, "#ae5c9e00");
    ctx.globalAlpha = opened ? .5 : intro;
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 1, 1);

    ctx.globalAlpha = (.55 + .25 * Number(opened)) * intro;
    ctx.strokeStyle = "#e78aab27";
    ctx.lineWidth = .028;
    ctx.stroke(shape);
    ctx.strokeStyle = "#f8adc07a";
    ctx.lineWidth = .006;
    ctx.stroke(shape);
    ctx.strokeStyle = "#ffddc2cc";
    ctx.lineWidth = .0019;
    ctx.stroke(shape);

    for (const p of particles) {
      const arrival = Math.max(0, Math.min(1, (intro - p.delay) / (1 - p.delay)));
      const move = 1 - (1 - arrival) ** 3;
      const x = p.fromX + (p.x - p.fromX) * move;
      const y = p.fromY + (p.y - p.fromY) * move;
      const shimmer = motion.matches ? .9 : .78 + .22 * Math.sin(time * 2.6 + p.phase);
      ctx.globalAlpha = p.opacity * shimmer * Math.min(1, .32 + arrival * 1.2);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x, y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!motion.matches) {
      for (const p of drifting) {
        const age = (p.phase + time * p.speed) % 1;
        const spread = age * (.43 + pulse * .17);
        const x = p.x + (p.x - .5) * spread + Math.sin(time + p.phase * 6) * p.drift * age;
        const y = p.y + (p.y - .49) * spread - age * .065;
        ctx.globalAlpha = Math.sin(age * Math.PI) * (opened ? .8 : .61) * intro;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.r * (1 - age * .35), 0, Math.PI * 2);
        ctx.fill();
      }
      const elapsed = (now - burstStarted) / 1000;
      if (elapsed >= 0 && elapsed < 1.25) {
        for (const p of burst) {
          const progress = Math.max(0, (elapsed - p.delay) / (1.25 - p.delay));
          const travel = Math.sin(progress * Math.PI) * p.travel;
          ctx.globalAlpha = Math.sin(progress * Math.PI) ** .7;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x + p.dx * travel, p.y + p.dy * travel, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    for (const [x, y, r, phase] of [[.19, .24, .017, 1], [.804, .23, .014, 2],
      [.875, .46, .015, 5], [.27, .66, .013, 3], [.65, .765, .013, 4], [.52, .88, .018, 6]]) {
      ctx.globalAlpha = intro * (motion.matches ? .8 : .76 + .24 * Math.sin(time * 2 + phase));
      ctx.fillStyle = "#fff0cb";
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + r * .12, y - r * .12, x + r * .64, y);
      ctx.quadraticCurveTo(x + r * .12, y + r * .12, x, y + r);
      ctx.quadraticCurveTo(x - r * .12, y + r * .12, x - r * .64, y);
      ctx.quadraticCurveTo(x - r * .12, y - r * .12, x, y - r);
      ctx.fill();
    }
    ctx.restore();
  }

  function frame(now) {
    draw(now);
    animation = (document.hidden || motion.matches) ? 0 : requestAnimationFrame(frame);
  }

  function refresh() {
    cancelAnimationFrame(animation);
    frame(performance.now());
  }

  function resize() {
    size = stage.getBoundingClientRect().width;
    const canvasSize = canvas.getBoundingClientRect().width;
    // Leave room around the heart so the burst can extend past the button.
    edge = (canvasSize - size) / 2;
    ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvasSize * ratio);
    canvas.height = canvas.width;
    refresh();
  }

  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage);
  else window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", refresh);
  if (motion.addEventListener) motion.addEventListener("change", refresh);
  else motion.addListener(refresh);
  $("start").addEventListener("click", refresh);
  $("heart-hit").addEventListener("click", refresh);
  resize();
})();
