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
  let buttons = [];
  let segments = [];
  let coordinates = [];
  let mapHeight = 0;
  let pending = null;

  function defaultCoords(index) {
    const row = Math.floor(index / 4);
    const col = index % 4;
    const slot = row % 2 ? 3 - col : col;
    return { x: [14, 38, 62, 86][slot], y: 110 + row * 148 + [0, 34, 13, 45][slot] };
  }

  function drawPath(d, className) {
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", d);
    path.setAttribute("class", className);
    route.appendChild(path);
    return path;
  }

  function render({ stages, getStatus, stars, readCount, resumeIndex, currentIndex, onSelect }) {
    const viewScroll = viewport.scrollTop;
    coordinates = stages.map((stage, index) => stage.mapCoords || defaultCoords(index));
    mapHeight = Math.max(...coordinates.map(({ y }) => y)) + 105;
    camera.style.height = mapHeight + "px";
    route.setAttribute("viewBox", `0 0 1000 ${mapHeight}`);
    route.setAttribute("preserveAspectRatio", "none");
    route.replaceChildren();
    nodes.replaceChildren();
    segments = [];

    for (let i = 1; i < coordinates.length; i++) {
      const a = coordinates[i - 1];
      const b = coordinates[i];
      const middleX = (a.x + b.x) * 5;
      const d = a.x === b.x
        ? `M ${a.x * 10} ${a.y} C ${a.x * 10 + (a.x > 50 ? 115 : -115)} ${a.y + 37}, ${b.x * 10 + (b.x > 50 ? 115 : -115)} ${b.y - 38}, ${b.x * 10} ${b.y}`
        : `M ${a.x * 10} ${a.y} C ${middleX} ${a.y}, ${middleX} ${b.y}, ${b.x * 10} ${b.y}`;
      drawPath(d, "map-track-shadow");
      segments.push(drawPath(d, `map-track ${getStatus(i) === "locked" ? "" : "is-open"}`));
    }

    buttons = stages.map((stage, index) => {
      const status = getStatus(index);
      const count = stars[stage.id] || 0;
      const button = document.createElement("button");
      button.className = "map-stop";
      button.type = "button";
      button.dataset.status = status;
      button.dataset.pageType = stage.pageType;
      button.style.left = coordinates[index].x + "%";
      button.style.top = coordinates[index].y + "px";
      button.disabled = status === "locked";
      if (index === currentIndex) button.setAttribute("aria-current", "step");
      button.setAttribute("aria-label", `ด่าน ${index + 1} ${stage.title} · ${statusText(status)} · ${count} ดาว`);
      button.innerHTML = '<span class="stop-token"><span></span><i class="stop-lock" aria-hidden="true"></i></span><span class="stop-caption" aria-hidden="true"></span><span class="stop-title" aria-hidden="true"></span>';
      button.querySelector(".stop-token span").textContent = String(index + 1).padStart(2, "0");
      const caption = button.querySelector(".stop-caption");
      const hasChallenge = Boolean(stage.quiz || stage.minigame);
      caption.textContent = hasChallenge
        ? (status === "completed" ? `${count} ★` : status === "unlocked" ? (stage.minigame ? "มินิเกม 🥄" : "ทำควิซ") : "")
        : (status === "completed" ? "อ่านแล้ว ✓" : status === "unlocked" ? "อ่านหน้านี้" : "");
      caption.hidden = status === "locked";
      button.querySelector(".stop-title").textContent = stage.title;
      button.addEventListener("click", () => onSelect(index));
      nodes.appendChild(button);
      return button;
    });

    const quizStages = stages.filter((stage) => Boolean(stage.quiz || stage.minigame));
    const totalStars = stages.reduce((sum, stage) => sum + (stars[stage.id] || 0), 0);
    const quizPassed = quizStages.filter((stage) => Boolean(stars[stage.id])).length;
    const allDone = quizStages.length > 0 ? quizPassed === quizStages.length : readCount === stages.length;
    progress.innerHTML = '<div><strong></strong><span>อ่านแล้ว</span></div><div><strong></strong><span>ผ่านควิซ</span></div><div><strong></strong><span>ดาวสะสม</span></div>';
    const figures = progress.querySelectorAll("strong");
    figures[0].textContent = `${readCount}/${stages.length}`;
    figures[1].textContent = `${quizPassed}/${quizStages.length}`;
    figures[2].textContent = `${totalStars}/${quizStages.length * 3}`;
    resume.textContent = allDone ? "ทบทวนด่านสุดท้าย →" :
      (readCount > 0 || quizPassed > 0) ? `อ่านต่อ · หน้า ${resumeIndex + 1} →` : "เริ่มหน้า 1 →";
    document.getElementById("map-next-index").textContent = allDone ? "อ่านครบแล้ว" : `หน้าถัดไป · ${resumeIndex + 1}`;
    document.getElementById("map-next-title").textContent = stages[resumeIndex].title;
    resume.onclick = () => onSelect(resumeIndex);
    viewport.scrollTop = viewScroll;
  }

  function statusText(status) {
    return { locked: "ยังล็อก", unlocked: "เปิดให้อ่าน", completed: "ผ่านแล้ว" }[status];
  }

  function scrollFor(y) {
    return Math.max(0, Math.min(y - viewport.clientHeight / 2, mapHeight - viewport.clientHeight));
  }

  function center(index) {
    viewport.scrollTop = scrollFor(coordinates[index].y);
  }

  function getZoom(index) {
    const token = buttons[index].querySelector(".stop-token").getBoundingClientRect();
    const layer = camera.getBoundingClientRect();
    const area = viewport.getBoundingClientRect();
    const x = token.left + token.width / 2;
    const y = token.top + token.height / 2;
    camera.style.transformOrigin = `${x - layer.left}px ${y - layer.top}px`;
    return `translate(${area.left + area.width / 2 - x}px,${area.top + area.height / 2 - y}px) scale(3.3)`;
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
        pin.style.top = point.y + "px";
        viewport.scrollTop = scrollFor(point.y);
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
        center(from);
        await warp(from, false, signal);
        if (to !== null && to !== from && !signal.aborted) await trace(from, to, signal);
      }
      if (to !== null && !signal.aborted) {
        center(to);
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
