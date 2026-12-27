(() => {
  const lobby = document.getElementById("map-lobby");
  const viewport = document.getElementById("map-viewport");
  const camera = document.getElementById("map-camera");
  const route = document.getElementById("map-route");
  const nodes = document.getElementById("map-nodes");
  const pin = document.getElementById("map-pin");
  const resume = document.getElementById("map-resume");
  const progress = document.getElementById("map-progress");
  const skip = document.getElementById("skip-warp");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const svgNS = "http://www.w3.org/2000/svg";

  // 24 winding stops placed across the green walkable area of assets/nakhon-island.png (x%, y%)
  const ISLAND_COORDS = [
    { x: 18, y: 69 }, { x: 25, y: 74 }, { x: 34, y: 77 }, { x: 44, y: 75 },
    { x: 54, y: 73 }, { x: 64, y: 70 }, { x: 74, y: 65 }, { x: 82, y: 58 },
    { x: 80, y: 49 }, { x: 71, y: 46 }, { x: 61, y: 52 }, { x: 52, y: 57 },
    { x: 42, y: 61 }, { x: 32, y: 59 }, { x: 24, y: 53 }, { x: 29, y: 44 },
    { x: 39, y: 41 }, { x: 49, y: 43 }, { x: 59, y: 38 }, { x: 68, y: 33 },
    { x: 77, y: 31 }, { x: 69, y: 24 }, { x: 57, y: 26 }, { x: 46, y: 30 }
  ];

  let buttons = [];
  let segments = [];
  let coordinates = [];
  let pending = null;

  function defaultCoords(index) {
    if (index < ISLAND_COORDS.length) return ISLAND_COORDS[index];
    const row = Math.floor(index / 4);
    const col = index % 4;
    const slot = row % 2 ? 3 - col : col;
    return { x: [20, 40, 60, 80][slot], y: Math.min(82, 26 + row * 10) };
  }

  function distributeCoords(total) {
    if (total <= 0) return [];
    if (total === 1) return [{ x: 52, y: 52 }];
    if (total === ISLAND_COORDS.length) return ISLAND_COORDS.slice();

    const segLengths = [];
    let totalLen = 0;
    for (let i = 1; i < ISLAND_COORDS.length; i++) {
      const dx = ISLAND_COORDS[i].x - ISLAND_COORDS[i - 1].x;
      const dy = ISLAND_COORDS[i].y - ISLAND_COORDS[i - 1].y;
      const len = Math.hypot(dx, dy);
      segLengths.push(len);
      totalLen += len;
    }

    const out = [];
    for (let k = 0; k < total; k++) {
      const target = (k / (total - 1)) * totalLen;
      let acc = 0;
      let segIdx = 0;
      while (segIdx < segLengths.length - 1 && acc + segLengths[segIdx] < target) {
        acc += segLengths[segIdx];
        segIdx++;
      }
      const segLen = segLengths[segIdx] || 1;
      const t = Math.max(0, Math.min(1, (target - acc) / segLen));
      const a = ISLAND_COORDS[segIdx];
      const b = ISLAND_COORDS[segIdx + 1];
      out.push({
        x: Number((a.x + (b.x - a.x) * t).toFixed(2)),
        y: Number((a.y + (b.y - a.y) * t).toFixed(2))
      });
    }
    return out;
  }

  function drawPath(d, className) {
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", d);
    path.setAttribute("class", className);
    route.appendChild(path);
    return path;
  }

  function render({ stages, getStatus, stars, readCount, resumeIndex, currentIndex, onSelect }) {
    if (!Array.isArray(stages) || !stages.length) return;
    const safeResume = Math.max(0, Math.min(resumeIndex, stages.length - 1));
    coordinates = distributeCoords(stages.length);
    route.setAttribute("viewBox", "0 0 1000 750");
    route.setAttribute("preserveAspectRatio", "none");
    route.replaceChildren();
    nodes.replaceChildren();
    segments = [];

    for (let i = 1; i < coordinates.length; i++) {
      const a = coordinates[i - 1];
      const b = coordinates[i];
      const ax = a.x * 10;
      const ay = a.y * 7.5;
      const bx = b.x * 10;
      const by = b.y * 7.5;
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5;
      const dx = bx - ax;
      const dy = by - ay;
      const cx = mx - dy * 0.14;
      const cy = my + dx * 0.14;
      const d = `M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)}, ${bx.toFixed(1)} ${by.toFixed(1)}`;
      drawPath(d, "map-track-shadow");
      segments.push(drawPath(d, `map-track ${getStatus(i) === "locked" ? "" : "is-open"}`));
    }

    buttons = stages.map((stage, index) => {
      const status = getStatus(index);
      const count = stars[stage.id] || 0;
      const isFrontier = index === safeResume;
      const button = document.createElement("button");
      button.className = "map-stop" + (isFrontier ? " is-frontier" : "");
      button.type = "button";
      button.dataset.status = status;
      button.dataset.pageType = stage.pageType;
      button.style.left = coordinates[index].x + "%";
      button.style.top = coordinates[index].y + "%";
      button.disabled = status === "locked";
      if (index === currentIndex) button.setAttribute("aria-current", "step");
      button.setAttribute("aria-label", `ด่าน ${index + 1} ${stage.title} · ${statusText(status)} · ${count} ดาว`);
      button.innerHTML =
        '<span class="stop-token"><span></span><i class="stop-lock" aria-hidden="true"></i></span>' +
        '<span class="stop-caption" aria-hidden="true"></span>' +
        '<span class="stop-title" aria-hidden="true"></span>';
      button.querySelector(".stop-token span").textContent = String(index + 1).padStart(2, "0");

      const caption = button.querySelector(".stop-caption");
      const hasChallenge = Boolean(stage.quiz || stage.minigame);
      caption.textContent = hasChallenge
        ? (status === "completed" ? `${count} ดาว` : status === "unlocked" ? (stage.minigame ? "มินิเกม" : "ควิซ") : "")
        : (status === "completed" ? "ผ่าน" : "");
      caption.hidden = status === "locked" || !caption.textContent;

      button.querySelector(".stop-title").textContent = `${index + 1}. ${stage.title}`;
      button.addEventListener("click", () => onSelect(index));
      nodes.appendChild(button);
      return button;
    });

    const quizStages = stages.filter((stage) => Boolean(stage.quiz || stage.minigame));
    const totalStars = stages.reduce((sum, stage) => sum + (stars[stage.id] || 0), 0);
    const quizPassed = quizStages.filter((stage) => Boolean(stars[stage.id])).length;
    const allDone = quizStages.length > 0 ? quizPassed === quizStages.length : readCount === stages.length;

    progress.innerHTML =
      '<div><strong></strong><span>อ่านแล้ว</span></div>' +
      '<div><strong></strong><span>ผ่านควิซ</span></div>' +
      '<div><strong></strong><span>ดาวสะสม</span></div>';
    const figures = progress.querySelectorAll("strong");
    figures[0].textContent = `${readCount}/${stages.length}`;
    figures[1].textContent = `${quizPassed}/${quizStages.length}`;
    figures[2].textContent = `${totalStars}/${quizStages.length * 3}`;

    resume.textContent = allDone ? "ทบทวนด่านสุดท้าย" :
      (readCount > 0 || quizPassed > 0) ? `ไปด่าน ${safeResume + 1}` : "เริ่มด่าน 1";
    document.getElementById("map-next-index").textContent = allDone ? "อ่านครบทุกด่านแล้ว" : `ด่านถัดไป (หน้า ${safeResume + 1})`;
    document.getElementById("map-next-title").textContent = stages[safeResume].title;
    resume.onclick = () => onSelect(safeResume);
  }

  function statusText(status) {
    return { locked: "ยังล็อก", unlocked: "เปิดให้อ่าน", completed: "ผ่านแล้ว" }[status];
  }

  function center() {
    // Whole island fits inside the viewport, no vertical scrolling needed
  }

  function getZoom(index) {
    const token = buttons[index]?.querySelector(".stop-token")?.getBoundingClientRect();
    if (!token) return "scale(1.8)";
    const layer = camera.getBoundingClientRect();
    const area = viewport.getBoundingClientRect();
    const x = token.left + token.width / 2;
    const y = token.top + token.height / 2;
    camera.style.transformOrigin = `${x - layer.left}px ${y - layer.top}px`;
    return `translate(${area.left + area.width / 2 - x}px,${area.top + area.height / 2 - y}px) scale(2.8)`;
  }

  async function warp(index, inward, signal) {
    const scale = getZoom(index);
    const start = inward ? { transform: "none", opacity: 1 } : { transform: scale, opacity: 0.2 };
    const end = inward ? { transform: scale, opacity: 0.2 } : { transform: "none", opacity: 1 };
    const animation = camera.animate([start, end], { duration: inward ? 430 : 360, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" });
    const cancel = () => animation.cancel();
    signal.addEventListener("abort", cancel, { once: true });
    try {
      await animation.finished;
    } catch (error) {
      if (!signal.aborted) throw error;
    } finally {
      signal.removeEventListener("abort", cancel);
      animation.cancel();
    }
  }

  function trace(from, to, signal) {
    const steps = segments.slice(Math.min(from, to), Math.max(from, to));
    if (to < from) steps.reverse();
    const lengths = steps.map((step) => step.getTotalLength());
    const distance = lengths.reduce((sum, length) => sum + length, 0);
    steps.forEach((step) => step.classList.add("is-tracing"));
    pin.hidden = false;
    return new Promise((resolve) => {
      const started = performance.now();
      let frame;
      const finish = () => {
        cancelAnimationFrame(frame);
        signal.removeEventListener("abort", finish);
        steps.forEach((step) => step.classList.remove("is-tracing"));
        pin.hidden = true;
        resolve();
      };
      const update = (now) => {
        const fraction = Math.min(1, (now - started) / 380);
        let remaining = distance * fraction;
        let stepIndex = 0;
        while (stepIndex < steps.length - 1 && remaining > lengths[stepIndex]) {
          remaining -= lengths[stepIndex++];
        }
        const offset = to > from ? remaining : lengths[stepIndex] - remaining;
        const point = steps[stepIndex].getPointAtLength(offset);
        pin.style.left = point.x / 10 + "%";
        pin.style.top = point.y / 7.5 + "%";
        if (fraction < 1) frame = requestAnimationFrame(update);
        else finish();
      };
      signal.addEventListener("abort", finish, { once: true });
      frame = requestAnimationFrame(update);
    });
  }

  async function travel(from, to, onRevealMap) {
    if (pending || motion.matches || !camera.animate) return;
    pending = new AbortController();
    const { signal } = pending;
    lobby.classList.add("is-travelling");
    lobby.inert = true;
    skip.hidden = false;
    skip.focus({ preventScroll: true });
    try {
      onRevealMap();
      if (from !== null) {
        await warp(from, false, signal);
        if (to !== null && to !== from && !signal.aborted) await trace(from, to, signal);
      }
      if (to !== null && !signal.aborted) {
        await warp(to, true, signal);
      }
    } finally {
      lobby.inert = false;
      lobby.classList.remove("is-travelling");
      skip.hidden = true;
      pending = null;
    }
  }

  skip.addEventListener("click", () => pending?.abort());
  motion.addEventListener("change", () => { if (motion.matches) pending?.abort(); });
  window.StageMap = { render, travel, center, defaultCoords, statusText, motion, focus: (index) => buttons[index]?.focus({ preventScroll: true }) };
})();
