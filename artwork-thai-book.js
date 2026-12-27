/**
 * artwork-thai-book.js
 * จัดหน้ากระดาษโหมด "อ่านหนังสือ" แบบเนื้อหาละหน้า (1 หัวข้อ = 1 หน้าคู่โล่ง สบายตา)
 * ฟอนต์ TH SarabunPSK และโทนอุ่นสะอาดสไตล์ wusab.net
 */

(() => {
  const BASE = window.BOOK_ARTWORK;
  if (!BASE) return;

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function toTexture(c) {
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function addPaperGrain(ctx, w, h, alpha = 0.025) {
    ctx.save();
    for (let i = 0; i < Math.floor((w * h) / 560); i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,252,244,${alpha})` : `rgba(60,46,28,${alpha})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    ctx.restore();
  }

  function wrapThai(ctx, text, maxWidth) {
    if (!text) return [];
    const tokens = (typeof Intl !== "undefined" && Intl.Segmenter)
      ? Array.from(new Intl.Segmenter("th", { granularity: "word" }).segment(text), (s) => s.segment)
      : Array.from(text);
    const lines = [];
    let cur = "";
    for (const tk of tokens) {
      if (tk === "\n") {
        lines.push(cur.trimEnd());
        cur = "";
        continue;
      }
      const next = cur + tk;
      if (ctx.measureText(next).width > maxWidth && cur.length > 0) {
        lines.push(cur.trimEnd());
        cur = tk.trimStart();
      } else {
        cur = next;
      }
    }
    if (cur.trim()) lines.push(cur.trimEnd());
    return lines;
  }

  function drawBackdropFrame(ctx, w, h) {
    ctx.strokeStyle = "#f4ece0";
    ctx.lineWidth = 34;
    ctx.strokeRect(17, 17, w - 34, h - 34);
    ctx.strokeStyle = "rgba(180, 146, 98, 0.35)";
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, w - 72, h - 72);
  }

  function cutoutWithBorder(w, h, drawFn) {
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");
    for (const [ox, oy] of [[-5, 0], [5, 0], [0, -5], [0, 5], [-4, -4], [4, -4], [-4, 4], [4, 4]]) {
      ctx.save();
      ctx.translate(ox, oy);
      drawFn(ctx, w, h, true);
      ctx.restore();
    }
    drawFn(ctx, w, h, false);
    return toTexture(c);
  }

  const HERO_BY_SCENE = {
    title: "chedi",
    toc: "open_book",
    history: "drum",
    history2: "sampan",
    zodiac: "zodiac_wheel",
    chedi: "chedi",
    gate: "arch",
    rice: "rice_pan",
    procession: "banner",
    fire: "campfire",
    namo: "namo",
    pillar: "pillar",
    fabric: "fabric",
    niello: "niello_bowl",
    yanlipao: "yanlipao",
    soup: "soup_pot",
    mrap: "mrap",
    mangosteen: "mangosteen",
    pada: "pada_tea",
    colophon: "open_book"
  };

  const paperImgCache = new Map();

  function loadPaperImageEntry(dataUrl, onReady) {
    let entry = paperImgCache.get(dataUrl);
    if (!entry) {
      if (paperImgCache.size >= 48) {
        const oldestKey = paperImgCache.keys().next().value;
        paperImgCache.delete(oldestKey);
      }
      const img = new Image();
      entry = { img, ready: false, error: false, callbacks: new Set() };
      paperImgCache.set(dataUrl, entry);
      img.onload = () => {
        entry.ready = true;
        const cbs = [...entry.callbacks];
        entry.callbacks.clear();
        cbs.forEach((cb) => { try { cb(); } catch {} });
      };
      img.onerror = () => {
        entry.error = true;
        entry.callbacks.clear();
      };
      img.src = dataUrl;
    }
    if (!entry.ready && !entry.error && typeof onReady === "function") {
      entry.callbacks.add(onReady);
    }
    return entry;
  }

  function clipRoundedImageRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.clip();
  }

  BASE.createPrintedSpread = function (stage, total, onImageReady) {
    const width = 780, height = 972, scale = 1.5;
    const margin = 55, lineWidth = width - margin * 2;
    const pageEnd = 885;
    const canvases = [0, 1].map(() => makeCanvas(width * scale, height * scale));
    const contexts = canvases.map((canvas) => canvas.getContext("2d"));
    const measure = contexts[0];
    const sans = '"TH SarabunPSK", "TH Sarabun New", "Sarabun", sans-serif';
    const serif = '"TH SarabunPSK", "TH Sarabun New", "Sarabun", sans-serif';
    const ink = "#31233c";
    const accent = "#705280";
    const bodyBlocks = [
      ...stage.content.body.map((text, index) => ({ text, key: `body-${index}` })),
      ...stage.content.bullets.map((text, index) => ({ text, key: `bullet-${index}`, bullet: true })),
      ...(stage.content.source ? [{ text: `ที่มา: ${stage.content.source}`, key: "source", source: true }] : [])
    ];

    function layout(bodySize, titleSize) {
      const pages = [[], []];
      const sides = {};
      const used = [137, 137];
      let side = 0;
      let overflow = false;
      const write = (text, style, space = 0, bullet = false, key = "") => {
        measure.font = style.font;
        const indent = bullet ? 25 : 0;
        const lines = wrapThai(measure, text, lineWidth - indent);
        const blockHeight = lines.length * style.leading;
        if (side === 0 && used[0] + blockHeight > pageEnd && blockHeight <= pageEnd - 137) side = 1;
        for (const [index, line] of lines.entries()) {
          if (used[side] + style.leading > pageEnd) {
            if (side === 1) { overflow = true; return; }
            side = 1;
          }
          if (key && !sides[key]) sides[key] = side === 0 ? "left" : "right";
          used[side] += style.leading;
          pages[side].push({ text: line, x: margin + indent, y: used[side], bullet: bullet && index === 0, ...style });
        }
        used[side] += space;
      };
      write(stage.title, { font: `700 ${titleSize}px ${serif}`, leading: titleSize * 1.12, color: ink }, 8);
      write(stage.subtitle, { font: `700 28px ${sans}`, leading: 32, color: accent }, 14);
      for (const block of bodyBlocks) {
        if (overflow) break;
        const size = block.source ? bodySize - 4 : bodySize;
        write(block.text, { font: `400 ${size}px ${serif}`, leading: size * 1.24, color: block.source ? "#655d4c" : ink }, 10, block.bullet, block.key);
      }
      if (stage.content.quote && !overflow) {
        if (side === 0) side = 1;
        write(stage.content.quote, { font: `700 ${bodySize}px ${serif}`, leading: bodySize * 1.24, color: accent }, 12, false, "quote");
      }
      return { pages, used, overflow, sides };
    }

    let placement;
    for (const size of [38, 35, 32, 29, 26, 23, 20]) {
      placement = layout(size, size >= 32 ? 56 : size >= 26 ? 48 : 42);
      if (!placement.overflow) break;
    }

    for (const [side, ctx] of contexts.entries()) {
      ctx.scale(scale, scale);
      const paper = ctx.createLinearGradient(side === 0 ? 0 : width, 0, side === 0 ? width : 0, 0);
      paper.addColorStop(0, "#fffaf1");
      paper.addColorStop(0.88, "#f9f0e5");
      paper.addColorStop(1, "#cdb9ce");
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = accent;
      ctx.font = `700 28px ${sans}`;
      ctx.fillText(stage.category, margin, 70, lineWidth);
      ctx.fillStyle = "#c2acc8";
      ctx.fillRect(margin, 94, lineWidth, 1.5);
      ctx.fillRect(margin, 904, lineWidth, 1.5);

      for (const item of placement.pages[side]) {
        ctx.font = item.font;
        ctx.fillStyle = item.color;
        if (item.bullet) ctx.fillText("•", margin, item.y);
        ctx.fillText(item.text, item.x, item.y, lineWidth - (item.x - margin));
      }

      if (side === 1) {
        const customUrl = typeof stage.paperImage === "string" && stage.paperImage.startsWith("data:image/")
          ? stage.paperImage
          : "";
        if (customUrl) {
          const entry = loadPaperImageEntry(customUrl, onImageReady);
          if (entry.ready && entry.img.naturalWidth > 0 && entry.img.naturalHeight > 0 && placement.used[1] < 660) {
            const maxW = lineWidth - 16;
            const availH = Math.min(440, 868 - placement.used[1] - 24);
            if (availH >= 120) {
              const ratio = Math.min(availH / entry.img.naturalHeight, maxW / entry.img.naturalWidth);
              const artWidth = entry.img.naturalWidth * ratio;
              const artHeight = entry.img.naturalHeight * ratio;
              const artX = (width - artWidth) / 2;
              const artY = placement.used[1] + 20 + Math.max(0, (availH - artHeight) / 2);
              ctx.save();
              clipRoundedImageRect(ctx, artX, artY, artWidth, artHeight, 12);
              ctx.drawImage(entry.img, artX, artY, artWidth, artHeight);
              ctx.restore();
            }
          } else if (entry.error && placement.used[1] < 610) {
            const image = BASE.getCutoutTexture(HERO_BY_SCENE[stage.popupSceneConfig.sceneKey] || "open_book").image;
            const artHeight = Math.min(315, 855 - placement.used[1]);
            const ratio = Math.min(artHeight / image.height, 350 / image.width);
            const artWidth = image.width * ratio;
            ctx.drawImage(image, (width - artWidth) / 2, placement.used[1] + 20, artWidth, image.height * ratio);
          }
        } else if (placement.used[1] < 610) {
          const image = BASE.getCutoutTexture(HERO_BY_SCENE[stage.popupSceneConfig.sceneKey] || "open_book").image;
          const artHeight = Math.min(315, 855 - placement.used[1]);
          const ratio = Math.min(artHeight / image.height, 350 / image.width);
          const artWidth = image.width * ratio;
          ctx.drawImage(image, (width - artWidth) / 2, placement.used[1] + 20, artWidth, image.height * ratio);
        }
      }

      ctx.fillStyle = "#675d4e";
      ctx.font = `700 26px ${sans}`;
      ctx.textAlign = side === 0 ? "left" : "right";
      ctx.fillText(side === 0 ? `ด่าน ${stage.number} / ${total}` : String(stage.number), side === 0 ? margin : width - margin, 943);
      addPaperGrain(ctx, width, height, 0.016);
    }

    return canvases.map((canvas) => {
      const texture = toTexture(canvas);
      texture.userData.overflow = placement.overflow;
      texture.userData.readingSides = placement.sides;
      return texture;
    });
  };

  /* ================= 1) One-Topic-Per-Page Book Spread Renderer ================= */
  BASE.createBookStoryPageTexture = function (side, stage) {
    const w = 780, h = 972;
    const scale = 1.4;
    const c = makeCanvas(Math.round(w * scale), Math.round(h * scale));
    const ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    const total = (window.DEFAULT_BOOK_DATA && window.DEFAULT_BOOK_DATA.stages) ? window.DEFAULT_BOOK_DATA.stages.length : 20;

    // กระดาษปอนด์ถนอมสายตา + เงาร่องสันหนังสือ
    const bg = ctx.createLinearGradient(side === "left" ? 0 : w, 0, side === "left" ? w : 0, 0);
    bg.addColorStop(0, "#fdfaf3");
    bg.addColorStop(0.84, "#f5efe2");
    bg.addColorStop(1, "#d6c8ad");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const innerPad = side === "left" ? 68 : 88;
    const outerPad = side === "left" ? 86 : 68;
    const xStart = side === "left" ? outerPad : innerPad;
    const xEnd = w - (side === "left" ? innerPad : outerPad);
    const contentW = xEnd - xStart;

    // Running Header บางเบา
    ctx.font = '700 23px "TH SarabunPSK", "Sarabun", sans-serif';
    ctx.fillStyle = "#7a6f62";
    ctx.textAlign = side === "left" ? "left" : "right";
    ctx.fillText(side === "left" ? "รอยเรื่อง รอยรส เมือง ณ ฅอน" : (stage.chapter || ""), side === "left" ? xStart : xEnd, 62);
    ctx.strokeStyle = "rgba(120, 102, 78, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(xStart, 76);
    ctx.lineTo(xEnd, 76);
    ctx.stroke();

    // Footer เลขหน้า
    ctx.strokeStyle = "rgba(120, 102, 78, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xStart, h - 82);
    ctx.lineTo(xEnd, h - 82);
    ctx.stroke();
    ctx.fillStyle = "#7a6f62";
    ctx.font = '700 23px "TH SarabunPSK", "Sarabun", sans-serif';
    ctx.textAlign = side === "left" ? "left" : "right";
    ctx.fillText(side === "left" ? `หน้า ${stage.number || 1}` : `หน้า ${stage.number || 1} จาก ${total}`, side === "left" ? xStart : xEnd, h - 50);

    /* ---------- Left Page: Clean One-Topic Reading Flow ---------- */
    if (side === "left") {
      let y = 128;
      // ป้ายหมวดสีส้มอุ่น (สไตล์ talk.wusab.net)
      ctx.textAlign = "left";
      ctx.fillStyle = "#ea580c";
      ctx.font = '700 24px "TH SarabunPSK", "Sarabun", sans-serif';
      ctx.fillText(stage.chapter || "นครศรีธรรมราช", xStart, y);
      y += 46;

      // ชื่อหัวข้อใหญ่
      ctx.fillStyle = "#18181b";
      ctx.font = '700 42px "TH SarabunPSK", "Sarabun", sans-serif';
      wrapThai(ctx, stage.title || "", contentW).forEach((ln) => {
        ctx.fillText(ln, xStart, y);
        y += 46;
      });

      // คำโปรยสั้น ๆ
      if (stage.subtitle) {
        ctx.fillStyle = "#62626d";
        ctx.font = '400 26px "TH SarabunPSK", "Sarabun", sans-serif';
        wrapThai(ctx, stage.subtitle, contentW).forEach((ln) => {
          ctx.fillText(ln, xStart, y + 4);
          y += 32;
        });
        y += 10;
      }

      // แถบส้มคั่นสั้น ๆ
      ctx.fillStyle = "#f97316";
      ctx.fillRect(xStart, y, 64, 4);
      y += 34;

      const maxBottom = h - 108;

      // ย่อหน้าเนื้อหา
      if (Array.isArray(stage.body) && stage.body.length) {
        ctx.fillStyle = "#18181b";
        ctx.font = '400 27px "TH SarabunPSK", "Sarabun", sans-serif';
        stage.body.forEach((para) => {
          const lines = wrapThai(ctx, para, contentW - 6);
          lines.forEach((ln, idx) => {
            if (y > maxBottom) return;
            ctx.fillText(ln, idx === 0 ? xStart + 26 : xStart, y);
            y += 34;
          });
          y += 14;
        });
      }

      // รายการข้อย่อย
      if (Array.isArray(stage.bullets) && stage.bullets.length) {
        const isDense = stage.bullets.length >= 6 || stage.layout === "references";
        const fSize = isDense ? 23 : 25;
        const lH = isDense ? 28 : 32;
        ctx.font = `400 ${fSize}px "TH SarabunPSK", "Sarabun", sans-serif`;
        stage.bullets.forEach((item) => {
          const lines = wrapThai(ctx, item, contentW - 24);
          lines.forEach((ln, idx) => {
            if (y > maxBottom) return;
            if (idx === 0) {
              ctx.fillStyle = "#ea580c";
              ctx.fillText("•", xStart + 2, y);
              ctx.fillStyle = "#18181b";
            }
            ctx.fillText(ln, xStart + 22, y);
            y += lH;
          });
          y += isDense ? 7 : 10;
        });
      }

      if (stage.source && y < maxBottom - 10) {
        ctx.fillStyle = "#71717a";
        ctx.font = '400 20px "TH SarabunPSK", "Sarabun", sans-serif';
        wrapThai(ctx, `ที่มา: ${stage.source}`, contentW).slice(0, 2).forEach((ln) => {
          ctx.fillText(ln, xStart, h - 106);
        });
      }

      addPaperGrain(ctx, w, h);
      return toTexture(c);
    }

    /* ---------- Right Page: Title / TOC / Framed Illustration ---------- */
    const cx = (xStart + xEnd) / 2;

    if (stage.layout === "title") {
      ctx.strokeStyle = "rgba(234, 88, 12, 0.35)";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(xStart + 10, 108, contentW - 20, h - 220);

      const emblem = BASE.getCutoutTexture("chedi").image;
      const eH = 260, eW = eH * (emblem.width / emblem.height);
      ctx.drawImage(emblem, cx - eW / 2, 168, eW, eH);

      ctx.textAlign = "center";
      ctx.fillStyle = "#18181b";
      ctx.font = '700 54px "TH SarabunPSK", "Sarabun", sans-serif';
      ctx.fillText("รอยเรื่อง รอยรส", cx, 502);

      ctx.fillStyle = "#c2410c";
      ctx.font = '700 35px "TH SarabunPSK", "Sarabun", sans-serif';
      ctx.fillText("เมือง ณ ฅอน", cx, 552);

      ctx.fillStyle = "#71717a";
      ctx.font = '400 24px "TH SarabunPSK", "Sarabun", sans-serif';
      ctx.fillText("เรื่องเล่าเมืองนครศรีธรรมราช · ฉบับเนื้อหาละหน้า (20 หน้า)", cx, 622);
      ctx.fillText("เปิดปุ่ม “ป๊อปอัป 3D” ด้านบน เพื่อกางฉากสามมิติ", cx, 780);

      addPaperGrain(ctx, w, h);
      return toTexture(c);
    }

    if (stage.layout === "toc") {
      ctx.textAlign = "left";
      ctx.fillStyle = "#18181b";
      ctx.font = '700 40px "TH SarabunPSK", "Sarabun", sans-serif';
      ctx.fillText("สารบัญทั้ง 20 หน้า", xStart, 134);
      ctx.fillStyle = "#f97316";
      ctx.fillRect(xStart, 152, 56, 4);

      const list = (window.DEFAULT_BOOK_DATA && window.DEFAULT_BOOK_DATA.stages) ? window.DEFAULT_BOOK_DATA.stages : [];
      let y = 192;
      list.forEach((st) => {
        if (y > h - 102) return;
        ctx.textAlign = "left";
        ctx.fillStyle = "#27272a";
        ctx.font = '400 21px "TH SarabunPSK", "Sarabun", sans-serif';
        ctx.fillText(st.title.slice(0, 34), xStart, y);

        ctx.textAlign = "right";
        ctx.fillStyle = "#ea580c";
        ctx.font = '700 21px "TH SarabunPSK", "Sarabun", sans-serif';
        ctx.fillText(String(st.number), xEnd, y);
        y += 33.5;
      });
      addPaperGrain(ctx, w, h);
      return toTexture(c);
    }

    // Standard Right Page: Clean Illustrated Card + Highlight Quote
    const padX = 8;
    const frameX = xStart + padX;
    const frameW = contentW - padX * 2;
    const frameY = 122;
    const frameH = 470;

    ctx.fillStyle = "rgba(15, 23, 42, 0.08)";
    ctx.fillRect(frameX + 8, frameY + 10, frameW, frameH);

    const bgTex = BASE.createBackdropTexture(stage.sceneKey || "chedi", stage);
    ctx.save();
    ctx.beginPath();
    ctx.rect(frameX, frameY, frameW, frameH);
    ctx.clip();
    const src = bgTex.image;
    const srcA = src.width / src.height;
    const dstA = frameW / frameH;
    let dw = frameW, dh = frameH, dx = frameX, dy = frameY;
    if (srcA > dstA) {
      dw = frameH * srcA;
      dx = frameX - (dw - frameW) / 2;
    } else {
      dh = frameW / srcA;
      dy = frameY - (dh - frameH) / 2;
    }
    ctx.drawImage(src, dx, dy, dw, dh);
    bgTex.dispose();

    const heroKind = HERO_BY_SCENE[stage.sceneKey] || "chedi";
    const heroImg = BASE.getCutoutTexture(heroKind).image;
    const hA = heroImg.width / heroImg.height;
    const drawH = heroKind === "banner" ? 240 : 340;
    const drawW = Math.min(frameW - 48, drawH * hA);
    const finalH = drawW / hA;
    ctx.drawImage(heroImg, frameX + (frameW - drawW) / 2, frameY + frameH - finalH - 22, drawW, finalH);
    ctx.restore();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 10;
    ctx.strokeRect(frameX, frameY, frameW, frameH);
    ctx.strokeStyle = "rgba(24,24,27,0.12)";
    ctx.lineWidth = 2;
    ctx.strokeRect(frameX - 5, frameY - 5, frameW + 10, frameH + 10);

    // คำโปรยไฮไลต์ใต้ภาพ
    if (stage.quote) {
      ctx.fillStyle = "#fff4ec";
      ctx.fillRect(frameX, 628, frameW, 118);
      ctx.fillStyle = "#ea580c";
      ctx.fillRect(frameX, 628, 5, 118);
      ctx.textAlign = "left";
      ctx.fillStyle = "#18181b";
      ctx.font = '400 26px "TH SarabunPSK", "Sarabun", sans-serif';
      wrapThai(ctx, stage.quote, frameW - 42).slice(0, 3).forEach((ln, i) => {
        ctx.fillText(ln, frameX + 22, 668 + i * 32);
      });
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#71717a";
    ctx.font = '400 22px "TH SarabunPSK", "Sarabun", sans-serif';
    ctx.fillText("กดปุ่ม “ป๊อปอัป 3D” ด้านบน เพื่อกางฉากกระดาษตัดหน้านี้", cx, 818);

    addPaperGrain(ctx, w, h);
    return toTexture(c);
  };

  /* ================= 2) Tailored Backdrops for Every Topic ================= */
  const origBackdrop = BASE.createBackdropTexture;
  BASE.createBackdropTexture = function (sceneKey, stage) {
    if (["gate", "shore", "chedi", "niello", "procession"].includes(sceneKey)) {
      return origBackdrop(sceneKey, stage);
    }
    const w = 1280, h = 620;
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");

    const palettes = {
      title: ["#1f2937", "#3b4c63", "#ea9a48"],
      toc: ["#26384a", "#45647c", "#e4d2b4"],
      history: ["#3b2a1e", "#6b472b", "#dfa358"],
      history2: ["#1f3244", "#3d5e78", "#dfb06c"],
      zodiac: ["#1b2b40", "#304e6e", "#d8aa5c"],
      rice: ["#3c2e1c", "#6f532c", "#e8be6c"],
      fire: ["#1c1926", "#5c2b22", "#eb8938"],
      namo: ["#1d232b", "#394452", "#c8b99e"],
      pillar: ["#241f22", "#572f29", "#e0ab58"],
      fabric: ["#381c1a", "#752c24", "#e0a54e"],
      yanlipao: ["#2e241b", "#5c452e", "#d6b888"],
      soup: ["#3c2918", "#784c24", "#e4aa54"],
      mrap: ["#38241b", "#7a3b28", "#e8b45c"],
      mangosteen: ["#233829", "#42664a", "#e4d498"],
      pada: ["#362519", "#72492a", "#e6b874"],
      colophon: ["#1f2937", "#3d4f63", "#e2ad5c"]
    };
    const [p0, p1, p2] = palettes[sceneKey] || palettes.title;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, p0); g.addColorStop(0.58, p1); g.addColorStop(1, p2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const halo = ctx.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.45, 420);
    halo.addColorStop(0, "rgba(255,240,196,0.34)");
    halo.addColorStop(1, "rgba(255,240,196,0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(w / 2, h * 0.45, 420, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = "rgba(255, 232, 180, 0.24)";
    ctx.lineWidth = 3;
    if (["zodiac", "namo"].includes(sceneKey)) {
      ctx.beginPath(); ctx.arc(w / 2, h * 0.46, 205, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(w / 2, h * 0.46, 248, 0, Math.PI * 2); ctx.stroke();
    } else if (sceneKey === "fabric") {
      for (let x = 0; x < w; x += 84) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 60, h); ctx.stroke();
      }
    } else if (sceneKey === "history" || sceneKey === "history2") {
      ctx.fillStyle = "rgba(38,24,14,0.38)";
      ctx.beginPath();
      ctx.moveTo(0, h); ctx.lineTo(0, 410);
      ctx.lineTo(240, 310); ctx.lineTo(520, 390);
      ctx.lineTo(780, 290); ctx.lineTo(1080, 370);
      ctx.lineTo(1280, 330); ctx.lineTo(1280, h); ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeRect(140, 88, w - 280, h - 176);
    }

    addPaperGrain(ctx, w, h, 0.03);
    drawBackdropFrame(ctx, w, h);
    return toTexture(c);
  };

  /* ================= 3) Tailored Paper Cutouts for All 20 Pages ================= */
  const origCutout = BASE.getCutoutTexture;
  BASE.getCutoutTexture = function (kind) {
    if (["arch", "palm", "lotus", "sampan", "wave", "chedi", "elephant", "puppet", "banner", "devotee", "lantern"].includes(kind)) {
      return origCutout(kind);
    }

    if (kind === "rice_pan") {
      return cutoutWithBorder(320, 260, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#3b3532";
        ctx.beginPath(); ctx.arc(160, 140, 108, 0, Math.PI, false); ctx.closePath(); ctx.fill();
        if (!sil) {
          ctx.fillStyle = "#e6b85c";
          ctx.beginPath(); ctx.ellipse(160, 140, 96, 28, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fff4d4";
          ctx.beginPath(); ctx.ellipse(145, 134, 42, 10, -0.1, 0, Math.PI * 2); ctx.fill();
          // ไม้พายกวนข้าว
          ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 12;
          ctx.beginPath(); ctx.moveTo(160, 138); ctx.lineTo(232, 34); ctx.stroke();
        }
      });
    }

    if (kind === "campfire") {
      return cutoutWithBorder(300, 280, (ctx, w, h, sil) => {
        // กองฟืน
        ctx.fillStyle = sil ? "#f7eedb" : "#6b4325";
        ctx.save(); ctx.translate(150, 212); ctx.rotate(0.26); ctx.fillRect(-78, -14, 156, 28); ctx.restore();
        ctx.save(); ctx.translate(150, 212); ctx.rotate(-0.26); ctx.fillRect(-78, -14, 156, 28); ctx.restore();
        // เปลวไฟอุ่น
        ctx.fillStyle = sil ? "#f7eedb" : "#ea580c";
        ctx.beginPath();
        ctx.moveTo(150, 32);
        ctx.bezierCurveTo(222, 104, 214, 196, 150, 204);
        ctx.bezierCurveTo(86, 196, 78, 104, 150, 32);
        ctx.fill();
        if (!sil) {
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.moveTo(150, 88);
          ctx.bezierCurveTo(188, 134, 184, 188, 150, 194);
          ctx.bezierCurveTo(116, 188, 112, 134, 150, 88);
          ctx.fill();
        }
      });
    }

    if (kind === "open_book") {
      return cutoutWithBorder(420, 280, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#c2410c";
        ctx.fillRect(36, 70, 348, 174);
        ctx.fillStyle = sil ? "#f7eedb" : "#faf4e6";
        ctx.beginPath(); ctx.moveTo(52, 82); ctx.quadraticCurveTo(130, 56, 210, 82); ctx.lineTo(210, 224); ctx.quadraticCurveTo(130, 198, 52, 224); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(210, 82); ctx.quadraticCurveTo(290, 56, 368, 82); ctx.lineTo(368, 224); ctx.quadraticCurveTo(290, 198, 210, 224); ctx.closePath(); ctx.fill();
        if (!sil) {
          ctx.strokeStyle = "#8a6227"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(210, 82); ctx.lineTo(210, 224); ctx.stroke();
          ctx.strokeStyle = "#d4a862"; ctx.lineWidth = 4;
          for (let i = 0; i < 4; i++) {
            ctx.beginPath(); ctx.moveTo(82, 118 + i * 24); ctx.lineTo(186, 118 + i * 24); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(234, 118 + i * 24); ctx.lineTo(338, 118 + i * 24); ctx.stroke();
          }
        }
      });
    }

    if (kind === "drum") {
      return cutoutWithBorder(320, 280, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#8b6938";
        ctx.beginPath(); ctx.moveTo(46, 54); ctx.lineTo(274, 54); ctx.lineTo(236, 152); ctx.lineTo(266, 248); ctx.lineTo(54, 248); ctx.lineTo(84, 152); ctx.closePath(); ctx.fill();
        if (!sil) {
          ctx.fillStyle = "#c99a49"; ctx.beginPath(); ctx.ellipse(160, 54, 114, 28, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#4b3519"; ctx.lineWidth = 4; ctx.stroke();
          ctx.strokeStyle = "#f2d688"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(160, 54, 72, 16, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(92, 130); ctx.lineTo(228, 130); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(86, 174); ctx.lineTo(234, 174); ctx.stroke();
        }
      });
    }

    if (kind === "zodiac_wheel") {
      return cutoutWithBorder(380, 380, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#22364a";
        ctx.beginPath(); ctx.arc(190, 190, 158, 0, Math.PI * 2); ctx.fill();
        if (!sil) {
          ctx.strokeStyle = "#e8c56d"; ctx.lineWidth = 8; ctx.stroke();
          ctx.beginPath(); ctx.arc(190, 190, 112, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.stroke();
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            ctx.beginPath(); ctx.moveTo(190 + Math.cos(a) * 58, 190 + Math.sin(a) * 58); ctx.lineTo(190 + Math.cos(a) * 156, 190 + Math.sin(a) * 156); ctx.stroke();
            ctx.fillStyle = "#f5dc93"; ctx.beginPath(); ctx.arc(190 + Math.cos(a) * 134, 190 + Math.sin(a) * 134, 9, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = "#ea580c"; ctx.beginPath(); ctx.arc(190, 190, 56, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffffff"; ctx.font = '700 40px "IBM Plex Sans Thai", "Manrope", Tahoma, sans-serif'; ctx.textAlign = "center";
          ctx.fillText("12", 190, 204);
        }
      });
    }

    if (kind === "namo") {
      return cutoutWithBorder(260, 260, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#c7ced4";
        ctx.beginPath(); ctx.arc(130, 130, 96, 0, Math.PI * 2); ctx.fill();
        if (!sil) {
          ctx.strokeStyle = "#48515a"; ctx.lineWidth = 5; ctx.stroke();
          const shine = ctx.createRadialGradient(100, 96, 12, 130, 130, 96);
          shine.addColorStop(0, "#ffffff"); shine.addColorStop(0.55, "#c0c8d0"); shine.addColorStop(1, "#6d767e");
          ctx.fillStyle = shine; ctx.beginPath(); ctx.arc(130, 130, 82, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#1f2429"; ctx.font = '700 58px "IBM Plex Sans Thai", "Manrope", Tahoma, sans-serif'; ctx.textAlign = "center";
          ctx.fillText("น", 130, 150);
        }
      });
    }

    if (kind === "pillar") {
      return cutoutWithBorder(280, 420, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#f4ead4"; ctx.fillRect(62, 260, 156, 146);
        ctx.fillStyle = sil ? "#f7eedb" : "#c8963e"; ctx.beginPath(); ctx.moveTo(140, 22); ctx.lineTo(192, 138); ctx.lineTo(88, 138); ctx.closePath(); ctx.fill();
        ctx.fillStyle = sil ? "#f7eedb" : "#9e3528"; ctx.fillRect(92, 138, 96, 122);
        if (!sil) {
          ctx.fillStyle = "#e8c46d"; ctx.fillRect(122, 160, 36, 100);
          ctx.strokeStyle = "#6f4e1d"; ctx.lineWidth = 4; ctx.strokeRect(62, 260, 156, 146);
        }
      });
    }

    if (kind === "fabric") {
      return cutoutWithBorder(280, 380, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#8c2b22"; ctx.fillRect(48, 34, 184, 316);
        if (!sil) {
          ctx.strokeStyle = "#f2d282"; ctx.lineWidth = 5;
          for (let y = 66; y < 330; y += 44) {
            ctx.beginPath(); ctx.moveTo(64, y); ctx.lineTo(140, y - 20); ctx.lineTo(216, y); ctx.lineTo(140, y + 20); ctx.closePath(); ctx.stroke();
          }
        }
      });
    }

    if (kind === "niello_bowl") {
      return cutoutWithBorder(280, 240, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#1f242b";
        ctx.beginPath(); ctx.arc(140, 126, 98, 0, Math.PI, false); ctx.lineTo(238, 86); ctx.lineTo(42, 86); ctx.closePath(); ctx.fill();
        if (!sil) {
          ctx.strokeStyle = "#d5dce2"; ctx.lineWidth = 6; ctx.stroke();
          ctx.fillStyle = "#cfd6dc"; ctx.beginPath(); ctx.ellipse(140, 86, 98, 22, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#c8963e"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(60, 128); ctx.quadraticCurveTo(140, 168, 220, 128); ctx.stroke();
        }
      });
    }

    if (kind === "yanlipao") {
      return cutoutWithBorder(260, 260, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#4a3322";
        ctx.beginPath(); ctx.arc(130, 118, 66, Math.PI, 0, false); ctx.strokeStyle = sil ? "#f7eedb" : "#c8963e"; ctx.lineWidth = 14; ctx.stroke();
        ctx.fillRect(46, 118, 168, 116);
        if (!sil) {
          ctx.strokeStyle = "#d2a85f"; ctx.lineWidth = 3;
          for (let x = 58; x < 210; x += 22) {
            ctx.beginPath(); ctx.moveTo(x, 124); ctx.lineTo(x + 12, 228); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x + 12, 124); ctx.lineTo(x, 228); ctx.stroke();
          }
        }
      });
    }

    if (kind === "soup_pot") {
      return cutoutWithBorder(300, 260, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#8d4928";
        ctx.beginPath(); ctx.ellipse(150, 152, 108, 72, 0, 0, Math.PI * 2); ctx.fill();
        if (!sil) {
          ctx.fillStyle = "#e09f3e"; ctx.beginPath(); ctx.ellipse(150, 112, 92, 28, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#d86c2c"; ctx.beginPath(); ctx.arc(128, 112, 14, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(176, 106, 12, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#f7eedb"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(122, 76); ctx.quadraticCurveTo(114, 52, 128, 34); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(170, 74); ctx.quadraticCurveTo(180, 48, 168, 28); ctx.stroke();
        }
      });
    }

    if (kind === "mrap") {
      return cutoutWithBorder(320, 320, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#c8963e";
        ctx.beginPath(); ctx.moveTo(64, 240); ctx.lineTo(256, 240); ctx.lineTo(222, 296); ctx.lineTo(98, 296); ctx.closePath(); ctx.fill();
        ctx.fillStyle = sil ? "#f7eedb" : "#efe0bc"; ctx.fillRect(88, 168, 144, 72);
        ctx.fillStyle = sil ? "#f7eedb" : "#b8402e"; ctx.beginPath(); ctx.moveTo(160, 48); ctx.lineTo(224, 168); ctx.lineTo(96, 168); ctx.closePath(); ctx.fill();
        if (!sil) {
          ctx.strokeStyle = "#f4d88c"; ctx.lineWidth = 5; ctx.strokeRect(88, 168, 144, 72);
          ctx.fillStyle = "#ffe296"; [120, 160, 200].forEach((x) => { ctx.beginPath(); ctx.arc(x, 204, 14, 0, Math.PI * 2); ctx.fill(); });
        }
      });
    }

    if (kind === "mangosteen") {
      return cutoutWithBorder(300, 300, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#6c4a2b"; ctx.fillRect(142, 162, 16, 120);
        ctx.fillStyle = sil ? "#f7eedb" : "#f9f6ee";
        [92, 134, 174].forEach((cy) => { ctx.beginPath(); ctx.arc(150, cy, 42, 0, Math.PI * 2); ctx.fill(); });
        if (!sil) {
          ctx.strokeStyle = "#bfb5a2"; ctx.lineWidth = 3;
          [92, 134, 174].forEach((cy) => { ctx.beginPath(); ctx.arc(150, cy, 42, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(150, cy - 22); ctx.lineTo(150, cy + 22); ctx.stroke(); });
        }
      });
    }

    if (kind === "pada_tea") {
      return cutoutWithBorder(320, 260, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#8c4a22"; ctx.beginPath(); ctx.arc(110, 164, 72, 0, Math.PI * 2); ctx.fill();
        if (!sil) { ctx.fillStyle = "#f2e7d0"; ctx.beginPath(); ctx.arc(110, 164, 22, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = sil ? "#f7eedb" : "#f0e6d2"; ctx.fillRect(198, 122, 86, 108);
        if (!sil) { ctx.fillStyle = "#a64c24"; ctx.fillRect(204, 134, 74, 24); ctx.strokeStyle = "#8a6227"; ctx.lineWidth = 4; ctx.strokeRect(198, 122, 86, 108); }
      });
    }

    return origCutout(kind);
  };

  /* ================= 4) Crisp Stage Illustration for Storybook Reader ================= */
  const illustrationCache = new Map();
  BASE.createStageIllustrationDataUrl = function (stage) {
    const customUrl = stage?.popupSceneConfig?.imageUrl?.trim();
    if (customUrl) return customUrl;
    const sceneKey = stage?.popupSceneConfig?.sceneKey || "title";
    const cacheKey = `${stage?.id || "page"}:${sceneKey}`;
    if (illustrationCache.has(cacheKey)) return illustrationCache.get(cacheKey);

    const w = 760, h = 900;
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");

    // 1) Draw backdrop cover-cropped to portrait illustration card
    const bgTex = BASE.createBackdropTexture(sceneKey, stage);
    const bgCanvas = bgTex && bgTex.image;
    if (bgCanvas && bgCanvas.width && bgCanvas.height) {
      const scale = Math.max(w / bgCanvas.width, h / bgCanvas.height);
      const dw = bgCanvas.width * scale;
      const dh = bgCanvas.height * scale;
      ctx.drawImage(bgCanvas, (w - dw) / 2, (h - dh) / 2, dw, dh);
      bgTex.dispose?.();
    } else {
      ctx.fillStyle = "#e8dfd0";
      ctx.fillRect(0, 0, w, h);
    }

    // Gentle radial vignette so hero art pops clearly
    const vignette = ctx.createRadialGradient(w / 2, h * 0.48, 80, w / 2, h * 0.48, Math.max(w, h) * 0.68);
    vignette.addColorStop(0, "rgba(255,248,230,0.08)");
    vignette.addColorStop(1, "rgba(22,16,28,0.28)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // 2) Draw centered hero cutout with soft drop shadow
    const heroKind = HERO_BY_SCENE[sceneKey] || "chedi";
    const heroTex = BASE.getCutoutTexture(heroKind);
    const heroCanvas = heroTex && heroTex.image;
    if (heroCanvas && heroCanvas.width && heroCanvas.height) {
      const maxW = w * 0.72;
      const maxH = h * 0.62;
      const ratio = Math.min(maxW / heroCanvas.width, maxH / heroCanvas.height);
      const dw = heroCanvas.width * ratio;
      const dh = heroCanvas.height * ratio;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2 + 12;
      ctx.save();
      ctx.shadowColor = "rgba(18, 12, 22, 0.36)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 14;
      ctx.drawImage(heroCanvas, dx, dy, dw, dh);
      ctx.restore();
      heroTex.dispose?.();
    }

    // Subtle crisp inner frame
    ctx.strokeStyle = "rgba(250, 248, 244, 0.72)";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    const url = c.toDataURL("image/png");
    illustrationCache.set(cacheKey, url);
    return url;
  };
})();
