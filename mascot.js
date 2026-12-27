/**
 * mascot.js — "น้องมังคุด" Interactive Physics-Based SVG Rig Mascot
 * Reusable Vanilla JS module (zero external dependencies)
 */
(() => {
  const VISIBILITY_KEY = "nakhon_popup_ebook_mascot_visible";
  const W = 92;
  const H = 112;
  const HALF_W = W / 2;

  const STATES = {
    IDLE: "IDLE",
    WALKING: "WALKING",
    RUNNING: "RUNNING",
    GRABBED: "GRABBED",
    DRAGGING: "DRAGGING",
    FALLING: "FALLING",
    LANDING: "LANDING",
    RECOVERING: "RECOVERING",
    WAVING: "WAVING",
    SLEEPING: "SLEEPING",
    HAPPY: "HAPPY",
    SURPRISED: "SURPRISED",
    JUMPING_TURN: "JUMPING_TURN",
    PULLING_PAGE: "PULLING_PAGE"
  };

  const PHRASES = {
    greet: ["สวัสดีครับ!", "ยินดีต้อนรับสู่เมืองคอน!", "มีอะไรให้ช่วยบอกนะ!"],
    grab: ["อ๊ะ! จะพาไปไหน?", "อุ๊ย! ลอยแล้ว!", "ว๊ากกก!"],
    dropHard: ["โอ๊ย! มึนเลย", "จุกมังคุดเกือบหลุด!", "ตึง! เจ็บก้นนิดนึง"],
    happy: ["เย้! หรอยจัง!", "สนุกจังเลย!", "ฮูเร่!"],
    quizOk: ["เก่งมาก! หรอยจัง!", "ผ่านด่านแล้วเย้!", "สุดยอดเลยครับ!"],
    quizWrong: ["ไม่เป็นไร ลองอีกทีนะ!", "เกือบถูกแล้ว สู้ ๆ!", "ลองคิดดูอีกครั้งนะ"],
    popupTurn: ["วู้ววว ข้ามหน้าแล้ว!", "ฟิ้ว~ ไปหน้าต่อไป!"],
    paperTurn: ["ฮึบ! เปิดหน้าถัดไป!", "ช่วยดึงให้นะ!"],
    sleep: ["ขอพักแป๊บนึงนะ", "ง่วงจัง... Zzz"]
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function buildSvgMarkup() {
    // Proportions faithfully traced from น้องมังคุด turnaround reference sheet (viewBox 0 0 120 146)
    return `
      <svg class="mascot-svg" viewBox="0 0 120 146" aria-hidden="true">
        <defs>
          <radialGradient id="mg-skin" cx="46%" cy="38%" r="62%">
            <stop offset="0%" stop-color="#c39abc" />
            <stop offset="100%" stop-color="#a2769d" />
          </radialGradient>
          <linearGradient id="mg-calyx" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#a6d680" />
            <stop offset="100%" stop-color="#84ba60" />
          </linearGradient>
          <linearGradient id="mg-shirt" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fff6dc" />
            <stop offset="100%" stop-color="#f2dfb8" />
          </linearGradient>
          <linearGradient id="mg-sash" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#f7ca72" />
            <stop offset="100%" stop-color="#e5ae4d" />
          </linearGradient>
          <linearGradient id="mg-pants" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#c79582" />
            <stop offset="100%" stop-color="#a67461" />
          </linearGradient>
        </defs>

        <g class="mg-rig" transform="translate(60, 140)">
          <!-- Legs (articulated at hip) -->
          <g class="mg-legs" transform="translate(0, -28)">
            <g class="mg-leg-left" transform="translate(-10, 0)">
              <path d="M-9,0 C-10,10 -12,16 -12,20 L-1,20 C1,16 3,10 3,0 Z" fill="url(#mg-pants)" stroke="#6d3f34" stroke-width="2.6" stroke-linejoin="round" />
              <rect x="-11.5" y="17.5" width="11" height="4" rx="1.5" fill="#f7f4ec" stroke="#6d3f34" stroke-width="2" />
              <path d="M-21,25 C-21,20 -14,19 -2,20 L0,26 C0,28 -3,28.5 -10,28.5 C-18,28.5 -21,27.5 -21,25 Z" fill="#554f4f" stroke="#6d3f34" stroke-width="2.4" stroke-linejoin="round" />
            </g>
            <g class="mg-leg-right" transform="translate(10, 0)">
              <path d="M9,0 C10,10 12,16 12,20 L1,20 C-1,16 -3,10 -3,0 Z" fill="url(#mg-pants)" stroke="#6d3f34" stroke-width="2.6" stroke-linejoin="round" />
              <rect x="0.5" y="17.5" width="11" height="4" rx="1.5" fill="#f7f4ec" stroke="#6d3f34" stroke-width="2" />
              <path d="M21,25 C21,20 14,19 2,20 L0,26 C0,28 3,28.5 10,28.5 C18,28.5 21,27.5 21,25 Z" fill="#554f4f" stroke="#6d3f34" stroke-width="2.4" stroke-linejoin="round" />
            </g>
            <!-- Chong Kraben center pleat -->
            <path class="mg-pleat-front" d="M-4,0 L4,0 L2,14 L-2,14 Z" fill="#b48371" stroke="#6d3f34" stroke-width="2" stroke-linejoin="round" />
          </g>

          <!-- Arms (behind torso collar slightly) -->
          <g class="mg-arm-left" transform="translate(-14, -52)">
            <path d="M0,0 L-16,14 L-10,20 L4,8 Z" fill="url(#mg-shirt)" stroke="#6d3f34" stroke-width="2.6" stroke-linejoin="round" />
            <circle cx="-17" cy="20" r="6.8" fill="url(#mg-skin)" stroke="#6d3f34" stroke-width="2.5" />
            <circle cx="-12.5" cy="18.2" r="2.6" fill="#b58bb0" stroke="#6d3f34" stroke-width="1.8" />
          </g>
          <g class="mg-arm-right" transform="translate(14, -52)">
            <path d="M0,0 L16,14 L10,20 L-4,8 Z" fill="url(#mg-shirt)" stroke="#6d3f34" stroke-width="2.6" stroke-linejoin="round" />
            <circle cx="17" cy="20" r="6.8" fill="url(#mg-skin)" stroke="#6d3f34" stroke-width="2.5" />
            <circle cx="12.5" cy="18.2" r="2.6" fill="#b58bb0" stroke="#6d3f34" stroke-width="1.8" />
          </g>

          <!-- Torso (Thai cream shirt + golden sash + bow) -->
          <g class="mg-torso" transform="translate(0, -56)">
            <path d="M-14,4 C-14,0 -8,-2 0,-2 C8,-2 14,0 14,4 L15,30 L-15,30 Z" fill="url(#mg-shirt)" stroke="#6d3f34" stroke-width="2.6" stroke-linejoin="round" />
            <!-- Front shirt details -->
            <g class="mg-torso-front">
              <path d="M-8,1 Q0,5 8,1" fill="none" stroke="#6d3f34" stroke-width="2" />
              <line x1="0" y1="3" x2="0" y2="20" stroke="#6d3f34" stroke-width="1.6" />
              <circle cx="3.2" cy="8.5" r="1.35" fill="#fffaf0" stroke="#6d3f34" stroke-width="1.1" />
              <circle cx="3.2" cy="14" r="1.35" fill="#fffaf0" stroke="#6d3f34" stroke-width="1.1" />
              <!-- Golden waist sash & bow -->
              <rect x="-15" y="18" width="30" height="8.5" rx="3" fill="url(#mg-sash)" stroke="#6d3f34" stroke-width="2.2" />
              <path d="M-2,22 C-9,15 -14,19 -11,24 C-9,26 -4,25 -2,22 Z" fill="#f7ca72" stroke="#6d3f34" stroke-width="1.9" />
              <path d="M2,22 C9,15 14,19 11,24 C9,26 4,25 2,22 Z" fill="#f7ca72" stroke="#6d3f34" stroke-width="1.9" />
              <path d="M-2,24 L-8,35 L-2,36 L1,25 Z" fill="#efc063" stroke="#6d3f34" stroke-width="1.8" stroke-linejoin="round" />
              <path d="M2,24 L8,34 L3,35 L0,25 Z" fill="#efc063" stroke="#6d3f34" stroke-width="1.8" stroke-linejoin="round" />
              <ellipse cx="0" cy="22.3" rx="3.5" ry="3.2" fill="#f9d282" stroke="#6d3f34" stroke-width="1.9" />
            </g>
            <!-- Back shirt details -->
            <g class="mg-torso-back" style="display:none">
              <rect x="-15" y="18" width="30" height="8.5" rx="3" fill="url(#mg-sash)" stroke="#6d3f34" stroke-width="2.2" />
              <line x1="0" y1="26.5" x2="0" y2="33" stroke="#6d3f34" stroke-width="1.6" />
            </g>
          </g>

          <!-- Head (mangosteen face + calyx + springy stem) -->
          <g class="mg-head" transform="translate(0, -58)">
            <!-- Ears -->
            <ellipse cx="-30" cy="-28" rx="6.5" ry="8" fill="#a2769d" stroke="#6d3f34" stroke-width="2.6" />
            <ellipse cx="30" cy="-28" rx="6.5" ry="8" fill="#a2769d" stroke="#6d3f34" stroke-width="2.6" />

            <!-- Face base -->
            <path d="M-30,-34 C-32,-56 -18,-66 0,-66 C18,-66 32,-56 30,-34 C32,-12 22,2 0,2 C-22,2 -32,-12 -30,-34 Z" fill="url(#mg-skin)" stroke="#6d3f34" stroke-width="2.8" />

            <!-- Front face features -->
            <g class="mg-face-front">
              <!-- Rosy cheeks -->
              <ellipse cx="-17" cy="-16" rx="5.5" ry="2.7" fill="#ebb0c2" opacity="0.88" />
              <ellipse cx="17" cy="-16" rx="5.5" ry="2.7" fill="#ebb0c2" opacity="0.88" />

              <!-- Eyes (open / blinking / expressions) -->
              <g class="mg-eyes-open">
                <g class="mg-eye-left" transform="translate(-13, -25)">
                  <ellipse cx="0" cy="0" rx="7.2" ry="8.4" fill="#ffffff" stroke="#6d3f34" stroke-width="2" />
                  <g class="mg-pupil-left">
                    <circle cx="0.6" cy="0.4" r="4.1" fill="#5e3729" />
                    <circle cx="-1" cy="-1.6" r="1.6" fill="#ffffff" />
                  </g>
                </g>
                <g class="mg-eye-right" transform="translate(13, -25)">
                  <ellipse cx="0" cy="0" rx="7.2" ry="8.4" fill="#ffffff" stroke="#6d3f34" stroke-width="2" />
                  <g class="mg-pupil-right">
                    <circle cx="-0.6" cy="0.4" r="4.1" fill="#5e3729" />
                    <circle cx="-1.9" cy="-1.6" r="1.6" fill="#ffffff" />
                  </g>
                </g>
              </g>

              <g class="mg-eyes-blink" style="display:none">
                <path d="M-20,-24 Q-13,-20 -6,-24" fill="none" stroke="#5e3729" stroke-width="2.5" stroke-linecap="round" />
                <path d="M6,-24 Q13,-20 20,-24" fill="none" stroke="#5e3729" stroke-width="2.5" stroke-linecap="round" />
              </g>

              <g class="mg-eyes-happy" style="display:none">
                <path d="M-20,-23 Q-13,-31 -6,-23" fill="none" stroke="#5e3729" stroke-width="2.6" stroke-linecap="round" />
                <path d="M6,-23 Q13,-31 20,-23" fill="none" stroke="#5e3729" stroke-width="2.6" stroke-linecap="round" />
              </g>

              <g class="mg-eyes-dizzy" style="display:none">
                <path d="M-17,-28 L-9,-20 M-9,-28 L-17,-20" stroke="#5e3729" stroke-width="2.4" stroke-linecap="round" />
                <path d="M9,-28 L17,-20 M17,-28 L9,-20" stroke="#5e3729" stroke-width="2.4" stroke-linecap="round" />
              </g>

              <g class="mg-eyes-effort" style="display:none">
                <path d="M-20,-27 L-7,-23 L-20,-20" fill="none" stroke="#5e3729" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
                <path d="M20,-27 L7,-23 L20,-20" fill="none" stroke="#5e3729" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
              </g>

              <!-- Brows -->
              <path d="M-16,-36 Q-12,-38 -8,-36" fill="none" stroke="#6d3f34" stroke-width="1.9" stroke-linecap="round" />
              <path d="M8,-36 Q12,-38 16,-36" fill="none" stroke="#6d3f34" stroke-width="1.9" stroke-linecap="round" />

              <!-- Mouths -->
              <path class="mg-mouth-neutral" d="M-6,-10 Q0,-6 6,-10" fill="none" stroke="#6d3f34" stroke-width="2.2" stroke-linecap="round" />
              <path class="mg-mouth-happy" style="display:none" d="M-8,-12 Q0,-2 8,-12 Z" fill="#e68a98" stroke="#6d3f34" stroke-width="2" stroke-linejoin="round" />
              <ellipse class="mg-mouth-surprised" style="display:none" cx="0" cy="-9" rx="5.2" ry="6.2" fill="#8b4656" stroke="#6d3f34" stroke-width="2" />
              <path class="mg-mouth-dizzy" style="display:none" d="M-7,-9 Q-3,-13 0,-9 T7,-9" fill="none" stroke="#6d3f34" stroke-width="2.2" stroke-linecap="round" />
              <path class="mg-mouth-effort" style="display:none" d="M-7,-10 L7,-10 L4,-6 L-4,-6 Z" fill="#ffffff" stroke="#6d3f34" stroke-width="1.9" stroke-linejoin="round" />
              <path class="mg-mouth-sleep" style="display:none" d="M-3.5,-9.5 Q0,-7.5 3.5,-9.5" fill="none" stroke="#6d3f34" stroke-width="1.9" stroke-linecap="round" />
            </g>

            <!-- Green 4-lobed mangosteen calyx cap -->
            <g class="mg-calyx">
              <!-- Springy curved stem -->
              <g class="mg-stem" transform="translate(0, -64)">
                <path d="M-5,4 C-4,-8 4,-16 14,-19 L18,-12 C9,-10 5,-4 5,4 Z" fill="#689f48" stroke="#6d3f34" stroke-width="2.5" stroke-linejoin="round" />
                <ellipse cx="16.5" cy="-15.5" rx="3.2" ry="4.4" transform="rotate(-24 16.5 -15.5)" fill="#b9dc90" stroke="#6d3f34" stroke-width="2" />
              </g>
              <!-- Outer calyx lobes -->
              <path d="M-12,-64 C-26,-67 -34,-54 -32,-42 C-31,-36 -25,-34 -18,-37 C-12,-39 -9,-46 -12,-64 Z" fill="url(#mg-calyx)" stroke="#6d3f34" stroke-width="2.6" stroke-linejoin="round" />
              <path d="M12,-64 C26,-67 34,-54 32,-42 C31,-36 25,-34 18,-37 C12,-39 9,-46 12,-64 Z" fill="url(#mg-calyx)" stroke="#6d3f34" stroke-width="2.6" stroke-linejoin="round" />
              <!-- Inner front/center calyx lobes -->
              <path d="M-16,-60 C-18,-44 -14,-35 -2,-35 C2,-35 2,-45 0,-64 C-6,-67 -13,-65 -16,-60 Z" fill="url(#mg-calyx)" stroke="#6d3f34" stroke-width="2.6" stroke-linejoin="round" />
              <path d="M16,-60 C18,-44 14,-35 2,-35 C-2,-35 -2,-45 0,-64 C6,-67 13,-65 16,-60 Z" fill="url(#mg-calyx)" stroke="#6d3f34" stroke-width="2.6" stroke-linejoin="round" />
              <!-- Soft calyx highlight -->
              <ellipse cx="-8" cy="-56" rx="4.5" ry="2.2" transform="rotate(-20 -8 -56)" fill="#c7e89f" opacity="0.7" />
              <ellipse cx="9" cy="-55" rx="4" ry="2" transform="rotate(20 9 -55)" fill="#c7e89f" opacity="0.6" />
            </g>
          </g>
        </g>
      </svg>
    `;
  }

  function loadVisible() {
    try {
      const saved = localStorage.getItem(VISIBILITY_KEY);
      if (saved === "0" || saved === "false") return false;
    } catch {}
    return true;
  }

  function create({ getHabitat, onVisibilityChange } = {}) {
    const reduceQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const reduced = () => Boolean(reduceQuery?.matches);

    // Build DOM elements
    const layer = document.createElement("div");
    layer.className = "mascot-layer";
    layer.setAttribute("aria-hidden", "false");

    const shadowEl = document.createElement("div");
    shadowEl.className = "mascot-shadow";

    const particlesEl = document.createElement("div");
    particlesEl.className = "mascot-particles";

    const actor = document.createElement("button");
    actor.type = "button";
    actor.className = "mascot-actor";
    actor.setAttribute("aria-label", "น้องมังคุด มาสคอตประจำหนังสือ คลิกเพื่อทักทาย หรือลากเพื่อยกเล่น");
    actor.innerHTML = buildSvgMarkup();

    const bubble = document.createElement("div");
    bubble.className = "mascot-bubble";
    bubble.setAttribute("role", "status");
    bubble.setAttribute("aria-live", "polite");

    layer.append(shadowEl, particlesEl, actor, bubble);
    document.body.appendChild(layer);

    // Cache SVG part handles
    const q = (sel) => actor.querySelector(sel);
    const parts = {
      rig: q(".mg-rig"),
      head: q(".mg-head"),
      calyx: q(".mg-calyx"),
      stem: q(".mg-stem"),
      armL: q(".mg-arm-left"),
      armR: q(".mg-arm-right"),
      legL: q(".mg-leg-left"),
      legR: q(".mg-leg-right"),
      faceFront: q(".mg-face-front"),
      torsoFront: q(".mg-torso-front"),
      torsoBack: q(".mg-torso-back"),
      pleatFront: q(".mg-pleat-front"),
      pupilL: q(".mg-pupil-left"),
      pupilR: q(".mg-pupil-right"),
      eyesOpen: q(".mg-eyes-open"),
      eyesBlink: q(".mg-eyes-blink"),
      eyesHappy: q(".mg-eyes-happy"),
      eyesDizzy: q(".mg-eyes-dizzy"),
      eyesEffort: q(".mg-eyes-effort"),
      mouths: {
        neutral: q(".mg-mouth-neutral"),
        happy: q(".mg-mouth-happy"),
        surprised: q(".mg-mouth-surprised"),
        dizzy: q(".mg-mouth-dizzy"),
        effort: q(".mg-mouth-effort"),
        sleep: q(".mg-mouth-sleep")
      }
    };

    // Physics & FSM state
    let visible = loadVisible();
    let state = STATES.IDLE;
    let stateTimer = 0;
    let stateDuration = 2.0;
    let walkTargetX = null;
    let facing = 1; // 1 = right, -1 = left
    let backView = false;

    const initialHabitat = readHabitat();
    let x = clamp((initialHabitat.minX + initialHabitat.maxX) * 0.5, initialHabitat.minX, initialHabitat.maxX);
    let y = initialHabitat.floorY; // bottom-center of mascot feet
    let vx = 0;
    let vy = 0;
    let scale = initialHabitat.scale || 1;
    let bodyTilt = 0;
    let squashX = 1;
    let squashY = 1;
    let squashVx = 0;
    let squashVy = 0;
    let stemAngle = 0;
    let stemVel = 0;
    let walkCycle = 0;
    let armL = 0;
    let armR = 0;
    let legL = 0;
    let legR = 0;
    let headBob = 0;

    let pointerPos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    let isHovered = false;
    let dragId = null;
    let dragStart = null;
    let isDragging = false;
    let pointerSamples = [];
    let lastClickTime = 0;
    let inactivity = 0;
    let blinkTimer = 2.6;
    let blinking = false;
    let bubbleTimer = 0;
    let bubbleCooldown = 0;
    let expression = "neutral";
    let zzzTimer = 0;
    let sparkleTimer = 0;
    let turnState = null; // { kind: "popup"|"paper", forward, start, duration }
    const particles = [];

    let rafId = 0;
    let lastTime = performance.now();

    function readHabitat() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const fallback = { mode: "cover", floorY: vh - 14, minX: HALF_W, maxX: Math.max(HALF_W, vw - HALF_W), scale: 1 };
      try {
        const h = getHabitat?.();
        if (!h || !Number.isFinite(h.floorY) || !Number.isFinite(h.minX) || !Number.isFinite(h.maxX)) return fallback;
        const minX = Math.max(36, Math.min(vw - 36, h.minX));
        const maxX = Math.max(minX + 12, Math.min(vw - 36, h.maxX));
        return {
          mode: h.mode || "cover",
          floorY: clamp(h.floorY, 120, vh - 8),
          minX,
          maxX,
          scale: clamp(h.scale || 1, 0.72, 1.15),
          pageLeftX: h.pageLeftX ?? minX,
          pageRightX: h.pageRightX ?? maxX
        };
      } catch {
        return fallback;
      }
    }

    function setExpression(expr) {
      expression = expr;
      parts.eyesOpen.style.display = (expr === "neutral" || expr === "surprised") && !blinking ? "" : "none";
      parts.eyesBlink.style.display = (blinking && (expr === "neutral" || expr === "surprised")) || expr === "sleep" ? "" : "none";
      parts.eyesHappy.style.display = expr === "happy" ? "" : "none";
      parts.eyesDizzy.style.display = expr === "dizzy" ? "" : "none";
      parts.eyesEffort.style.display = expr === "effort" ? "" : "none";
      for (const [key, node] of Object.entries(parts.mouths)) {
        if (node) node.style.display = key === expr ? "" : "none";
      }
    }

    function showBubble(text, duration = 2.6, force = false) {
      if (!visible || (!force && bubbleCooldown > 0)) return;
      bubble.textContent = text;
      bubble.classList.add("is-visible");
      bubbleTimer = duration;
      bubbleCooldown = force ? 0.9 : 3.2;
    }

    function spawnParticle(kind, px, py) {
      if (reduced() && kind === "sparkle") return;
      const el = document.createElement("span");
      el.className = kind === "zzz" ? "mascot-zzz" : "mascot-sparkle";
      if (kind === "zzz") el.textContent = "Z";
      particlesEl.appendChild(el);
      particles.push({
        el,
        kind,
        x: px,
        y: py,
        vx: kind === "zzz" ? (Math.random() - 0.3) * 18 : (Math.random() - 0.5) * 90,
        vy: kind === "zzz" ? -34 - Math.random() * 14 : -40 - Math.random() * 70,
        life: 0,
        maxLife: kind === "zzz" ? 1.5 : 0.65 + Math.random() * 0.25
      });
    }

    function setState(next, duration = 0) {
      if (state === next && duration === 0) return;
      state = next;
      stateTimer = 0;
      stateDuration = duration;
      actor.classList.toggle("is-grabbed", next === STATES.GRABBED || next === STATES.DRAGGING);
      backView = false;

      if (next === STATES.IDLE) {
        stateDuration = duration || (1.6 + Math.random() * 2.4);
        setExpression("neutral");
      } else if (next === STATES.WALKING || next === STATES.RUNNING) {
        const h = readHabitat();
        walkTargetX = h.minX + Math.random() * Math.max(10, h.maxX - h.minX);
        stateDuration = duration || (2.4 + Math.random() * 3.0);
        setExpression("neutral");
      } else if (next === STATES.GRABBED || next === STATES.DRAGGING) {
        vx = 0; vy = 0;
        setExpression("surprised");
      } else if (next === STATES.FALLING) {
        setExpression(Math.abs(vy) > 420 || Math.abs(vx) > 360 ? "surprised" : "neutral");
      } else if (next === STATES.LANDING) {
        stateDuration = 0.2;
        setExpression(squashY < 0.78 ? "dizzy" : "neutral");
      } else if (next === STATES.RECOVERING) {
        stateDuration = 0.42;
        setExpression("neutral");
      } else if (next === STATES.WAVING) {
        stateDuration = duration || 1.6;
        setExpression("happy");
      } else if (next === STATES.HAPPY) {
        stateDuration = duration || 1.3;
        setExpression("happy");
      } else if (next === STATES.SURPRISED) {
        stateDuration = duration || 0.85;
        setExpression("surprised");
      } else if (next === STATES.SLEEPING) {
        vx = 0;
        setExpression("sleep");
        showBubble(pick(PHRASES.sleep), 2.8);
      } else if (next === STATES.JUMPING_TURN) {
        setExpression("surprised");
      } else if (next === STATES.PULLING_PAGE) {
        setExpression("effort");
      }
    }

    function applySquash(sx, sy) {
      squashX = sx;
      squashY = sy;
      squashVx = 0;
      squashVy = 0;
    }

    // Pointer Interactions (Mouse & Touch)
    function onPointerDown(e) {
      if (!visible || !e.isPrimary || e.button !== 0 || turnState) return;
      e.stopPropagation();
      dragId = e.pointerId;
      isDragging = false;
      inactivity = 0;
      dragStart = { x: e.clientX, y: e.clientY, time: performance.now() };
      pointerSamples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
      try { actor.setPointerCapture(e.pointerId); } catch {}
    }

    function onPointerMoveWindow(e) {
      pointerPos.x = e.clientX;
      pointerPos.y = e.clientY;
      if (dragId === null || e.pointerId !== dragId) return;
      const now = performance.now();
      pointerSamples.push({ x: e.clientX, y: e.clientY, t: now });
      while (pointerSamples.length > 6 && now - pointerSamples[0].t > 100) {
        pointerSamples.shift();
      }
      const dist = Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y);
      if (!isDragging && (dist > 6 || now - dragStart.time > 150)) {
        isDragging = true;
        setState(STATES.DRAGGING);
        applySquash(0.92, 1.1);
        showBubble(pick(PHRASES.grab), 2.0, true);
      }
    }

    function onPointerUp(e) {
      if (dragId === null || e.pointerId !== dragId) return;
      try { actor.releasePointerCapture(e.pointerId); } catch {}
      const wasDragging = isDragging;
      const heldMs = performance.now() - (dragStart?.time || 0);
      dragId = null;
      isDragging = false;
      inactivity = 0;

      if (wasDragging) {
        // Compute throw velocity from recent pointer samples
        let flingVx = 0;
        let flingVy = 0;
        if (pointerSamples.length >= 2) {
          const a = pointerSamples[0];
          const b = pointerSamples[pointerSamples.length - 1];
          const dtSec = Math.max(0.016, (b.t - a.t) / 1000);
          flingVx = clamp((b.x - a.x) / dtSec, -1050, 1050);
          flingVy = clamp((b.y - a.y) / dtSec, -1050, 900);
        }
        vx = flingVx;
        vy = flingVy;
        setState(STATES.FALLING);
        return;
      }

      if (heldMs < 260) {
        const now = performance.now();
        if (now - lastClickTime < 310) {
          // Double click -> happy hop!
          lastClickTime = 0;
          vy = reduced() ? -140 : -340;
          setState(STATES.HAPPY, 1.35);
          applySquash(0.86, 1.18);
          showBubble(pick(PHRASES.happy), 2.2, true);
          for (let i = 0; i < 6; i++) spawnParticle("sparkle", x, y - H * 0.65 * scale);
        } else {
          lastClickTime = now;
          setState(STATES.WAVING, 1.65);
          applySquash(1.06, 0.94);
          showBubble(pick(PHRASES.greet), 2.4, true);
        }
      }
    }

    actor.addEventListener("pointerdown", onPointerDown);
    actor.addEventListener("pointerenter", () => { isHovered = true; inactivity = Math.min(inactivity, 4); });
    actor.addEventListener("pointerleave", () => { isHovered = false; });
    window.addEventListener("pointermove", onPointerMoveWindow);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    function clearZzzParticles() {
      for (let i = particles.length - 1; i >= 0; i--) {
        if (particles[i].kind === "zzz") {
          particles[i].el.remove();
          particles.splice(i, 1);
        }
      }
    }

    // Public hooks called from app.js
    function onPopupTurnStart(forward, durationMs = 1450) {
      if (!visible) return;
      clearZzzParticles();
      turnState = {
        kind: "popup",
        forward,
        start: performance.now(),
        duration: Math.max(900, durationMs),
        originX: x,
        originY: y
      };
      dragId = null; isDragging = false;
      inactivity = 0;
      facing = forward ? 1 : -1;
      vy = 0;
      vx = 0;
      setState(STATES.JUMPING_TURN);
      applySquash(1.1, 0.9);
      showBubble(pick(PHRASES.popupTurn), 1.9, true);
    }

    function onPopupTurnEnd() {
      if (turnState?.kind !== "popup") return;
      turnState = null;
      if (state === STATES.JUMPING_TURN) {
        vy = Math.max(vy, 60);
        setState(STATES.FALLING);
      }
    }

    function onPaperTurnStart(forward, durationMs = 960) {
      if (!visible) return;
      clearZzzParticles();
      turnState = {
        kind: "paper",
        forward,
        start: performance.now(),
        duration: Math.max(600, durationMs),
        originX: x,
        originY: y
      };
      dragId = null; isDragging = false;
      inactivity = 0;
      facing = forward ? 1 : -1;
      setState(STATES.PULLING_PAGE);
      showBubble(pick(PHRASES.paperTurn), 1.9, false);
    }

    function reactQuiz(passed) {
      if (!visible) return;
      inactivity = 0;
      if (passed) {
        vy = reduced() ? -120 : -360;
        setState(STATES.HAPPY, 1.6);
        applySquash(0.85, 1.18);
        showBubble(pick(PHRASES.quizOk), 2.8, true);
        for (let i = 0; i < 8; i++) spawnParticle("sparkle", x, y - H * 0.65 * scale);
      } else {
        setState(STATES.WAVING, 1.4);
        showBubble(pick(PHRASES.quizWrong), 2.6, true);
      }
    }

    function notifyViewChange() {
      const h = readHabitat();
      if (y > h.floorY + 12) {
        y = h.floorY - 26;
        vy = -120;
        if (!isDragging && !turnState) setState(STATES.FALLING);
      }
      x = clamp(x, h.minX, h.maxX);
    }

    function setVisible(next) {
      visible = Boolean(next);
      layer.classList.toggle("is-hidden", !visible);
      try { localStorage.setItem(VISIBILITY_KEY, visible ? "1" : "0"); } catch {}
      onVisibilityChange?.(visible);
    }

    // Physics & Animation Loop
    function step(now) {
      rafId = requestAnimationFrame(step);
      if (document.hidden || !visible) {
        lastTime = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const h = readHabitat();
      scale += ((h.scale || 1) - scale) * (1 - Math.exp(-8 * dt));
      const reduce = reduced();

      // Timers
      stateTimer += dt;
      inactivity += dt;
      if (bubbleTimer > 0) {
        bubbleTimer -= dt;
        if (bubbleTimer <= 0) bubble.classList.remove("is-visible");
      }
      if (bubbleCooldown > 0) bubbleCooldown -= dt;

      // Natural blinking
      blinkTimer -= dt;
      if (blinkTimer <= 0) {
        blinking = !blinking;
        blinkTimer = blinking ? 0.12 : 2.3 + Math.random() * 3.4;
        setExpression(expression);
      }

      // Hold-to-grab transition
      if (dragId !== null && !isDragging && now - dragStart.time > 150) {
        isDragging = true;
        setState(STATES.DRAGGING);
        applySquash(0.92, 1.1);
        showBubble(pick(PHRASES.grab), 2.0, true);
      }

      // State Machine + Motion Update
      const gravity = reduce ? 1200 : 1950;
      const vw = window.innerWidth;
      let targetArmL = 0, targetArmR = 0, targetLegL = 0, targetLegR = 0;
      let targetTilt = 0;
      let targetHeadBob = 0;

      if (state === STATES.DRAGGING) {
        const tx = clamp(pointerPos.x, 36, vw - 36);
        const ty = clamp(pointerPos.y + H * 0.42 * scale, H * 0.65 * scale, window.innerHeight - 6);
        const k = reduce ? 1 : 1 - Math.exp(-22 * dt);
        const prevX = x;
        x += (tx - x) * k;
        y += (ty - y) * k;
        vx = (x - prevX) / dt;
        targetTilt = reduce ? 0 : clamp(vx * 0.028, -28, 28);
        const swing = Math.sin(now * 0.015) * (reduce ? 6 : 18);
        targetArmL = -36 + swing;
        targetArmR = 36 - swing;
        targetLegL = 16 + Math.sin(now * 0.018) * 14;
        targetLegR = -16 - Math.sin(now * 0.018) * 14;
      } else if (state === STATES.JUMPING_TURN && turnState) {
        // Smooth sinusoidal leap-and-float curve synchronized with 3D page flip
        const p = clamp((now - turnState.start) / turnState.duration, 0, 1);
        const smooth = (t) => t * t * (3 - 2 * t);
        const peakY = Math.max(125, h.floorY - (reduce ? 60 : 175));
        const originY = clamp(turnState.originY ?? h.floorY, peakY, h.floorY);
        const settleY = h.floorY - (reduce ? 8 : 22);

        if (p < 0.12) {
          // Gentle anticipation crouch
          const q = smooth(p / 0.12);
          y = originY + Math.sin(q * Math.PI) * 5;
          targetArmL = 22 * q;
          targetArmR = -22 * q;
          targetLegL = -8 * q;
          targetLegR = 8 * q;
          targetTilt = 0;
        } else if (p < 0.85) {
          // Silky lift & float hover above the flipping 3D page
          const q = (p - 0.12) / 0.73;
          const lift = Math.sin(Math.min(1, q * 1.15) * (Math.PI / 2));
          const bob = reduce ? 0 : Math.sin(q * Math.PI * 3) * 8;
          y = originY + (peakY - originY) * lift + bob;
          targetArmL = -104 + Math.sin(q * Math.PI * 4) * 10;
          targetArmR = 104 - Math.sin(q * Math.PI * 4) * 10;
          targetLegL = 14 + Math.sin(q * Math.PI * 3) * 8;
          targetLegR = -14 - Math.sin(q * Math.PI * 3) * 8;
          targetTilt = reduce ? 0 : (turnState.forward ? 7 : -7) * Math.sin(q * Math.PI);
          sparkleTimer -= dt;
          if (sparkleTimer <= 0) {
            sparkleTimer = 0.11;
            spawnParticle("sparkle", x + (Math.random() - 0.5) * 44, y - H * 0.22 * scale);
          }
        } else {
          // Smooth gentle descent toward landing cushion
          const q = smooth((p - 0.85) / 0.15);
          y = peakY + (settleY - peakY) * q;
          targetArmL = -82 + q * 50;
          targetArmR = 82 - q * 50;
          targetLegL = 8 * (1 - q);
          targetLegR = -8 * (1 - q);
          targetTilt = 0;
        }

        if (now - turnState.start > turnState.duration + 380) {
          onPopupTurnEnd();
        }
      } else if (state === STATES.PULLING_PAGE && turnState) {
        // Smooth 3-phase page pull: reach corner -> steady pull across -> soft release
        const p = clamp((now - turnState.start) / turnState.duration, 0, 1);
        const smooth = (t) => t * t * (3 - 2 * t);
        const startX = turnState.forward ? h.pageRightX : h.pageLeftX;
        const endX = turnState.forward ? h.pageLeftX : h.pageRightX;
        const originX = clamp(turnState.originX ?? x, h.minX, h.maxX);

        if (p < 0.24) {
          const q = smooth(p / 0.24);
          x = originX + (startX - originX) * q;
          y = h.floorY - Math.sin(q * Math.PI) * 6;
          facing = startX >= originX ? 1 : -1;
          targetTilt = (startX >= originX ? 6 : -6) * Math.sin(q * Math.PI);
          const runStep = Math.sin(q * Math.PI * 3);
          targetLegL = runStep * 20;
          targetLegR = -runStep * 20;
          targetArmL = -runStep * 24 - 24 * q;
          targetArmR = runStep * 24 - 24 * q;
        } else if (p < 0.88) {
          const q = smooth((p - 0.24) / 0.64);
          x = startX + (endX - startX) * q;
          y = h.floorY - Math.sin(Math.PI * q) * (reduce ? 6 : 14);
          facing = turnState.forward ? -1 : 1;
          targetTilt = reduce ? 0 : (turnState.forward ? -11 : 11);
          targetArmL = -92;
          targetArmR = -76;
          targetLegL = Math.sin(q * Math.PI * 4) * 18;
          targetLegR = -targetLegL;
        } else {
          const q = smooth((p - 0.88) / 0.12);
          x = endX;
          y = h.floorY;
          facing = turnState.forward ? -1 : 1;
          targetTilt = (turnState.forward ? -11 : 11) * (1 - q);
          targetArmL = -92 * (1 - q);
          targetArmR = -76 * (1 - q);
          targetLegL = 0;
          targetLegR = 0;
        }

        if (p >= 1) {
          turnState = null;
          setState(STATES.RECOVERING);
          applySquash(1.06, 0.94);
        }
      } else if (state === STATES.FALLING) {
        vy += gravity * dt;
        vx *= Math.pow(0.992, dt * 60);
        x += vx * dt;
        y += vy * dt;
        targetTilt = reduce ? 0 : clamp(vx * 0.02, -20, 20);
        targetArmL = -52;
        targetArmR = 52;
        targetLegL = 12;
        targetLegR = -12;

        // Wall collision
        if (x < 36) { x = 36; vx = Math.abs(vx) * 0.48; }
        else if (x > vw - 36) { x = vw - 36; vx = -Math.abs(vx) * 0.48; }

        // Ground collision
        if (y >= h.floorY) {
          y = h.floorY;
          const impact = Math.abs(vy);
          if (impact > 210 && !reduce) {
            vy = -impact * 0.36;
            vx *= 0.62;
            const amount = clamp(impact / 1100, 0.1, 0.28);
            applySquash(1 + amount, 1 - amount);
            if (impact > 620) showBubble(pick(PHRASES.dropHard), 2.3, true);
          } else {
            vy = 0;
            vx *= 0.5;
            applySquash(1.12, 0.88);
            setState(STATES.LANDING);
          }
        }
      } else {
        // Grounded states smoothly track moving habitat floor
        if (y < h.floorY - 2) {
          vy += gravity * dt;
          y = Math.min(h.floorY, y + vy * dt);
          if (y === h.floorY && vy > 200) {
            applySquash(1.1, 0.9);
            vy = 0;
          }
        } else {
          y = h.floorY;
          vy = 0;
        }
        x = clamp(x, h.minX, h.maxX);

        if (state === STATES.WALKING || state === STATES.RUNNING) {
          const speed = state === STATES.RUNNING ? 128 : 62;
          const dx = (walkTargetX ?? h.minX) - x;
          if (Math.abs(dx) < 8 || stateTimer > stateDuration) {
            setState(STATES.IDLE);
          } else {
            facing = dx > 0 ? 1 : -1;
            x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
            walkCycle += dt * (state === STATES.RUNNING ? 13 : 7.5);
            const s = Math.sin(walkCycle);
            targetLegL = s * 22;
            targetLegR = -s * 22;
            targetArmL = -s * 24;
            targetArmR = s * 24;
            targetHeadBob = Math.abs(s) * 2.2;
          }
        } else if (state === STATES.WAVING) {
          targetArmR = -128 + Math.sin(now * 0.018) * 18;
          targetArmL = 12;
          targetHeadBob = Math.sin(now * 0.008) * 1.6;
          if (stateTimer > stateDuration) setState(STATES.IDLE);
        } else if (state === STATES.HAPPY) {
          const hop = Math.abs(Math.sin(now * 0.012));
          targetArmL = -118 - hop * 12;
          targetArmR = 118 + hop * 12;
          targetHeadBob = hop * 3.5;
          if (stateTimer > stateDuration) setState(STATES.IDLE);
        } else if (state === STATES.LANDING || state === STATES.RECOVERING) {
          targetArmL = 14;
          targetArmR = -14;
          if (stateTimer > stateDuration) setState(STATES.WALKING);
        } else if (state === STATES.SLEEPING) {
          targetHeadBob = -4.5 + Math.sin(now * 0.0025) * 1.2;
          targetArmL = 10;
          targetArmR = -10;
          zzzTimer -= dt;
          if (zzzTimer <= 0) {
            zzzTimer = 1.1;
            spawnParticle("zzz", x + 22 * scale, y - H * 0.78 * scale);
          }
          if (inactivity < 1.0) setState(STATES.IDLE);
        } else {
          // IDLE
          targetHeadBob = Math.sin(now * 0.0032) * 1.4;
          if (inactivity > 16) {
            setState(STATES.SLEEPING);
          } else if (stateTimer > stateDuration) {
            const roll = Math.random();
            if (roll < 0.14) setState(STATES.WAVING, 1.5);
            else if (roll < 0.34) setState(STATES.IDLE);
            else setState(STATES.WALKING);
          }
        }
      }

      // Spring-damp squash & stretch, tilt, stem, and limbs
      const sAmt = 1 - Math.exp(-16 * dt);
      squashVx += (1 - squashX) * 190 * dt;
      squashVy += (1 - squashY) * 190 * dt;
      squashVx *= Math.pow(0.08, dt);
      squashVy *= Math.pow(0.08, dt);
      squashX = clamp(squashX + squashVx * dt, 0.72, 1.32);
      squashY = clamp(squashY + squashVy * dt, 0.7, 1.32);

      bodyTilt += (targetTilt - bodyTilt) * (1 - Math.exp(-12 * dt));
      stemVel += (-stemAngle * 42 + clamp(vx * 0.04, -30, 30)) * dt;
      stemVel *= Math.pow(0.15, dt);
      stemAngle = clamp(stemAngle + stemVel * dt, -24, 24);

      armL += (targetArmL - armL) * sAmt;
      armR += (targetArmR - armR) * sAmt;
      legL += (targetLegL - legL) * sAmt;
      legR += (targetLegR - legR) * sAmt;
      headBob += (targetHeadBob - headBob) * sAmt;

      // Eye tracking toward cursor
      const lookX = clamp((pointerPos.x - x) / 260, -1, 1) * 2.2 * facing;
      const lookY = clamp((pointerPos.y - (y - 68 * scale)) / 260, -1, 1) * 2.0;
      parts.pupilL.setAttribute("transform", `translate(${lookX.toFixed(2)}, ${lookY.toFixed(2)})`);
      parts.pupilR.setAttribute("transform", `translate(${lookX.toFixed(2)}, ${lookY.toFixed(2)})`);

      // Apply DOM & SVG Transforms (never mirror speech bubble!)
      actor.style.transform = `translate3d(${(x - HALF_W).toFixed(1)}px, ${(y - H).toFixed(1)}px, 0) scale(${(scale * squashX).toFixed(3)}, ${(scale * squashY).toFixed(3)}) rotate(${bodyTilt.toFixed(2)}deg)`;
      parts.rig.setAttribute("transform", `translate(60, 140) scale(${facing}, 1)`);
      parts.head.setAttribute("transform", `translate(0, ${(-58 - headBob).toFixed(2)})`);
      parts.stem.setAttribute("transform", `translate(0, -64) rotate(${stemAngle.toFixed(2)})`);
      parts.armL.setAttribute("transform", `translate(-14, -52) rotate(${armL.toFixed(1)})`);
      parts.armR.setAttribute("transform", `translate(14, -52) rotate(${armR.toFixed(1)})`);
      parts.legL.setAttribute("transform", `translate(-10, 0) rotate(${legL.toFixed(1)})`);
      parts.legR.setAttribute("transform", `translate(10, 0) rotate(${legR.toFixed(1)})`);

      parts.faceFront.style.display = backView ? "none" : "";
      parts.torsoFront.style.display = backView ? "none" : "";
      parts.torsoBack.style.display = backView ? "" : "none";
      parts.pleatFront.style.display = backView ? "none" : "";

      // Floor contact shadow (shrinks & fades with height above ground)
      const heightAbove = Math.max(0, h.floorY - y);
      const shadowScale = clamp(1 - heightAbove / 320, 0.35, 1) * scale;
      shadowEl.style.transform = `translate3d(${(x - 34).toFixed(1)}px, ${(h.floorY - 7).toFixed(1)}px, 0) scale(${shadowScale.toFixed(2)}, ${shadowScale.toFixed(2)})`;
      shadowEl.style.opacity = String(clamp(1 - heightAbove / 280, 0.15, 0.92).toFixed(2));

      // Keep speech bubble positioned cleanly above head & inside viewport
      const bw = bubble.offsetWidth || 120;
      const bx = clamp(x - bw / 2, 10, vw - bw - 10);
      const by = Math.max(10, y - H * scale - 44);
      bubble.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;

      // Step particles (sparkles & Zzz)
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          pt.el.remove();
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === "sparkle") pt.vy += 90 * dt;
        const alpha = 1 - pt.life / pt.maxLife;
        const ps = pt.kind === "zzz" ? 0.8 + pt.life * 0.4 : alpha;
        pt.el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) scale(${ps.toFixed(2)})`;
        pt.el.style.opacity = alpha.toFixed(2);
      }
    }

    setVisible(visible);
    rafId = requestAnimationFrame(step);

    return {
      setVisible,
      isVisible: () => visible,
      toggleVisible: () => setVisible(!visible),
      onPopupTurnStart,
      onPopupTurnEnd,
      onPaperTurnStart,
      reactQuiz,
      notifyViewChange,
      getState: () => ({ state, x: Math.round(x), y: Math.round(y), vx: Math.round(vx), vy: Math.round(vy), visible, mode: readHabitat().mode }),
      destroy() {
        cancelAnimationFrame(rafId);
        actor.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointermove", onPointerMoveWindow);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);
        layer.remove();
      }
    };
  }

  window.MangosteenMascot = { create, STATES };
})();
