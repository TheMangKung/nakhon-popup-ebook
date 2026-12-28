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

  const STORAGE_PUBLIC_PREFIX = "https://qqthouuusyiwrqnpmhqc.supabase.co/storage/v1/object/public/book-stage-images/";
  function isValidPaperImageUrl(url) {
    if (typeof url !== "string" || !url) return false;
    if (url.startsWith(STORAGE_PUBLIC_PREFIX) && url.length <= 512 && !url.includes("..")) return true;
    return /^data:image\/(jpeg|png|webp);base64,/i.test(url);
  }
  BASE.isValidPaperImageUrl = isValidPaperImageUrl;

  const paperImgCache = new Map();
  const paperCollageCache = new Map();

  function makePaperCollage(images) {
    const key = images.map((img) => img.src).join("|");
    if (paperCollageCache.has(key)) return paperCollageCache.get(key);
    const canvas = makeCanvas(670, images.length === 2 ? 440 : 540);
    const ctx = canvas.getContext("2d");
    const rows = Math.ceil(images.length / 2);
    const gap = 12;
    const cellW = (canvas.width - gap) / 2;
    const cellH = (canvas.height - gap * (rows - 1)) / rows;
    images.forEach((img, i) => {
      const row = Math.floor(i / 2);
      const count = Math.min(2, images.length - row * 2);
      const x = count === 1 ? (canvas.width - cellW) / 2 : (i % 2) * (cellW + gap);
      const y = row * (cellH + gap);
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const ratio = Math.min(cellW / w, cellH / h);
      const dw = w * ratio, dh = h * ratio;
      ctx.drawImage(img, x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
    });
    if (paperCollageCache.size >= 12) paperCollageCache.delete(paperCollageCache.keys().next().value);
    paperCollageCache.set(key, canvas);
    return canvas;
  }

  function loadPaperImageEntry(url, onReady) {
    let entry = paperImgCache.get(url);
    if (!entry) {
      if (paperImgCache.size >= 96) {
        const oldestKey = paperImgCache.keys().next().value;
        paperImgCache.delete(oldestKey);
      }
      const isRemote = typeof url === "string" && url.startsWith("http");
      const img = new Image();
      entry = { img, ready: false, error: false, retries: 0, callbacks: new Set() };
      paperImgCache.set(url, entry);

      const finishReady = () => {
        if (entry.ready) return;
        entry.ready = true;
        const cbs = [...entry.callbacks];
        entry.callbacks.clear();
        cbs.forEach((cb) => { try { cb(); } catch {} });
      };

      const startLoad = (srcUrl) => {
        if (isRemote) img.crossOrigin = "anonymous";
        img.src = srcUrl;
      };

      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().then(finishReady, finishReady);
        } else {
          finishReady();
        }
      };

      img.onerror = () => {
        if (isRemote && entry.retries < 1) {
          entry.retries += 1;
          window.setTimeout(() => {
            if (!entry.ready && paperImgCache.get(url) === entry) {
              const sep = url.includes("?") ? "&" : "?";
              startLoad(`${url}${sep}retry=${entry.retries}`);
            }
          }, 1200);
          return;
        }
        entry.error = true;
        entry.callbacks.clear();
        window.setTimeout(() => {
          if (entry.error && paperImgCache.get(url) === entry) {
            paperImgCache.delete(url);
          }
        }, 10000);
      };

      startLoad(url);
    }
    if (!entry.ready && !entry.error && typeof onReady === "function") {
      entry.callbacks.add(onReady);
    }
    return entry;
  }

  BASE.preloadStageImages = function (stage) {
    if (!stage || typeof stage !== "object") return;
    if (isValidPaperImageUrl(stage.paperImage)) {
      loadPaperImageEntry(stage.paperImage);
    }
    if (Array.isArray(stage.paperExtras)) {
      stage.paperExtras.slice(0, 3).forEach((url) => {
        if (isValidPaperImageUrl(url)) loadPaperImageEntry(url);
      });
    }
  };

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

  function parseInlineRuns(text) {
    const src = String(text || "");
    if (!src) return [];
    const runs = [];
    const re = /(\*\*([^*\n]+?)\*\*|\*([^*\n]+?)\*)/g;
    let last = 0;
    let m;
    while ((m = re.exec(src)) !== null) {
      if (m.index > last) runs.push({ text: src.slice(last, m.index), bold: false, italic: false });
      if (m[2] !== undefined) runs.push({ text: m[2], bold: true, italic: false });
      else if (m[3] !== undefined) runs.push({ text: m[3], bold: false, italic: true });
      last = m.index + m[0].length;
    }
    if (last < src.length) runs.push({ text: src.slice(last), bold: false, italic: false });
    return runs;
  }

  function normalizeHexColor(val, fallback) {
    return typeof val === "string" && /^#[0-9a-f]{6}$/i.test(val.trim())
      ? val.trim().toLowerCase()
      : fallback;
  }

  function clampNum(v, min, max, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }

  function normalizePaperLayout(raw) {
    const r = raw && typeof raw === "object" ? raw : {};
    const img = r.image && typeof r.image === "object" ? r.image : {};
    const fontScale = ["auto", "sm", "md", "lg", "xl", "2xl"].includes(r.fontScale) ? r.fontScale : "auto";
    const textAlign = ["left", "center", "right"].includes(r.textAlign) ? r.textAlign : "left";
    const verticalAlign = ["top", "middle", "bottom"].includes(r.verticalAlign) ? r.verticalAlign : "top";
    const quoteSide = ["auto", "left", "right-top"].includes(r.quoteSide) ? r.quoteSide : "auto";
    const mode = ["auto", "wrap", "float", "full", "spread", "hidden"].includes(img.mode) ? img.mode : "auto";
    return {
      fontScale,
      textAlign,
      verticalAlign,
      quoteSide,
      titleColor: normalizeHexColor(r.titleColor, "#31233c"),
      bodyColor: normalizeHexColor(r.bodyColor, "#31233c"),
      accentColor: normalizeHexColor(r.accentColor, "#705280"),
      image: {
        mode,
        side: img.side === 0 ? 0 : 1,
        pageCoords: true,
        x: Number(clampNum(img.pageCoords ? img.x : (55 + 670 * clampNum(img.x, 0.08, 0.92, 0.5)) / 780, 0, 1, 0.5).toFixed(4)),
        y: Number(clampNum(img.pageCoords ? img.y : (112 + 778 * clampNum(img.y, 0.16, 0.86, 0.58)) / 972, 0, 1, 0.58).toFixed(4)),
        width: Number(clampNum(img.width, 0.18, 780 / 670, 0.56).toFixed(4))
      }
    };
  }

  BASE.parseInlineRuns = parseInlineRuns;
  BASE.normalizePaperLayout = normalizePaperLayout;

  function makeFontString(size, family, bold, italic) {
    const style = italic ? "italic " : "";
    const weight = bold ? "700 " : "400 ";
    return `${style}${weight}${size}px ${family}`;
  }

  function segmentThaiWords(text) {
    if (!text) return [];
    return (typeof Intl !== "undefined" && Intl.Segmenter)
      ? Array.from(new Intl.Segmenter("th", { granularity: "word" }).segment(text), (s) => s.segment)
      : Array.from(text);
  }

  function tokenizeStyledWords(text, baseBold, baseItalic) {
    const runs = parseInlineRuns(text);
    const tokens = [];
    for (const run of runs) {
      const words = segmentThaiWords(run.text);
      for (const w of words) {
        if (w === "\n") {
          tokens.push({ newline: true, text: "", bold: baseBold || run.bold, italic: baseItalic || run.italic });
        } else {
          tokens.push({ newline: false, text: w, bold: baseBold || run.bold, italic: baseItalic || run.italic });
        }
      }
    }
    return tokens;
  }

  function takeOneWrappedLine(ctx, tokens, startIdx, maxWidth, size, family) {
    const segs = [];
    let lineW = 0;
    let i = startIdx;
    const appendSeg = (text, bold, italic, w) => {
      const last = segs[segs.length - 1];
      if (last && last.bold === bold && last.italic === italic) {
        last.text += text;
      } else {
        segs.push({ text, bold, italic });
      }
      lineW += w;
    };
    while (i < tokens.length) {
      const tk = tokens[i];
      if (tk.newline) {
        i++;
        break;
      }
      const isLeadSpace = segs.length === 0 && /^\s+$/.test(tk.text);
      if (isLeadSpace) {
        i++;
        continue;
      }
      ctx.font = makeFontString(size, family, tk.bold, tk.italic);
      const w = ctx.measureText(tk.text).width;
      if (segs.length > 0 && lineW + w > maxWidth) {
        break;
      }
      appendSeg(tk.text, tk.bold, tk.italic, w);
      i++;
    }
    // Trim trailing spaces on the last segment
    if (segs.length) {
      const tail = segs[segs.length - 1];
      const trimmed = tail.text.trimEnd();
      if (trimmed !== tail.text) {
        ctx.font = makeFontString(size, family, tail.bold, tail.italic);
        lineW -= ctx.measureText(tail.text).width - ctx.measureText(trimmed).width;
        tail.text = trimmed;
      }
    }
    return { segs, width: lineW, nextIdx: i };
  }

  BASE.renderPrintedSpreadCanvases = function (stage, total, onImageReady, options = {}) {
    const width = 780, height = 972;
    const scale = Number.isFinite(options.scale) && options.scale > 0 ? options.scale : 1.5;
    const margin = 55, lineWidth = width - margin * 2;
    const pageTop = 137;
    const pageEnd = 885;
    const canvases = [0, 1].map(() => makeCanvas(Math.round(width * scale), Math.round(height * scale)));
    const contexts = canvases.map((canvas) => canvas.getContext("2d"));
    const measure = contexts[0];
    const family = '"TH SarabunPSK", "TH Sarabun New", "Sarabun", sans-serif';
    const layoutCfg = normalizePaperLayout(stage.paperLayout);
    const titleInk = layoutCfg.titleColor;
    const bodyInk = layoutCfg.bodyColor;
    const accent = layoutCfg.accentColor;

    // Resolve image upfront so Word-style text wrap knows exact dimensions
    const customUrl = isValidPaperImageUrl(stage.paperImage)
      ? stage.paperImage
      : "";
    let resolvedImg = null;
    let isCustomImg = false;
    let imgPending = false;
    if (layoutCfg.image.mode !== "hidden") {
      if (customUrl) {
        const entry = loadPaperImageEntry(customUrl, onImageReady);
        if (entry.ready && entry.img.naturalWidth > 0 && entry.img.naturalHeight > 0) {
          resolvedImg = entry.img;
          isCustomImg = true;
        } else if (!entry.error) {
          imgPending = true;
        } else {
          const tex = BASE.getCutoutTexture(HERO_BY_SCENE[stage.popupSceneConfig?.sceneKey] || "open_book", onImageReady);
          if (tex?.image && (tex.image.naturalWidth || tex.image.width) > 0) resolvedImg = tex.image;
        }
      } else {
        const tex = BASE.getCutoutTexture(HERO_BY_SCENE[stage.popupSceneConfig?.sceneKey] || "open_book", onImageReady);
        if (tex?.image && (tex.image.naturalWidth || tex.image.width) > 0) resolvedImg = tex.image;
      }
    }

    const extras = Array.isArray(stage.paperExtras) ? stage.paperExtras
      .filter((url) => isValidPaperImageUrl(url)).slice(0, 3) : [];
    if (isCustomImg && extras.length) {
      const entries = extras.map((url) => loadPaperImageEntry(url, onImageReady));
      if (entries.every((entry) => entry.ready || entry.error)) {
        const images = [resolvedImg, ...entries.filter((entry) => entry.ready).map((entry) => entry.img)];
        if (images.length > 1) resolvedImg = makePaperCollage(images);
      }
    }
    const imgW0 = resolvedImg ? (resolvedImg.naturalWidth || resolvedImg.width || 0) : 0;
    const imgH0 = resolvedImg ? (resolvedImg.naturalHeight || resolvedImg.height || 0) : 0;
    let customImgRect = null;
    if (resolvedImg && imgW0 > 0 && imgH0 > 0 && layoutCfg.image.mode === "spread") {
      customImgRect = { side: 0, x: 0, y: 0, w: width, h: height, isCustom: true, spread: true };
    } else if (resolvedImg && imgW0 > 0 && imgH0 > 0 && layoutCfg.image.mode === "full") {
      customImgRect = { side: layoutCfg.image.side, x: 0, y: 0, w: width, h: height, isCustom: true, full: true };
    } else if (resolvedImg && imgW0 > 0 && imgH0 > 0 && (layoutCfg.image.mode === "wrap" || layoutCfg.image.mode === "float")) {
      const targetW = Math.min(width, Math.round(lineWidth * layoutCfg.image.width));
      const maxH = height;
      const ratio = Math.min(targetW / imgW0, maxH / imgH0);
      const drawW = Math.max(90, Math.round(imgW0 * ratio));
      const drawH = Math.max(60, Math.round(imgH0 * ratio));
      const minCenterX = drawW / 2;
      const maxCenterX = width - drawW / 2;
      const minCenterY = drawH / 2;
      const maxCenterY = height - drawH / 2;
      const rawCx = layoutCfg.image.x * width;
      const rawCy = layoutCfg.image.y * height;
      const cx = Math.max(minCenterX, Math.min(maxCenterX, rawCx));
      const cy = Math.max(minCenterY, Math.min(maxCenterY, rawCy));
      customImgRect = {
        side: layoutCfg.image.side === 0 ? 0 : 1,
        x: Math.round(cx - drawW / 2),
        y: Math.round(cy - drawH / 2),
        w: drawW,
        h: drawH,
        isCustom: isCustomImg
      };
    }

    const rawBody = Array.isArray(stage.content?.body) ? stage.content.body : [];
    const rawBullets = Array.isArray(stage.content?.bullets) ? stage.content.bullets : [];
    const bodyBlocks = [
      ...rawBody.map((text, index) => ({
        text,
        key: `body-${index}`,
        field: "body",
        isBreak: String(text || "").trim() === "---"
      })),
      ...rawBullets.map((text, index) => ({ text, key: `bullet-${index}`, field: "bullets", bullet: true })),
      ...(stage.content?.source ? [{ text: `ที่มา: ${stage.content.source}`, key: "source", field: "source", source: true }] : [])
    ];

    function getLineCorridor(side, yTop, leading, indent) {
      if (layoutCfg.image.mode !== "wrap" || !customImgRect || customImgRect.side !== side) {
        return { x: margin + indent, w: lineWidth - indent, skipTo: null };
      }
      const lineBottom = yTop + leading;
      const overlaps = lineBottom > customImgRect.y - 10 && yTop < customImgRect.y + customImgRect.h + 14;
      if (!overlaps) {
        return { x: margin + indent, w: lineWidth - indent, skipTo: null };
      }
      const leftSpace = customImgRect.x - margin - 18;
      const rightStart = customImgRect.x + customImgRect.w + 18;
      const rightSpace = (width - margin) - rightStart;
      if (leftSpace >= 210 && leftSpace >= rightSpace) {
        return { x: margin + indent, w: leftSpace - indent, skipTo: null };
      }
      if (rightSpace >= 210) {
        return { x: rightStart + indent, w: rightSpace - indent, skipTo: null };
      }
      return { x: margin + indent, w: lineWidth - indent, skipTo: customImgRect.y + customImgRect.h + 18 };
    }

    function layout(bodySize, titleSize) {
      const pages = [[], []];
      const sides = {};
      const used = [pageTop, pageTop];
      const regions = [];
      const coveredSide = layoutCfg.image.mode === "full" && customImgRect ? customImgRect.side : -1;
      let side = coveredSide === 0 ? 1 : 0;
      let overflow = false;

      const recordRegion = (s, field, x, y, w, h) => {
        if (!field) return;
        const found = regions.find((r) => r.side === s && r.field === field);
        if (found) {
          const x2 = Math.max(found.x + found.w, x + w);
          const y2 = Math.max(found.y + found.h, y + h);
          found.x = Math.min(found.x, x);
          found.y = Math.min(found.y, y);
          found.w = x2 - found.x;
          found.h = y2 - found.y;
        } else {
          regions.push({ side: s, field, x, y, w, h });
        }
      };

      const writeStyled = (text, opts) => {
        const {
          size, leading, color, space = 0, bullet = false, key = "", field = "",
          baseBold = false, baseItalic = false, align = layoutCfg.textAlign,
          forceSide = null
        } = opts;
        if (!String(text || "").trim()) return;
        if (forceSide === 0 || forceSide === 1) side = forceSide === coveredSide ? 1 - forceSide : forceSide;
        if (side === coveredSide) {
          if (side === 0) side = 1;
          else { overflow = true; return; }
        }
        const indent = bullet ? 25 : 0;
        const tokens = tokenizeStyledWords(text, baseBold, baseItalic);
        let idx = 0;
        let lineNum = 0;
        let guard = 0;
        while (idx < tokens.length && guard < 400) {
          guard++;
          if (used[side] + leading > pageEnd) {
            if (side === 1 || forceSide !== null || coveredSide === 1) {
              overflow = true;
              return;
            }
            side = 1;
          }
          const corr = getLineCorridor(side, used[side], leading, indent);
          if (corr.skipTo !== null) {
            used[side] = Math.max(used[side] + 4, corr.skipTo);
            continue;
          }
          const line = takeOneWrappedLine(measure, tokens, idx, Math.max(60, corr.w), size, family);
          if (line.nextIdx === idx) {
            idx++;
            continue;
          }
          idx = line.nextIdx;
          if (!line.segs.length) continue;
          if (key && !sides[key]) sides[key] = side === 0 ? "left" : "right";
          let startX = corr.x;
          if (align === "center") startX = corr.x + Math.max(0, (corr.w - line.width) / 2);
          else if (align === "right") startX = corr.x + Math.max(0, corr.w - line.width);
          const baselineY = used[side] + leading;
          pages[side].push({
            segs: line.segs,
            size,
            color,
            x: startX,
            bulletX: corr.x - indent,
            y: baselineY,
            bullet: bullet && lineNum === 0
          });
          recordRegion(side, field, corr.x - indent, used[side], corr.w + indent, leading);
          used[side] = baselineY;
          lineNum++;
        }
        used[side] += space;
      };

      // Reserve top of right page for Quote if quoteSide === "right-top"
      if (stage.content?.quote && layoutCfg.quoteSide === "right-top") {
        const savedSide = side;
        writeStyled(stage.content.quote, {
          size: bodySize, leading: bodySize * 1.24, color: accent, space: 14,
          baseBold: true, key: "quote", field: "quote", forceSide: 1
        });
        side = savedSide;
      }

      writeStyled(stage.title, {
        size: titleSize, leading: titleSize * 1.12, color: titleInk, space: 8,
        baseBold: true, field: "title"
      });
      writeStyled(stage.subtitle, {
        size: 28, leading: 32, color: accent, space: 14,
        baseBold: true, field: "subtitle"
      });

      for (const block of bodyBlocks) {
        if (overflow) break;
        if (block.isBreak) {
          if (side === 0) side = 1;
          continue;
        }
        const size = block.source ? Math.max(16, bodySize - 4) : bodySize;
        writeStyled(block.text, {
          size,
          leading: size * 1.24,
          color: block.source ? "#655d4c" : bodyInk,
          space: 10,
          bullet: Boolean(block.bullet),
          key: block.key,
          field: block.field
        });
      }

      if (stage.content?.quote && !overflow && layoutCfg.quoteSide !== "right-top") {
        if (layoutCfg.quoteSide === "auto" && side === 0) side = 1;
        writeStyled(stage.content.quote, {
          size: bodySize, leading: bodySize * 1.24, color: accent, space: 12,
          baseBold: true, key: "quote", field: "quote"
        });
      }

      return { pages, used, overflow, sides, regions };
    }

    const fixedMap = {
      sm: [24, 40],
      md: [30, 48],
      lg: [36, 56],
      xl: [42, 62],
      "2xl": [48, 92]
    };
    let placement;
    if (fixedMap[layoutCfg.fontScale]) {
      const [bSize, tSize] = fixedMap[layoutCfg.fontScale];
      placement = layout(bSize, tSize);
    } else {
      for (const size of [38, 35, 32, 29, 26, 23, 20]) {
        placement = layout(size, size >= 32 ? 56 : size >= 26 ? 48 : 42);
        if (!placement.overflow) break;
      }
    }

    if (layoutCfg.verticalAlign === "middle" || layoutCfg.verticalAlign === "bottom") {
      const boxTop = 114;
      const boxBot = 886;
      const boxH = boxBot - boxTop;
      for (const s of [0, 1]) {
        const items = placement.pages[s];
        if (!items.length) continue;
        if (customImgRect && customImgRect.side === s && layoutCfg.image.mode === "wrap") continue;
        let minTop = Infinity;
        let maxBot = -Infinity;
        for (const it of items) {
          const t = it.y - it.size * 0.78;
          const b = it.y + it.size * 0.22;
          if (t < minTop) minTop = t;
          if (b > maxBot) maxBot = b;
        }
        const blockH = maxBot - minTop;
        if (blockH < boxH) {
          const targetTop = layoutCfg.verticalAlign === "middle"
            ? boxTop + (boxH - blockH) / 2
            : boxBot - blockH;
          const dy = Math.round(targetTop - minTop);
          if (dy > 0) {
            for (const it of items) it.y += dy;
            for (const r of placement.regions) {
              if (r.side === s) r.y += dy;
            }
          }
        }
      }
    }

    // Determine final image rect (auto mode uses remaining right-page space)
    let finalImgRect = customImgRect;
    if (!finalImgRect && layoutCfg.image.mode === "auto" && resolvedImg && imgW0 > 0 && imgH0 > 0) {
      if (isCustomImg && placement.used[1] < 660) {
        const maxW = lineWidth - 16;
        const availH = Math.min(440, 868 - placement.used[1] - 24);
        if (availH >= 120) {
          const ratio = Math.min(availH / imgH0, maxW / imgW0);
          const artWidth = imgW0 * ratio;
          const artHeight = imgH0 * ratio;
          finalImgRect = {
            side: 1,
            x: Math.round((width - artWidth) / 2),
            y: Math.round(placement.used[1] + 20 + Math.max(0, (availH - artHeight) / 2)),
            w: Math.round(artWidth),
            h: Math.round(artHeight),
            isCustom: true
          };
        }
      } else if (!isCustomImg && placement.used[1] < 610) {
        const artHeight = Math.min(315, 855 - placement.used[1]);
        const ratio = Math.min(artHeight / imgH0, 350 / imgW0);
        const artWidth = imgW0 * ratio;
        finalImgRect = {
          side: 1,
          x: Math.round((width - artWidth) / 2),
          y: Math.round(placement.used[1] + 20),
          w: Math.round(artWidth),
          h: Math.round(imgH0 * ratio),
          isCustom: false
        };
      }
    }

    const regionsWithCat = [
      { side: 0, field: "category", x: margin, y: 38, w: lineWidth, h: 46 },
      { side: 1, field: "category", x: margin, y: 38, w: lineWidth, h: 46 },
      ...placement.regions
    ];

    for (const [side, ctx] of contexts.entries()) {
      ctx.scale(scale, scale);
      if (layoutCfg.image.mode === "spread") {
        ctx.fillStyle = "#f6eee0";
        ctx.fillRect(0, 0, width, height);
        if (resolvedImg && imgW0 > 0 && imgH0 > 0 && !imgPending) {
          const spreadW = width * 2;
          const fit = Math.min(spreadW / imgW0, height / imgH0);
          const drawW = imgW0 * fit;
          const drawH = imgH0 * fit;
          const offsetX = (spreadW - drawW) / 2;
          const offsetY = (height - drawH) / 2;
          ctx.save();
          if (side === 1) ctx.translate(-width, 0);
          ctx.drawImage(resolvedImg, offsetX, offsetY, drawW, drawH);
          ctx.restore();
          const spineGrad = side === 0
            ? ctx.createLinearGradient(width - 22, 0, width, 0)
            : ctx.createLinearGradient(0, 0, 22, 0);
          if (side === 0) {
            spineGrad.addColorStop(0, "rgba(80, 56, 42, 0)");
            spineGrad.addColorStop(1, "rgba(80, 56, 42, 0.14)");
            ctx.fillStyle = spineGrad;
            ctx.fillRect(width - 22, 0, 22, height);
          } else {
            spineGrad.addColorStop(0, "rgba(80, 56, 42, 0.14)");
            spineGrad.addColorStop(1, "rgba(80, 56, 42, 0)");
            ctx.fillStyle = spineGrad;
            ctx.fillRect(0, 0, 22, height);
          }
        }
        continue;
      }
      if (finalImgRect?.full && finalImgRect.side === side && resolvedImg) {
        const ratio = Math.max(width / imgW0, height / imgH0);
        const sw = width / ratio, sh = height / ratio;
        ctx.drawImage(resolvedImg, (imgW0 - sw) / 2, (imgH0 - sh) / 2, sw, sh, 0, 0, width, height);
        continue;
      }
      const paper = ctx.createLinearGradient(side === 0 ? 0 : width, 0, side === 0 ? width : 0, 0);
      paper.addColorStop(0, "#fffaf1");
      paper.addColorStop(0.88, "#f9f0e5");
      paper.addColorStop(1, "#cdb9ce");
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = accent;
      ctx.font = `700 28px ${family}`;
      ctx.textAlign = "left";
      ctx.fillText(stage.category || "", margin, 70, lineWidth);
      ctx.fillStyle = "#c2acc8";
      ctx.fillRect(margin, 94, lineWidth, 1.5);
      ctx.fillRect(margin, 904, lineWidth, 1.5);

      for (const item of placement.pages[side]) {
        ctx.fillStyle = item.color;
        if (item.bullet) {
          ctx.font = makeFontString(item.size, family, false, false);
          ctx.fillText("•", item.bulletX, item.y);
        }
        let cursorX = item.x;
        for (const seg of item.segs) {
          ctx.font = makeFontString(item.size, family, seg.bold, seg.italic);
          ctx.fillText(seg.text, cursorX, item.y);
          cursorX += ctx.measureText(seg.text).width;
        }
      }

      if (finalImgRect && finalImgRect.side === side && resolvedImg && !imgPending) {
        if (finalImgRect.isCustom) {
          ctx.save();
          clipRoundedImageRect(ctx, finalImgRect.x, finalImgRect.y, finalImgRect.w, finalImgRect.h, 12);
          ctx.drawImage(resolvedImg, finalImgRect.x, finalImgRect.y, finalImgRect.w, finalImgRect.h);
          ctx.restore();
        } else {
          ctx.drawImage(resolvedImg, finalImgRect.x, finalImgRect.y, finalImgRect.w, finalImgRect.h);
        }
      }

      ctx.fillStyle = "#675d4e";
      ctx.font = `700 26px ${family}`;
      ctx.textAlign = side === 0 ? "left" : "right";
      ctx.fillText(side === 0 ? `ด่าน ${stage.number} / ${total}` : String(stage.number), side === 0 ? margin : width - margin, 943);
      addPaperGrain(ctx, width, height, 0.016);
    }

    return {
      canvases,
      overflow: placement.overflow,
      sides: placement.sides,
      imageRect: finalImgRect ? { ...finalImgRect, hasImage: true } : null,
      regions: regionsWithCat
    };
  };

  BASE.createPrintedSpread = function (stage, total, onImageReady) {
    const res = BASE.renderPrintedSpreadCanvases(stage, total, onImageReady, { scale: 1.5 });
    return res.canvases.map((canvas) => {
      const texture = toTexture(canvas);
      texture.userData.overflow = res.overflow;
      texture.userData.readingSides = res.sides;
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
  const popupAssetImgCache = new Map();

  function loadPopupAssetImage(url, onReady) {
    let entry = popupAssetImgCache.get(url);
    if (!entry) {
      const img = new Image();
      entry = { img, ready: false, error: false, callbacks: new Set() };
      popupAssetImgCache.set(url, entry);
      img.onload = () => {
        entry.ready = true;
        const cbs = [...entry.callbacks];
        entry.callbacks.clear();
        cbs.forEach((cb) => { try { cb(img); } catch {} });
      };
      img.onerror = () => {
        entry.error = true;
        entry.callbacks.clear();
      };
      img.src = url;
    }
    if (!entry.ready && !entry.error && typeof onReady === "function") {
      entry.callbacks.add(onReady);
    }
    return entry;
  }

  const ILLUSTRATED_BACKDROPS = {
    title: "assets/popup/bg-title.webp?v=p1-nb-1"
  };
  // Related pages share a scene key but use different illustrated backdrops.
  const POPUP_BACKDROPS_BY_PAGE = new Map([
    ["p-2", "assets/popup/bg-p2.webp"],
    ["p-3", "assets/popup/bg-p3.webp"],
    ["p-3b", "assets/popup/bg-p3b.webp"],
    ["p-4", "assets/popup/bg-p4.webp"],
    ["p-4b", "assets/popup/bg-p4b.webp"],
    ["p-5", "assets/popup/bg-s7.webp"],
    ["p-6", "assets/popup/bg-s8.webp"],
    ["p-7", "assets/popup/bg-s9.webp"],
    ["p-7b", "assets/popup/bg-s10.webp"],
    ["p-8", "assets/popup/bg-s11.webp"],
    ["p-9", "assets/popup/bg-s12.webp"],
    ["p-10", "assets/popup/bg-s13.webp"],
    ["p-11", "assets/popup/bg-s14.webp"],
    ["p-11b", "assets/popup/bg-s15.webp"],
    ["p-12", "assets/popup/bg-s16.webp"],
    ["p-13", "assets/popup/bg-s17.webp"],
    ["p-14", "assets/popup/bg-s18.webp"],
    ["p-15", "assets/popup/bg-s19.webp"],
    ["p-16", "assets/popup/bg-s20.webp"],
    ["p-17", "assets/popup/bg-s21.webp"],
    ["p-18", "assets/popup/bg-s22.webp"],
    ["p-19", "assets/popup/bg-s23.webp"],
    ["p-20", "assets/popup/bg-s24.webp"]
  ]);
  const ILLUSTRATED_CUTOUTS = {
    chedi: { url: "assets/popup/cutout-chedi.png?v=p1-nb-1", w: 640, h: 780 },
    viharn: { url: "assets/popup/cutout-viharn.png?v=p1-nb-1", w: 640, h: 640 },
    nora_troupe: { url: "assets/popup/cutout-nora-troupe.png?v=p1-nb-1", w: 760, h: 560 },
    lotus: { url: "assets/popup/cutout-lotus.png?v=p1-nb-1", w: 460, h: 400 },
    "p2-viharn": { url: "assets/popup/cutout-p2-viharn.webp", w: 468, h: 391 },
    "p2-chedi": { url: "assets/popup/cutout-p2-chedi.webp", w: 341, h: 720 },
    "p2-town": { url: "assets/popup/cutout-p2-town.webp", w: 518, h: 352 },
    "p3-stall": { url: "assets/popup/cutout-p3-stall.webp", w: 603, h: 686 },
    "p3-women": { url: "assets/popup/cutout-p3-women.webp", w: 446, h: 688 },
    "p3-porter": { url: "assets/popup/cutout-p3-porter.webp", w: 627, h: 661 },
    "p3b-gate": { url: "assets/popup/cutout-p3b-gate.webp", w: 720, h: 370 },
    "p3b-elephant": { url: "assets/popup/cutout-p3b-elephant.webp", w: 542, h: 634 },
    "p3b-boat": { url: "assets/popup/cutout-p3b-boat.webp", w: 720, h: 315 },
    "p4-temple": { url: "assets/popup/cutout-p4-temple.webp", w: 720, h: 621 },
    "p4-gable": { url: "assets/popup/cutout-p4-gable.webp", w: 633, h: 651 },
    "p4-boat": { url: "assets/popup/cutout-p4-boat.webp", w: 647, h: 271 },
    "p4b-tree": { url: "assets/popup/cutout-p4b-tree.webp", w: 620, h: 666 },
    "p4b-chedi": { url: "assets/popup/cutout-p4b-chedi.webp", w: 404, h: 699 },
    "p4b-viharn": { url: "assets/popup/cutout-p4b-viharn.webp", w: 578, h: 570 },
    "chapter-3": { url: "assets/popup/cutout-chapter-3.webp", w: 1056, h: 416 },
    "chapter-5": { url: "assets/popup/cutout-chapter-5.webp", w: 1056, h: 416 },
    "chapter-8": { url: "assets/popup/cutout-chapter-8.webp", w: 1056, h: 416 },
    "chapter-12": { url: "assets/popup/cutout-chapter-12.webp", w: 1056, h: 416 },
    "chapter-15": { url: "assets/popup/cutout-chapter-15.webp", w: 1056, h: 416 },
    "chapter-19": { url: "assets/popup/cutout-chapter-19.webp", w: 1056, h: 416 },
    ...Object.fromEntries([6, 9, 10, 11, 13, 14, 16, 17, 18, 20, 21, 22, 23, 24].map((n) =>
      [`chapter-${n}`, { url: `assets/popup/cutout-chapter-${n}.webp`, w: 1056, h: 416 }])),
    "s7-title": { url: "assets/popup/cutout-s7-title.webp", w: 1056, h: 416 },
    "s7-visitors": { url: "assets/popup/cutout-s7-visitors.webp", w: 397, h: 599 },
    "s7-market": { url: "assets/popup/cutout-s7-market.webp", w: 662, h: 501 },
    "s8-viharn": { url: "assets/popup/cutout-s8-viharn.webp", w: 720, h: 533 },
    "s8-chedi": { url: "assets/popup/cutout-s8-chedi.webp", w: 473, h: 720 },
    "s8-cloth": { url: "assets/popup/cutout-s8-cloth.webp", w: 653, h: 424 },
    "s9-rice": { url: "assets/popup/cutout-s9-rice.webp", w: 580, h: 720 },
    "s9-pour": { url: "assets/popup/cutout-s9-pour.webp", w: 419, h: 708 },
    "s9-dessert": { url: "assets/popup/cutout-s9-dessert.webp", w: 664, h: 647 },
    "s10-chedi": { url: "assets/popup/cutout-s10-chedi.webp", w: 420, h: 720 },
    "s10-parade": { url: "assets/popup/cutout-s10-parade.webp", w: 637, h: 720 },
    "s10-parasol": { url: "assets/popup/cutout-s10-parasol.webp", w: 326, h: 720 },
    "s11-monks": { url: "assets/popup/cutout-s11-monks.webp", w: 690, h: 456 },
    "s11-fire": { url: "assets/popup/cutout-s11-fire.webp", w: 720, h: 683 },
    "s11-cook": { url: "assets/popup/cutout-s11-cook.webp", w: 629, h: 665 },
    "s12-guardian": { url: "assets/popup/cutout-s12-guardian.webp", w: 310, h: 715 },
    "s12-buddha": { url: "assets/popup/cutout-s12-buddha.webp", w: 531, h: 706 },
    "s12-lion": { url: "assets/popup/cutout-s12-lion.webp", w: 419, h: 647 },
    "s13-coins": { url: "assets/popup/cutout-s13-coins.webp", w: 550, h: 498 },
    "s13-basket": { url: "assets/popup/cutout-s13-basket.webp", w: 720, h: 584 },
    "s13-dish": { url: "assets/popup/cutout-s13-dish.webp", w: 582, h: 451 },
    "s14-left": { url: "assets/popup/cutout-s14-left.webp", w: 254, h: 720 },
    "s14-right": { url: "assets/popup/cutout-s14-right.webp", w: 249, h: 720 },
    "s14-floral": { url: "assets/popup/cutout-s14-floral.webp", w: 283, h: 358 },
    "s15-basket": { url: "assets/popup/cutout-s15-basket.webp", w: 600, h: 664 },
    "s15-niello": { url: "assets/popup/cutout-s15-niello.webp", w: 720, h: 605 },
    "s15-dish": { url: "assets/popup/cutout-s15-dish.webp", w: 499, h: 375 },
    "s16-loom": { url: "assets/popup/cutout-s16-loom.webp", w: 720, h: 667 },
    "s16-model": { url: "assets/popup/cutout-s16-model.webp", w: 293, h: 720 },
    "s16-brocade": { url: "assets/popup/cutout-s16-brocade.webp", w: 720, h: 566 },
    "s17-niello": { url: "assets/popup/cutout-s17-niello.webp", w: 720, h: 551 },
    "s17-jars": { url: "assets/popup/cutout-s17-jars.webp", w: 465, h: 345 },
    "s17-cup": { url: "assets/popup/cutout-s17-cup.webp", w: 407, h: 332 },
    "s18-people": { url: "assets/popup/cutout-s18-people.webp", w: 968, h: 671 },
    "s18-woman": { url: "assets/popup/cutout-s18-woman.webp", w: 257, h: 718 },
    "s18-bag": { url: "assets/popup/cutout-s18-bag.webp", w: 573, h: 614 },
    "s18-fibers": { url: "assets/popup/cutout-s18-fibers.webp", w: 577, h: 416 },
    "s19-soup": { url: "assets/popup/cutout-s19-soup.webp", w: 582, h: 406 },
    "s19-sweets": { url: "assets/popup/cutout-s19-sweets.webp", w: 574, h: 441 },
    "s19-tray": { url: "assets/popup/cutout-s19-tray.webp", w: 720, h: 699 },
    "s20-fish": { url: "assets/popup/cutout-s20-fish.webp", w: 592, h: 632 },
    "s20-herbs": { url: "assets/popup/cutout-s20-herbs.webp", w: 611, h: 516 },
    "s20-soup": { url: "assets/popup/cutout-s20-soup.webp", w: 718, h: 622 },
    "s21-cook": { url: "assets/popup/cutout-s21-cook.webp", w: 627, h: 688 },
    "s21-offering": { url: "assets/popup/cutout-s21-offering.webp", w: 575, h: 697 },
    "s21-sweets": { url: "assets/popup/cutout-s21-sweets.webp", w: 682, h: 557 },
    "s22-woman": { url: "assets/popup/cutout-s22-woman.webp", w: 565, h: 704 },
    "s22-basket": { url: "assets/popup/cutout-s22-basket.webp", w: 586, h: 529 },
    "s22-peeled": { url: "assets/popup/cutout-s22-peeled.webp", w: 673, h: 595 },
    "s23-women": { url: "assets/popup/cutout-s23-women.webp", w: 554, h: 691 },
    "s23-wok": { url: "assets/popup/cutout-s23-wok.webp", w: 600, h: 700 },
    "s23-snacks": { url: "assets/popup/cutout-s23-snacks.webp", w: 686, h: 497 },
    "s24-vendor": { url: "assets/popup/cutout-s24-vendor.webp", w: 352, h: 720 },
    "s24-basin": { url: "assets/popup/cutout-s24-basin.webp", w: 699, h: 530 },
    "s24-peeled": { url: "assets/popup/cutout-s24-peeled.webp", w: 676, h: 586 }
  };

  BASE.hasIllustratedBackdrop = (sceneKey, stage) =>
    POPUP_BACKDROPS_BY_PAGE.has(stage?.id) || Boolean(ILLUSTRATED_BACKDROPS[sceneKey]);

  const origBackdrop = BASE.createBackdropTexture;
  BASE.createBackdropTexture = function (sceneKey, stage, { popup = false } = {}) {
    const illUrl = (popup && POPUP_BACKDROPS_BY_PAGE.get(stage?.id)) || ILLUSTRATED_BACKDROPS[sceneKey];
    if (illUrl) {
      const w = 1280, h = 620;
      const c = makeCanvas(w, h);
      const ctx = c.getContext("2d");
      const paintFallback = () => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#7ec0e6");
        g.addColorStop(0.6, "#cfe8f2");
        g.addColorStop(1, "#f2dfb8");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        drawBackdropFrame(ctx, w, h);
      };
      const paintImage = (img) => {
        ctx.clearRect(0, 0, w, h);
        const ix = 30, iy = 30, iw = w - 60, ih = h - 60;
        const srcA = img.naturalWidth / img.naturalHeight;
        const dstA = iw / ih;
        let dw = iw, dh = ih, dx = ix, dy = iy;
        if (srcA > dstA) {
          dw = ih * srcA;
          dx = ix - (dw - iw) / 2;
        } else {
          dh = iw / srcA;
          dy = iy - (dh - ih) / 2;
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(ix, iy, iw, ih);
        ctx.clip();
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.restore();
        addPaperGrain(ctx, w, h, 0.015);
        drawBackdropFrame(ctx, w, h);
      };
      paintFallback();
      const tex = toTexture(c);
      const entry = loadPopupAssetImage(illUrl, (img) => {
        paintImage(img);
        tex.needsUpdate = true;
      });
      if (entry.ready && entry.img.naturalWidth > 0) {
        paintImage(entry.img);
        tex.needsUpdate = true;
      }
      return tex;
    }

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
  BASE.getCutoutTexture = function (kind, onReady) {
    const ill = ILLUSTRATED_CUTOUTS[kind];
    if (ill) {
      const c = makeCanvas(ill.w, ill.h);
      const ctx = c.getContext("2d");
      const tex = toTexture(c);
      const paint = (img) => {
        ctx.clearRect(0, 0, ill.w, ill.h);
        const iw = img.naturalWidth || img.width;
        const ih = img.naturalHeight || img.height;
        if (!iw || !ih) return;
        const ratio = Math.min((ill.w - 8) / iw, (ill.h - 8) / ih);
        const dw = iw * ratio;
        const dh = ih * ratio;
        const dx = (ill.w - dw) / 2;
        const dy = ill.h - dh;
        ctx.drawImage(img, dx, dy, dw, dh);
        tex.needsUpdate = true;
      };
      const entry = loadPopupAssetImage(ill.url, (img) => {
        paint(img);
        if (typeof onReady === "function") onReady();
      });
      if (entry.ready && entry.img.naturalWidth > 0) {
        paint(entry.img);
      }
      return tex;
    }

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
