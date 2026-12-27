/**
 * minigame-yaku.js — มินิเกมกวนข้าวยาคู (Stage 11 · Top-Down Cooking Station)
 * Reusable Vanilla JS module:
 *  - Left 5 illustrated ceramic bowls + Pinned ORDER slip with live green checkmarks
 *  - Center stainless gas stove with glowing blue flames, cast-iron two-handled wok,
 *    animated pandan-green batter, ingredients, steam puffs, sparkles, and slotted spatula
 *  - Right 5 illustrated ceramic bowls + ceramic spoon rest
 *  - Bottom wooden action bar: STIR (blue), FLIP (orange), COMBO flame meter, SERVE! (green)
 */
(() => {
  const DEFAULT_INGREDIENTS = [
    { id: "rice-milk", label: "น้ำนมข้าว", color: "#eef6e8", side: "left" },
    { id: "pandan", label: "ใบเตย", color: "#4e9a3d", side: "left" },
    { id: "flour", label: "แป้ง", color: "#f6f2ea", side: "left" },
    { id: "honey", label: "น้ำผึ้ง", color: "#e89d1c", side: "left" },
    { id: "coconut", label: "มะพร้าว", color: "#f9f6f0", side: "left" },
    { id: "corn", label: "ข้าวโพด", color: "#f6c933", side: "right" },
    { id: "taro", label: "เผือก", color: "#c2b0ce", side: "right" },
    { id: "yam", label: "มัน", color: "#e28b3b", side: "right" },
    { id: "fruit", label: "ผลไม้", color: "#ea6d79", side: "right" },
    { id: "palm-sugar", label: "น้ำตาลมะพร้าว", color: "#c28c45", side: "right" }
  ];

  const LEFT_IDS = new Set(["rice-milk", "pandan", "flour", "honey", "coconut"]);

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function lerpHex(hexA, hexB, t) {
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
    const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    return `rgb(${Math.round(ar + (br - ar) * t)}, ${Math.round(ag + (bg - ag) * t)}, ${Math.round(ab + (bb - ab) * t)})`;
  }

  function formatTimer(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  /* Custom illustrated top-down ceramic bowls (no emojis!) */
  function bowlSvg(id) {
    const base = (rim, rimDark, inner) => `
      <circle cx="42" cy="44" r="35" fill="rgba(58,34,14,0.22)" />
      <circle cx="42" cy="42" r="34" fill="${rim}" stroke="${rimDark}" stroke-width="2.6" />
      <circle cx="42" cy="42" r="27" fill="${inner}" stroke="rgba(0,0,0,0.12)" stroke-width="1.4" />
    `;
    let art = "";
    switch (id) {
      case "rice-milk":
        art = `${base("#b8d4a8", "#5f7a52", "#dfe9d4")}
          <ellipse cx="42" cy="43" rx="24" ry="22" fill="#f2f7ec" />
          <path d="M24,38 Q36,24 54,32 Q62,42 54,54 Q38,60 26,48" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity="0.88" />
          <ellipse cx="36" cy="37" rx="9" ry="5" fill="#ffffff" opacity="0.72" />`;
        break;
      case "pandan":
        art = `${base("#87ba69", "#3f692b", "#5c9142")}
          <g stroke="#294f1a" stroke-width="1.1">
            <rect x="22" y="30" width="24" height="8" rx="2" transform="rotate(-18 34 34)" fill="#4d8b31" />
            <rect x="34" y="24" width="22" height="8" rx="2" transform="rotate(24 45 28)" fill="#63a83f" />
            <rect x="26" y="42" width="24" height="9" rx="2" transform="rotate(14 38 46)" fill="#407a26" />
            <rect x="38" y="38" width="22" height="8" rx="2" transform="rotate(-32 49 42)" fill="#75ba4c" />
            <rect x="20" y="36" width="20" height="7" rx="2" transform="rotate(52 30 40)" fill="#589b37" />
            <rect x="34" y="49" width="19" height="7" rx="2" transform="rotate(-10 43 52)" fill="#6aae44" />
          </g>`;
        break;
      case "flour":
        art = `${base("#e8edf2", "#8e969e", "#dfe4ea")}
          <path d="M20,46 Q22,22 42,20 Q62,22 64,46 Q60,64 42,64 Q24,64 20,46 Z" fill="#faf9f5" />
          <path d="M27,44 Q38,28 53,36 Q57,48 45,56 Q31,58 27,44 Z" fill="#ffffff" />
          <circle cx="38" cy="34" r="1.7" fill="#d8d4ca" /><circle cx="49" cy="40" r="1.5" fill="#d8d4ca" />
          <circle cx="33" cy="49" r="1.6" fill="#d8d4ca" /><circle cx="44" cy="52" r="1.4" fill="#d8d4ca" />`;
        break;
      case "honey":
        art = `${base("#edd09e", "#946528", "#c97611")}
          <circle cx="42" cy="42" r="24" fill="#e59719" />
          <path d="M26,38 Q36,24 54,32" fill="none" stroke="#ffd86e" stroke-width="3.6" stroke-linecap="round" opacity="0.82" />
          <path d="M29,51 Q44,61 58,48" fill="none" stroke="#b86008" stroke-width="3" stroke-linecap="round" opacity="0.55" />
          <line x1="42" y1="39" x2="71" y2="16" stroke="#8d5524" stroke-width="4.5" stroke-linecap="round" />
          <g transform="translate(38 41) rotate(-38)">
            <ellipse cx="0" cy="0" rx="10" ry="8" fill="#c98438" stroke="#6c3e12" stroke-width="1.3" />
            <line x1="-6" y1="-6" x2="-6" y2="6" stroke="#6c3e12" stroke-width="1.4" />
            <line x1="-2" y1="-8" x2="-2" y2="8" stroke="#6c3e12" stroke-width="1.4" />
            <line x1="2" y1="-8" x2="2" y2="8" stroke="#6c3e12" stroke-width="1.4" />
            <line x1="6" y1="-6" x2="6" y2="6" stroke="#6c3e12" stroke-width="1.4" />
          </g>`;
        break;
      case "coconut":
        art = `${base("#7bb2d9", "#3c698c", "#5d95be")}
          <g stroke="#d5cdc0" stroke-width="1.1" stroke-linecap="round">
            <path d="M22,42 Q32,26 52,32" fill="none" stroke="#ffffff" stroke-width="4.2" />
            <path d="M24,49 Q40,34 60,44" fill="none" stroke="#f7f4ee" stroke-width="4" />
            <path d="M27,34 Q44,24 58,39" fill="none" stroke="#fffdf9" stroke-width="3.8" />
            <path d="M29,56 Q44,44 58,52" fill="none" stroke="#f0ebe2" stroke-width="3.8" />
            <path d="M32,28 Q38,48 48,60" fill="none" stroke="#ffffff" stroke-width="3.2" />
            <path d="M46,24 Q48,44 36,60" fill="none" stroke="#f9f5ed" stroke-width="3" />
          </g>`;
        break;
      case "corn":
        art = `${base("#f3d87c", "#9e7d21", "#d49c1a")}
          <g stroke="#a86d0b" stroke-width="1">
            ${[[32,27],[42,24],[52,27],[26,35],[35,34],[44,33],[54,35],[60,42],[24,44],[33,43],[42,42],[51,43],[29,53],[39,52],[49,53],[35,59],[45,59],[42,37],[48,48]].map(([x,y]) =>
              `<circle cx="${x}" cy="${y}" r="5.2" fill="${(x+y)%2===0?'#ffd842':'#f6bc27'}" />`
            ).join("")}
          </g>`;
        break;
      case "taro":
        art = `${base("#c7b2d6", "#6c537d", "#a188b5")}
          <g stroke="#5e496e" stroke-width="1.2" stroke-linejoin="round">
            <rect x="24" y="29" width="13" height="12" rx="2" fill="#e5d9ec" />
            <rect x="39" y="23" width="13" height="12" rx="2" fill="#d9c8e3" />
            <rect x="49" y="34" width="13" height="12" rx="2" fill="#efe6f4" />
            <rect x="27" y="43" width="14" height="12" rx="2" fill="#d6c4e0" />
            <rect x="41" y="45" width="14" height="12" rx="2" fill="#e6dbec" />
            <rect x="36" y="34" width="12" height="12" rx="2" fill="#f3ecf7" />
          </g>
          <g fill="#7d6191" opacity="0.65">
            <circle cx="29" cy="34" r="1" /><circle cx="44" cy="28" r="1" /><circle cx="54" cy="39" r="1" />
            <circle cx="33" cy="48" r="1" /><circle cx="47" cy="50" r="1" /><circle cx="41" cy="39" r="1" />
          </g>`;
        break;
      case "yam":
        art = `${base("#f0e1c6", "#9a7e53", "#cfb38a")}
          <g stroke="#8e4414" stroke-width="1.2" stroke-linejoin="round">
            <rect x="24" y="30" width="13" height="12" rx="2" fill="#f49d44" />
            <rect x="39" y="23" width="13" height="12" rx="2" fill="#e57d28" />
            <rect x="50" y="33" width="12" height="12" rx="2" fill="#f7ab57" />
            <rect x="26" y="44" width="14" height="12" rx="2" fill="#df7422" />
            <rect x="42" y="46" width="13" height="12" rx="2" fill="#f2953b" />
            <rect x="35" y="35" width="13" height="12" rx="2" fill="#f9b566" />
          </g>`;
        break;
      case "fruit":
        art = `${base("#efa4ab", "#944952", "#cf6e78")}
          <g stroke="#6c3932" stroke-width="1">
            <circle cx="33" cy="33" r="9" fill="#fdf2c2" />
            <circle cx="33" cy="33" r="1.8" fill="#c9a556" stroke="none" />
            <circle cx="51" cy="47" r="9" fill="#fdf2c2" />
            <circle cx="51" cy="47" r="1.8" fill="#c9a556" stroke="none" />
            <path d="M44,24 L58,28 L54,39 L40,35 Z" fill="#f7cf47" />
            <rect x="22" y="44" width="13" height="11" rx="3" fill="#e7535c" />
            <ellipse cx="42" cy="42" rx="8" ry="6" fill="#ebe7dc" />
          </g>`;
        break;
      case "palm-sugar":
      default:
        art = `${base("#dcc39e", "#876940", "#b88a50")}
          <circle cx="42" cy="43" r="22" fill="#d9a452" />
          <path d="M26,46 Q38,24 58,42 Q50,60 32,58 Z" fill="#c98c3a" />
          <rect x="30" y="33" width="10" height="9" rx="2" transform="rotate(14 35 37)" fill="#e7b665" stroke="#855a20" stroke-width="1" />
          <rect x="44" y="36" width="11" height="9" rx="2" transform="rotate(-18 49 40)" fill="#be7c2d" stroke="#754c19" stroke-width="1" />
          <circle cx="34" cy="50" r="3" fill="#9c611e" /><circle cx="46" cy="52" r="2.6" fill="#f0c77b" />
          <circle cx="39" cy="28" r="2.4" fill="#9c611e" /><circle cx="53" cy="46" r="2.2" fill="#8b5518" />`;
        break;
    }
    return `<svg class="yaku-bowl-svg" viewBox="0 0 84 84" aria-hidden="true">${art}</svg>`;
  }

  /* Mini icons for top-left ORDER slip */
  function orderIconSvg(id) {
    switch (id) {
      case "rice-milk":
        return `<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="8" y="8" width="12" height="15" rx="2" fill="#f4f8ee" stroke="#6f8760" stroke-width="1.5"/><path d="M9,8 L12,4 L16,4 L19,8" fill="#dbe8d3" stroke="#6f8760" stroke-width="1.5"/><rect x="8" y="13" width="12" height="5" fill="#9ec68b"/></svg>`;
      case "pandan":
        return `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M7,23 Q12,10 15,4 Q16,13 11,23 Z" fill="#4f9937" stroke="#2c5c1d" stroke-width="1.2"/><path d="M13,23 Q18,12 22,7 Q21,16 17,23 Z" fill="#6fb94c" stroke="#2c5c1d" stroke-width="1.2"/></svg>`;
      case "flour":
        return `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M5,20 Q6,9 14,9 Q22,9 23,20 Q20,23 14,23 Q8,23 5,20 Z" fill="#ffffff" stroke="#a2a7ad" stroke-width="1.4"/></svg>`;
      case "honey":
        return `<svg viewBox="0 0 28 28" aria-hidden="true"><ellipse cx="14" cy="17" rx="8" ry="6" fill="#f0a61e" stroke="#995d0a" stroke-width="1.4"/><line x1="14" y1="12" x2="22" y2="5" stroke="#854f22" stroke-width="2.4" stroke-linecap="round"/></svg>`;
      case "coconut":
        return `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="9" fill="#6e4b2c" stroke="#462d17" stroke-width="1.4"/><circle cx="14" cy="14" r="6" fill="#fdfaf2"/><circle cx="14" cy="14" r="3.2" fill="#e5dfd1"/></svg>`;
      case "corn":
        return `<svg viewBox="0 0 28 28" aria-hidden="true"><ellipse cx="14" cy="14" rx="5.5" ry="9" transform="rotate(28 14 14)" fill="#f8cc31" stroke="#b37a0b" stroke-width="1.3"/><path d="M8,22 Q9,16 13,18 M18,22 Q19,16 15,18" fill="none" stroke="#5ca33e" stroke-width="2.2" stroke-linecap="round"/></svg>`;
      case "taro":
        return `<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="6" y="10" width="9" height="9" rx="2" fill="#e2d1ea" stroke="#6c537d" stroke-width="1.3"/><rect x="13" y="6" width="9" height="9" rx="2" fill="#c7b0d6" stroke="#6c537d" stroke-width="1.3"/></svg>`;
      case "yam":
        return `<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="6" y="10" width="9" height="9" rx="2" fill="#f59a42" stroke="#994b15" stroke-width="1.3"/><rect x="13" y="6" width="9" height="9" rx="2" fill="#e27a24" stroke="#994b15" stroke-width="1.3"/></svg>`;
      case "fruit":
        return `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="10" cy="15" r="5.5" fill="#fcf0b8" stroke="#9e7f34" stroke-width="1.2"/><circle cx="18" cy="12" r="5.5" fill="#ec6672" stroke="#8f2c36" stroke-width="1.2"/></svg>`;
      case "palm-sugar":
      default:
        return `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M6,20 Q7,9 14,9 Q21,9 22,20 Z" fill="#d99d4a" stroke="#82561d" stroke-width="1.4"/></svg>`;
    }
  }

  function starSvg(id) {
    return `<svg class="yaku-star" data-star="${id}" viewBox="0 0 28 28" aria-hidden="true">
      <path d="M14,2.5 L17.6,9.8 L25.6,10.9 L19.8,16.5 L21.2,24.4 L14,20.6 L6.8,24.4 L8.2,16.5 L2.4,10.9 L10.4,9.8 Z" />
    </svg>`;
  }

  function mount(container, config = {}, callbacks = {}) {
    const rawList = Array.isArray(config.ingredients) && config.ingredients.length
      ? config.ingredients
      : DEFAULT_INGREDIENTS;
    const ingredients = rawList.map((ing, idx) => ({
      ...ing,
      side: ing.side || (LEFT_IDS.has(ing.id) ? "left" : idx < 5 ? "left" : "right")
    }));
    const leftIngs = ingredients.filter((i) => i.side === "left");
    const rightIngs = ingredients.filter((i) => i.side === "right");
    const totalIng = ingredients.length;

    const added = new Set();
    let phase = callbacks.alreadyPassed ? "done" : "ingredients"; // "ingredients" | "stir" | "ready" | "done"
    let stirProgress = phase === "done" ? 1 : 0; // 0..1
    let score = phase === "done" ? 1250 : 0;
    let combo = 0; // 0..5
    let comboHeat = 0; // 0..1
    let lastActionAt = 0;
    let timeLeft = 80; // friendly 01:20 bonus timer (never fails child)
    let swirlAngle = 0;
    let spatulaState = "rest"; // "rest" | "stir" | "flip"
    let spatulaTimer = 0;
    let stirOrbit = 0;
    let wokBounce = 0;
    let flameFlare = 0;
    let isStirring = false;
    let lastTheta = null;
    let lastTickAt = 0;
    let activeDrag = null;
    let rafId = 0;
    let timerId = 0;
    let lastFrame = performance.now();
    const reduce = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

    container.replaceChildren();
    const root = document.createElement("div");
    root.className = "yaku-kitchen";
    root.innerHTML = `
      <div class="yaku-topbar">
        <div class="yaku-level-plaque">
          <span>ด่าน 11 · กวนข้าวยาคู</span>
        </div>
        <div class="yaku-top-stats">
          <div class="yaku-stat-pill yaku-timer-pill" title="เวลาโบนัส (หมดเวลาก็เล่นต่อได้)">
            <svg viewBox="0 0 24 24" class="yaku-mini-ico" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="#ffffff" stroke="#2d6cb5" stroke-width="2.4"/><path d="M12,9 L12,13 L15,15" fill="none" stroke="#2d6cb5" stroke-width="2.2" stroke-linecap="round"/><rect x="9" y="2" width="6" height="2.4" rx="1" fill="#2d6cb5"/></svg>
            <span id="yaku-timer">01:20</span>
          </div>
          <div class="yaku-stat-pill yaku-coin-pill">
            <span class="yaku-coin" aria-hidden="true">฿</span>
            <span id="yaku-score">0</span>
          </div>
          <div class="yaku-stars-pill" aria-label="ความคืบหน้าดาว">
            <div class="yaku-stars-track"><div class="yaku-stars-fill" id="yaku-stars-fill"></div></div>
            <div class="yaku-stars-row">
              ${starSvg(1)}${starSvg(2)}${starSvg(3)}
            </div>
          </div>
        </div>
      </div>

      <div class="yaku-backsplash" aria-hidden="true"></div>

      <div class="yaku-counter">
        <div class="yaku-col yaku-col-left">
          <div class="yaku-order-slip" aria-label="ใบรายการวัตถุดิบข้าวยาคู">
            <div class="yaku-tape" aria-hidden="true"></div>
            <div class="yaku-order-title">ORDER: KHAO YAKOO</div>
            <div class="yaku-order-sub">(ข้าวยาคู)</div>
            <div class="yaku-order-grid" id="yaku-order-grid"></div>
          </div>
          <div class="yaku-bowls-left" id="yaku-bowls-left"></div>
        </div>

        <div class="yaku-col yaku-col-center">
          <div class="yaku-banner" id="yaku-banner" role="status"></div>
          <div class="yaku-stove-wrap">
            <div class="yaku-stove" id="yaku-wok" role="application" aria-label="เตาแก๊สและกระทะกวนข้าวยาคู">
              <svg class="yaku-stove-svg" viewBox="0 0 380 330" aria-hidden="true">
                <defs>
                  <linearGradient id="yk-steel" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#f2f4f7"/>
                    <stop offset="50%" stop-color="#d2d8de"/>
                    <stop offset="100%" stop-color="#b4bcc5"/>
                  </linearGradient>
                  <linearGradient id="yk-pan-well" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#cfd5db"/>
                    <stop offset="100%" stop-color="#e4e8ec"/>
                  </linearGradient>
                  <radialGradient id="yk-wok-metal" cx="48%" cy="44%" r="55%">
                    <stop offset="0%" stop-color="#5a6068"/>
                    <stop offset="76%" stop-color="#2c3136"/>
                    <stop offset="100%" stop-color="#1b1f23"/>
                  </radialGradient>
                  <radialGradient id="yk-batter-glow" cx="46%" cy="44%" r="56%">
                    <stop offset="0%" stop-color="#c3e59f"/>
                    <stop offset="72%" stop-color="#87bf5b"/>
                    <stop offset="100%" stop-color="#5c9338"/>
                  </radialGradient>
                  <linearGradient id="yk-wood-handle" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#7c471e"/>
                    <stop offset="45%" stop-color="#c68346"/>
                    <stop offset="100%" stop-color="#733e18"/>
                  </linearGradient>
                  <radialGradient id="yk-blue-flame" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#e6f9ff"/>
                    <stop offset="45%" stop-color="#3da7ff"/>
                    <stop offset="100%" stop-color="rgba(20,90,230,0)"/>
                  </radialGradient>
                  <linearGradient id="yk-spatula-steel" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#aeb7c0"/>
                    <stop offset="48%" stop-color="#eff3f7"/>
                    <stop offset="100%" stop-color="#8f98a2"/>
                  </linearGradient>
                </defs>

                <!-- Stainless Gas Stove Body -->
                <rect x="28" y="18" width="324" height="292" rx="18" fill="url(#yk-steel)" stroke="#7c858f" stroke-width="3.5"/>
                <rect x="44" y="34" width="292" height="260" rx="14" fill="url(#yk-pan-well)" stroke="#959ea8" stroke-width="2.5"/>

                <!-- Corner Cast-Iron Burner Grates -->
                <g stroke="#2a2f34" stroke-width="11" stroke-linecap="round">
                  <line x1="68" y1="56" x2="122" y2="106" />
                  <line x1="312" y1="56" x2="258" y2="106" />
                  <line x1="68" y1="274" x2="122" y2="224" />
                  <line x1="312" y1="274" x2="258" y2="224" />
                </g>
                <g stroke="#4b525a" stroke-width="3.5" stroke-linecap="round">
                  <line x1="72" y1="60" x2="118" y2="102" />
                  <line x1="308" y1="60" x2="262" y2="102" />
                  <line x1="72" y1="270" x2="118" y2="228" />
                  <line x1="308" y1="270" x2="262" y2="228" />
                </g>

                <!-- Blue Gas Flame Ring Underneath Wok -->
                <g id="yaku-flames" transform="translate(190, 165)">
                  <circle r="118" fill="url(#yk-blue-flame)" opacity="0.52" />
                  ${Array.from({ length: 16 }).map((_, i) => {
                    const ang = (i / 16) * Math.PI * 2;
                    const x1 = Math.cos(ang) * 96;
                    const y1 = Math.sin(ang) * 96;
                    const x2 = Math.cos(ang) * 124;
                    const y2 = Math.sin(ang) * 124;
                    const cx = Math.cos(ang + 0.1) * 112;
                    const cy = Math.sin(ang + 0.1) * 112;
                    return `<path class="yaku-gas-tongue" style="animation-delay:${(i * 0.08).toFixed(2)}s" d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" stroke="#3cb6ff" stroke-width="11" stroke-linecap="round" fill="none" />
                            <path class="yaku-gas-core" style="animation-delay:${(i * 0.08).toFixed(2)}s" d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${(Math.cos(ang)*115).toFixed(1)},${(Math.sin(ang)*115).toFixed(1)}" stroke="#e3f8ff" stroke-width="4.5" stroke-linecap="round" fill="none" />`;
                  }).join("")}
                </g>

                <!-- Cast-Iron Two-Handled Wok Group -->
                <g id="yaku-wok-body" transform="translate(190, 165)">
                  <!-- Wok Shadow -->
                  <circle cx="0" cy="8" r="126" fill="rgba(12,24,42,0.34)" />

                  <!-- Left & Right Wooden Side Handles -->
                  <g>
                    <rect x="-144" y="-12" width="24" height="24" rx="4" fill="#3a4046" stroke="#1b1f23" stroke-width="2" />
                    <path d="M-158,-34 Q-166,0 -158,34 L-139,34 Q-147,0 -139,-34 Z" fill="url(#yk-wood-handle)" stroke="#4c280d" stroke-width="2.6" />
                  </g>
                  <g>
                    <rect x="120" y="-12" width="24" height="24" rx="4" fill="#3a4046" stroke="#1b1f23" stroke-width="2" />
                    <path d="M139,-34 Q147,0 139,34 L158,34 Q166,0 158,-34 Z" fill="url(#yk-wood-handle)" stroke="#4c280d" stroke-width="2.6" />
                  </g>

                  <!-- Outer Wok Rim -->
                  <circle r="125" fill="url(#yk-wok-metal)" stroke="#1a1d21" stroke-width="3.2" />
                  <circle r="115" fill="#23282d" stroke="#5c636b" stroke-width="2.4" />

                  <!-- Batter Pool -->
                  <circle id="yaku-batter" r="106" fill="#ebe7dc" />
                  <circle id="yaku-batter-gloss" r="104" fill="url(#yk-batter-glow)" opacity="0" />

                  <!-- Animated Swirl Ribbons -->
                  <g id="yaku-swirl">
                    <path d="M-76,-12 A76,76 0 0 1 48,-62" fill="none" stroke="rgba(255,255,255,0.44)" stroke-width="9" stroke-linecap="round" />
                    <path d="M-54,28 A62,62 0 0 0 58,12" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="7.5" stroke-linecap="round" />
                    <path d="M-34,-26 A40,40 0 0 1 32,20" fill="none" stroke="rgba(90,145,45,0.34)" stroke-width="6.5" stroke-linecap="round" />
                    <circle cx="-22" cy="18" r="7" fill="rgba(255,255,255,0.28)" />
                    <circle cx="38" cy="-24" r="5" fill="rgba(255,255,255,0.25)" />
                  </g>

                  <!-- Dynamic Floating Ingredient Pieces -->
                  <g id="yaku-flecks"></g>

                  <!-- Splash Ring -->
                  <circle id="yaku-splash" r="22" fill="none" stroke="#ffffff" stroke-width="5" opacity="0" />

                  <!-- Circular Stir Guide (Phase 2) -->
                  <g id="yaku-guide" opacity="0">
                    <circle r="70" fill="none" stroke="rgba(255,255,255,0.92)" stroke-width="4" stroke-dasharray="12 10" />
                    <polygon points="70,-6 80,6 60,6" fill="#ffffff" />
                  </g>

                  <!-- Golden Sparkles -->
                  <g id="yaku-sparkles" opacity="0">
                    <path class="yaku-spark s1" d="M-58,-52 L-54,-65 L-50,-52 L-37,-48 L-50,-44 L-54,-31 L-58,-44 L-71,-48 Z" fill="#fff39b" />
                    <path class="yaku-spark s2" d="M62,-18 L65,-27 L68,-18 L77,-15 L68,-12 L65,-3 L62,-12 L53,-15 Z" fill="#ffe76e" />
                    <path class="yaku-spark s3" d="M-42,58 L-39,49 L-36,58 L-27,61 L-36,64 L-39,73 L-42,64 L-51,61 Z" fill="#fff7b8" />
                  </g>
                </g>

                <!-- Rising Soft Steam Puffs -->
                <g id="yaku-steam" opacity="0" pointer-events="none">
                  <path class="yaku-steam-puff p1" d="M126,118 C110,94 128,68 148,74 C156,56 184,58 186,80 C206,82 204,112 184,116 Z" fill="rgba(255,252,245,0.52)" />
                  <path class="yaku-steam-puff p2" d="M222,108 C210,92 222,72 238,76 C246,62 266,64 268,82 C282,86 280,108 262,110 Z" fill="rgba(255,252,245,0.48)" />
                  <circle class="yaku-steam-puff p3" cx="106" cy="142" r="14" fill="rgba(255,252,245,0.42)" />
                </g>

                <!-- Animated Slotted Metal Spatula (swoops in from spoon rest when stirring!) -->
                <g id="yaku-active-spatula" transform="translate(260, 125) rotate(32)" opacity="0" pointer-events="none">
                  <rect x="-6" y="-82" width="12" height="58" rx="5" fill="url(#yk-wood-handle)" stroke="#4c280d" stroke-width="2" />
                  <rect x="-5" y="-26" width="10" height="22" fill="#b4bcc4" stroke="#535c66" stroke-width="1.5" />
                  <path d="M-24,-6 L24,-6 L20,38 Q0,44 -20,38 Z" fill="url(#yk-spatula-steel)" stroke="#535c66" stroke-width="2" />
                  <rect x="-15" y="4" width="4" height="24" rx="2" fill="#4f5861" />
                  <rect x="-6" y="4" width="4" height="24" rx="2" fill="#4f5861" />
                  <rect x="3" y="4" width="4" height="24" rx="2" fill="#4f5861" />
                  <rect x="12" y="4" width="4" height="24" rx="2" fill="#4f5861" />
                </g>
              </svg>
            </div>
            <div class="yaku-progress-strip">
              <div class="yaku-meter-track"><div class="yaku-meter-fill" id="yaku-meter-fill"></div></div>
              <span class="yaku-meter-label" id="yaku-meter-label">0%</span>
            </div>
          </div>
        </div>

        <div class="yaku-col yaku-col-right">
          <div class="yaku-rest-wrap" aria-hidden="true">
            <svg class="yaku-spoon-rest" id="yaku-rest-spatula" viewBox="0 0 92 220">
              <path d="M22,52 C14,82 14,120 34,130 C54,140 78,124 80,92 C82,60 66,44 46,44 C32,44 26,46 22,52 Z" fill="#efe6d3" stroke="#9e8969" stroke-width="2.5" />
              <ellipse cx="47" cy="86" rx="22" ry="30" fill="#e1d4bc" />
              <g id="yaku-resting-tool" transform="translate(46, 108) rotate(12)">
                <rect x="-7" y="16" width="14" height="72" rx="6" fill="url(#yk-wood-handle)" stroke="#4c280d" stroke-width="2.2" />
                <rect x="-5" y="-12" width="10" height="30" fill="#b4bcc4" stroke="#4f5761" stroke-width="1.8" />
                <path d="M-24,-62 L24,-62 L20,-10 Q0,-4 -20,-10 Z" fill="url(#yk-spatula-steel)" stroke="#4f5761" stroke-width="2.2" />
                <rect x="-15" y="-52" width="4" height="28" rx="2" fill="#4f5861" />
                <rect x="-6" y="-52" width="4" height="28" rx="2" fill="#4f5861" />
                <rect x="3" y="-52" width="4" height="28" rx="2" fill="#4f5861" />
                <rect x="12" y="-52" width="4" height="28" rx="2" fill="#4f5861" />
              </g>
            </svg>
          </div>
          <div class="yaku-bowls-right" id="yaku-bowls-right"></div>
        </div>
      </div>

      <div class="yaku-action-bar">
        <button type="button" class="yaku-act-btn yaku-btn-stir" id="yaku-stir-btn">
          <svg viewBox="0 0 40 40" class="yaku-act-ico" aria-hidden="true">
            <path d="M8,28 A14,10 0 0 1 32,26" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="2.8" stroke-linecap="round"/>
            <path d="M12,18 L24,6 L28,10 L16,22 Z" fill="#fff5e0" stroke="#184785" stroke-width="1.6"/>
            <path d="M10,22 L19,17 L24,22 L16,30 Q11,30 10,22 Z" fill="#e5eef7" stroke="#184785" stroke-width="1.6"/>
          </svg>
          <span>STIR <small>กวน</small></span>
        </button>

        <button type="button" class="yaku-act-btn yaku-btn-flip" id="yaku-flip-btn">
          <svg viewBox="0 0 40 40" class="yaku-act-ico" aria-hidden="true">
            <path d="M12,26 L30,18 L32,23 L14,31 Z" fill="#2c3136"/>
            <line x1="28" y1="20" x2="36" y2="12" stroke="#542c0d" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M10,22 Q12,8 25,11" fill="none" stroke="#fff8d6" stroke-width="3" stroke-linecap="round"/>
            <polygon points="24,6 30,12 22,15" fill="#fff8d6"/>
          </svg>
          <span>FLIP <small>พลิก</small></span>
        </button>

        <div class="yaku-combo-box" id="yaku-combo-box">
          <div class="yaku-combo-label" id="yaku-combo-label">COMBO x1</div>
          <div class="yaku-combo-meter">
            <svg viewBox="0 0 28 28" class="yaku-combo-flame" aria-hidden="true">
              <path d="M14,2 C17,8 23,11 22,18 C21,23 18,26 14,26 C9,26 6,22 6,17 C6,12 10,9 11,6 C12,8 13,8 14,2 Z" fill="#ff6b1a" stroke="#9e2a00" stroke-width="1.4"/>
              <path d="M14,12 C16,15 18,17 17,21 C16,23 15,24 14,24 C12,24 10,22 10,19 C10,16 12,14 14,12 Z" fill="#ffe169"/>
            </svg>
            <div class="yaku-combo-track"><div class="yaku-combo-fill" id="yaku-combo-fill"></div></div>
          </div>
        </div>

        <button type="button" class="yaku-serve-btn" id="yaku-serve-btn" disabled>
          <span class="yaku-serve-spark" aria-hidden="true">✦</span>
          <span id="yaku-serve-label">SERVE!</span>
          <small id="yaku-serve-sub">เสิร์ฟข้าวยาคู</small>
        </button>

        <button type="button" class="yaku-replay-btn" id="yaku-replay-btn" hidden>เล่นอีกรอบ ↻</button>
      </div>
    `;
    container.appendChild(root);

    const timerEl = root.querySelector("#yaku-timer");
    const scoreEl = root.querySelector("#yaku-score");
    const starsFill = root.querySelector("#yaku-stars-fill");
    const starEls = [...root.querySelectorAll(".yaku-star")];
    const orderGrid = root.querySelector("#yaku-order-grid");
    const leftTray = root.querySelector("#yaku-bowls-left");
    const rightTray = root.querySelector("#yaku-bowls-right");
    const bannerEl = root.querySelector("#yaku-banner");
    const wokEl = root.querySelector("#yaku-wok");
    const wokBodyEl = root.querySelector("#yaku-wok-body");
    const flamesEl = root.querySelector("#yaku-flames");
    const batterEl = root.querySelector("#yaku-batter");
    const batterGlossEl = root.querySelector("#yaku-batter-gloss");
    const swirlEl = root.querySelector("#yaku-swirl");
    const flecksEl = root.querySelector("#yaku-flecks");
    const splashEl = root.querySelector("#yaku-splash");
    const guideEl = root.querySelector("#yaku-guide");
    const steamEl = root.querySelector("#yaku-steam");
    const sparklesEl = root.querySelector("#yaku-sparkles");
    const activeSpatula = root.querySelector("#yaku-active-spatula");
    const restingTool = root.querySelector("#yaku-resting-tool");
    const meterFill = root.querySelector("#yaku-meter-fill");
    const meterLabel = root.querySelector("#yaku-meter-label");
    const stirBtn = root.querySelector("#yaku-stir-btn");
    const flipBtn = root.querySelector("#yaku-flip-btn");
    const comboLabel = root.querySelector("#yaku-combo-label");
    const comboFill = root.querySelector("#yaku-combo-fill");
    const serveBtn = root.querySelector("#yaku-serve-btn");
    const serveLabel = root.querySelector("#yaku-serve-label");
    const serveSub = root.querySelector("#yaku-serve-sub");
    const replayBtn = root.querySelector("#yaku-replay-btn");

    const bowlButtons = new Map();
    const orderCells = new Map();

    function overallRatio() {
      return (added.size / totalIng) * 0.45 + stirProgress * 0.55;
    }

    function updateHud() {
      const ratio = phase === "done" ? 1 : overallRatio();
      const pct = Math.round(ratio * 100);
      timerEl.textContent = formatTimer(timeLeft);
      scoreEl.textContent = score.toLocaleString("en-US");
      starsFill.style.width = `${pct}%`;
      starEls.forEach((st, idx) => {
        const threshold = idx === 0 ? 0.33 : idx === 1 ? 0.66 : 0.99;
        st.classList.toggle("is-lit", ratio >= threshold);
      });

      const shownCombo = Math.max(1, combo);
      comboLabel.textContent = `COMBO x${shownCombo}`;
      comboFill.style.width = `${Math.round(comboHeat * 100)}%`;

      const ingRatio = added.size / totalIng;
      if (phase === "ingredients") {
        bannerEl.textContent = `ขั้นที่ 1: แตะหรือลากวัตถุดิบลงกระทะ (${added.size}/${totalIng})`;
        bannerEl.dataset.state = "ing";
        meterFill.style.width = `${Math.round(ingRatio * 100)}%`;
        meterLabel.textContent = `ใส่วัตถุดิบ ${added.size}/${totalIng}`;
        guideEl.setAttribute("opacity", "0");
        steamEl.setAttribute("opacity", String((ingRatio * 0.38).toFixed(2)));
        sparklesEl.setAttribute("opacity", String((ingRatio * 0.25).toFixed(2)));
        batterEl.setAttribute("fill", lerpHex("#efeae0", "#bdda96", ingRatio));
        batterGlossEl.setAttribute("opacity", String((ingRatio * 0.45).toFixed(2)));
        serveBtn.disabled = true;
        serveBtn.classList.remove("is-ready", "is-served");
        serveLabel.textContent = "SERVE!";
        serveSub.textContent = `ใส่ของ ${added.size}/${totalIng}`;
        replayBtn.hidden = true;
      } else if (phase === "stir") {
        const sPct = Math.round(stirProgress * 100);
        bannerEl.textContent = sPct < 45
          ? `ขั้นที่ 2: กด STIR / FLIP หรือลากวนในกระทะ (${sPct}%)`
          : `หอมใบเตยมาก! กวนต่ออีกนิดใกล้สุกแล้ว (${sPct}%)`;
        bannerEl.dataset.state = "stir";
        meterFill.style.width = `${sPct}%`;
        meterLabel.textContent = `กำลังกวน ${sPct}%`;
        guideEl.setAttribute("opacity", stirProgress < 0.85 ? "0.75" : "0");
        steamEl.setAttribute("opacity", String((0.42 + stirProgress * 0.56).toFixed(2)));
        sparklesEl.setAttribute("opacity", String((0.28 + stirProgress * 0.7).toFixed(2)));
        batterEl.setAttribute("fill", lerpHex("#bdda96", "#7cb752", stirProgress));
        batterGlossEl.setAttribute("opacity", String((0.45 + stirProgress * 0.55).toFixed(2)));
        serveBtn.disabled = true;
        serveBtn.classList.remove("is-ready", "is-served");
        serveLabel.textContent = "SERVE!";
        serveSub.textContent = `กวนแล้ว ${sPct}%`;
        replayBtn.hidden = true;
      } else if (phase === "ready") {
        bannerEl.textContent = "สุกหอมน่ากินสุด ๆ แล้ว! กดปุ่ม SERVE! เพื่อเสิร์ฟเลย ✨";
        bannerEl.dataset.state = "ready";
        meterFill.style.width = "100%";
        meterLabel.textContent = "พร้อมเสิร์ฟ 100%!";
        guideEl.setAttribute("opacity", "0");
        steamEl.setAttribute("opacity", "0.95");
        sparklesEl.setAttribute("opacity", "1");
        batterEl.setAttribute("fill", "#77b44e");
        batterGlossEl.setAttribute("opacity", "1");
        serveBtn.disabled = false;
        serveBtn.classList.add("is-ready");
        serveBtn.classList.remove("is-served");
        serveLabel.textContent = "SERVE!";
        serveSub.textContent = "กดเสิร์ฟเลย!";
        replayBtn.hidden = true;
      } else {
        bannerEl.textContent = "เสิร์ฟข้าวยาคูหอมอร่อยสำเร็จแล้ว! ได้ 3 ดาว 🍲🎉";
        bannerEl.dataset.state = "done";
        meterFill.style.width = "100%";
        meterLabel.textContent = "เสิร์ฟแล้ว! ★★★";
        guideEl.setAttribute("opacity", "0");
        steamEl.setAttribute("opacity", "0.95");
        sparklesEl.setAttribute("opacity", "1");
        batterEl.setAttribute("fill", "#74b14b");
        batterGlossEl.setAttribute("opacity", "1");
        serveBtn.disabled = true;
        serveBtn.classList.remove("is-ready");
        serveBtn.classList.add("is-served");
        serveLabel.textContent = "เสิร์ฟแล้ว ✓";
        serveSub.textContent = "ได้ 3 ดาว!";
        replayBtn.hidden = false;
      }
    }

    function bumpCombo(points) {
      const now = performance.now();
      combo = now - lastActionAt < 2800 ? Math.min(5, combo + 1) : 1;
      lastActionAt = now;
      comboHeat = clamp(combo / 5, 0.25, 1);
      score += points + (combo - 1) * 15;
    }

    function triggerSplash(strong = false) {
      if (reduce || !splashEl.animate) return;
      splashEl.animate([
        { opacity: 0.9, r: strong ? 34 : 18 },
        { opacity: 0, r: strong ? 104 : 88 }
      ], { duration: strong ? 520 : 420, easing: "ease-out" });
    }

    function addIngredientFleck(ing, index) {
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      const ang = (index / totalIng) * Math.PI * 2 + 0.35;
      const dist = ing.id === "coconut" ? 0 : 28 + (index % 3) * 20;
      const x = Math.cos(ang) * dist;
      const y = Math.sin(ang) * dist;
      if (ing.id === "corn") {
        for (let k = 0; k < 5; k++) {
          const a2 = ang + k * 1.25;
          const d2 = 22 + ((k * 23) % 58);
          const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
          c.setAttribute("cx", (Math.cos(a2) * d2).toFixed(1));
          c.setAttribute("cy", (Math.sin(a2) * d2).toFixed(1));
          c.setAttribute("r", "6.2");
          c.setAttribute("fill", "#ffd842");
          c.setAttribute("stroke", "#a86d0b");
          c.setAttribute("stroke-width", "1.1");
          g.appendChild(c);
        }
      } else if (ing.id === "coconut") {
        for (let k = 0; k < 5; k++) {
          const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
          const rot = k * 34 - 50;
          p.setAttribute("d", `M-18,${-4 + k * 2} Q0,${-10 + k * 3} 18,${-2 + k * 2}`);
          p.setAttribute("fill", "none");
          p.setAttribute("stroke", k % 2 ? "#ffffff" : "#f0ebe1");
          p.setAttribute("stroke-width", "4.2");
          p.setAttribute("stroke-linecap", "round");
          p.setAttribute("transform", `rotate(${rot})`);
          g.appendChild(p);
        }
      } else if (ing.id === "taro" || ing.id === "yam") {
        for (let k = 0; k < 3; k++) {
          const a2 = ang + k * 2.05;
          const d2 = 34 + k * 16;
          const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
          r.setAttribute("x", (Math.cos(a2) * d2 - 5).toFixed(1));
          r.setAttribute("y", (Math.sin(a2) * d2 - 5).toFixed(1));
          r.setAttribute("width", "10");
          r.setAttribute("height", "10");
          r.setAttribute("rx", "2");
          r.setAttribute("fill", ing.id === "taro" ? "#e5d9ec" : "#f49d44");
          r.setAttribute("stroke", ing.id === "taro" ? "#6c537d" : "#994b15");
          r.setAttribute("stroke-width", "1");
          g.appendChild(r);
        }
      } else if (ing.id === "pandan") {
        for (let k = 0; k < 3; k++) {
          const a2 = ang + k * 2.1;
          const d2 = 40 + k * 14;
          const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
          r.setAttribute("x", (Math.cos(a2) * d2 - 7).toFixed(1));
          r.setAttribute("y", (Math.sin(a2) * d2 - 3).toFixed(1));
          r.setAttribute("width", "14");
          r.setAttribute("height", "5.5");
          r.setAttribute("rx", "1.5");
          r.setAttribute("fill", "#4e9a3d");
          r.setAttribute("transform", `rotate(${k * 42} ${(Math.cos(a2) * d2).toFixed(1)} ${(Math.sin(a2) * d2).toFixed(1)})`);
          g.appendChild(r);
        }
      } else {
        const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        c.setAttribute("cx", x.toFixed(1));
        c.setAttribute("cy", y.toFixed(1));
        c.setAttribute("r", ing.id === "rice-milk" || ing.id === "flour" ? "10" : "7");
        c.setAttribute("fill", ing.color);
        c.setAttribute("opacity", ing.id === "rice-milk" ? "0.62" : "0.9");
        c.setAttribute("stroke", "rgba(90,65,30,0.28)");
        c.setAttribute("stroke-width", "1");
        g.appendChild(c);
      }
      flecksEl.appendChild(g);
    }

    function dropIngredient(ing) {
      if (phase !== "ingredients" || added.has(ing.id)) return;
      added.add(ing.id);
      const b = bowlButtons.get(ing.id);
      if (b) {
        b.disabled = true;
        b.classList.add("is-added");
      }
      const oc = orderCells.get(ing.id);
      if (oc) oc.classList.add("is-checked");
      addIngredientFleck(ing, added.size - 1);
      bumpCombo(50);
      flameFlare = Math.min(1, flameFlare + 0.5);
      triggerSplash(false);
      callbacks.onIngredientAdd?.(ing);
      if (added.size >= totalIng) {
        phase = "stir";
      }
      updateHud();
    }

    function advanceStir(delta, kind = "stir") {
      if (phase === "ingredients") {
        // Gentle nudge telling kids how many bowls remain
        bannerEl.textContent = `ใส่ให้ครบก่อนนะ! เหลืออีก ${totalIng - added.size} ถ้วย`;
        if (!reduce && wokBodyEl.animate) {
          wokBodyEl.animate([
            { transform: "translate(190px, 165px) rotate(0deg)" },
            { transform: "translate(185px, 165px) rotate(-2deg)" },
            { transform: "translate(195px, 165px) rotate(2deg)" },
            { transform: "translate(190px, 165px) rotate(0deg)" }
          ], { duration: 280 });
        }
        return;
      }
      if (phase !== "stir") return;

      stirProgress = clamp(stirProgress + delta, 0, 1);
      spatulaState = kind;
      spatulaTimer = kind === "flip" ? 0.55 : 0.48;
      flameFlare = 1;
      if (kind === "flip") {
        wokBounce = 1;
        bumpCombo(40);
        triggerSplash(true);
        callbacks.onFlip?.(stirProgress);
      } else {
        const now = performance.now();
        if (now - lastTickAt > 220) {
          lastTickAt = now;
          bumpCombo(25);
          callbacks.onStirTick?.(stirProgress);
        }
      }
      if (stirProgress >= 1) {
        phase = "ready";
        triggerSplash(true);
      }
      updateHud();
    }

    function buildUI() {
      orderGrid.replaceChildren();
      leftTray.replaceChildren();
      rightTray.replaceChildren();
      bowlButtons.clear();
      orderCells.clear();

      ingredients.forEach((ing) => {
        const cell = document.createElement("div");
        cell.className = "yaku-order-cell" + (added.has(ing.id) ? " is-checked" : "");
        cell.title = ing.label;
        cell.innerHTML = `${orderIconSvg(ing.id)}<span class="yaku-order-check" aria-hidden="true">✓</span>`;
        orderCells.set(ing.id, cell);
        orderGrid.appendChild(cell);
      });

      const makeBowl = (ing, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `yaku-bowl yaku-bowl-${ing.side}-${idx}` + (added.has(ing.id) ? " is-added" : "");
        btn.disabled = added.has(ing.id);
        btn.setAttribute("aria-label", `ใส่วัตถุดิบ ${ing.label}`);
        btn.innerHTML = `
          <span class="yaku-bowl-art">${bowlSvg(ing.id)}<span class="yaku-bowl-done" aria-hidden="true">✓</span></span>
          <span class="yaku-bowl-label">${ing.label}</span>
        `;
        btn.addEventListener("pointerdown", (e) => {
          if (phase !== "ingredients" || added.has(ing.id) || !e.isPrimary) return;
          e.preventDefault();
          activeDrag = { ing, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, ghost: null };
        });
        btn.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            dropIngredient(ing);
          }
        });
        bowlButtons.set(ing.id, btn);
        return btn;
      };

      leftIngs.forEach((ing, idx) => leftTray.appendChild(makeBowl(ing, idx)));
      rightIngs.forEach((ing, idx) => rightTray.appendChild(makeBowl(ing, idx)));
    }

    function cleanupDrag() {
      if (activeDrag?.ghost) activeDrag.ghost.remove();
      wokEl.classList.remove("is-drop-hover");
      activeDrag = null;
    }

    function onWindowPointerMove(e) {
      if (activeDrag && e.pointerId === activeDrag.id) {
        const dist = Math.hypot(e.clientX - activeDrag.x0, e.clientY - activeDrag.y0);
        if (!activeDrag.moved && dist > 8) {
          activeDrag.moved = true;
          const ghost = document.createElement("div");
          ghost.className = "yaku-drag-ghost";
          ghost.innerHTML = `${orderIconSvg(activeDrag.ing.id)}<span>${activeDrag.ing.label}</span>`;
          container.appendChild(ghost);
          activeDrag.ghost = ghost;
        }
        if (activeDrag.ghost) {
          activeDrag.ghost.style.left = `${e.clientX}px`;
          activeDrag.ghost.style.top = `${e.clientY}px`;
          const wr = wokEl.getBoundingClientRect();
          const inside = e.clientX >= wr.left - 18 && e.clientX <= wr.right + 18 &&
            e.clientY >= wr.top - 18 && e.clientY <= wr.bottom + 18;
          wokEl.classList.toggle("is-drop-hover", inside);
        }
        return;
      }

      if (isStirring && phase === "stir") {
        const wr = wokEl.getBoundingClientRect();
        const cx = wr.left + wr.width / 2;
        const cy = wr.top + wr.height / 2;
        const theta = Math.atan2(e.clientY - cy, e.clientX - cx);
        if (lastTheta !== null) {
          let d = theta - lastTheta;
          if (d > Math.PI) d -= Math.PI * 2;
          if (d < -Math.PI) d += Math.PI * 2;
          swirlAngle += d * 0.9;
          stirOrbit = theta;
          const spinAmount = Math.abs(d);
          if (spinAmount > 0.02 && spinAmount < 1.2) {
            advanceStir(spinAmount / (Math.PI * 6.5), "stir");
          }
        }
        lastTheta = theta;
      }
    }

    function onWindowPointerUp(e) {
      if (activeDrag && e.pointerId === activeDrag.id) {
        const d = activeDrag;
        const wr = wokEl.getBoundingClientRect();
        const inside = e.clientX >= wr.left - 24 && e.clientX <= wr.right + 24 &&
          e.clientY >= wr.top - 24 && e.clientY <= wr.bottom + 24;
        cleanupDrag();
        if (!d.moved || inside) dropIngredient(d.ing);
        return;
      }
      if (isStirring) {
        isStirring = false;
        lastTheta = null;
        wokEl.classList.remove("is-stirring");
      }
    }

    function onWokPointerDown(e) {
      if (phase !== "stir" || !e.isPrimary) return;
      e.preventDefault();
      isStirring = true;
      wokEl.classList.add("is-stirring");
      const wr = wokEl.getBoundingClientRect();
      lastTheta = Math.atan2(e.clientY - (wr.top + wr.height / 2), e.clientX - (wr.left + wr.width / 2));
    }

    function onServeClick() {
      if (phase !== "ready") return;
      phase = "done";
      score += 250;
      triggerSplash(true);
      updateHud();
      callbacks.onComplete?.();
    }

    function resetGame() {
      added.clear();
      flecksEl.replaceChildren();
      phase = "ingredients";
      stirProgress = 0;
      score = 0;
      combo = 0;
      comboHeat = 0;
      timeLeft = 80;
      buildUI();
      updateHud();
    }

    wokEl.addEventListener("pointerdown", onWokPointerDown);
    stirBtn.addEventListener("click", () => {
      stirOrbit += 1.4;
      swirlAngle += 0.9;
      advanceStir(0.14, "stir");
    });
    flipBtn.addEventListener("click", () => {
      swirlAngle += 1.3;
      advanceStir(0.2, "flip");
    });
    serveBtn.addEventListener("click", onServeClick);
    replayBtn.addEventListener("click", resetGame);
    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerUp);

    // Friendly countdown timer (never fails the child)
    timerId = window.setInterval(() => {
      if (phase === "done" || timeLeft <= 0) return;
      timeLeft -= 1;
      timerEl.textContent = formatTimer(timeLeft);
    }, 1000);

    if (phase === "done") {
      ingredients.forEach((ing, idx) => addIngredientFleck(ing, idx));
    }
    buildUI();
    updateHud();

    function tick(now) {
      const dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;

      if (!reduce) {
        const autoSpeed = phase === "ready" || phase === "done" ? 0.55 : phase === "stir" ? 0.35 + stirProgress * 0.9 : 0.14;
        swirlAngle += dt * autoSpeed;
        swirlEl.setAttribute("transform", `rotate(${((swirlAngle * 180) / Math.PI).toFixed(1)})`);
        flecksEl.setAttribute("transform", `rotate(${((swirlAngle * 180) / Math.PI * 0.32).toFixed(1)})`);

        if (flameFlare > 0) flameFlare = Math.max(0, flameFlare - dt * 1.4);
        const fScale = 1 + flameFlare * 0.11 + Math.sin(now * 0.012) * 0.025;
        flamesEl.setAttribute("transform", `translate(190, 165) scale(${fScale.toFixed(3)})`);

        if (wokBounce > 0) {
          wokBounce = Math.max(0, wokBounce - dt * 2.8);
          const lift = Math.sin(wokBounce * Math.PI) * -9;
          const sc = 1 + Math.sin(wokBounce * Math.PI) * 0.045;
          wokBodyEl.setAttribute("transform", `translate(190, ${(165 + lift).toFixed(1)}) scale(${sc.toFixed(3)})`);
        } else {
          wokBodyEl.setAttribute("transform", "translate(190, 165)");
        }

        if (spatulaTimer > 0 || isStirring) {
          spatulaTimer = Math.max(0, spatulaTimer - dt);
          stirOrbit += dt * (spatulaState === "flip" ? 6.5 : 4.2);
          const sx = 190 + Math.cos(stirOrbit) * 46;
          const sy = 165 + Math.sin(stirOrbit) * 42;
          const rot = spatulaState === "flip" ? -18 + Math.sin(now * 0.03) * 28 : (stirOrbit * 180) / Math.PI + 60;
          activeSpatula.setAttribute("opacity", "1");
          activeSpatula.setAttribute("transform", `translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${rot.toFixed(1)})`);
          restingTool.setAttribute("opacity", "0.18");
        } else {
          activeSpatula.setAttribute("opacity", "0");
          restingTool.setAttribute("opacity", "1");
        }
      }

      if (comboHeat > 0 && performance.now() - lastActionAt > 2600 && phase !== "done") {
        comboHeat = Math.max(0, comboHeat - dt * 0.3);
        if (comboHeat === 0) combo = 0;
        comboFill.style.width = `${Math.round(comboHeat * 100)}%`;
        comboLabel.textContent = `COMBO x${Math.max(1, combo)}`;
      }

      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    return {
      destroy() {
        cancelAnimationFrame(rafId);
        clearInterval(timerId);
        cleanupDrag();
        window.removeEventListener("pointermove", onWindowPointerMove);
        window.removeEventListener("pointerup", onWindowPointerUp);
        window.removeEventListener("pointercancel", onWindowPointerUp);
      }
    };
  }

  window.YakuMinigame = { mount, DEFAULT_INGREDIENTS };
})();
