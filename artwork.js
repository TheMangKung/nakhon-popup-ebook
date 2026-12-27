/**
 * artwork.js — ตัวสร้างพื้นผิวความละเอียดสูง (CanvasTexture) สำหรับหนังสือ 3D และโรงละครกระดาษตัด
 * วาดปกหนังสือ ลายไม้โต๊ะ ขอบปึกกระดาษ ฉากหลังทั้ง 5 ด่าน พื้นหน้าหนังสือ และตัวละคร/วัตถุกระดาษตัด
 */

window.BOOK_ARTWORK = (() => {
  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function addPaperGrain(ctx, w, h, alpha = 0.045) {
    ctx.save();
    for (let i = 0; i < Math.floor((w * h) / 420); i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const s = 1 + Math.random() * 2;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,248,230,${alpha})` : `rgba(60,42,20,${alpha})`;
      ctx.fillRect(x, y, s, s);
    }
    ctx.restore();
  }

  function toTexture(canvas, srgb = true) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    if (srgb) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  /* ================= Desk Wood Grain ================= */
  function createWoodTexture(tone = "warm") {
    const w = 1024, h = 1024;
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");
    const palettes = {
      warm: ["#4d321f", "#5e3d26", "#3d2616"],
      dark: ["#2a1e18", "#36271f", "#1e1510"],
      light: ["#b89468", "#caa87c", "#9e7c52"]
    };
    const [base, mid, dark] = palettes[tone] || palettes.warm;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // แผ่นไม้แนวนอน
    const plankH = 128;
    for (let p = 0; p < h / plankH; p++) {
      const y0 = p * plankH;
      const g = ctx.createLinearGradient(0, y0, 0, y0 + plankH);
      g.addColorStop(0, dark);
      g.addColorStop(0.15, p % 2 === 0 ? base : mid);
      g.addColorStop(0.85, p % 2 === 0 ? mid : base);
      g.addColorStop(1, dark);
      ctx.fillStyle = g;
      ctx.fillRect(0, y0, w, plankH);

      // ลายเสี้ยนไม้
      ctx.strokeStyle = "rgba(25,14,6,0.16)";
      for (let i = 0; i < 34; i++) {
        const sy = y0 + Math.random() * plankH;
        ctx.lineWidth = 0.8 + Math.random() * 1.8;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.bezierCurveTo(w * 0.3, sy + (Math.random() - 0.5) * 14, w * 0.7, sy + (Math.random() - 0.5) * 14, w, sy + (Math.random() - 0.5) * 8);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(18,10,4,0.45)";
      ctx.fillRect(0, y0, w, 2);
    }
    const tex = toTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  /* ================= Stacked Page Block Edge ================= */
  function createPageEdgeTexture() {
    const w = 512, h = 128;
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#efe5cf";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? "rgba(155,126,76,0.42)" : "rgba(218,198,158,0.6)";
      ctx.fillRect(0, y, w, 1.3);
    }
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(70,48,20,0.22)");
    g.addColorStop(0.5, "rgba(255,244,210,0.08)");
    g.addColorStop(1, "rgba(70,48,20,0.3)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    return toTexture(c);
  }

  /* ================= Soft Radial Glow Particle Texture ================= */
  function createGlowParticleTexture() {
    const size = 64;
    const c = makeCanvas(size, size);
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255, 244, 198, 1)");
    g.addColorStop(0.28, "rgba(255, 219, 130, 0.78)");
    g.addColorStop(0.65, "rgba(232, 174, 68, 0.22)");
    g.addColorStop(1, "rgba(232, 174, 68, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return toTexture(c);
  }

  /* ================= Thai Word-Wrap Helper (for Book Mode Canvas) ================= */
  function wrapThaiText(ctx, text, maxWidth) {
    const lines = [];
    if (!text) return lines;
    let tokens;
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      const seg = new Intl.Segmenter("th", { granularity: "word" });
      tokens = Array.from(seg.segment(text), (s) => s.segment);
    } else {
      tokens = Array.from(text);
    }
    let current = "";
    for (const token of tokens) {
      if (token === "\n") {
        lines.push(current.trimEnd());
        current = "";
        continue;
      }
      const test = current + token;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current.trimEnd());
        current = token.trimStart();
      } else {
        current = test;
      }
    }
    if (current.trim().length > 0) lines.push(current.trimEnd());
    return lines;
  }

  /* ================= Illustrated Front Cover ================= */
  function createCoverTexture(title, subtitle) {
    const w = 806, h = 1000;
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");
    const ink = "#413253";
    const line = "#745675";

    const ellipse = (x, y, rx, ry, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    const patch = (x, y, width, height, radius, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);
      ctx.fill();
    };
    const shape = (points, fill) => {
      ctx.beginPath();
      points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
    };

    ctx.fillStyle = "#d8c6ec";
    ctx.fillRect(0, 0, w, h);
    patch(40, 43, 726, 915, 35, "#fff5e5");
    ctx.strokeStyle = "#ad8bb5";
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    ctx.roundRect(60, 63, 686, 875, 27);
    ctx.stroke();
    ctx.setLineDash([]);

    patch(94, 254, 618, 530, 33, "#e8dcf6");
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(94, 254, 618, 530, 33);
    ctx.clip();
    ellipse(408, 488, 156, 156, "#ffdf9e");
    ellipse(212, 374, 77, 20, "#fff6e9");
    ellipse(189, 363, 37, 28, "#fff6e9");
    ellipse(581, 428, 74, 21, "#fff6e9");
    ellipse(598, 417, 35, 27, "#fff6e9");
    ellipse(155, 753, 260, 141, "#9ec8a9");
    ellipse(609, 756, 263, 172, "#bed8b4");
    ellipse(401, 783, 330, 100, "#78aa94");

    ctx.strokeStyle = line;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(404, 326);
    ctx.quadraticCurveTo(395, 381, 384, 423);
    ctx.lineTo(424, 423);
    ctx.quadraticCurveTo(411, 375, 404, 326);
    ctx.fillStyle = "#f6bd69";
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const width = 25 + i * 9;
      shape([[404-width, 416+i*16], [404+width, 416+i*16], [410+width, 429+i*16], [398-width, 429+i*16]], i % 2 ? "#ffdf9a" : "#fff0c3");
    }
    ctx.beginPath();
    ctx.moveTo(349, 493);
    ctx.bezierCurveTo(349, 548, 323, 595, 285, 638);
    ctx.lineTo(523, 638);
    ctx.bezierCurveTo(486, 596, 459, 545, 459, 493);
    ctx.closePath();
    ctx.fillStyle = "#fff6e5";
    ctx.fill();
    ctx.stroke();
    shape([[279,639],[529,639],[545,661],[263,661]], "#e8ac77");
    shape([[259,663],[549,663],[549,690],[259,690]], "#fff1d3");
    shape([[244,691],[565,691],[579,713],[230,713]], "#e7a997");

    const gardens = [[180,683,0.92], [235,713,0.72], [597,696,1.12], [643,726,0.78]];
    for (const [x,y,size] of gardens) {
      ctx.strokeStyle = "#527967";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x,y+42*size); ctx.quadraticCurveTo(x-5*size,y+21*size,x,y); ctx.stroke();
      ellipse(x-9*size,y+24*size,10*size,4*size,"#e0e8b2");
      ellipse(x+8*size,y+14*size,10*size,4*size,"#e0e8b2");
      for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 2 / 5;
        ellipse(x+Math.cos(angle)*8*size,y+Math.sin(angle)*8*size,6*size,6*size,"#f8d0ca");
      }
      ellipse(x,y,3*size,3*size,"#976b81");
    }
    ctx.restore();

    const sans = '"IBM Plex Sans Thai", "Manrope", "Leelawadee UI", Tahoma, sans-serif';
    ctx.textAlign = "center";
    ctx.fillStyle = "#715783";
    ctx.font = `600 24px ${sans}`;
    ctx.fillText("สมุดภาพเมืองคอน", 403, 127);
    ctx.fillStyle = ink;
    ctx.font = `700 58px ${sans}`;
    ctx.fillText(title || "ณ ฅอนแห่งศรัทธา", 403, 207, 592);
    ctx.fillStyle = "#634767";
    ctx.font = `700 37px ${sans}`;
    ctx.fillText(subtitle || "มนตราบรมมหาธาตุ", 403, 866, 575);
    addPaperGrain(ctx, w, h, 0.055);
    return toTexture(c);
  }

  /* ================= Common Sky & Arch Helpers ================= */
  function drawBackdropFrame(ctx, w, h, borderColor = "#f1e6cf") {
    // กรอบกระดาษแข็งแบบ ReadKidz Paper Theatre
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 34;
    ctx.strokeRect(17, 17, w - 34, h - 34);
    ctx.strokeStyle = "rgba(170,136,80,0.45)";
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, w - 72, h - 72);
  }

  function drawCloud(ctx, x, y, scale = 1, color = "rgba(250,242,224,0.86)") {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-70, 12);
    ctx.quadraticCurveTo(-55, -26, -18, -14);
    ctx.quadraticCurveTo(4, -40, 38, -14);
    ctx.quadraticCurveTo(68, -24, 80, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ================= Stage Backdrop Paintings (1280 x 620) ================= */
  function createBackdropTexture(sceneKey, stage) {
    const w = 1280, h = 620;
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");

    if (sceneKey === "gate") {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1c3046");
      g.addColorStop(0.55, "#3d627d");
      g.addColorStop(1, "#e4b974");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // ดวงจันทร์เรืองรอง
      ctx.fillStyle = "rgba(255,241,196,0.22)";
      ctx.beginPath(); ctx.arc(930, 175, 118, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fbf0cb";
      ctx.beginPath(); ctx.arc(930, 175, 68, 0, Math.PI * 2); ctx.fill();

      drawCloud(ctx, 290, 170, 1.25);
      drawCloud(ctx, 740, 225, 1.05, "rgba(255,235,198,0.68)");
      drawCloud(ctx, 1080, 150, 0.9);

      // เทือกเขาหลวงด้านหลัง
      ctx.fillStyle = "#2b4358";
      ctx.beginPath();
      ctx.moveTo(0, h); ctx.lineTo(0, 380);
      ctx.lineTo(190, 290); ctx.lineTo(360, 350);
      ctx.lineTo(580, 250); ctx.lineTo(790, 345);
      ctx.lineTo(1010, 275); ctx.lineTo(1280, 355);
      ctx.lineTo(1280, h); ctx.closePath(); ctx.fill();

      // แนวกำแพงเมืองเก่าและต้นตาล
      ctx.fillStyle = "#c9b38c";
      ctx.fillRect(0, 440, w, 180);
      ctx.fillStyle = "#a88f64";
      for (let x = 20; x < w; x += 68) {
        ctx.fillRect(x, 412, 34, 30);
      }
    } else if (sceneKey === "shore") {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#244760");
      g.addColorStop(0.5, "#598ca1");
      g.addColorStop(0.84, "#f0cfa0");
      g.addColorStop(1, "#e5bc82");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // ดวงอาทิตย์ขึ้นขอบทะเล
      const sun = ctx.createRadialGradient(640, 360, 20, 640, 360, 260);
      sun.addColorStop(0, "rgba(255,244,200,0.95)");
      sun.addColorStop(0.5, "rgba(252,214,132,0.42)");
      sun.addColorStop(1, "rgba(252,214,132,0)");
      ctx.fillStyle = sun;
      ctx.beginPath(); ctx.arc(640, 360, 260, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff2c6";
      ctx.beginPath(); ctx.arc(640, 360, 92, 0, Math.PI * 2); ctx.fill();

      drawCloud(ctx, 250, 165, 1.3);
      drawCloud(ctx, 980, 185, 1.18);
      drawCloud(ctx, 640, 130, 0.9, "rgba(255,245,222,0.68)");

      // ผืนน้ำไกล
      const sea = ctx.createLinearGradient(0, 410, 0, h);
      sea.addColorStop(0, "#316982");
      sea.addColorStop(1, "#1c4357");
      ctx.fillStyle = sea;
      ctx.fillRect(0, 410, w, 210);
      ctx.fillStyle = "rgba(255,232,168,0.45)";
      for (let i = 0; i < 8; i++) {
        ctx.fillRect(520 - i * 16, 424 + i * 20, 240 + i * 32, 6);
      }
    } else if (sceneKey === "chedi") {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1c2738");
      g.addColorStop(0.55, "#473c32");
      g.addColorStop(1, "#c8903b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // รัศมีประภามณฑลทองคำหลังองค์เจดีย์
      const sun = ctx.createRadialGradient(640, 290, 20, 640, 290, 420);
      sun.addColorStop(0, "rgba(255,240,188,0.92)");
      sun.addColorStop(0.45, "rgba(218,162,62,0.42)");
      sun.addColorStop(1, "rgba(218,162,62,0)");
      ctx.fillStyle = sun;
      ctx.beginPath(); ctx.arc(640, 290, 420, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(640, 290);
      ctx.strokeStyle = "rgba(252,226,148,0.34)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 110, Math.sin(a) * 110);
        ctx.lineTo(Math.cos(a) * 340, Math.sin(a) * 340);
        ctx.stroke();
      }
      ctx.restore();

      // แนววิหารและระเบียงคดไกล ๆ
      ctx.fillStyle = "#51261f";
      ctx.fillRect(0, 448, w, 46);
      ctx.fillStyle = "#d9c49d";
      ctx.fillRect(0, 492, w, 128);
      ctx.fillStyle = "#2b323b";
      for (let x = 80; x < w; x += 92) {
        if (x > 460 && x < 760) continue;
        ctx.fillRect(x, 514, 34, 88);
      }
    } else if (sceneKey === "niello") {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#161b22");
      g.addColorStop(1, "#2a201c");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // จอหนังตะลุงเรืองแสงกลางฉาก
      const scr = ctx.createRadialGradient(640, 320, 24, 640, 320, 420);
      scr.addColorStop(0, "#fff4cf");
      scr.addColorStop(0.55, "#efb454");
      scr.addColorStop(1, "#7c3919");
      ctx.fillStyle = scr;
      ctx.fillRect(210, 108, 860, 420);

      // กรอบลายถมเงินดำซ้ายขวา
      ctx.strokeStyle = "#d0d7dd";
      ctx.lineWidth = 6;
      ctx.strokeRect(210, 108, 860, 420);
      ctx.fillStyle = "#8a291f";
      ctx.fillRect(190, 82, 900, 44);
      ctx.strokeStyle = "#e8c87a";
      ctx.lineWidth = 4;
      ctx.strokeRect(190, 82, 900, 44);

      // ลายกนกเงินซ้ายขวา
      ctx.strokeStyle = "rgba(210,218,224,0.6)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(105, 190 + i * 95, 36, -Math.PI * 0.5, Math.PI * 0.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(1175, 190 + i * 95, 36, Math.PI * 0.1, Math.PI * 1.5);
        ctx.stroke();
      }
    } else {
      // procession
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#151d2e");
      g.addColorStop(0.55, "#422a33");
      g.addColorStop(1, "#cb7e42");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // ดวงดาว + โคมลอยเต็มฟ้า
      ctx.fillStyle = "rgba(255,244,210,0.75)";
      for (let i = 0; i < 45; i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * 290, 1.5 + Math.random() * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      [[220, 180, 22], [390, 130, 18], [890, 145, 24], [1050, 220, 20], [520, 240, 14], [760, 250, 16]].forEach(([x, y, r]) => {
        const lg = ctx.createRadialGradient(x, y, 2, x, y, r * 2.8);
        lg.addColorStop(0, "rgba(255,222,138,0.8)");
        lg.addColorStop(1, "rgba(255,160,60,0)");
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(x, y, r * 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffe09a";
        ctx.fillRect(x - r, y - r * 1.1, r * 2, r * 2.2);
      });

      // เจดีย์เรืองแสงกลางฉากไกล ๆ
      ctx.fillStyle = "rgba(246,214,132,0.82)";
      ctx.beginPath();
      ctx.moveTo(640, 185);
      ctx.lineTo(662, 345);
      ctx.lineTo(740, 505);
      ctx.lineTo(540, 505);
      ctx.lineTo(618, 345);
      ctx.closePath();
      ctx.fill();
    }

    // ไม่วางชื่อเรื่องกลางฉากหลังเพื่อไม่ให้ยอดเจดีย์หรือวัตถุเด่นบังตัวหนังสือ
    addPaperGrain(ctx, w, h, 0.035);
    drawBackdropFrame(ctx, w, h);
    return toTexture(c);
  }

  /* ================= Book Mode Spread Textures (Full Illustrated Pages) ================= */
  function createBookStoryPageTexture(side, stage) {
    const w = 780, h = 972;
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");

    // กระดาษครีมอบอุ่นพร้อมเงาร่องสันหนังสือ
    const bg = ctx.createLinearGradient(side === "left" ? 0 : w, 0, side === "left" ? w : 0, 0);
    bg.addColorStop(0, "#f5eee0");
    bg.addColorStop(0.84, "#eee3cb");
    bg.addColorStop(1, "#cbb690");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // กรอบคู่สีทองจางแบบหนังสือภาพ
    ctx.strokeStyle = "rgba(156, 118, 52, 0.42)";
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, w - 84, h - 84);
    ctx.strokeStyle = "rgba(156, 118, 52, 0.2)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(52, 52, w - 104, h - 104);

    if (side === "left") {
      const padX = 82;
      const contentW = w - padX * 2 - 12;

      // ป้ายด่าน
      ctx.fillStyle = "#8f601d";
      ctx.font = '700 28px "TH SarabunPSK", "Sarabun", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText(stage.label || `ด่านที่ ${stage.number}`, padX, 118);

      // ชื่อด่าน
      ctx.fillStyle = "#1f1710";
      ctx.font = '700 54px "TH SarabunPSK", "Sarabun", sans-serif';
      const titleLines = wrapThaiText(ctx, stage.title || "", contentW);
      let y = 178;
      titleLines.forEach((ln) => {
        ctx.fillText(ln, padX, y);
        y += 54;
      });

      // คำโปรย
      if (stage.subtitle) {
        ctx.fillStyle = "#6a553e";
        ctx.font = '400 28px "TH SarabunPSK", "Sarabun", sans-serif';
        ctx.fillText(stage.subtitle, padX, y + 6);
        y += 44;
      }

      // เส้นคั่นทอง
      ctx.fillStyle = "#c8963e";
      ctx.fillRect(padX, y, 120, 3);
      y += 32;

      // คำกลอน/ประโยคเน้น
      if (stage.quote) {
        ctx.fillStyle = "#3b2c1d";
        ctx.font = '700 29px "TH SarabunPSK", "Sarabun", sans-serif';
        const qLines = wrapThaiText(ctx, stage.quote, contentW - 22);
        const qStart = y - 16;
        qLines.forEach((ln) => {
          ctx.fillText(ln, padX + 20, y + 8);
          y += 36;
        });
        ctx.fillStyle = "#a87424";
        ctx.fillRect(padX, qStart, 5, y - qStart - 6);
        y += 28;
      }

      // ย่อหน้าเนื้อหา
      ctx.fillStyle = "#2b2117";
      ctx.font = '400 28px "TH SarabunPSK", "Sarabun", sans-serif';
      (stage.body || []).forEach((para) => {
        const pLines = wrapThaiText(ctx, para, contentW);
        pLines.forEach((ln) => {
          if (y > h - 120) return;
          ctx.fillText(ln, padX, y);
          y += 35;
        });
        y += 18;
      });

      // เลขหน้าล่างซ้าย
      ctx.fillStyle = "#7a6448";
      ctx.font = '700 25px "TH SarabunPSK", "Sarabun", sans-serif';
      ctx.fillText(`หน้า ${stage.thaiNum || stage.number}`, padX, h - 68);
    } else {
      // หน้าขวา: ภาพประกอบเต็มกรอบสวยงาม
      const padX = 72;
      const frameW = w - padX * 2;
      const frameY = 104;
      const frameH = 540;

      // กรอบเงารูปภาพ
      ctx.fillStyle = "rgba(58, 42, 22, 0.14)";
      ctx.fillRect(padX + 8, frameY + 10, frameW, frameH);

      // ดึงภาพพื้นหลังฉากมาวาดลงกรอบ
      const bgTex = createBackdropTexture(stage.sceneKey || "gate", stage);
      ctx.save();
      ctx.beginPath();
      ctx.rect(padX, frameY, frameW, frameH);
      ctx.clip();
      const src = bgTex.image;
      const srcAspect = src.width / src.height;
      const dstAspect = frameW / frameH;
      let dw = frameW, dh = frameH, dx = padX, dy = frameY;
      if (srcAspect > dstAspect) {
        dw = frameH * srcAspect;
        dx = padX - (dw - frameW) / 2;
      } else {
        dh = frameW / srcAspect;
        dy = frameY - (dh - frameH) / 2;
      }
      ctx.drawImage(src, dx, dy, dw, dh);

      // วาดสัญลักษณ์หลักกลางภาพประกอบ
      const key = stage.sceneKey || "gate";
      const mainKind = key === "shore" ? "sampan" : key === "chedi" ? "chedi" : key === "niello" ? "puppet" : key === "procession" ? "banner" : "arch";
      const heroImg = getCutoutTexture(mainKind).image;
      const heroAspect = heroImg.width / heroImg.height;
      const drawH = mainKind === "banner" ? 260 : 380;
      const drawW = drawH * heroAspect;
      ctx.drawImage(heroImg, padX + (frameW - drawW) / 2, frameY + frameH - drawH - 22, drawW, drawH);
      bgTex.dispose();
      ctx.restore();

      ctx.strokeStyle = "#f9f2e4";
      ctx.lineWidth = 10;
      ctx.strokeRect(padX, frameY, frameW, frameH);
      ctx.strokeStyle = "rgba(154,116,52,0.55)";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(padX - 5, frameY - 5, frameW + 10, frameH + 10);

      // คำบรรยายใต้ภาพ
      ctx.textAlign = "center";
      ctx.fillStyle = "#2b2117";
      ctx.font = '700 40px "TH SarabunPSK", "Sarabun", sans-serif';
      ctx.fillText(stage.title || "", w / 2, 718);

      ctx.fillStyle = "#6c5740";
      ctx.font = '400 26px "TH SarabunPSK", "Sarabun", sans-serif';
      const cap = stage.subtitle || "สลับเป็นโหมดป๊อปอัป 3D เพื่อชมโรงละครกระดาษตัด";
      const capLines = wrapThaiText(ctx, cap, frameW - 20);
      capLines.slice(0, 2).forEach((ln, idx) => {
        ctx.fillText(ln, w / 2, 762 + idx * 32);
      });

      // ปุ่มคำแนะนำเล็ก ๆ ด้านล่าง
      ctx.fillStyle = "#9e3528";
      ctx.font = '700 23px "TH SarabunPSK", "Sarabun", sans-serif';
      ctx.fillText("กดปุ่ม “ป๊อปอัป 3D” ด้านบน เพื่อกางฉากสามมิติ", w / 2, 854);

      ctx.textAlign = "right";
      ctx.fillStyle = "#7a6448";
      ctx.font = '700 25px "TH SarabunPSK", "Sarabun", sans-serif';
      ctx.fillText(`ฉาก ${stage.thaiNum || stage.number} / ๕`, w - 82, h - 68);
    }

    addPaperGrain(ctx, w, h, 0.035);
    return toTexture(c);
  }

  /* ================= Floor Spread Textures (Left & Right Pages) ================= */
  function createSpreadFloorTexture(side, stage) {
    const w = 768, h = 920;
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");
    const mat = stage?.theme?.matColor || "#dfcea9";

    const bg = ctx.createLinearGradient(side === "left" ? 0 : w, 0, side === "left" ? w : 0, 0);
    bg.addColorStop(0, "#f3ebd9");
    bg.addColorStop(0.82, "#ebe0c7");
    bg.addColorStop(1, "#ccb996");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // พื้นเวทีเชื่อมกันตรงกลาง
    ctx.fillStyle = mat;
    ctx.fillRect(side === "left" ? 44 : 0, 44, w - 44, h - 88);

    // ลวดลายพื้นตามด่าน
    const key = stage?.sceneKey || "gate";
    if (key === "gate") {
      ctx.fillStyle = "#3b5f58";
      ctx.beginPath();
      ctx.ellipse(side === "left" ? w - 60 : 60, h * 0.56, 300, 190, 0, 0, Math.PI * 2);
      ctx.fill();
      // ทางเดินหินตรงสันหนังสือ
      ctx.fillStyle = "#e8d7b6";
      ctx.fillRect(side === "left" ? w - 120 : 0, 44, 120, h - 88);
    } else if (key === "shore") {
      const sea = ctx.createLinearGradient(0, 0, 0, h);
      sea.addColorStop(0, "#2f647d");
      sea.addColorStop(0.62, "#518da3");
      sea.addColorStop(0.75, "#f0f2ea");
      sea.addColorStop(1, "#e5cfa1");
      ctx.fillStyle = sea;
      ctx.fillRect(side === "left" ? 44 : 0, 44, w - 44, h - 88);
    } else if (key === "chedi") {
      // ลานกระเบื้องทอง-ทรายรอบพระบรมธาตุ
      ctx.strokeStyle = "rgba(166,120,46,0.28)";
      ctx.lineWidth = 3;
      for (let x = 0; x < w; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, h - 44); ctx.stroke();
      }
      for (let y = 44; y < h; y += 64) {
        ctx.beginPath(); ctx.moveTo(44, y); ctx.lineTo(w, y); ctx.stroke();
      }
      ctx.fillStyle = "rgba(200,150,62,0.18)";
      ctx.beginPath();
      ctx.arc(side === "left" ? w : 0, h * 0.48, 280, 0, Math.PI * 2);
      ctx.fill();
    } else if (key === "niello") {
      // พื้นไม้เวทีโรงหนังตะลุง
      ctx.fillStyle = "#4d3523";
      ctx.fillRect(side === "left" ? 44 : 0, 44, w - 44, h - 88);
      ctx.strokeStyle = "rgba(20,12,6,0.35)";
      ctx.lineWidth = 3;
      for (let y = 90; y < h - 44; y += 52) {
        ctx.beginPath(); ctx.moveTo(44, y); ctx.lineTo(w, y); ctx.stroke();
      }
    } else {
      // ถนนแห่ผ้าพระบฏสีแดงทอง
      ctx.fillStyle = "#b88e58";
      ctx.fillRect(side === "left" ? 44 : 0, 44, w - 44, h - 88);
      ctx.fillStyle = "rgba(158,53,40,0.45)";
      ctx.fillRect(side === "left" ? w - 180 : 0, 44, 180, h - 88);
    }

    // กรอบกระดาษรอบหน้า
    ctx.strokeStyle = "rgba(130,96,44,0.38)";
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    // เลขหน้าและหมวดด้านล่าง (แบบเนื้อหาละหน้า 1–20 ไม่ตัดคำไทยขาดกลาง)
    const total = (window.DEFAULT_BOOK_DATA && window.DEFAULT_BOOK_DATA.stages) ? window.DEFAULT_BOOK_DATA.stages.length : 20;
    ctx.fillStyle = "#27272a";
    ctx.font = '600 22px "IBM Plex Sans Thai", "Manrope", Tahoma, sans-serif';
    ctx.textAlign = side === "left" ? "left" : "right";
    const folioText = side === "left"
      ? (stage.chapter || "นครศรีธรรมราช")
      : `หน้า ${stage.number || 1} / ${total}`;
    ctx.fillText(folioText, side === "left" ? 54 : w - 54, h - 54, w - 108);

    addPaperGrain(ctx, w, h, 0.04);
    return toTexture(c);
  }

  /* ================= Standing Cutout Textures (with cream die-cut border!) ================= */
  function cutoutWithBorder(w, h, drawFn) {
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");
    // เงาขอบกระดาษตัดหนาด้านหลัง
    ctx.save();
    ctx.shadowColor = "#f7eedb";
    ctx.shadowBlur = 0;
    for (const [ox, oy] of [[-5, 0], [5, 0], [0, -5], [0, 5], [-4, -4], [4, -4], [-4, 4], [4, 4]]) {
      ctx.save();
      ctx.translate(ox, oy);
      drawFn(ctx, w, h, true);
      ctx.restore();
    }
    ctx.restore();
    // ลายวาดจริง
    drawFn(ctx, w, h, false);
    return toTexture(c);
  }

  function getCutoutTexture(kind) {
    if (kind === "arch") {
      return cutoutWithBorder(520, 460, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#9e3528";
        ctx.beginPath();
        ctx.moveTo(w * 0.5, 22);
        ctx.lineTo(w * 0.86, 152);
        ctx.lineTo(w * 0.14, 152);
        ctx.closePath();
        ctx.fill();
        if (!sil) {
          ctx.fillStyle = "#c8963e";
          ctx.beginPath();
          ctx.moveTo(w * 0.5, 52);
          ctx.lineTo(w * 0.78, 148);
          ctx.lineTo(w * 0.22, 148);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#22364a";
          ctx.fillRect(86, 148, 348, 28);
        }
        ctx.fillStyle = sil ? "#f7eedb" : "#ede0c4";
        ctx.fillRect(108, 176, 94, 270);
        ctx.fillRect(318, 176, 94, 270);
        ctx.fillRect(108, 176, 304, 62);
        if (!sil) {
          // ประตูเปิดแง้มเรืองแสง
          ctx.fillStyle = "#f2cf7c";
          ctx.fillRect(202, 238, 116, 208);
          ctx.fillStyle = "#5b3b21";
          ctx.fillRect(202, 238, 42, 208);
          ctx.fillRect(276, 238, 42, 208);
          ctx.strokeStyle = "#8a6127";
          ctx.lineWidth = 4;
          ctx.strokeRect(108, 176, 304, 270);
        }
      });
    }

    if (kind === "palm") {
      return cutoutWithBorder(260, 420, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#5b452d";
        ctx.fillRect(118, 116, 24, 294);
        ctx.fillStyle = sil ? "#f7eedb" : "#355e4c";
        const angles = [-2.4, -1.7, -1.1, -0.4, 0.25, 0.8];
        angles.forEach((a) => {
          ctx.save();
          ctx.translate(130, 116);
          ctx.rotate(a);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(54, -26, 108, 6);
          ctx.quadraticCurveTo(52, 16, 0, 0);
          ctx.fill();
          ctx.restore();
        });
      });
    }

    if (kind === "lotus") {
      return cutoutWithBorder(240, 220, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#3b6e58";
        ctx.beginPath(); ctx.ellipse(120, 176, 92, 24, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = sil ? "#f7eedb" : "#f5dfc0";
        ctx.beginPath();
        ctx.moveTo(120, 174); ctx.bezierCurveTo(52, 160, 34, 98, 66, 70);
        ctx.quadraticCurveTo(96, 102, 120, 174); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(120, 174); ctx.bezierCurveTo(188, 160, 206, 98, 174, 70);
        ctx.quadraticCurveTo(144, 102, 120, 174); ctx.fill();
        ctx.fillStyle = sil ? "#f7eedb" : "#ffda82";
        ctx.beginPath();
        ctx.moveTo(120, 174); ctx.bezierCurveTo(84, 114, 92, 52, 120, 24);
        ctx.bezierCurveTo(148, 52, 156, 114, 120, 174); ctx.fill();
      });
    }

    if (kind === "sampan") {
      return cutoutWithBorder(520, 440, (ctx, w, h, sil) => {
        // เสาเรือ
        ctx.fillStyle = sil ? "#f7eedb" : "#4f341c";
        ctx.fillRect(244, 52, 12, 286);
        ctx.fillRect(142, 120, 10, 210);
        // ใบเรือ
        ctx.fillStyle = sil ? "#f7eedb" : "#f3e6ca";
        ctx.beginPath();
        ctx.moveTo(256, 62);
        ctx.bezierCurveTo(378, 86, 412, 178, 396, 286);
        ctx.lineTo(256, 294);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(152, 126);
        ctx.bezierCurveTo(212, 138, 224, 198, 218, 284);
        ctx.lineTo(152, 288);
        ctx.closePath();
        ctx.fill();
        if (!sil) {
          ctx.strokeStyle = "#b3894c";
          ctx.lineWidth = 4;
          for (let y = 110; y < 270; y += 44) {
            ctx.beginPath(); ctx.moveTo(256, y); ctx.lineTo(396, y + 8); ctx.stroke();
          }
        }
        // ธง
        ctx.fillStyle = sil ? "#f7eedb" : "#9e3528";
        ctx.beginPath();
        ctx.moveTo(256, 40); ctx.lineTo(324, 58); ctx.lineTo(256, 74); ctx.closePath(); ctx.fill();
        // ตัวเรือ
        ctx.fillStyle = sil ? "#f7eedb" : "#5e3a20";
        ctx.beginPath();
        ctx.moveTo(46, 304);
        ctx.quadraticCurveTo(232, 348, 456, 276);
        ctx.lineTo(414, 402);
        ctx.lineTo(94, 402);
        ctx.closePath();
        ctx.fill();
        if (!sil) {
          ctx.strokeStyle = "#d9ad62";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(72, 348); ctx.quadraticCurveTo(252, 378, 434, 326); ctx.stroke();
        }
      });
    }

    if (kind === "wave") {
      return cutoutWithBorder(560, 210, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#2f647e";
        ctx.beginPath();
        ctx.moveTo(16, 198); ctx.lineTo(16, 102);
        ctx.quadraticCurveTo(86, 28, 162, 98);
        ctx.quadraticCurveTo(238, 22, 314, 96);
        ctx.quadraticCurveTo(390, 22, 466, 98);
        ctx.quadraticCurveTo(516, 56, 544, 100);
        ctx.lineTo(544, 198); ctx.closePath(); ctx.fill();
        if (!sil) {
          ctx.strokeStyle = "#f2f5f2";
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(16, 102);
          ctx.quadraticCurveTo(86, 28, 162, 98);
          ctx.quadraticCurveTo(238, 22, 314, 96);
          ctx.quadraticCurveTo(390, 22, 466, 98);
          ctx.quadraticCurveTo(516, 56, 544, 100);
          ctx.stroke();
        }
      });
    }

    if (kind === "chedi") {
      return cutoutWithBorder(460, 560, (ctx, w, h, sil) => {
        const cx = w / 2;
        const gold = sil ? "#f7eedb" : ctx.createLinearGradient(cx - 80, 30, cx + 80, 520);
        if (!sil) {
          gold.addColorStop(0, "#a87420");
          gold.addColorStop(0.35, "#f9e096");
          gold.addColorStop(0.7, "#cf9631");
          gold.addColorStop(1, "#855814");
        }
        ctx.fillStyle = gold;
        // ยอดทองคำ
        ctx.beginPath();
        ctx.moveTo(cx, 18); ctx.lineTo(cx + 12, 118); ctx.lineTo(cx - 12, 118); ctx.closePath(); ctx.fill();
        for (let i = 0; i < 6; i++) {
          const rw = 44 + i * 14;
          ctx.fillRect(cx - rw / 2, 118 + i * 16, rw, 10);
        }
        // บัลลังก์
        ctx.fillRect(cx - 64, 218, 128, 42);
        // องค์ระฆังสีขาวนวลตัดทอง
        ctx.fillStyle = sil ? "#f7eedb" : "#f4ead4";
        ctx.beginPath();
        ctx.moveTo(cx - 62, 260);
        ctx.bezierCurveTo(cx - 118, 310, cx - 144, 378, cx - 152, 434);
        ctx.lineTo(cx + 152, 434);
        ctx.bezierCurveTo(cx + 144, 378, cx + 118, 310, cx + 62, 260);
        ctx.closePath();
        ctx.fill();
        // มาลัยเถา & ฐาน
        ctx.fillStyle = gold;
        ctx.fillRect(cx - 168, 434, 336, 22);
        ctx.fillStyle = sil ? "#f7eedb" : "#ede0c3";
        ctx.fillRect(cx - 188, 456, 376, 86);
        if (!sil) {
          ctx.fillStyle = "#c8963e";
          ctx.fillRect(cx - 188, 456, 376, 12);
          ctx.strokeStyle = "#8a6227";
          ctx.lineWidth = 4;
          ctx.strokeRect(cx - 188, 456, 376, 86);
        }
      });
    }

    if (kind === "elephant") {
      return cutoutWithBorder(240, 240, (ctx, w, h, sil) => {
        const cx = 120;
        // ใบหูซ้าย-ขวา
        ctx.fillStyle = sil ? "#f7eedb" : "#cfc0a4";
        ctx.beginPath(); ctx.ellipse(54, 118, 30, 42, -0.18, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(186, 118, 30, 42, 0.18, 0, Math.PI * 2); ctx.fill();
        if (!sil) {
          ctx.fillStyle = "#b09a78";
          ctx.beginPath(); ctx.ellipse(58, 120, 17, 26, -0.18, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(182, 120, 17, 26, 0.18, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#6e5130";
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.ellipse(54, 118, 30, 42, -0.18, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(186, 118, 30, 42, 0.18, 0, Math.PI * 2); ctx.stroke();
        }
        // ลำตัวและฐานขาช้าง
        ctx.fillStyle = sil ? "#f7eedb" : "#dfd0b4";
        ctx.beginPath();
        ctx.roundRect(70, 152, 100, 68, 16);
        ctx.fill();
        // ศีรษะช้างทรงโค้งนุ่ม
        ctx.fillStyle = sil ? "#f7eedb" : "#ebe0ca";
        ctx.beginPath(); ctx.ellipse(cx, 116, 56, 52, 0, 0, Math.PI * 2); ctx.fill();
        // งวงช้างโค้งชัด
        ctx.fillStyle = sil ? "#f7eedb" : "#d8c6a6";
        ctx.beginPath();
        ctx.moveTo(cx - 17, 128);
        ctx.quadraticCurveTo(cx - 16, 198, cx + 6, 214);
        ctx.quadraticCurveTo(cx + 22, 210, cx + 18, 190);
        ctx.quadraticCurveTo(cx + 10, 168, cx + 17, 128);
        ctx.closePath();
        ctx.fill();

        if (!sil) {
          // เครื่องทรงผ้าแดงขอบทองบนหน้าผาก
          ctx.fillStyle = "#9e3528";
          ctx.beginPath();
          ctx.moveTo(cx - 32, 74);
          ctx.quadraticCurveTo(cx, 62, cx + 32, 74);
          ctx.lineTo(cx + 24, 92);
          ctx.lineTo(cx, 102);
          ctx.lineTo(cx - 24, 92);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "#e8c46d";
          ctx.lineWidth = 3.5;
          ctx.stroke();

          // ขอบหน้าและขีดรอยย่นบนงวงเพื่อให้เด่นชัดมาก
          ctx.strokeStyle = "#5f4324";
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.ellipse(cx, 116, 56, 52, 0, 0, Math.PI * 2); ctx.stroke();

          ctx.strokeStyle = "#5f4324";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(cx - 17, 128);
          ctx.quadraticCurveTo(cx - 16, 198, cx + 6, 214);
          ctx.quadraticCurveTo(cx + 22, 210, cx + 18, 190);
          ctx.quadraticCurveTo(cx + 10, 168, cx + 17, 128);
          ctx.stroke();

          ctx.lineWidth = 2.4;
          [146, 160, 174, 188].forEach((ry) => {
            ctx.beginPath();
            ctx.moveTo(cx - 10, ry);
            ctx.quadraticCurveTo(cx, ry + 5, cx + 11, ry);
            ctx.stroke();
          });

          // ดวงตา
          ctx.fillStyle = "#261b12";
          ctx.beginPath(); ctx.arc(cx - 22, 108, 5.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx + 22, 108, 5.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fffaf0";
          ctx.beginPath(); ctx.arc(cx - 23.5, 106.5, 1.8, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx + 20.5, 106.5, 1.8, 0, Math.PI * 2); ctx.fill();

          // งาช้างสีงาช้างเงาตัดขอบน้ำตาลเข้ม
          ctx.fillStyle = "#fff9ec";
          ctx.strokeStyle = "#6e5130";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx - 22, 134); ctx.quadraticCurveTo(cx - 50, 152, cx - 56, 176);
          ctx.quadraticCurveTo(cx - 32, 162, cx - 15, 146); ctx.closePath();
          ctx.fill(); ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(cx + 22, 134); ctx.quadraticCurveTo(cx + 50, 152, cx + 56, 176);
          ctx.quadraticCurveTo(cx + 32, 162, cx + 15, 146); ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
      });
    }

    if (kind === "puppet") {
      return cutoutWithBorder(320, 480, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#1f1814";
        // ชฎา/เทริด
        ctx.beginPath();
        ctx.moveTo(160, 18); ctx.lineTo(192, 110); ctx.lineTo(128, 110); ctx.closePath(); ctx.fill();
        // ศีรษะ
        ctx.beginPath(); ctx.arc(160, 144, 34, 0, Math.PI * 2); ctx.fill();
        // ลำตัว
        ctx.beginPath();
        ctx.moveTo(126, 180); ctx.lineTo(194, 180); ctx.lineTo(222, 290); ctx.lineTo(98, 290); ctx.closePath(); ctx.fill();
        // ผ้านุ่งลายไทย
        ctx.beginPath();
        ctx.moveTo(106, 290); ctx.lineTo(214, 290); ctx.lineTo(250, 396); ctx.lineTo(70, 396); ctx.closePath(); ctx.fill();
        // แขนขวาชูอาวุธ
        ctx.fillRect(194, 194, 68, 22);
        ctx.fillRect(256, 72, 12, 200);
        // ไม้เชิด
        ctx.fillRect(152, 396, 16, 76);
        if (!sil) {
          ctx.fillStyle = "#f2c66d";
          ctx.beginPath(); ctx.arc(160, 232, 11, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(138, 336, 9, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(182, 336, 9, 0, Math.PI * 2); ctx.fill();
        }
      });
    }

    if (kind === "banner") {
      return cutoutWithBorder(560, 280, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#9e3528";
        ctx.beginPath();
        ctx.moveTo(24, 140);
        ctx.bezierCurveTo(180, 20, 370, 240, 536, 76);
        ctx.lineTo(536, 168);
        ctx.bezierCurveTo(370, 310, 180, 110, 24, 228);
        ctx.closePath();
        ctx.fill();
        if (!sil) {
          ctx.strokeStyle = "#f4d685";
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(24, 168);
          ctx.bezierCurveTo(180, 48, 370, 268, 536, 104);
          ctx.stroke();
        }
      });
    }

    if (kind === "devotee") {
      return cutoutWithBorder(160, 260, (ctx, w, h, sil) => {
        ctx.fillStyle = sil ? "#f7eedb" : "#3a2b23";
        ctx.beginPath(); ctx.arc(80, 62, 26, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(32, 248); ctx.quadraticCurveTo(38, 108, 80, 104);
        ctx.quadraticCurveTo(122, 108, 128, 248); ctx.closePath(); ctx.fill();
        if (!sil) {
          ctx.strokeStyle = "#e6c373";
          ctx.lineWidth = 4;
          ctx.stroke();
          // ดอกบัวในมือ
          ctx.fillStyle = "#ffda82";
          ctx.beginPath(); ctx.arc(80, 146, 16, Math.PI, 0); ctx.fill();
        }
      });
    }

    // fallback lantern
    return cutoutWithBorder(160, 220, (ctx, w, h, sil) => {
      ctx.fillStyle = sil ? "#f7eedb" : "#ffd67c";
      ctx.fillRect(36, 40, 88, 124);
      if (!sil) {
        ctx.strokeStyle = "#c88628";
        ctx.lineWidth = 6;
        ctx.strokeRect(36, 40, 88, 124);
      }
    });
  }

  return {
    createGlowParticleTexture,
    createWoodTexture,
    createPageEdgeTexture,
    createCoverTexture,
    createBackdropTexture,
    createBookStoryPageTexture,
    createSpreadFloorTexture,
    getCutoutTexture
  };
})();
