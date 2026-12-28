(() => {
  const STORAGE_KEY = "nakhon_popup_ebook_data_v3";
  const OVERRIDES_KEY = "nakhon_popup_ebook_overrides_v1";
  const LEGACY_READ_KEY = "nakhon_popup_ebook_read_v3";
  const PROGRESS_KEY = "nakhon_popup_ebook_game_v1";
  const MODE_KEY = "nakhon_popup_ebook_reading_mode";
  const SFX_KEY = "nakhon_popup_ebook_sfx";
  const QUIZ_BONUS_MS = 15000;
  const KAHOOT_SHAPES = ["▲", "◆", "●", "■"];
  const map = window.StageMap;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const THAI_DIGITS = ["๐", "๑", "๒", "๓", "๔", "๕", "๖", "๗", "๘", "๙"];
  const toThaiDigits = (n) => String(n).replace(/\d/g, (d) => THAI_DIGITS[Number(d)]);
  const SCENE_CATALOG = [
    { key: "title", label: "หน้าเปิดเรื่อง (วัดและหนังสือ)", matColor: "#ebe2cf" },
    { key: "toc", label: "สมุดเปิด (สารบัญ)", matColor: "#e6dfd0" },
    { key: "history", label: "กลองมโหระทึกและเรือโบราณ", matColor: "#e4d4b4" },
    { key: "history2", label: "เมืองท่าตามพรลิงค์", matColor: "#dfd2ba" },
    { key: "zodiac", label: "วงล้อ 12 นักษัตร", matColor: "#d6dde0" },
    { key: "chedi", label: "วัดพระมหาธาตุวรมหาวิหาร", matColor: "#e6d2a4" },
    { key: "gate", label: "กำแพงเมืองเก่า", matColor: "#dfd0b4" },
    { key: "rice", label: "กระทะกวนข้าวยาคู", matColor: "#e6dbc1" },
    { key: "procession", label: "ขบวนแห่ผ้าขึ้นธาตุ", matColor: "#e5c8b0" },
    { key: "fire", label: "ประเพณีให้ทานไฟ", matColor: "#e6cbb0" },
    { key: "namo", label: "เหรียญหัวนะโม", matColor: "#d5dade" },
    { key: "pillar", label: "ศาลหลักเมืองนครศรีธรรมราช", matColor: "#ded4c5" },
    { key: "fabric", label: "ผ้ายกเมืองนคร", matColor: "#e6cfc3" },
    { key: "niello", label: "เครื่องถมเมืองนคร", matColor: "#d3d3d6" },
    { key: "yanlipao", label: "กระเป๋าย่านลิเภา", matColor: "#dfd3c1" },
    { key: "soup", label: "หม้อต้มส้มโหนด", matColor: "#e6d2b6" },
    { key: "mrap", label: "หมฺรับสารทเดือนสิบ", matColor: "#e8d6b8" },
    { key: "mangosteen", label: "มังคุดคัด", matColor: "#dfdfd2" },
    { key: "pada", label: "หนมปะดา & ชาอ้อ", matColor: "#e4d2bc" },
    { key: "colophon", label: "หน้าปิดเล่ม (อ้างอิง)", matColor: "#ebe2cf" }
  ];
  const getDefaultMinigame = () => {
    const found = window.DEFAULT_BOOK_DATA.stages.find((s) => s.minigame);
    return found?.minigame ? clone(found.minigame) : null;
  };
  const STORAGE_PUBLIC_PREFIX = "https://qqthouuusyiwrqnpmhqc.supabase.co/storage/v1/object/public/book-stage-images/";
  function isValidPaperImageUrl(value) {
    if (typeof value !== "string" || !value) return false;
    if (value.startsWith(STORAGE_PUBLIC_PREFIX) && value.length <= 512 && !value.includes("..")) return true;
    return /^data:image\/(jpeg|png|webp);base64,/i.test(value) && value.length <= 450000;
  }
  function isPaperExtra(value) {
    return isValidPaperImageUrl(value);
  }
  const normalizePaperLayout = (raw) => window.BOOK_ARTWORK?.normalizePaperLayout
    ? window.BOOK_ARTWORK.normalizePaperLayout(raw)
    : undefined;
  function renderFormattedText(el, text) {
    if (!el) return;
    el.replaceChildren();
    const runs = window.BOOK_ARTWORK?.parseInlineRuns
      ? window.BOOK_ARTWORK.parseInlineRuns(text)
      : [{ text: String(text || ""), bold: false, italic: false }];
    runs.forEach((r) => {
      if (!r.text) return;
      if (r.bold && r.italic) {
        const s = document.createElement("strong");
        const em = document.createElement("em");
        em.textContent = r.text;
        s.appendChild(em);
        el.appendChild(s);
      } else if (r.bold) {
        const s = document.createElement("strong");
        s.textContent = r.text;
        el.appendChild(s);
      } else if (r.italic) {
        const em = document.createElement("em");
        em.textContent = r.text;
        el.appendChild(em);
      } else {
        el.appendChild(document.createTextNode(r.text));
      }
    });
  }
  let stagePaperImages = Object.create(null);
  let currentOverrides = Object.create(null);

  function prepareBook(book) {
    if (!Array.isArray(book?.stages) || !book.stages.length) throw new Error("ต้องมี stages อย่างน้อย 1 หน้า");
    const ids = new Set();
    const defaults = new Map(window.DEFAULT_BOOK_DATA.stages.map((stage) => [stage.id, stage]));
    const stages = book.stages.map((stage, index) => {
      if (!stage || typeof stage.title !== "string" || !stage.title.trim()) {
        throw new Error(`หน้าที่ ${index + 1} ต้องมีชื่อเรื่อง`);
      }
      const { chapter, sceneKey, theme, imageUrl, hotspots, quote, body, bullets, source, challenge, ...rest } = stage;
      const id = typeof stage.id === "string" && stage.id ? stage.id : `page-${index + 1}`;
      if (ids.has(id)) throw new Error(`รหัสด่านซ้ำ (${id})`);
      ids.add(id);
      const base = defaults.get(id);
      const category = (typeof stage.category === "string" && stage.category.trim())
        ? stage.category.trim()
        : (chapter || base?.category || "นครศรีธรรมราช");
      const pageType = ["standard", "popup3d"].includes(stage.pageType) ? stage.pageType : (base?.pageType || "popup3d");
      const content = stage.content || { quote, body, bullets, source };
      const sceneConfig = stage.popupSceneConfig || { sceneKey, theme, imageUrl, hotspots };
      const resolvedSceneKey = (typeof sceneConfig.sceneKey === "string" && sceneConfig.sceneKey.trim())
        ? sceneConfig.sceneKey.trim()
        : (base?.popupSceneConfig?.sceneKey || "chedi");
      const resolvedMat = (typeof sceneConfig.theme?.matColor === "string" && /^#[0-9a-f]{6}$/i.test(sceneConfig.theme.matColor))
        ? sceneConfig.theme.matColor
        : (base?.popupSceneConfig?.theme?.matColor || "#ebe2cf");
      const proposedQuiz = stage.quiz === null ? null : (stage.quiz || challenge || base?.quiz || null);
      const quiz = proposedQuiz === null ? null : (
        proposedQuiz && typeof proposedQuiz.prompt === "string" &&
        Array.isArray(proposedQuiz.options) && proposedQuiz.options.length > 1 &&
        proposedQuiz.options.every((option) => typeof option === "string") &&
        Number.isInteger(proposedQuiz.correctIndex) && proposedQuiz.correctIndex >= 0 &&
        proposedQuiz.correctIndex < proposedQuiz.options.length
        ? proposedQuiz
        : null
      );
      const resolvedMinigame = Object.prototype.hasOwnProperty.call(stage, "minigame")
        ? (stage.minigame ? (Array.isArray(stage.minigame.ingredients) ? stage.minigame : getDefaultMinigame()) : null)
        : (base?.minigame || null);
      const coords = stage.mapCoords;
      return {
        ...rest,
        id,
        number: index + 1,
        thaiNum: toThaiDigits(index + 1),
        pageType,
        chapterGroup: category,
        category,
        content: {
          quote: typeof content.quote === "string" ? content.quote : "",
          body: Array.isArray(content.body) ? content.body.filter((item) => typeof item === "string") : [],
          bullets: Array.isArray(content.bullets) ? content.bullets.filter((item) => typeof item === "string") : [],
          source: typeof content.source === "string" ? content.source : ""
        },
        quiz,
        minigame: resolvedMinigame,
        paperImage: typeof stage.paperImage === "string" ? stage.paperImage : "",
        paperExtras: Array.isArray(stage.paperExtras) ? stage.paperExtras.filter(isPaperExtra).slice(0, 3) : [],
        paperLayout: normalizePaperLayout(stage.paperLayout),
        popupSceneConfig: {
          ...sceneConfig,
          sceneKey: resolvedSceneKey,
          theme: { ...(sceneConfig.theme || {}), matColor: resolvedMat },
          imageUrl: typeof sceneConfig.imageUrl === "string" ? sceneConfig.imageUrl : "",
          hotspots: Array.isArray(sceneConfig.hotspots) ? sceneConfig.hotspots.filter(
            (spot) => typeof spot?.label === "string" && typeof spot.note === "string"
          ) : []
        },
        mapCoords: Number.isFinite(coords?.x) && coords.x >= 10 && coords.x <= 90 &&
          Number.isFinite(coords.y) && coords.y >= 45 && coords.y <= 25000
          ? coords : map.defaultCoords(index)
      };
    });
    const oldEdition = stages.length === 20 && book.stages.every(
      (page, index) => !page.content && page.id === `p-${index + 1}`
    );
    if (!oldEdition) return { ...book, stages };

    const migrated = window.DEFAULT_BOOK_DATA.stages.map((base, index) => {
      const oldPage = stages.find((stage) => stage.id === base.id.replace(/b$/, ""));
      const left = defaults.get(oldPage.id);
      const second = base.id !== oldPage.id;
      const split = base.sectionLabel !== undefined;
      const content = { ...oldPage.content };
      if (split) {
        for (const field of ["body", "bullets"]) {
          const boundary = left.content[field].length;
          content[field] = second ? content[field].slice(boundary) : content[field].slice(0, boundary);
        }
      }
      const originalTitle = left.title.split(" · ")[0];
      const title = split ? base.title.replace(originalTitle, () => oldPage.title) : oldPage.title;
      const hasOriginalQuiz = !split || (oldPage.id === "p-7" ? second : !second);
      return {
        ...oldPage,
        id: base.id,
        number: index + 1,
        thaiNum: base.thaiNum,
        title,
        content,
        sectionLabel: base.sectionLabel,
        pageType: base.pageType,
        quiz: hasOriginalQuiz ? oldPage.quiz : base.quiz,
        mapCoords: base.mapCoords
      };
    });
    return { ...book, stages: migrated };
  }

  function mergeOverridesOntoDefaults(overrides) {
    const base = clone(window.DEFAULT_BOOK_DATA);
    const defaultsById = new Map(base.stages.map((s) => [s.id, s]));

    // v2 Full Book CMS schema (bookMeta + ordered stages array)
    if (overrides && overrides.__schema === 2 && Array.isArray(overrides.stages) && overrides.stages.length > 0) {
      if (overrides.bookMeta && typeof overrides.bookMeta === "object") {
        if (typeof overrides.bookMeta.bookTitle === "string" && overrides.bookMeta.bookTitle.trim()) {
          base.bookTitle = overrides.bookMeta.bookTitle.trim();
        }
        if (typeof overrides.bookMeta.bookSubtitle === "string") {
          base.bookSubtitle = overrides.bookMeta.bookSubtitle.trim();
        }
        if (base.bookTitle === "รอยเรื่อง รอยรส" && ["", "เมือง ณ ฅอน"].includes(base.bookSubtitle)) {
          base.bookTitle = "รอยเรื่อง ร้อยรส เมือง ณ ฅอน";
          base.bookSubtitle = "";
        } else if (base.bookTitle === "รอยเรื่อง รอยรส เมือง ณ ฅอน") {
          base.bookTitle = "รอยเรื่อง ร้อยรส เมือง ณ ฅอน";
          base.bookSubtitle = "";
        }
        if (typeof overrides.bookMeta.coverTagline === "string") {
          base.coverTagline = overrides.bookMeta.coverTagline.trim();
        }
        if (typeof overrides.bookMeta.coverAuthorNote === "string") {
          base.coverAuthorNote = overrides.bookMeta.coverAuthorNote.trim();
        }
      }
      base.stages = overrides.stages.slice(0, 60).map((raw, idx) => {
        const id = typeof raw?.id === "string" && raw.id.trim() ? raw.id.trim() : `custom-${idx + 1}`;
        const def = defaultsById.get(id);
        const category = (typeof raw?.category === "string" && raw.category.trim())
          ? raw.category.trim()
          : (def?.category || "นครศรีธรรมราช");
        const title = (typeof raw?.title === "string" && raw.title.trim())
          ? raw.title.trim()
          : (def?.title || `หน้า ${idx + 1}`);
        const rawContent = raw?.content && typeof raw.content === "object" ? raw.content : {};
        const rawScene = raw?.popupSceneConfig && typeof raw.popupSceneConfig === "object" ? raw.popupSceneConfig : {};
        const rawQuiz = raw?.quiz;
        let quiz = null;
        if (
          rawQuiz && typeof rawQuiz === "object" &&
          typeof rawQuiz.prompt === "string" && rawQuiz.prompt.trim() &&
          Array.isArray(rawQuiz.options) && rawQuiz.options.length >= 2 && rawQuiz.options.length <= 4 &&
          rawQuiz.options.every((o) => typeof o === "string" && o.trim()) &&
          Number.isInteger(rawQuiz.correctIndex) &&
          rawQuiz.correctIndex >= 0 && rawQuiz.correctIndex < rawQuiz.options.length
        ) {
          quiz = {
            prompt: rawQuiz.prompt.trim(),
            options: rawQuiz.options.map((o) => o.trim()),
            correctIndex: rawQuiz.correctIndex,
            explain: typeof rawQuiz.explain === "string" ? rawQuiz.explain.trim() : ""
          };
        }
        const minigame = raw?.minigame && raw.minigame.type === "stir-yaku"
          ? getDefaultMinigame()
          : null;
        const hotspots = Array.isArray(rawScene.hotspots)
          ? rawScene.hotspots
              .filter((h) => h && typeof h.label === "string" && h.label.trim() && typeof h.note === "string")
              .map((h) => ({ label: h.label.trim(), note: h.note.trim() }))
          : (def?.popupSceneConfig?.hotspots ? clone(def.popupSceneConfig.hotspots) : []);
        return {
          ...(def ? clone(def) : {}),
          id,
          number: idx + 1,
          thaiNum: toThaiDigits(idx + 1),
          title,
          subtitle: typeof raw?.subtitle === "string" ? raw.subtitle.trim() : (def?.subtitle || ""),
          category,
          chapterGroup: category,
          sectionLabel: typeof raw?.sectionLabel === "string" ? raw.sectionLabel.trim() : (def?.sectionLabel || ""),
          pageType: ["standard", "popup3d"].includes(raw?.pageType) ? raw.pageType : (def?.pageType || "popup3d"),
          content: {
            quote: typeof rawContent.quote === "string" ? rawContent.quote : "",
            body: Array.isArray(rawContent.body) ? rawContent.body.filter((x) => typeof x === "string") : [],
            bullets: Array.isArray(rawContent.bullets) ? rawContent.bullets.filter((x) => typeof x === "string") : [],
            source: typeof rawContent.source === "string" ? rawContent.source : ""
          },
          quiz: minigame ? null : quiz,
          minigame,
          paperImage: typeof stagePaperImages[id] === "string" ? stagePaperImages[id] : "",
          paperExtras: Array.isArray(raw?.paperExtras) ? raw.paperExtras.filter(isPaperExtra).slice(0, 3) : [],
          paperLayout: normalizePaperLayout(raw?.paperLayout),
          popupSceneConfig: {
            sceneKey: (typeof rawScene.sceneKey === "string" && rawScene.sceneKey.trim())
              ? rawScene.sceneKey.trim()
              : (def?.popupSceneConfig?.sceneKey || "chedi"),
            theme: {
              matColor: (typeof rawScene.theme?.matColor === "string" && /^#[0-9a-f]{6}$/i.test(rawScene.theme.matColor))
                ? rawScene.theme.matColor
                : (def?.popupSceneConfig?.theme?.matColor || "#ebe2cf")
            },
            imageUrl: typeof rawScene.imageUrl === "string" ? rawScene.imageUrl : (def?.popupSceneConfig?.imageUrl || ""),
            hotspots
          }
        };
      });
      return prepareBook(base);
    }

    // v1 Legacy per-stage override map (backwards compatible)
    base.stages = base.stages.map((stage) => {
      const next = {
        ...stage,
        paperImage: typeof stagePaperImages[stage.id] === "string" ? stagePaperImages[stage.id] : ""
      };
      const ov = overrides && typeof overrides === "object" && !Array.isArray(overrides) ? overrides[stage.id] : null;
      if (!ov || typeof ov !== "object" || Array.isArray(ov)) return next;
      if (typeof ov.title === "string" && ov.title.trim()) next.title = ov.title.trim();
      if (typeof ov.subtitle === "string") next.subtitle = ov.subtitle.trim();
      if (ov.content && typeof ov.content === "object" && !Array.isArray(ov.content)) {
        next.content = {
          ...stage.content,
          quote: typeof ov.content.quote === "string" ? ov.content.quote : (stage.content?.quote || ""),
          body: Array.isArray(ov.content.body) ? ov.content.body.filter((x) => typeof x === "string") : (stage.content?.body || []),
          bullets: Array.isArray(ov.content.bullets) ? ov.content.bullets.filter((x) => typeof x === "string") : (stage.content?.bullets || []),
          source: typeof ov.content.source === "string" ? ov.content.source : (stage.content?.source || "")
        };
      }
      if (!stage.minigame && Object.prototype.hasOwnProperty.call(ov, "quiz")) {
        if (ov.quiz === null) {
          next.quiz = null;
        } else if (
          ov.quiz && typeof ov.quiz === "object" &&
          typeof ov.quiz.prompt === "string" && ov.quiz.prompt.trim() &&
          Array.isArray(ov.quiz.options) && ov.quiz.options.length >= 2 &&
          ov.quiz.options.every((o) => typeof o === "string" && o.trim()) &&
          Number.isInteger(ov.quiz.correctIndex) &&
          ov.quiz.correctIndex >= 0 && ov.quiz.correctIndex < ov.quiz.options.length
        ) {
          next.quiz = {
            prompt: ov.quiz.prompt.trim(),
            options: ov.quiz.options.map((o) => o.trim()),
            correctIndex: ov.quiz.correctIndex,
            explain: typeof ov.quiz.explain === "string" ? ov.quiz.explain.trim() : ""
          };
        }
      }
      return next;
    });
    return prepareBook(base);
  }

  function loadBookData() {
    try {
      const ovRaw = localStorage.getItem(OVERRIDES_KEY);
      if (ovRaw) {
        const parsed = JSON.parse(ovRaw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          currentOverrides = parsed;
          return mergeOverridesOntoDefaults(parsed);
        }
      }
    } catch {}
    currentOverrides = Object.create(null);
    return mergeOverridesOntoDefaults({});
  }

  function loadProgress() {
    const readIds = new Set();
    const stars = Object.create(null);
    const mistakes = Object.create(null);
    const stageScores = Object.create(null);
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let progressResetAt = 0;
    let lastStageId = "";
    let lastVisitedAt = 0;
    try {
      const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null");
      progressResetAt = Number(saved?.resetAt) || 0;
      lastStageId = typeof saved?.lastStageId === "string" ? saved.lastStageId : "";
      lastVisitedAt = Number(saved?.lastVisitedAt) || 0;
      const read = saved?.read || JSON.parse(localStorage.getItem(LEGACY_READ_KEY) || "[]");
      if (Array.isArray(read)) read.filter((id) => typeof id === "string").forEach((id) => readIds.add(id));
      if (!saved) {
        for (const page of window.DEFAULT_BOOK_DATA.stages) {
          if (page.sectionLabel?.endsWith(".2") && readIds.has(page.id.slice(0, -1))) readIds.add(page.id);
        }
      }
      for (const [id, s] of Object.entries(saved?.stars || {})) {
        if (Number.isInteger(s) && s >= 1 && s <= 3) stars[id] = s;
      }
      for (const [id, count] of Object.entries(saved?.mistakes || {})) {
        if (Number.isInteger(count) && count >= 1 && count <= 2) mistakes[id] = count;
      }
      if (saved?.stageScores && typeof saved.stageScores === "object") {
        for (const [id, pts] of Object.entries(saved.stageScores)) {
          if (Number.isFinite(pts) && pts >= 0) stageScores[id] = Math.round(pts);
        }
      }
      if (Number.isFinite(saved?.score) && saved.score >= 0) score = Math.round(saved.score);
      if (Number.isInteger(saved?.streak) && saved.streak >= 0) streak = saved.streak;
      if (Number.isInteger(saved?.bestStreak) && saved.bestStreak >= 0) bestStreak = saved.bestStreak;
    } catch {}
    return { readIds, stars, mistakes, stageScores, score, streak, bestStreak, progressResetAt, lastStageId, lastVisitedAt };
  }

  function loadSfxEnabled() {
    try {
      return localStorage.getItem(SFX_KEY) !== "0";
    } catch {
      return true;
    }
  }

  function loadReadingMode() {
    try {
      if (localStorage.getItem(MODE_KEY) === "paper") return "paper";
    } catch {}
    return "popup";
  }

  const state = {
    data: loadBookData(),
    ...loadProgress(),
    currentIndex: 0,
    isOpen: false,
    mode: "popup",
    preferredMode: loadReadingMode(),
    room: "theatre",
    darkTheme: true,
    cozyDarkRoom: true,
    storyOpen: false,
    spotTarget: null,
    travelling: false,
    openProgress: 0,
    popupProgress: 0,
    camGoal: null,
    targetGoal: null,
    audioCtx: null,
    sfxEnabled: loadSfxEnabled(),
    quizBonusRatio: 1
  };

  const els = {
    container: document.getElementById("webgl-container"),
    hoverLabel: document.getElementById("hover-label"),
    backCoverBtn: document.getElementById("back-cover-btn"),
    readingModeButtons: document.querySelectorAll("[data-reading-mode]"),
    readerLocation: document.getElementById("reader-location"),
    readerOptions: document.getElementById("reader-options"),
    tocOpenBtn: document.getElementById("toc-open-btn"),
    tocModal: document.getElementById("toc-modal"),
    tocCloseBtn: document.getElementById("toc-close-btn"),
    tocGrid: document.getElementById("toc-grid"),
    themeBtn: document.getElementById("theme-btn"),
    fullscreenBtn: document.getElementById("fullscreen-btn"),
    editorOpenBtn: document.getElementById("editor-open-btn"),
    prevBtn: document.getElementById("prev-btn"),
    nextBtn: document.getElementById("next-btn"),
    pageSelect: document.getElementById("page-select"),
    readProgress: document.getElementById("read-progress"),
    storyToggleBtn: document.getElementById("story-toggle-btn"),
    storySheet: document.getElementById("story-sheet"),
    storyCloseBtn: document.getElementById("story-close-btn"),
    storyChip: document.getElementById("story-chip"),
    storyPageLabel: document.getElementById("story-page-label"),
    storyTitle: document.getElementById("story-title"),
    storySubtitle: document.getElementById("story-subtitle"),
    storyQuote: document.getElementById("story-quote"),
    storyBody: document.getElementById("story-body"),
    storySource: document.getElementById("story-source"),
    storyNotes: document.getElementById("story-notes"),
    storyNotesList: document.getElementById("story-notes-list"),
    storyColumns: document.querySelector(".story-columns"),
    lessonStatus: document.getElementById("lesson-status"),
    lessonReadTab: document.getElementById("lesson-read-tab"),
    lessonQuizTab: document.getElementById("lesson-quiz-tab"),
    quizScroll: document.querySelector(".quiz-scroll"),
    quizContinueBtn: document.getElementById("quiz-continue-btn"),
    markReadBtn: document.getElementById("mark-read-btn"),
    markReadLabel: document.getElementById("mark-read-label"),
    challengeCard: document.getElementById("challenge-card"),
    challengePrompt: document.getElementById("challenge-prompt"),
    challengeOptions: document.getElementById("challenge-options"),
    challengeFeedback: document.getElementById("challenge-feedback"),
    spotlightCard: document.getElementById("spotlight-card"),
    spotlightCloseBtn: document.getElementById("spotlight-close-btn"),
    spotlightTitle: document.getElementById("spotlight-title"),
    spotlightNote: document.getElementById("spotlight-note"),
    spotlightSpeakBtn: document.getElementById("spotlight-speak-btn")
  };

  const popupDockEls = {
    dock: document.getElementById("popup-story-dock"),
    content: document.getElementById("popup-dock-content"),
    scroll: document.getElementById("popup-dock-scroll"),
    prevBtn: document.getElementById("popup-prev-btn"),
    nextBtn: document.getElementById("popup-next-btn"),
    chip: document.getElementById("popup-dock-chip"),
    page: document.getElementById("popup-dock-page"),
    stars: document.getElementById("popup-dock-stars"),
    replayMgBtn: document.getElementById("popup-replay-minigame-btn"),
    title: document.getElementById("popup-dock-title"),
    subtitle: document.getElementById("popup-dock-subtitle"),
    quote: document.getElementById("popup-dock-quote"),
    body: document.getElementById("popup-dock-body"),
    source: document.getElementById("popup-dock-source"),
    notes: document.getElementById("popup-dock-notes"),
    notesList: document.getElementById("popup-dock-notes-list")
  };

  const kahootEls = {
    hud: document.getElementById("kahoot-hud"),
    score: document.getElementById("hud-score"),
    streak: document.getElementById("hud-streak"),
    stars: document.getElementById("hud-stars"),
    sfxBtn: document.getElementById("sfx-toggle-btn"),
    timerWrap: document.getElementById("quiz-timer-wrap"),
    timerFill: document.getElementById("quiz-timer-fill"),
    timerLabel: document.getElementById("quiz-timer-label"),
    pointsPop: document.getElementById("quiz-points-pop"),
    popupSpeakBtn: document.getElementById("popup-speak-btn"),
    sheetSpeakBtn: document.getElementById("sheet-speak-btn"),
    quizSpeakBtn: document.getElementById("quiz-speak-btn"),
    confettiLayer: document.getElementById("confetti-layer"),
    victoryModal: document.getElementById("victory-modal"),
    victoryScore: document.getElementById("victory-score"),
    victoryStars: document.getElementById("victory-stars"),
    victoryStreak: document.getElementById("victory-streak"),
    victoryMapBtn: document.getElementById("victory-map-btn"),
    victoryCloseBtn: document.getElementById("victory-close-btn")
  };

  /* ================= Audio Feedback ================= */
  function playTone(kind) {
    if (!state.sfxEnabled) return;
    try {
      if (!state.audioCtx) state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = state.audioCtx;
      if (ctx.state === "suspended") ctx.resume();
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.connect(ctx.destination);
      if (kind === "ok") {
        // Upbeat Kahoot-inspired ascending major fanfare
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = i === notes.length - 1 ? "triangle" : "sine";
          osc.frequency.setValueAtTime(f, now + i * 0.065);
          g.gain.setValueAtTime(0.0001, now + i * 0.065);
          g.gain.exponentialRampToValueAtTime(0.08, now + i * 0.065 + 0.018);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.065 + (i === 3 ? 0.65 : 0.35));
          osc.connect(g); g.connect(master);
          osc.start(now + i * 0.065); osc.stop(now + i * 0.065 + 0.72);
        });
      } else if (kind === "victory") {
        const notes = [523.25, 659.25, 783.99, 659.25, 783.99, 1046.5];
        const offsets = [0, 0.11, 0.22, 0.36, 0.48, 0.62];
        notes.forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(f, now + offsets[i]);
          g.gain.setValueAtTime(0.0001, now + offsets[i]);
          g.gain.exponentialRampToValueAtTime(0.085, now + offsets[i] + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + offsets[i] + (i === 5 ? 1.0 : 0.32));
          osc.connect(g); g.connect(master);
          osc.start(now + offsets[i]); osc.stop(now + offsets[i] + 1.05);
        });
      } else if (kind === "open") {
        [392, 523.25].forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(f, now + i * 0.07);
          g.gain.setValueAtTime(0.0001, now + i * 0.07);
          g.gain.exponentialRampToValueAtTime(0.06, now + i * 0.07 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.65);
          osc.connect(g); g.connect(master);
          osc.start(now + i * 0.07); osc.stop(now + i * 0.07 + 0.7);
        });
      } else if (kind === "flip") {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(115, now + 0.14);
        g.gain.setValueAtTime(0.028, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        osc.connect(g); g.connect(master);
        osc.start(now); osc.stop(now + 0.18);
      } else if (kind === "wrong") {
        // Gentle playful double-boop (friendly for kids)
        [210, 165].forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(f, now + i * 0.11);
          g.gain.setValueAtTime(0.0001, now + i * 0.11);
          g.gain.exponentialRampToValueAtTime(0.045, now + i * 0.11 + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.18);
          osc.connect(g); g.connect(master);
          osc.start(now + i * 0.11); osc.stop(now + i * 0.11 + 0.2);
        });
      } else if (kind === "click") {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.04);
        g.gain.setValueAtTime(0.03, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        osc.connect(g); g.connect(master);
        osc.start(now); osc.stop(now + 0.07);
      }
    } catch {}
  }

  let activeSpeakBtn = null;
  let activeSpeakLabel = "";
  function setSpeakBtnLabel(btn, text) {
    if (!btn) return;
    const label = btn.querySelector(".btn-label");
    if (label) label.textContent = text;
    else btn.textContent = text;
  }

  function stopSpeakThai() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (activeSpeakBtn) {
      activeSpeakBtn.setAttribute("aria-pressed", "false");
      setSpeakBtnLabel(activeSpeakBtn, activeSpeakLabel || "ฟังเสียง");
      activeSpeakBtn = null;
      activeSpeakLabel = "";
    }
  }

  function speakThai(text) {
    if (!("speechSynthesis" in window) || !text) return;
    stopSpeakThai();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "th-TH";
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  }

  function toggleSpeakThai(text, btn, idleLabel = "ฟังเสียง") {
    if (!("speechSynthesis" in window) || !text) return;
    if (activeSpeakBtn === btn) {
      stopSpeakThai();
      return;
    }
    stopSpeakThai();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "th-TH";
    u.rate = 0.92;
    activeSpeakBtn = btn;
    activeSpeakLabel = idleLabel;
    btn.setAttribute("aria-pressed", "true");
    setSpeakBtnLabel(btn, "หยุดฟัง");
    const done = () => {
      if (activeSpeakBtn === btn) {
        btn.setAttribute("aria-pressed", "false");
        setSpeakBtnLabel(btn, idleLabel);
        activeSpeakBtn = null;
        activeSpeakLabel = "";
      }
    };
    u.onend = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
  }

  function getStageReadText(stage) {
    if (!stage) return "";
    return [
      stage.title,
      stage.subtitle,
      stage.content?.quote,
      ...(stage.content?.body || []),
      ...(stage.content?.bullets || [])
    ].filter(Boolean).join(" ");
  }

  function getQuizReadText(stage) {
    if (!stage?.quiz) return "";
    const opts = stage.quiz.options.map((o, i) => `ข้อ ${i + 1} ${o}`).join(" ");
    return `${stage.quiz.prompt} ${opts}`;
  }

  function launchConfetti(count = 36) {
    if (!kahootEls.confettiLayer || map.motion.matches) return;
    const colors = ["#e21b3c", "#1368ce", "#f5b700", "#26890c", "#9b5de5", "#ff6b2b"];
    for (let i = 0; i < count; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty("--dur", `${(1.6 + Math.random() * 1.4).toFixed(2)}s`);
      piece.style.setProperty("--drift", `${Math.round((Math.random() - 0.5) * 220)}px`);
      piece.style.setProperty("--spin", `${Math.round((Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540))}deg`);
      piece.style.animationDelay = `${(Math.random() * 0.25).toFixed(2)}s`;
      kahootEls.confettiLayer.appendChild(piece);
      setTimeout(() => piece.remove(), 3400);
    }
  }

  let quizTimerId = null;
  let quizTimerStart = 0;
  function stopQuizTimer() {
    if (quizTimerId) {
      clearInterval(quizTimerId);
      quizTimerId = null;
    }
  }

    const hasChallenge = (s) => Boolean(s && (s.quiz || s.minigame));
    function startQuizTimer(stage) {
    stopQuizTimer();
    if (!kahootEls.timerWrap || !stage) return;
    const passed = !stage.quiz || Boolean(state.stars[stage.id]);
    if (passed) {
      kahootEls.timerWrap.hidden = true;
      state.quizBonusRatio = 0;
      return;
    }
    kahootEls.timerWrap.hidden = false;
    state.quizBonusRatio = 1;
    quizTimerStart = performance.now();
    kahootEls.timerFill.classList.remove("is-relaxed");
    kahootEls.timerFill.style.width = "100%";
    kahootEls.timerLabel.textContent = "โบนัสตอบไว +500";
    quizTimerId = setInterval(() => {
      const elapsed = performance.now() - quizTimerStart;
      const ratio = Math.max(0, 1 - elapsed / QUIZ_BONUS_MS);
      state.quizBonusRatio = ratio;
      if (ratio <= 0) {
        stopQuizTimer();
        kahootEls.timerFill.classList.add("is-relaxed");
        kahootEls.timerLabel.textContent = "ตอบได้เรื่อย ๆ (+500)";
      } else {
        const bonus = Math.round(500 * ratio);
        kahootEls.timerFill.style.width = `${(ratio * 100).toFixed(1)}%`;
        kahootEls.timerLabel.textContent = `โบนัส +${bonus}`;
      }
    }, 100);
  }

  function totalStarsEarned() {
    return state.data.stages.reduce(
      (sum, s) => sum + (Number.isInteger(state.stars[s.id]) ? state.stars[s.id] : 0),
      0
    );
  }

  function totalMaxStars() {
    return state.data.stages.filter((s) => hasChallenge(s)).length * 3;
  }

  function renderCoverProgress() {
    const readEl = document.getElementById("cover-stat-read");
    const scoreEl = document.getElementById("cover-stat-score");
    const starsEl = document.getElementById("cover-stat-stars");
    const fillEl = document.getElementById("cover-progress-fill");
    const total = state.data.stages.length;
    const read = countRead();
    const earned = totalStarsEarned();
    const maxStars = totalMaxStars();
    if (readEl) readEl.textContent = `${read}/${total}`;
    if (scoreEl) scoreEl.textContent = state.score.toLocaleString("th-TH");
    if (starsEl) starsEl.textContent = `${earned}/${maxStars}`;
    if (fillEl) {
      const pct = total ? Math.round((earned / Math.max(1, maxStars)) * 100) : 0;
      fillEl.style.width = `${pct}%`;
    }
  }

  function renderKahootHud() {
    if (!kahootEls.hud) return;
    const maxStars = totalMaxStars();
    const earned = totalStarsEarned();
    const scoreVal = kahootEls.score.querySelector(".hud-val");
    const starsVal = kahootEls.stars.querySelector(".hud-val");
    const streakVal = kahootEls.streak.querySelector(".hud-val");
    const scoreStr = state.score.toLocaleString("th-TH");
    const starsStr = `${earned}/${maxStars}`;
    const streakStr = `x${state.streak}`;
    if (scoreVal) scoreVal.textContent = scoreStr;
    else kahootEls.score.textContent = scoreStr;
    if (starsVal) starsVal.textContent = starsStr;
    else kahootEls.stars.textContent = starsStr;
    kahootEls.streak.hidden = state.streak < 1;
    if (state.streak >= 1) {
      if (streakVal) streakVal.textContent = streakStr;
      else kahootEls.streak.textContent = streakStr;
    }
    renderCoverProgress();
  }

  function openVictoryModal() {
    if (!kahootEls.victoryModal) return;
    const maxStars = totalMaxStars();
    const challengeCount = state.data.stages.filter((s) => hasChallenge(s)).length;
    const victoryTitle = document.getElementById("victory-title");
    if (victoryTitle) {
      victoryTitle.textContent = challengeCount > 0
        ? `ผ่านครบ ${challengeCount} ด่านแล้ว`
        : `อ่านครบทั้ง ${state.data.stages.length} หน้าแล้ว`;
    }
    kahootEls.victoryScore.textContent = state.score.toLocaleString("th-TH");
    kahootEls.victoryStars.textContent = `${totalStarsEarned()}/${maxStars}`;
    kahootEls.victoryStreak.textContent = `x${state.bestStreak}`;
    if (!kahootEls.victoryModal.open) kahootEls.victoryModal.showModal();
    playTone("victory");
    launchConfetti(68);
    mascot?.reactQuiz(true);
  }

  function saveProgress() {
    const payload = {
      read: [...state.readIds],
      stars: state.stars,
      mistakes: state.mistakes,
      stageScores: state.stageScores,
      score: state.score,
      streak: state.streak,
      bestStreak: state.bestStreak,
      resetAt: state.progressResetAt,
      lastStageId: state.lastStageId,
      lastVisitedAt: state.lastVisitedAt
    };
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(payload));
    } catch {}
    window.BOOK_AUTH?.syncProgress(payload);
  }

  window.BOOK_APPLY_CLOUD_PROGRESS = (saved) => {
    if (!saved || typeof saved !== "object") return;
    if (Number(saved.resetAt) > (state.progressResetAt || 0)) {
      state.readIds.clear();
      state.stars = Object.create(null);
      state.mistakes = Object.create(null);
      state.stageScores = Object.create(null);
      state.score = 0;
      state.streak = 0;
      state.bestStreak = 0;
      state.currentIndex = 0;
      state.progressResetAt = Number(saved.resetAt);
      state.lastStageId = "";
      state.lastVisitedAt = 0;
    }
    if (typeof saved.lastStageId === "string" && Number(saved.lastVisitedAt) > state.lastVisitedAt) {
      state.lastStageId = saved.lastStageId;
      state.lastVisitedAt = Number(saved.lastVisitedAt);
    }
    if (Array.isArray(saved.read)) {
      saved.read.filter((id) => typeof id === "string").forEach((id) => state.readIds.add(id));
    }
    if (saved.stars && typeof saved.stars === "object") {
      for (const [id, s] of Object.entries(saved.stars)) {
        if (Number.isInteger(s) && s >= 1 && s <= 3) {
          state.stars[id] = Math.max(state.stars[id] || 0, s);
        }
      }
    }
    if (saved.stageScores && typeof saved.stageScores === "object") {
      for (const [id, pts] of Object.entries(saved.stageScores)) {
        if (Number.isFinite(pts) && pts >= 0) {
          state.stageScores[id] = Math.max(state.stageScores[id] || 0, Math.round(pts));
        }
      }
    }
    if (Number.isFinite(saved.score) && saved.score > state.score) {
      state.score = Math.round(saved.score);
    }
    if (Number.isInteger(saved.bestStreak) && saved.bestStreak > state.bestStreak) {
      state.bestStreak = saved.bestStreak;
    }
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({
        read: [...state.readIds],
        stars: state.stars,
        mistakes: state.mistakes,
        stageScores: state.stageScores,
        score: state.score,
        streak: state.streak,
        bestStreak: state.bestStreak,
        resetAt: state.progressResetAt,
        lastStageId: state.lastStageId,
        lastVisitedAt: state.lastVisitedAt
      }));
    } catch {}
    renderKahootHud();
    renderPageSelectAndProgress();
    if (document.body.dataset.view === "cover") {
      const start = document.getElementById("cover-start-btn");
      if (start) start.textContent = state.lastStageId ? "อ่านต่อ" : "เปิดหนังสือ";
    }
    if (document.body.dataset.view === "map") renderMap();
    if (state.isOpen) {
      renderStorySheet();
      renderPopupDock(false);
    }
  };

  window.BOOK_CONTENT_API = {
    resolveOverrides: (overrides) => mergeOverridesOntoDefaults(overrides),
    getDefaultBook: () => clone(window.DEFAULT_BOOK_DATA),
    getCurrentBook: () => clone(state.data),
    getDefaultStages: () => clone(window.DEFAULT_BOOK_DATA.stages),
    getCurrentStages: () => clone(state.data.stages),
    getDefaultMinigame,
    getSceneCatalog: () => clone(SCENE_CATALOG),
    getChallengeCount: () => state.data.stages.filter((s) => hasChallenge(s)).length,
    getStageImages: () => ({ ...stagePaperImages }),
    applyStageImages: (imageMap) => {
      const next = Object.create(null);
      if (imageMap && typeof imageMap === "object" && !Array.isArray(imageMap)) {
        for (const [id, dataUrl] of Object.entries(imageMap)) {
          if (isValidPaperImageUrl(dataUrl)) {
            next[id] = dataUrl;
          }
        }
      }
      stagePaperImages = next;
      state.data.stages.forEach((stage) => {
        stage.paperImage = typeof stagePaperImages[stage.id] === "string" ? stagePaperImages[stage.id] : "";
      });
      preloadNearbyStages(state.currentIndex);
      refreshPrintedSpread();
      return { ...stagePaperImages };
    },
    applyOverrides: (overrides) => {
      const clean = overrides && typeof overrides === "object" && !Array.isArray(overrides) ? overrides : {};
      currentOverrides = clean;
      state.data = mergeOverridesOntoDefaults(clean);
      state.currentIndex = Math.max(0, Math.min(state.currentIndex, state.data.stages.length - 1));
      try {
        localStorage.setItem(OVERRIDES_KEY, JSON.stringify(clean));
      } catch {}
      renderCoverText();
      renderKahootHud();
      renderPageSelectAndProgress();
      renderStorySheet();
      renderTocGrid();
      renderMap();
      refreshPrintedSpread();
      if (state.isOpen && state.mode === "popup" && webglAvailable) {
        rebuildStageVisuals(state.data.stages[state.currentIndex]);
      }
      return clone(state.data.stages);
    }
  };

  /* ================= Three.js Setup ================= */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#e8eff3");
  scene.fog = new THREE.FogExp2("#e8eff3", 0.026);

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.set(1.55, 5.4, 8.9);

  let renderer;
  let webglAvailable = true;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  } catch {
    webglAvailable = false;
    document.body.classList.add("has-no-webgl");
    document.getElementById("webgl-fallback").hidden = false;
    renderer = { domElement: document.createElement("canvas"), shadowMap: {}, setPixelRatio() {}, setSize() {}, render() {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  els.container.appendChild(renderer.domElement);
  renderer.domElement.tabIndex = -1;
  renderer.domElement.setAttribute("aria-label", "หน้ากระดาษสามมิติ");

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 4.2;
  controls.maxDistance = 14.5;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minPolarAngle = 0.22;
  controls.target.set(1.5, 0.5, 0.1);

  /* ================= Lights ================= */
  const hemiLight = new THREE.HemisphereLight("#ffffff", "#5a4636", 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight("#fff5e2", 1.3);
  keyLight.position.set(4.5, 9.2, 5.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 26;
  const sd = 6.5;
  keyLight.shadow.camera.left = -sd;
  keyLight.shadow.camera.right = sd;
  keyLight.shadow.camera.top = sd;
  keyLight.shadow.camera.bottom = -sd;
  keyLight.shadow.bias = -0.0006;
  scene.add(keyLight);

  const lampPoint = new THREE.PointLight("#ffd696", 0.9, 16, 1.5);
  lampPoint.position.set(-4.8, 3.2, -1.8);
  scene.add(lampPoint);

  const focusSpot = new THREE.SpotLight("#ffe09b", 0, 18, Math.PI * 0.16, 0.65, 1.2);
  focusSpot.position.set(0.8, 6.2, 3.8);
  focusSpot.castShadow = true;
  scene.add(focusSpot);
  scene.add(focusSpot.target);

  /* ================= Desk & 3 Rooms ================= */
  const deskMat = new THREE.MeshStandardMaterial({
    map: window.BOOK_ARTWORK.createWoodTexture("light"),
    roughness: 0.72,
    metalness: 0.04
  });
  const desk = new THREE.Mesh(new THREE.BoxGeometry(18, 0.45, 11), deskMat);
  desk.position.set(0, -0.225, 0);
  desk.receiveShadow = true;
  scene.add(desk);

  const coverFurniture = new THREE.Group();
  coverFurniture.visible = false;
  scene.add(coverFurniture);

  const floorTexture = window.BOOK_ARTWORK.createWoodTexture("warm");
  const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.22, 19), new THREE.MeshStandardMaterial({ map: floorTexture, color: "#2b2024", roughness: 0.94 }));
  floor.position.set(0, -1.44, 0);
  floor.receiveShadow = true;
  floor.visible = false;
  coverFurniture.add(floor);

  const oak = new THREE.MeshStandardMaterial({
    map: window.BOOK_ARTWORK.createWoodTexture("dark"),
    color: "#6a4a37",
    roughness: 0.82,
    metalness: 0.04
  });
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(36, 0.3, 26), oak);
  tabletop.position.set(1.67, -0.15, 0);
  tabletop.castShadow = false;
  tabletop.receiveShadow = true;
  coverFurniture.add(tabletop);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.23, 1.1, 24), oak);
  base.position.set(1.67, -0.8, 0);
  base.visible = false;
  coverFurniture.add(base);

  const matEdge = new THREE.Mesh(new THREE.BoxGeometry(5.28, 0.04, 5.0), new THREE.MeshStandardMaterial({ color: "#f1cfb0", roughness: 0.87 }));
  matEdge.position.set(1.67, 0, 0);
  matEdge.visible = false;
  coverFurniture.add(matEdge);
  const mat = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.02, 4.87), new THREE.MeshStandardMaterial({ color: "#a9bd92", roughness: 0.97 }));
  mat.position.set(1.67, 0.021, 0);
  mat.receiveShadow = true;
  mat.visible = false;
  coverFurniture.add(mat);

  // Soft warm golden pool of reading-lamp glow across the dark walnut desk
  const poolCanvas = document.createElement("canvas");
  poolCanvas.width = 512;
  poolCanvas.height = 512;
  const pctx = poolCanvas.getContext("2d");
  const pgrad = pctx.createRadialGradient(256, 256, 24, 256, 256, 256);
  pgrad.addColorStop(0, "rgba(255, 206, 132, 0.34)");
  pgrad.addColorStop(0.36, "rgba(255, 182, 98, 0.16)");
  pgrad.addColorStop(0.68, "rgba(220, 140, 68, 0.05)");
  pgrad.addColorStop(1, "rgba(0, 0, 0, 0)");
  pctx.fillStyle = pgrad;
  pctx.fillRect(0, 0, 512, 512);
  const lampPoolTex = new THREE.CanvasTexture(poolCanvas);
  const lampPoolMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(11.8, 11.8),
    new THREE.MeshBasicMaterial({
      map: lampPoolTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  lampPoolMesh.rotation.x = -Math.PI / 2;
  lampPoolMesh.position.set(1.67, 0.005, 0);
  coverFurniture.add(lampPoolMesh);

  const coverLight = new THREE.SpotLight("#ffd28a", 2.6, 26, Math.PI * 0.28, 0.88, 1.15);
  coverLight.position.set(1.67, 7.2, 0.75);
  coverLight.target.position.set(1.67, 0.1, 0);
  coverFurniture.add(coverLight, coverLight.target);
  let coverNeedsRender = true;
  const coverOffset = { x: 0, y: 0 };

  function coverFraming(isCover) {
    if (!isCover) return { x: 0, y: 0 };
    const { innerWidth: width, innerHeight: height } = window;
    return width > 760 ? { x: width * 0.15, y: 0 } : { x: 0, y: height * 0.12 };
  }

  function updateCoverFraming(isCover, amount) {
    const target = coverFraming(isCover);
    for (const axis of ["x", "y"]) {
      const difference = target[axis] - coverOffset[axis];
      coverOffset[axis] += Math.abs(difference) < 0.5 ? difference : difference * amount;
    }
    if (coverOffset.x || coverOffset.y) {
      const { innerWidth: width, innerHeight: height } = window;
      camera.setViewOffset(width, height, coverOffset.x, coverOffset.y, width, height);
    } else if (camera.view?.enabled) camera.clearViewOffset();
    if (isCover && (coverOffset.x !== target.x || coverOffset.y !== target.y)) coverNeedsRender = true;
  }
  controls.addEventListener("start", () => {
    if (document.body.dataset.view === "cover") camTransition = null;
  });
  controls.addEventListener("change", () => {
    if (document.body.dataset.view === "cover") coverNeedsRender = true;
  });

  const roomGroup = new THREE.Group();
  scene.add(roomGroup);
  const hangingLanterns = [];

  function buildRooms(roomKey) {
    const oldMaterials = new Set();
    roomGroup.traverse((part) => {
      if (!part.isMesh) return;
      part.geometry.dispose();
      oldMaterials.add(part.material);
    });
    oldMaterials.forEach((material) => material.dispose());
    roomGroup.clear();
    deskMat.map?.dispose();
    hangingLanterns.length = 0;

    if (roomKey === "library") {
      scene.background.set("#ece6dc");
      scene.fog.color.set("#ece6dc");
      scene.fog.density = 0.015;
      deskMat.map = window.BOOK_ARTWORK.createWoodTexture("light");
      deskMat.needsUpdate = true;

      const wall = new THREE.Mesh(new THREE.BoxGeometry(24, 10, 0.4), new THREE.MeshStandardMaterial({ color: "#e8e1d5", roughness: 0.92 }));
      wall.position.set(0, 4.6, -5.2);
      roomGroup.add(wall);

      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.2, 0.22), new THREE.MeshStandardMaterial({ color: "#c9aa7c", roughness: 0.72 }));
      winFrame.position.set(0, 3.6, -4.95);
      roomGroup.add(winFrame);

      const skyPane = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 4.7), new THREE.MeshBasicMaterial({ color: "#dcebe8" }));
      skyPane.position.set(0, 3.6, -4.82);
      roomGroup.add(skyPane);

      [-5.6, 5.6].forEach((sx) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.8, 6.2, 0.9), new THREE.MeshStandardMaterial({ color: "#b68c5e", roughness: 0.78 }));
        shelf.position.set(sx, 2.9, -4.55);
        roomGroup.add(shelf);
        const bookColors = ["#c96d49", "#4f7a7c", "#d9a952", "#6e9072", "#a5697a", "#d6be8c"];
        for (let row = 0; row < 3; row++) {
          const y = 1.2 + row * 1.55;
          for (let b = 0; b < 8; b++) {
            const h = 0.72 + ((b * 3 + row) % 4) * 0.08;
            const bk = new THREE.Mesh(new THREE.BoxGeometry(0.32, h, 0.56), new THREE.MeshStandardMaterial({ color: bookColors[(b + row) % bookColors.length], roughness: 0.65 }));
            bk.position.set(sx - 1.35 + b * 0.38, y + h / 2, -4.25);
            roomGroup.add(bk);
          }
        }
      });

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.14, 24), new THREE.MeshStandardMaterial({ color: "#c99c58", metalness: 0.25, roughness: 0.48 }));
      base.position.set(-4.9, 0.07, -1.9);
      roomGroup.add(base);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 16), new THREE.MeshStandardMaterial({ color: "#c99c58", metalness: 0.25, roughness: 0.48 }));
      stem.position.set(-4.9, 1.35, -1.9);
      roomGroup.add(stem);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.75, 24, 1, true), new THREE.MeshStandardMaterial({ color: "#fff0c8", emissive: "#e2b262", emissiveIntensity: 0.35, side: THREE.DoubleSide }));
      shade.position.set(-4.9, 2.55, -1.9);
      roomGroup.add(shade);

      lampPoint.color.set("#ffdfa8");
      lampPoint.position.set(-4.9, 2.3, -1.9);
    } else if (roomKey === "theatre") {
      scene.background.set("#111722");
      scene.fog.color.set("#111722");
      scene.fog.density = 0.044;
      deskMat.map = window.BOOK_ARTWORK.createWoodTexture("dark");
      deskMat.needsUpdate = true;

      const curtainMat = new THREE.MeshStandardMaterial({ color: "#4e1d1a", roughness: 0.92 });
      [-6.2, 6.2].forEach((x) => {
        const cMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 9.5, 0.6), curtainMat);
        cMesh.position.set(x, 4.4, -4.6);
        roomGroup.add(cMesh);
      });
      [[-4.5, 3.3, -2.9], [-2.5, 3.85, -3.7], [2.1, 3.7, -3.6], [3.6, 2.9, -2.8]].forEach(([x, y, z], i) => {
        const pivot = new THREE.Group();
        pivot.position.set(x, y + 1.4, z);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 8), new THREE.MeshBasicMaterial({ color: "#9d8356" }));
        cord.position.y = -0.7;
        pivot.add(cord);
        const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.56), new THREE.MeshStandardMaterial({ color: "#ffe09a", emissive: "#ea580c", emissiveIntensity: 0.9 }));
        lantern.position.y = -1.68;
        pivot.add(lantern);
        pivot.userData = { phase: i * 1.4 };
        hangingLanterns.push(pivot);
        roomGroup.add(pivot);
      });
      lampPoint.color.set("#ffae52");
      lampPoint.position.set(0, 4.4, -2.8);
    } else {
      // atrium — โต๊ะแสงเช้า (อบอุ่น สะอาด สไตล์ wusab.net)
      scene.background.set("#e7edf1");
      scene.fog.color.set("#e7edf1");
      scene.fog.density = 0.022;
      deskMat.map = window.BOOK_ARTWORK.createWoodTexture("light");
      deskMat.needsUpdate = true;

      const pillarMat = new THREE.MeshStandardMaterial({ color: "#f3ece0", roughness: 0.74 });
      [-5.6, 5.6].forEach((x) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 8.8, 20), pillarMat);
        pillar.position.set(x, 4.2, -4.4);
        pillar.castShadow = true;
        roomGroup.add(pillar);
      });
      [-4.4, 4.6].forEach((x) => {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.65, 18), new THREE.MeshStandardMaterial({ color: "#c9a886", roughness: 0.75 }));
        pot.position.set(x, 0.325, -3.2);
        roomGroup.add(pot);
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), new THREE.MeshStandardMaterial({ color: "#68996e", roughness: 0.85 }));
        bush.position.set(x, 1.12, -3.2);
        roomGroup.add(bush);
      });
      lampPoint.color.set("#fff5df");
      lampPoint.position.set(2.5, 4.8, 2.2);
    }
    updateLighting(roomKey);
  }

  function updateLighting(room = document.body.dataset.view === "cover" || state.mode === "paper" ? "library" : state.room) {
    const spotDim = state.spotTarget ? 0.42 : 1.0;
    if (room === "atrium") {
      hemiLight.color.set("#ffffff");
      hemiLight.intensity = 1.0 * spotDim;
      keyLight.intensity = 1.32 * spotDim;
      lampPoint.intensity = 0.55;
    } else if (room === "theatre") {
      hemiLight.color.set("#b6c8e8");
      hemiLight.intensity = 0.38 * spotDim;
      keyLight.intensity = 0.9 * spotDim;
      lampPoint.intensity = 1.65;
    } else {
      hemiLight.color.set("#fff2dc");
      hemiLight.intensity = 0.58 * spotDim;
      keyLight.intensity = 0.92 * spotDim;
      lampPoint.intensity = 0.45;
    }
    focusSpot.intensity = state.spotTarget ? 2.6 : 0;
  }

  /* ================= Ambient Floating Bokeh Motes ================= */
  const moteCount = 46;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 9.5;
    motePositions[i * 3 + 1] = 0.6 + Math.random() * 4.2;
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * 6.0;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      map: window.BOOK_ARTWORK.createGlowParticleTexture(),
      color: "#ffd98a",
      size: 0.22,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  scene.add(motes);

  /* ================= Immersive Stage World Sky Dome ================= */
  const STAGE_WORLD_PALETTES = {
    title:      { skyTop: "#364c6b", skyHorizon: "#e7b982", skyBottom: "#f5ead6", fog: "#ecd6b6", hemiSky: "#fff3dc", hemiGround: "#9e7c5a", keyColor: "#ffe8c2", moteColor: "#ffe29e" },
    toc:        { skyTop: "#3a556e", skyHorizon: "#d9ccb4", skyBottom: "#efe6d4", fog: "#dfd4bf", hemiSky: "#fff5e4", hemiGround: "#8d7b66", keyColor: "#fff0d6", moteColor: "#f7dfa8" },
    history:    { skyTop: "#4e3322", skyHorizon: "#cb9357", skyBottom: "#ecd4b0", fog: "#d9b07e", hemiSky: "#ffe6c0", hemiGround: "#7e5c3e", keyColor: "#ffdca8", moteColor: "#ffd28a" },
    history2:   { skyTop: "#2b4661", skyHorizon: "#b9c5c9", skyBottom: "#e5dcd0", fog: "#c9d2d4", hemiSky: "#eaf4f8", hemiGround: "#76828a", keyColor: "#fff0d8", moteColor: "#ffe6a8" },
    zodiac:     { skyTop: "#1f324d", skyHorizon: "#5e728c", skyBottom: "#c9ad78", fog: "#4d617a", hemiSky: "#d7e4f5", hemiGround: "#6f5d47", keyColor: "#ffe1a6", moteColor: "#ffd97d" },
    chedi:      { skyTop: "#2c4c70", skyHorizon: "#e8b473", skyBottom: "#f4e1be", fog: "#e2c396", hemiSky: "#fff1d4", hemiGround: "#9d7b54", keyColor: "#ffdf9e", moteColor: "#ffdf85" },
    gate:       { skyTop: "#3e6985", skyHorizon: "#d9e3da", skyBottom: "#efe7d6", fog: "#d8e0d8", hemiSky: "#f4faf5", hemiGround: "#7c8c72", keyColor: "#fff2d6", moteColor: "#f7e7aa" },
    rice:       { skyTop: "#4c3b24", skyHorizon: "#d2a964", skyBottom: "#f0e1bf", fog: "#dec089", hemiSky: "#fff0cf", hemiGround: "#876e45", keyColor: "#ffe0a3", moteColor: "#ffe296" },
    procession: { skyTop: "#4d2f3c", skyHorizon: "#e29864", skyBottom: "#f3d8b4", fog: "#e0ab82", hemiSky: "#ffe6cb", hemiGround: "#8c6148", keyColor: "#ffd6a0", moteColor: "#ffd884" },
    fire:       { skyTop: "#1d1b2c", skyHorizon: "#6e3828", skyBottom: "#d67f3c", fog: "#4c2b29", hemiSky: "#f5c29c", hemiGround: "#4f2c22", keyColor: "#ffb875", moteColor: "#ffaf5c" },
    namo:       { skyTop: "#242c38", skyHorizon: "#6b737d", skyBottom: "#cfc3ad", fog: "#616870", hemiSky: "#dce2ea", hemiGround: "#666159", keyColor: "#f2e5ce", moteColor: "#f0dfba" },
    pillar:     { skyTop: "#2d242a", skyHorizon: "#7e4638", skyBottom: "#deb16c", fog: "#6f4438", hemiSky: "#ffdfc2", hemiGround: "#664334", keyColor: "#ffd291", moteColor: "#ffd98c" },
    fabric:     { skyTop: "#402124", skyHorizon: "#964639", skyBottom: "#e6b877", fog: "#874239", hemiSky: "#ffe2c7", hemiGround: "#783f37", keyColor: "#ffdaa3", moteColor: "#ffe092" },
    niello:     { skyTop: "#202630", skyHorizon: "#5e6573", skyBottom: "#d4c3a3", fog: "#555c69", hemiSky: "#e0e4ec", hemiGround: "#59554d", keyColor: "#f5e8cc", moteColor: "#f0d99e" },
    yanlipao:   { skyTop: "#362b21", skyHorizon: "#8a6d4c", skyBottom: "#e3cfa8", fog: "#836b4d", hemiSky: "#f5e4c8", hemiGround: "#66503a", keyColor: "#ffe4b5", moteColor: "#f7dea0" },
    soup:       { skyTop: "#46311d", skyHorizon: "#b3743b", skyBottom: "#eed09b", fog: "#b07f4c", hemiSky: "#ffebd0", hemiGround: "#7d5634", keyColor: "#ffd99e", moteColor: "#ffdf8c" },
    mrap:       { skyTop: "#422c24", skyHorizon: "#a85f42", skyBottom: "#edd2a6", fog: "#a86c51", hemiSky: "#ffe7ce", hemiGround: "#7d513e", keyColor: "#ffdaa3", moteColor: "#ffde94" },
    mangosteen: { skyTop: "#2b4634", skyHorizon: "#7aa078", skyBottom: "#e4e3c5", fog: "#7d9c79", hemiSky: "#e8f5e6", hemiGround: "#546e4f", keyColor: "#fff4d6", moteColor: "#e8f0ab" },
    pada:       { skyTop: "#3f2d21", skyHorizon: "#9d6d43", skyBottom: "#ecd0a6", fog: "#99704b", hemiSky: "#ffe9cf", hemiGround: "#735139", keyColor: "#ffdfb0", moteColor: "#ffe099" },
    colophon:   { skyTop: "#2a3b52", skyHorizon: "#c9a87a", skyBottom: "#f2e7d2", fog: "#ccb48f", hemiSky: "#fff1d9", hemiGround: "#84725a", keyColor: "#ffe4b5", moteColor: "#ffe096" }
  };
  const SKY_SCENES = new Set(["title", "history2", "chedi", "gate", "procession"]);

  const worldBackdropGroup = new THREE.Group();
  worldBackdropGroup.visible = false;
  scene.add(worldBackdropGroup);

  const worldSkyUniforms = {
    uTop: { value: new THREE.Color("#2c4c70") },
    uHorizon: { value: new THREE.Color("#e8b473") },
    uBottom: { value: new THREE.Color("#f4e1be") }
  };
  const worldSkyMat = new THREE.ShaderMaterial({
    uniforms: worldSkyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uBottom;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, -1.0, 1.0);
        vec3 col = h >= 0.0
          ? mix(uHorizon, uTop, pow(h, 0.62))
          : mix(uHorizon, uBottom, pow(-h, 0.55));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const worldSkyMesh = new THREE.Mesh(new THREE.SphereGeometry(32, 24, 16), worldSkyMat);
  worldBackdropGroup.add(worldSkyMesh);

  // Soft misty glow pool underneath the floating open book world
  const mistCanvas = document.createElement("canvas");
  mistCanvas.width = 256;
  mistCanvas.height = 256;
  const mctx = mistCanvas.getContext("2d");
  const mgr = mctx.createRadialGradient(128, 128, 12, 128, 128, 128);
  mgr.addColorStop(0, "rgba(255, 248, 232, 0.55)");
  mgr.addColorStop(0.55, "rgba(255, 244, 224, 0.16)");
  mgr.addColorStop(1, "rgba(255, 244, 224, 0)");
  mctx.fillStyle = mgr;
  mctx.fillRect(0, 0, 256, 256);
  const mistTex = new THREE.CanvasTexture(mistCanvas);
  const worldGroundGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 16),
    new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0.72 })
  );
  worldGroundGlow.rotation.x = -Math.PI / 2;
  worldGroundGlow.position.set(0, -0.35, 0);
  worldBackdropGroup.add(worldGroundGlow);

  let worldGoal = null;
  function getWorldPalette(sceneKey) {
    return STAGE_WORLD_PALETTES[sceneKey] || STAGE_WORLD_PALETTES.chedi;
  }
  function getRoomLightingBoost() {
    if (state.room === "atrium") return { hemi: 1.12, key: 1.12, tint: "#fffdf6" };
    if (state.room === "theatre") return { hemi: 0.72, key: 0.88, tint: "#ffd6a8" };
    return { hemi: 0.96, key: 1.0, tint: "#fff4e0" };
  }
  function applyWorldAtmosphere(sceneKey, immediate = false) {
    const p = getWorldPalette(sceneKey);
    let goal;
    if (state.darkTheme) {
      goal = {
        skyTop: new THREE.Color(p.skyTop).lerp(new THREE.Color("#100d1a"), 0.34),
        skyHorizon: new THREE.Color(p.skyHorizon).lerp(new THREE.Color("#21172a"), 0.30),
        skyBottom: new THREE.Color(p.skyBottom).lerp(new THREE.Color("#1d1523"), 0.36),
        fog: new THREE.Color(p.fog).lerp(new THREE.Color("#181220"), 0.34),
        hemiSky: new THREE.Color(p.hemiSky).lerp(new THREE.Color("#5a4768"), 0.35),
        hemiGround: new THREE.Color(p.hemiGround).lerp(new THREE.Color("#241914"), 0.45),
        keyColor: new THREE.Color(p.keyColor).lerp(new THREE.Color("#ffd494"), 0.38),
        moteColor: new THREE.Color(p.moteColor),
        hemiIntensity: 0.72,
        keyIntensity: 1.02
      };
      motes.material.opacity = 0.62;
    } else {
      const boost = { hemi: 1.08, key: 1.12, tint: "#fffdf6" };
      goal = {
        skyTop: new THREE.Color(p.skyTop),
        skyHorizon: new THREE.Color(p.skyHorizon),
        skyBottom: new THREE.Color(p.skyBottom),
        fog: new THREE.Color(p.fog),
        hemiSky: new THREE.Color(p.hemiSky),
        hemiGround: new THREE.Color(p.hemiGround),
        keyColor: new THREE.Color(p.keyColor).lerp(new THREE.Color(boost.tint), 0.25),
        moteColor: new THREE.Color(p.moteColor),
        hemiIntensity: 0.86 * boost.hemi,
        keyIntensity: 1.18 * boost.key
      };
      motes.material.opacity = 0.44;
    }
    if (immediate || map.motion.matches) {
      worldSkyUniforms.uTop.value.copy(goal.skyTop);
      worldSkyUniforms.uHorizon.value.copy(goal.skyHorizon);
      worldSkyUniforms.uBottom.value.copy(goal.skyBottom);
      scene.background.copy(goal.fog);
      scene.fog.color.copy(goal.fog);
      scene.fog.density = 0.016;
      hemiLight.color.copy(goal.hemiSky);
      hemiLight.groundColor.copy(goal.hemiGround);
      hemiLight.intensity = goal.hemiIntensity;
      keyLight.color.copy(goal.keyColor);
      keyLight.intensity = goal.keyIntensity;
      motes.material.color.copy(goal.moteColor);
      worldGoal = null;
    } else {
      worldGoal = goal;
    }
  }

  /* ================= Physical 3D Hardcover Book ================= */
  const PAGE_W = 3.25;
  const PAGE_D = 4.05;
  const PAGE_THICK = 0.24;
  const COVER_THICK = 0.09;

  const bookGroup = new THREE.Group();
  scene.add(bookGroup);

  const leatherMat = new THREE.MeshStandardMaterial({ color: "#2b3854", roughness: 0.72, metalness: 0.05 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: "#d8ae62", roughness: 0.56, metalness: 0.14 });
  const pageEdgeTex = window.BOOK_ARTWORK.createPageEdgeTexture();
  const pageBlockMat = new THREE.MeshStandardMaterial({ map: pageEdgeTex, roughness: 0.85 });

  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, PAGE_D + 0.24, 20), leatherMat);
  spine.rotation.x = Math.PI / 2;
  spine.position.set(0, 0.06, 0);
  spine.castShadow = true;
  bookGroup.add(spine);

  const backCoverRight = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W + 0.24, COVER_THICK, PAGE_D + 0.28), leatherMat);
  backCoverRight.position.set((PAGE_W + 0.24) / 2 + 0.04, COVER_THICK / 2, 0);
  backCoverRight.castShadow = true;
  backCoverRight.receiveShadow = true;
  bookGroup.add(backCoverRight);

  const blockRight = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, PAGE_THICK, PAGE_D), [
    pageBlockMat, pageBlockMat,
    new THREE.MeshStandardMaterial({ color: "#f3ecdc", roughness: 0.9 }),
    pageBlockMat, pageBlockMat, pageBlockMat
  ]);
  blockRight.position.set(PAGE_W / 2 + 0.03, COVER_THICK + PAGE_THICK / 2, 0);
  blockRight.castShadow = true;
  blockRight.receiveShadow = true;
  bookGroup.add(blockRight);

  function getPageArchY(worldX) {
    const absX = Math.abs(worldX);
    if (absX < 0.03) return 0;
    const t = Math.min(1, Math.max(0, (absX - 0.03) / PAGE_W));
    return Math.sin(t * Math.PI * 0.92) * 0.11;
  }

  function createCurvedPageGeo(side) {
    const geo = new THREE.PlaneGeometry(PAGE_W, PAGE_D, 22, 1);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const t = side === "right" ? (x + PAGE_W / 2) / PAGE_W : 1 - (x + PAGE_W / 2) / PAGE_W;
      pos.setY(i, Math.sin(Math.min(1, t) * Math.PI * 0.92) * 0.11);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const leftPageMesh = new THREE.Mesh(createCurvedPageGeo("left"), new THREE.MeshStandardMaterial({ color: "#f7f1e3", roughness: 0.88 }));
  leftPageMesh.position.set(-PAGE_W / 2 - 0.03, COVER_THICK + PAGE_THICK + 0.008, 0);
  leftPageMesh.receiveShadow = true;
  bookGroup.add(leftPageMesh);

  const rightPageMesh = new THREE.Mesh(createCurvedPageGeo("right"), new THREE.MeshStandardMaterial({ color: "#f7f1e3", roughness: 0.88 }));
  rightPageMesh.position.set(PAGE_W / 2 + 0.03, COVER_THICK + PAGE_THICK + 0.008, 0);
  rightPageMesh.receiveShadow = true;
  bookGroup.add(rightPageMesh);
  const pageMeshes = [leftPageMesh, rightPageMesh];
  const popupPageMaterials = pageMeshes.map((page) => page.material);
  const printedPageMaterials = pageMeshes.map(() => new THREE.MeshBasicMaterial({ toneMapped: false }));

  const coverHinge = new THREE.Group();
  coverHinge.position.set(0.03, COVER_THICK + PAGE_THICK + 0.04, 0);
  bookGroup.add(coverHinge);

  const frontCoverMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const frontCover = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W + 0.24, COVER_THICK, PAGE_D + 0.28), [
    goldTrimMat, leatherMat, frontCoverMat, leatherMat, leatherMat, leatherMat
  ]);
  frontCover.position.set((PAGE_W + 0.24) / 2, COVER_THICK / 2, 0);
  frontCover.castShadow = true;
  frontCover.receiveShadow = true;
  coverHinge.add(frontCover);

  const leftBlockPivot = new THREE.Group();
  bookGroup.add(leftBlockPivot);
  const blockLeft = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, PAGE_THICK, PAGE_D), [
    pageBlockMat, pageBlockMat,
    new THREE.MeshStandardMaterial({ color: "#f3ecdc", roughness: 0.9 }),
    pageBlockMat, pageBlockMat, pageBlockMat
  ]);
  blockLeft.position.set(-PAGE_W / 2 - 0.03, COVER_THICK + PAGE_THICK / 2, 0);
  blockLeft.castShadow = true;
  blockLeft.receiveShadow = true;
  leftBlockPivot.add(blockLeft);

  const backCoverLeft = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W + 0.24, COVER_THICK, PAGE_D + 0.28), leatherMat);
  backCoverLeft.position.set(-(PAGE_W + 0.24) / 2 - 0.04, COVER_THICK / 2, 0);
  backCoverLeft.castShadow = true;
  backCoverLeft.receiveShadow = true;
  leftBlockPivot.add(backCoverLeft);

  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.68), new THREE.MeshStandardMaterial({ color: "#c94c38", roughness: 0.68 }));
  ribbon.position.set(0, 0.05, PAGE_D / 2 + 0.25);
  ribbon.rotation.x = 0.05;
  bookGroup.add(ribbon);

  const turnGeometry = new THREE.PlaneGeometry(PAGE_W, PAGE_D, 32, 8);
  turnGeometry.rotateX(-Math.PI / 2);
  const turnRows = turnGeometry.attributes.position;
  const turnVertices = Array.from({ length: turnRows.count }, (_, index) => ({
    u: turnRows.getX(index) / PAGE_W + 0.5,
    z: turnRows.getZ(index)
  }));
  const turnFront = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.FrontSide });
  const turnBack = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.BackSide });
  const turnLeaf = new THREE.Group();
  for (const material of [turnFront, turnBack]) {
    const face = new THREE.Mesh(turnGeometry, material);
    face.frustumCulled = false;
    face.castShadow = material === turnFront;
    turnLeaf.add(face);
  }
  turnLeaf.visible = false;
  bookGroup.add(turnLeaf);
  const paperPrev = document.getElementById("paper-prev");
  const paperNext = document.getElementById("paper-next");
  const paperText = document.getElementById("paper-text-btn");
  const paperQuiz = document.getElementById("paper-quiz-btn");
  const paperImmersiveBtn = document.getElementById("paper-immersive-btn");
  const lightButtons = document.querySelectorAll(".reading-lamp");
  const paperAnnouncement = document.getElementById("paper-announcement");
  const cornerPosition = new THREE.Vector3();
  let pageTurn = null;
  let sceneMotion = null;

  function applyTableAtmosphere() {
    const view = document.body.dataset.view;
    if (view !== "cover" && state.mode !== "paper") return;
    const cozy = Boolean(state.cozyDarkRoom);
    if (cozy) {
      scene.background.set("#110e16");
      scene.fog.color.set("#110e16");
      scene.fog.density = 0.036;
      hemiLight.color.set("#4e3e5c");
      hemiLight.groundColor.set("#1b1310");
      hemiLight.intensity = 0.42;
      keyLight.color.set("#ffdca8");
      keyLight.intensity = 0.56;
      coverLight.color.set("#ffd28a");
      coverLight.intensity = 2.6;
      lampPoint.color.set("#ffbe6b");
      lampPoint.intensity = 1.15;
      lampPoint.position.set(state.isOpen ? 0 : 1.67, 3.6, 0.6);
      oak.color.set("#6a4a37");
      lampPoolMesh.visible = true;
      frontCoverMat.color.set("#fff7ea");
      printedPageMaterials.forEach((material) => material.color.set("#faf1e2"));
      if (state.isOpen && state.mode === "paper") roomGroup.visible = false;
    } else {
      scene.background.set("#efe8dc");
      scene.fog.color.set("#efe8dc");
      scene.fog.density = 0.012;
      hemiLight.color.set("#fff9ee");
      hemiLight.groundColor.set("#a88966");
      hemiLight.intensity = 0.95;
      keyLight.color.set("#fff4df");
      keyLight.intensity = 1.2;
      coverLight.intensity = 0.45;
      lampPoint.intensity = 0.25;
      oak.color.set("#c79569");
      lampPoolMesh.visible = false;
      frontCoverMat.color.set("#ffffff");
      printedPageMaterials.forEach((material) => material.color.set("#ffffff"));
      if (state.isOpen && state.mode === "paper") roomGroup.visible = true;
    }
    coverNeedsRender = true;
  }

  function setSiteDarkMode(isDark) {
    state.darkTheme = Boolean(isDark);
    state.cozyDarkRoom = state.darkTheme;
    state.room = state.darkTheme ? "theatre" : "atrium";
    document.body.classList.toggle("theme-dark", state.darkTheme);
    document.body.classList.toggle("cozy-lamp-room", state.darkTheme);
    lightButtons.forEach((button) => button.setAttribute("aria-pressed", String(state.darkTheme)));
    if (els.themeBtn) {
      els.themeBtn.setAttribute("aria-pressed", String(state.darkTheme));
      els.themeBtn.textContent = state.darkTheme ? "โหมดสว่าง" : "โหมดมืด";
    }
    const view = document.body.dataset.view;
    if (view === "cover" || state.mode === "paper") {
      applyTableAtmosphere();
    } else if (state.mode === "popup" && currentSpread) {
      applyWorldAtmosphere(currentSpread.stage.sceneKey, false);
    }
    coverNeedsRender = true;
  }

  function setReadingLight(on) {
    setSiteDarkMode(on);
  }

  function setPaperImmersive() {
    document.body.classList.remove("paper-immersive");
  }

  /* ================= 3D Pop-up Paper Theatre ================= */
  const STAGE_Y = COVER_THICK + PAGE_THICK + 0.008;
  const theatreGroup = new THREE.Group();
  theatreGroup.position.set(0, STAGE_Y, 0);
  bookGroup.add(theatreGroup);

  // Spine-hinged turning leaf carrying physically attached pop-up subtrees
  const popupTurnPivot = new THREE.Group();
  popupTurnPivot.position.set(0, STAGE_Y + 0.012, 0);
  popupTurnPivot.visible = false;
  bookGroup.add(popupTurnPivot);

  const leafFrontGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_D, 16, 1);
  leafFrontGeo.rotateX(-Math.PI / 2);
  leafFrontGeo.translate(PAGE_W / 2 + 0.03, 0, 0);
  {
    const pos = leafFrontGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = Math.max(0, Math.min(1, (pos.getX(i) - 0.03) / PAGE_W));
      pos.setY(i, Math.sin(t * Math.PI * 0.92) * 0.055);
    }
    leafFrontGeo.computeVertexNormals();
  }
  const leafBackGeo = leafFrontGeo.clone();
  {
    // Pre-flip UVs on back face so floor textures render un-mirrored without mutating shared textures
    const uv = leafBackGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, 1 - uv.getX(i));
    }
    uv.needsUpdate = true;
  }
  const popupTurnFrontMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.88, side: THREE.FrontSide });
  const popupTurnBackMat = new THREE.MeshStandardMaterial({ color: "#f6efe0", roughness: 0.9, side: THREE.BackSide });
  const popupTurnFrontMesh = new THREE.Mesh(leafFrontGeo, popupTurnFrontMat);
  popupTurnFrontMesh.position.y = 0.004;
  popupTurnFrontMesh.castShadow = true;
  popupTurnFrontMesh.receiveShadow = true;
  const popupTurnBackMesh = new THREE.Mesh(leafBackGeo, popupTurnBackMat);
  popupTurnBackMesh.position.y = -0.004;
  popupTurnBackMesh.castShadow = true;
  popupTurnBackMesh.receiveShadow = true;
  popupTurnPivot.add(popupTurnFrontMesh, popupTurnBackMesh);

  const popupTurnFrontMount = new THREE.Group();
  popupTurnFrontMount.position.set(0, 0.006, 0);
  const popupTurnBackMount = new THREE.Group();
  popupTurnBackMount.position.set(0, -0.006, 0);
  popupTurnBackMount.rotation.z = Math.PI;
  popupTurnPivot.add(popupTurnFrontMount, popupTurnBackMount);

  let currentSpread = null;
  let interactiveCutouts = [];
  let hoveredCutout = null;
  let animatedItems = [];
  let backdropMaterial = null;

  const ILLUSTRATED_POPUP_PIECES = new Map([
    ["p-2", [
      { kind: "p2-chedi", width: 2.24, height: 2.95, x: 0.08, z: -0.88, rotY: -0.08, label: "เจดีย์พระบรมธาตุ" },
      { kind: "p2-viharn", width: 2.42, height: 2.18, x: -1.56, z: -0.18, rotY: 0.12, label: "วิหารหลังคาสีส้ม" },
      { kind: "p2-town", width: 2.32, height: 1.55, x: 1.35, z: 0.72, rotY: -0.1, label: "บ้านเรือนเมืองนคร" }
    ]],
    ["p-3", [
      { kind: "p3-stall", width: 2.30, height: 2.36, x: -1.65, z: -0.65, rotY: 0.13, label: "ร้านค้าในตลาดเก่า" },
      { kind: "p3-porter", width: 2.30, height: 2.40, x: 1.56, z: -0.42, rotY: -0.12, label: "คนหาบตะกร้า" },
      { kind: "p3-women", width: 2.35, height: 2.15, x: -0.05, z: 0.58, label: "ผู้คนในตลาดเมืองนคร" }
    ]],
    ["p-3b", [
      { kind: "p3b-gate", width: 2.50, height: 2.30, x: -1.55, z: -0.80, rotY: 0.1, label: "ประตูเมืองเก่า" },
      { kind: "p3b-elephant", width: 2.45, height: 2.42, x: 0.62, z: -0.20, rotY: -0.1, label: "ช้างและคนขี่" },
      { kind: "p3b-boat", width: 2.30, height: 1.34, x: 1.28, z: 0.86, rotY: -0.14, label: "เรือไม้ของเมืองท่า" }
    ]],
    ["p-4", [
      { kind: "p4-temple", width: 2.75, height: 2.52, x: -1.56, z: -0.80, rotY: 0.12, label: "วิหารริมแม่น้ำ" },
      { kind: "p4-gable", width: 2.18, height: 2.34, x: 1.28, z: -0.10, rotY: -0.12, label: "หน้าบันไม้แกะสลัก" },
      { kind: "p4-boat", width: 2.58, height: 1.45, x: 0.00, z: 0.75, rotY: -0.1, label: "เรือไม้ในแม่น้ำ" }
    ]],
    ["p-4b", [
      { kind: "p4b-chedi", width: 2.28, height: 2.96, x: 0.58, z: -0.84, rotY: -0.06, label: "องค์พระบรมธาตุ" },
      { kind: "p4b-tree", width: 2.25, height: 2.35, x: -1.64, z: -0.30, rotY: 0.14, label: "ต้นไม้ในลานวัด" },
      { kind: "p4b-viharn", width: 2.24, height: 1.82, x: 1.30, z: 0.66, rotY: -0.12, label: "วิหารข้างพระบรมธาตุ" }
    ]],
    // The source image numbers follow the reader's displayed page numbers.
    ["p-5", [
      { kind: "s7-market", width: 2.03, height: 1.44, x: 1.78, z: -0.13, rotY: -0.11, label: "ซุ้มและสวนหน้ากำแพง" },
      { kind: "s7-visitors", width: 1.37, height: 1.77, x: -1.80, z: 0.16, rotY: 0.11, label: "ผู้มาเที่ยวกำแพงเมือง" },
      { kind: "s7-title", width: 4.13, height: 1.73, x: 0, z: 0.88, label: "กำแพงเมืองนครศรีธรรมราช" }
    ]],
    ["p-6", [
      { kind: "s8-chedi", width: 2.34, height: 3.02, x: 0.77, z: -0.91, rotY: -0.06, label: "เจดีย์พระบรมธาตุ" },
      { kind: "s8-viharn", width: 2.75, height: 2.14, x: -1.60, z: -0.23, rotY: 0.12, label: "วิหารหลังคาสีส้ม" }
    ]],
    ["p-7", [
      { kind: "s9-pour", width: 1.67, height: 2.50, x: 1.23, z: -0.53, rotY: -0.13, label: "คนเทส่วนผสมข้าวยาคู" },
      { kind: "s9-rice", width: 2.40, height: 2.40, x: -1.04, z: -0.05, rotY: 0.11, label: "คนกวนข้าวยาคู" },
      { kind: "s9-dessert", width: 1.80, height: 1.41, x: 1.45, z: 0.87, rotY: -0.12, label: "ถาดขนมและใบตอง" }
    ]],
    ["p-7b", [
      { kind: "s10-chedi", width: 2.16, height: 3.04, x: -1.33, z: -0.84, rotY: 0.08, label: "เจดีย์ห่มผ้าเหลือง" },
      { kind: "s10-parasol", width: 1.35, height: 2.45, x: 1.78, z: -0.11, rotY: -0.10, label: "ผู้ถือร่มในขบวน" },
      { kind: "s10-parade", width: 3.1, height: 2.55, x: 0.17, z: 0.69, rotY: -0.12, label: "ขบวนแห่ผ้าขึ้นธาตุ" }
    ]],
    ["p-8", [
      { kind: "s11-monks", width: 2.26, height: 1.68, x: -1.57, z: -0.53, rotY: 0.12, label: "พระสงฆ์และบาตร" },
      { kind: "s11-cook", width: 2.16, height: 2.27, x: 1.60, z: -0.18, rotY: -0.12, label: "คนทำขนมหน้าเตาถ่าน" },
      { kind: "s11-fire", width: 2.55, height: 2.40, x: 0.00, z: 0.72, label: "กองไฟในประเพณีให้ทานไฟ" }
    ]],
    ["p-9", [
      { kind: "s12-buddha", width: 2.15, height: 2.47, x: 0.08, z: -0.52, label: "พระพุทธรูปบนฐานบัว" },
      { kind: "s12-guardian", width: 1.70, height: 2.63, x: -1.56, z: 0.15, rotY: 0.11, label: "ยักษ์เฝ้าทางเข้า" },
      { kind: "s12-lion", width: 1.77, height: 2.05, x: 1.49, z: 0.69, rotY: -0.14, label: "สิงห์ประดับบันได" }
    ]],
    ["p-10", [
      { kind: "s13-coins", width: 2.08, height: 1.77, x: -1.67, z: -0.31, rotY: 0.13, label: "เหรียญเงินลายนูน" },
      { kind: "s13-dish", width: 1.85, height: 1.52, x: 1.63, z: 0.12, rotY: -0.12, label: "จานทองเหลืองใส่เหรียญ" },
      { kind: "s13-basket", width: 2.70, height: 2.25, x: 0, z: 0.67, label: "ตะกร้าสานใส่หัวนะโม" }
    ]],
    ["p-11", [
      { kind: "s14-left", width: 1.83, height: 2.94, x: -0.95, z: -0.52, rotY: 0.06, label: "เทวรูปสีทององค์ซ้าย" },
      { kind: "s14-right", width: 1.83, height: 2.91, x: 0.84, z: -0.03, rotY: -0.07, label: "เทวรูปสีทององค์ขวา" },
      { kind: "s14-floral", width: 1.08, height: 1.00, x: 1.90, z: 0.72, rotY: -0.12, label: "ลายดอกไม้ทอง" }
    ]],
    ["p-11b", [
      { kind: "s15-basket", width: 2.35, height: 2.65, x: -1.38, z: -0.48, rotY: 0.10, label: "กระเป๋าย่านลิเภา" },
      { kind: "s15-niello", width: 2.48, height: 2.23, x: 1.38, z: 0.02, rotY: -0.11, label: "ถาดเครื่องถมลายทอง" },
      { kind: "s15-dish", width: 1.81, height: 1.22, x: 0.22, z: 0.90, label: "ถาดหัวนะโม" }
    ]],
    ["p-12", [
      { kind: "s16-loom", width: 2.76, height: 2.61, x: -1.34, z: -0.55, rotY: 0.10, label: "ช่างทอผ้ากับกี่ไม้" },
      { kind: "s16-model", width: 1.60, height: 2.66, x: 1.48, z: 0.08, rotY: -0.10, label: "ชุดผ้ายกสีเข้มลายทอง" },
      { kind: "s16-brocade", width: 2.62, height: 1.43, x: 0.06, z: 0.92, label: "ตัวอย่างผ้ายกสีครีมลายทอง" }
    ]],
    ["p-13", [
      { kind: "s17-niello", width: 3.12, height: 2.38, x: 0.10, z: -0.48, label: "ถาดเครื่องถมลายทอง" },
      { kind: "s17-jars", width: 1.78, height: 1.58, x: -1.60, z: 0.44, rotY: 0.13, label: "ตลับทองทรงฟักทอง" },
      { kind: "s17-cup", width: 1.62, height: 1.54, x: 1.68, z: 0.77, rotY: -0.10, label: "ถ้วยถมลายทอง" }
    ]],
    ["p-14", [
      { kind: "s18-people", width: 5.35, height: 3.72, x: 0, z: 0.15, label: "บุคคลทั้งสามในภาพ" }
    ]],
    ["p-15", [
      { kind: "s19-soup", width: 2.06, height: 1.60, x: -1.58, z: -0.32, rotY: 0.13, label: "ถ้วยแกงปลาและข้าวสวย" },
      { kind: "s19-sweets", width: 1.93, height: 1.52, x: 1.54, z: 0.08, rotY: -0.12, label: "ขนมบนจานลายคราม" },
      { kind: "s19-tray", width: 2.78, height: 2.08, x: 0.05, z: 0.75, label: "สำรับอาหารเมืองนคร" }
    ]],
    ["p-16", [
      { kind: "s20-fish", width: 2.02, height: 1.60, x: -1.52, z: -0.32, rotY: 0.12, label: "จานปลาสด" },
      { kind: "s20-herbs", width: 1.93, height: 1.55, x: 1.63, z: 0.13, rotY: -0.13, label: "ตะไคร้ พริก และสมุนไพร" },
      { kind: "s20-soup", width: 2.83, height: 1.98, x: 0.03, z: 0.76, label: "ถ้วยแกงปลาพร้อมเครื่องแกง" }
    ]],
    ["p-17", [
      { kind: "s21-cook", width: 2.38, height: 2.42, x: -1.48, z: -0.52, rotY: 0.11, label: "คนทำขนมพื้นบ้าน" },
      { kind: "s21-offering", width: 2.22, height: 2.42, x: 1.18, z: -0.12, rotY: -0.12, label: "เครื่องจัดสำรับจากใบตอง" },
      { kind: "s21-sweets", width: 2.48, height: 1.35, x: 0.19, z: 0.84, label: "ขนมวงและขนมสีชมพู" }
    ]],
    ["p-18", [
      { kind: "s22-woman", width: 1.96, height: 2.61, x: 1.28, z: -0.59, rotY: -0.12, label: "คนเตรียมมังคุด" },
      { kind: "s22-basket", width: 2.18, height: 1.84, x: -1.47, z: -0.09, rotY: 0.12, label: "ตะกร้ามังคุด" },
      { kind: "s22-peeled", width: 2.32, height: 1.72, x: 0.40, z: 0.84, label: "มังคุดปอกเปลือกบนถาดใบตอง" }
    ]],
    ["p-19", [
      { kind: "s23-women", width: 2.62, height: 2.63, x: -1.36, z: -0.50, rotY: 0.10, label: "คนทำขนมที่โต๊ะไม้" },
      { kind: "s23-wok", width: 2.28, height: 2.00, x: 1.31, z: 0.04, rotY: -0.10, label: "กระทะทอดขนมวง" },
      { kind: "s23-snacks", width: 2.25, height: 1.44, x: 0.16, z: 0.91, label: "ของทอดบนตะแกรง" }
    ]],
    ["p-20", [
      { kind: "s24-vendor", width: 1.94, height: 2.72, x: -1.40, z: -0.55, rotY: 0.11, label: "แม่ค้าในร้านของกิน" },
      { kind: "s24-basin", width: 2.53, height: 1.71, x: 1.29, z: 0.02, rotY: -0.10, label: "กะละมังเม็ดคั่ว" },
      { kind: "s24-peeled", width: 2.25, height: 1.40, x: 0.23, z: 0.85, label: "เม็ดคั่วและเม็ดแกะเปลือก" }
    ]]
  ]);

  function buildPaperCutout({ kind, width, height, x, z, rotY = 0, label = "", note = "", depth = 0.06, floatAmp = 0, fitTexture = false }) {
    const tex = window.BOOK_ARTWORK.getCutoutTexture(kind);
    if (fitTexture) {
      const scale = Math.min(width / tex.image.width, height / tex.image.height);
      width = tex.image.width * scale;
      height = tex.image.height * scale;
    }
    const group = new THREE.Group();
    const baseSurfaceY = getPageArchY(x);
    group.position.set(x, baseSurfaceY, z);
    group.rotation.y = rotY;

    const panelGeo = new THREE.PlaneGeometry(width, height);
    panelGeo.translate(0, height / 2, 0);

    const front = new THREE.Mesh(panelGeo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.25, roughness: 0.78, side: THREE.FrontSide }));
    front.position.z = depth / 2;
    front.castShadow = true;
    front.receiveShadow = true;
    group.add(front);

    const mid = new THREE.Mesh(panelGeo, new THREE.MeshStandardMaterial({ color: "#f6ecd6", map: tex, transparent: true, alphaTest: 0.25, roughness: 0.95, side: THREE.DoubleSide }));
    group.add(mid);

    const back = new THREE.Mesh(panelGeo, new THREE.MeshStandardMaterial({ color: "#ede2c8", map: tex, transparent: true, alphaTest: 0.25, roughness: 0.92, side: THREE.BackSide }));
    back.position.z = -depth / 2;
    back.castShadow = true;
    group.add(back);

    const tab = new THREE.Mesh(new THREE.BoxGeometry(Math.min(width * 0.6, 1.05), 0.025, 0.34), new THREE.MeshStandardMaterial({ color: "#efe6d4", roughness: 0.9 }));
    tab.position.set(0, 0.012, -0.14);
    group.add(tab);

    if (label) {
      front.userData = { title: label, note, targetGroup: group, focusY: height * 0.52 };
      mid.userData = front.userData;
      back.userData = front.userData;
      interactiveCutouts.push(front, mid, back);
    }
    if (floatAmp > 0) {
      animatedItems.push({ group, baseY: baseSurfaceY, amp: floatAmp, phase: Math.random() * Math.PI * 2 });
    }
    return group;
  }

  function disposeSpread(spread) {
    if (!spread || spread.disposed) return;
    spread.disposed = true;
    const geometries = new Set();
    const materials = new Set();
    for (const root of [spread.leftRoot, spread.rightRoot, spread.centerRoot]) {
      root.parent?.remove(root);
      root.traverse((object) => {
        if (!object.isMesh) return;
        geometries.add(object.geometry);
        for (const material of [object.material].flat()) materials.add(material);
      });
    }
    spread.backdropTex?.dispose?.();
    spread.leftFloorTex?.dispose?.();
    spread.rightFloorTex?.dispose?.();
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
  }

  function setBookFloorMaps(leftTex, rightTex) {
    usePageMaterials(popupPageMaterials);
    leftPageMesh.material.map = leftTex || null;
    rightPageMesh.material.map = rightTex || null;
    leftPageMesh.material.color.set("#f7f1e3");
    rightPageMesh.material.color.set("#f7f1e3");
    leftPageMesh.material.needsUpdate = true;
    rightPageMesh.material.needsUpdate = true;
  }

  function clearTheatre() {
    if (currentSpread) {
      if (leftPageMesh.material.map === currentSpread.leftFloorTex) leftPageMesh.material.map = null;
      if (rightPageMesh.material.map === currentSpread.rightFloorTex) rightPageMesh.material.map = null;
      disposeSpread(currentSpread);
      currentSpread = null;
    }
    backdropMaterial = null;
    theatreGroup.clear();
    popupTurnFrontMount.clear();
    popupTurnBackMount.clear();
    popupTurnFrontMat.map = null;
    popupTurnBackMat.map = null;
    popupTurnPivot.visible = false;
    interactiveCutouts = [];
    animatedItems = [];
    hoveredCutout = null;
    els.hoverLabel.hidden = true;
  }

  function usePageMaterials(materials) {
    pageMeshes.forEach((page, index) => {
      if (page.material === materials[index]) return;
      if (materials !== popupPageMaterials) page.material.map?.dispose();
      page.material.map = null;
      page.material = materials[index];
    });
  }

  function installPrintedSpread(textures, dispose = true) {
    usePageMaterials(printedPageMaterials);
    for (const [index, page] of pageMeshes.entries()) {
      if (dispose && page.material.map !== textures[index]) page.material.map?.dispose();
      page.material.map = textures[index];
      page.material.needsUpdate = true;
    }
  }

  function preloadNearbyStages(centerIndex) {
    const preload = window.BOOK_ARTWORK?.preloadStageImages;
    if (typeof preload !== "function" || !Array.isArray(state.data?.stages)) return;
    const offsets = [0, 1, -1, 2];
    const seen = new Set();
    offsets.forEach((offset) => {
      const idx = centerIndex + offset;
      if (idx >= 0 && idx < state.data.stages.length && !seen.has(idx)) {
        seen.add(idx);
        preload(state.data.stages[idx]);
      }
    });
  }

  function printStage(index) {
    const expectedIndex = index;
    const expectedId = state.data.stages[index]?.id;
    return window.BOOK_ARTWORK.createPrintedSpread(
      state.data.stages[index],
      state.data.stages.length,
      () => {
        if (pageTurn && pageTurn.index === expectedIndex && state.data.stages[expectedIndex]?.id === expectedId) {
          pageTurn.needsRefresh = true;
          return;
        }
        if (state.currentIndex === expectedIndex && state.data.stages[state.currentIndex]?.id === expectedId) {
          refreshPrintedSpread();
        }
      }
    );
  }

  function refreshPrintedSpread() {
    if (state.mode === "paper" && !pageTurn) installPrintedSpread(printStage(state.currentIndex));
  }

  function finishTurn(index) {
    state.currentIndex = index;
    rememberStage(index);
    preloadNearbyStages(index);
    setLessonSection("read");
    renderStorySheet();
    renderPageSelectAndProgress();
    paperAnnouncement.textContent = `ด่าน ${index + 1} ${state.data.stages[index].title}`;
    const button = paperText;
    button.focus({ preventScroll: true });
  }

  function beginTurn(index) {
    stopSpeakThai();
    setStoryOpen(false);
    const next = printStage(index);
    if (map.motion.matches) {
      installPrintedSpread(next);
      finishTurn(index);
      return;
    }
    const forward = index > state.currentIndex;
    const previous = [leftPageMesh.material.map, rightPageMesh.material.map];
    const backing = next[forward ? 0 : 1].clone();
    backing.repeat.x = -1;
    backing.offset.x = 1;
    backing.needsUpdate = true;
    turnFront.map = previous[forward ? 1 : 0];
    turnBack.map = backing;
    turnFront.needsUpdate = true;
    turnBack.needsUpdate = true;
    installPrintedSpread(forward ? [previous[0], next[1]] : [next[0], previous[1]], false);
    pageTurn = { index, previous, next, backing, forward, start: performance.now() };
    state.travelling = true;
    els.container.setAttribute("aria-busy", "true");
    paperPrev.classList.add("is-turn-hidden");
    paperNext.classList.add("is-turn-hidden");
    playTone("flip");
    mascot?.onPaperTurnStart(forward, 960);
  }

  function animatePageTurn(now) {
    if (!pageTurn) return;
    const elapsed = map.motion.matches ? 1 : Math.min(1, (now - pageTurn.start) / 960);
    if (elapsed === 1) {
      installPrintedSpread(pageTurn.next, false);
      pageTurn.previous.forEach((texture) => texture.dispose());
      pageTurn.backing.dispose();
      turnFront.map = turnBack.map = null;
      turnLeaf.visible = false;
      const index = pageTurn.index;
      const needsRefresh = Boolean(pageTurn.needsRefresh);
      pageTurn = null;
      state.travelling = false;
      els.container.removeAttribute("aria-busy");
      finishTurn(index);
      if (needsRefresh && state.mode === "paper") {
        refreshPrintedSpread();
      }
      return;
    }

    const eased = elapsed * elapsed * (3 - 2 * elapsed);
    const turn = Math.PI * eased;
    const curl = Math.sin(turn);
    turnFront.color.copy(printedPageMaterials[0].color).multiplyScalar(1 - curl * 0.09);
    turnBack.color.copy(turnFront.color);
    const direction = pageTurn.forward ? 1 : -1;
    turnVertices.forEach(({ u, z }, index) => {
      const distance = direction === 1 ? u : 1 - u;
      const angle = turn + curl * distance * 0.52;
      turnRows.setXYZ(
        index, direction * Math.cos(angle) * distance * PAGE_W,
        COVER_THICK + PAGE_THICK + 0.105 + Math.sin(angle) * distance * PAGE_W * 0.62
          + curl * distance * z / PAGE_D * 0.16,
        z
      );
    });
    turnRows.needsUpdate = true;
    turnGeometry.computeVertexNormals();
    turnLeaf.visible = true;
  }

  function placePaperCorners() {
    const available = state.mode === "paper" && state.isOpen && state.openProgress > 0.86 && !state.storyOpen && !pageTurn && !state.travelling;
    const last = state.data.stages.length - 1;
    const score = state.stars[state.data.stages[state.currentIndex].id];
    for (const [side, button] of [[-1, paperPrev], [1, paperNext]]) {
      const shouldHide = !available || (side < 0 ? state.currentIndex === 0 : state.currentIndex === last && score);
      if (shouldHide) {
        button.classList.add("is-turn-hidden");
        if (!pageTurn) button.hidden = true;
        continue;
      }
      cornerPosition.set(side * (PAGE_W - 0.22), COVER_THICK + PAGE_THICK + 0.09, PAGE_D / 2 - 0.18).project(camera);
      const x = (cornerPosition.x + 1) * window.innerWidth / 2;
      const y = (1 - cornerPosition.y) * window.innerHeight / 2;
      const outOfBounds = x < 21 || x > window.innerWidth - 21 || y < 48 || y > window.innerHeight - 84;
      button.hidden = outOfBounds;
      button.classList.toggle("is-turn-hidden", outOfBounds);
      button.style.left = `${x}px`;
      button.style.top = `${y}px`;
    }
  }

  function applySpreadFold(spread, openAmount, sideFilter = null) {
    if (!spread) return;
    for (const item of spread.foldables) {
      if (sideFilter && item.side !== sideFilter) continue;
      const order = item.foldOrder ?? 0;
      const local = THREE.MathUtils.clamp((openAmount - order * 0.08) / Math.max(0.01, 1 - order * 0.08), 0, 1);
      const eased = 1 - Math.pow(1 - local, 3);
      item.obj.rotation.x = -(1 - eased) * (Math.PI / 2 - 0.01);
      item.obj.scale.y = Math.max(0.015, eased);
    }
  }

  function createHalfBackdropGeo(isRight) {
    const geo = new THREE.PlaneGeometry(2.8, 2.62);
    geo.translate(0, 1.31, 0);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, isRight ? 0.5 + uv.getX(i) * 0.5 : uv.getX(i) * 0.5);
    }
    uv.needsUpdate = true;
    return geo;
  }

  function buildPopupSpread(page) {
    const stage = { ...page, ...page.content, ...page.popupSceneConfig, chapter: page.category };
    const leftRoot = new THREE.Group();
    const rightRoot = new THREE.Group();
    const centerRoot = new THREE.Group();
    const foldables = [];
    const localAnimated = [];
    const localInteractive = [];

    const leftFloorTex = window.BOOK_ARTWORK.createSpreadFloorTexture("left", stage);
    const rightFloorTex = window.BOOK_ARTWORK.createSpreadFloorTexture("right", stage);
    const backdropTex = window.BOOK_ARTWORK.createBackdropTexture(stage.sceneKey, stage, { popup: true });
    const paperMat = new THREE.MeshStandardMaterial({ color: "#f6efe0", roughness: 0.9 });
    const trimMat = new THREE.MeshStandardMaterial({ color: "#cfa468", roughness: 0.68, metalness: 0.04 });
    const bgMat = new THREE.MeshStandardMaterial({ map: backdropTex, roughness: 0.82, side: THREE.FrontSide });

    const spread = {
      stage,
      leftRoot,
      rightRoot,
      centerRoot,
      foldables,
      animatedItems: localAnimated,
      interactiveCutouts: localInteractive,
      leftFloorTex,
      rightFloorTex,
      backdropTex,
      backdropMat: bgMat,
      disposed: false
    };

    if (stage.imageUrl && stage.imageUrl.trim()) {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      loader.load(stage.imageUrl.trim(), (loaded) => {
        if (spread.disposed) {
          loaded.dispose();
          return;
        }
        loaded.encoding = THREE.sRGBEncoding;
        spread.backdropTex?.dispose?.();
        spread.backdropTex = loaded;
        bgMat.map = loaded;
        bgMat.needsUpdate = true;
      });
    }

    // Center-creased split backdrop: left half glued to left page, right half glued to right page
    [false, true].forEach((isRight) => {
      const side = isRight ? "right" : "left";
      const root = isRight ? rightRoot : leftRoot;
      const pivot = new THREE.Group();
      pivot.position.set(isRight ? 1.4 : -1.4, 0.015, -1.52);

      const front = new THREE.Mesh(createHalfBackdropGeo(isRight), bgMat);
      front.position.z = 0.025;
      front.castShadow = true;
      front.receiveShadow = true;
      pivot.add(front);

      const back = new THREE.Mesh(createHalfBackdropGeo(isRight), paperMat);
      back.rotation.y = Math.PI;
      back.position.z = -0.025;
      back.receiveShadow = true;
      pivot.add(back);

      // Slim handcrafted paper edge trim + outer vertical rail
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.08, 0.075), trimMat);
      topTrim.position.set(0, 2.64, 0);
      pivot.add(topTrim);
      const outerRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.68, 0.075), trimMat);
      outerRail.position.set(isRight ? 1.42 : -1.42, 1.33, 0);
      pivot.add(outerRail);

      // Paper fold-tab strip gluing each half-backdrop flush onto its page
      const tab = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.022, 0.28), paperMat);
      tab.position.set(0, 0.011, 0.14);
      tab.receiveShadow = true;
      pivot.add(tab);

      root.add(pivot);
      foldables.push({ obj: pivot, side, foldOrder: 0 });
    });

    // Thematic soft floating paper clouds ONLY on outdoor/sky stages without illustrated painted clouds
    const key = stage.sceneKey || "chedi";
    if (SKY_SCENES.has(key) && !window.BOOK_ARTWORK.hasIllustratedBackdrop?.(key, stage)) {
      const cloudMat = new THREE.MeshStandardMaterial({ color: "#faf6ee", roughness: 0.92 });
      [
        { side: "left", x: -1.85, y: 2.38, z: -1.32, sc: 0.92, phase: 0.0 },
        { side: "right", x: 1.85, y: 2.48, z: -1.28, sc: 0.82, phase: 2.1 }
      ].forEach((c) => {
        const cloudPivot = new THREE.Group();
        cloudPivot.position.set(c.x, 0.015, c.z);
        const cloudBody = new THREE.Group();
        cloudBody.position.set(0, c.y, 0);
        [[-0.24, 0, 0.18], [0, 0.08, 0.24], [0.24, 0, 0.17]].forEach(([px, py, r]) => {
          const puff = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.045, 16), cloudMat);
          puff.rotation.x = Math.PI / 2;
          puff.position.set(px * c.sc, py * c.sc, 0);
          cloudBody.add(puff);
        });
        cloudPivot.add(cloudBody);
        (c.side === "left" ? leftRoot : rightRoot).add(cloudPivot);
        foldables.push({ obj: cloudPivot, side: c.side, foldOrder: 0.45 });
        localAnimated.push({ group: cloudBody, baseY: c.y, phase: c.phase, amp: 0.04 });
      });
    }

    const hs = stage.hotspots || [];
    const h0 = hs[0] || { label: stage.title, note: stage.subtitle };
    const h1 = hs[1] || { label: stage.chapter, note: stage.quote };

    const add = (cfg, order = 1) => {
      const prevAnimCount = animatedItems.length;
      const obj = buildPaperCutout(cfg);
      while (animatedItems.length > prevAnimCount) {
        localAnimated.push(animatedItems.pop());
      }
      if (cfg.label) {
        obj.traverse((child) => {
          if (child.isMesh && child.userData?.title) localInteractive.push(child);
        });
      }
      const side = cfg.x < -0.15 ? "left" : cfg.x > 0.15 ? "right" : "center";
      (side === "left" ? leftRoot : side === "right" ? rightRoot : centerRoot).add(obj);
      foldables.push({ obj, side, foldOrder: order });
    };

    // Temporarily clear shared interactiveCutouts mutations by tracking length
    const prevInteractiveLen = interactiveCutouts.length;
    const prevAnimLen = animatedItems.length;

    const chapterTitles = {
      "p-3": [3, "รากเหง้าเล่าขาน"],
      "p-4": [5, "ถิ่นสถานบ้านเมือง"],
      "p-6": [8, "วิถีศรีวัฒนธรรม"],
      "p-9": [12, "ศรัทธามหาเวท"],
      "p-11b": [15, "มรดกศิลป์ถิ่นนคร"],
      "p-15": [19, "สำรับรสเมืองคอน"],
      "p-4b": [6, "วัดพระมหาธาตุวรมหาวิหาร"],
      "p-7": [9, "ประเพณีกวนข้าวยาคู"],
      "p-7b": [10, "ประเพณีแห่ผ้าขึ้นธาตุ"],
      "p-8": [11, "ประเพณีให้ทานไฟ"],
      "p-10": [13, "หัวนะโม"],
      "p-11": [14, "จตุคามรามเทพ"],
      "p-12": [16, "พระยกเมืองนคร"],
      "p-13": [17, "เครื่องถมเมืองนคร"],
      "p-14": [18, "กระเป๋าย่านลิเภา"],
      "p-16": [20, "ต้มส้มโหนด"],
      "p-17": [21, "หมฺรับ"],
      "p-18": [22, "มังคุดคัด"],
      "p-19": [23, "ขนมปะดา"],
      "p-20": [24, "ลูกประ"]
    };
    const chapterTitle = chapterTitles[stage.id];
    const basePieces = ILLUSTRATED_POPUP_PIECES.get(stage.id);
    const illustratedPieces = chapterTitle && basePieces
      ? [...basePieces, { kind: `chapter-${chapterTitle[0]}`, width: 3.85, height: 1.52,
          x: 0, z: 1.15, label: chapterTitle[1] }]
      : basePieces;
    if (illustratedPieces) {
      illustratedPieces.forEach((piece, index) => {
        add({ ...piece, fitTexture: true, depth: 0.08 }, index + 1);
      });
    } else if (key === "title") {
      // Page 1 Hero Pop-Up matching user's reference composition (Viharn left, Chedi right-back, Nora troupe center-front, lotus accents)
      add({ kind: "viharn", width: 2.28, height: 2.28, x: -1.72, z: -0.72, rotY: 0.14, depth: 0.08 }, 1);
      add({ kind: "chedi", width: 2.38, height: 2.92, x: 0.92, z: -0.68, rotY: -0.08, depth: 0.09 }, 1);
      add({ kind: "nora_troupe", width: 2.86, height: 2.12, x: -0.04, z: 0.34, label: h0.label, note: h0.note, depth: 0.07 }, 2);
      add({ kind: "lotus", width: 0.94, height: 0.82, x: -2.02, z: 0.96, rotY: 0.12 }, 3);
      add({ kind: "lotus", width: 0.94, height: 0.82, x: 2.02, z: 0.96, rotY: -0.12 }, 3);
    } else if (key === "colophon") {
      add({ kind: "chedi", width: 2.0, height: 2.42, x: 0, z: -0.65, depth: 0.08 }, 1);
      add({ kind: "open_book", width: 2.15, height: 1.42, x: 0, z: 0.45, label: h0.label, note: h0.note }, 2);
      add({ kind: "lotus", width: 0.9, height: 0.82, x: -1.65, z: 0.86 }, 3);
      add({ kind: "lotus", width: 0.9, height: 0.82, x: 1.65, z: 0.86 }, 3);
    } else if (key === "toc") {
      add({ kind: "open_book", width: 2.55, height: 1.72, x: 0, z: -0.08, label: h0.label, note: h0.note }, 2);
      add({ kind: "lotus", width: 0.88, height: 0.8, x: -1.75, z: 0.72 }, 3);
      add({ kind: "lotus", width: 0.88, height: 0.8, x: 1.75, z: 0.72 }, 3);
    } else if (key === "history") {
      add({ kind: "sampan", width: 2.05, height: 1.72, x: -1.45, z: -0.62, rotY: 0.14, label: h1.label, note: h1.note, floatAmp: 0.03 }, 1);
      add({ kind: "arch", width: 1.9, height: 1.72, x: 1.55, z: -0.62, rotY: -0.14 }, 1);
      add({ kind: "drum", width: 2.15, height: 1.88, x: 0, z: 0.18, label: h0.label, note: h0.note }, 2);
    } else if (key === "history2") {
      add({ kind: "arch", width: 2.05, height: 1.85, x: -1.5, z: -0.62, rotY: 0.12 }, 1);
      add({ kind: "sampan", width: 2.45, height: 2.08, x: 0.45, z: 0.05, rotY: -0.1, label: h0.label, note: h0.note, floatAmp: 0.04 }, 2);
      add({ kind: "wave", width: 2.7, height: 0.78, x: 0.1, z: 0.94, floatAmp: 0.025 }, 3);
    } else if (key === "zodiac") {
      add({ kind: "zodiac_wheel", width: 2.42, height: 2.42, x: 0, z: -0.25, label: h0.label, note: h0.note }, 2);
      add({ kind: "lotus", width: 0.9, height: 0.8, x: -1.8, z: 0.82 }, 3);
      add({ kind: "lotus", width: 0.9, height: 0.8, x: 1.8, z: 0.82 }, 3);
    } else if (key === "chedi") {
      add({ kind: "chedi", width: 1.15, height: 1.4, x: -2.05, z: -0.78, rotY: 0.15 }, 1);
      add({ kind: "chedi", width: 1.15, height: 1.4, x: 2.05, z: -0.78, rotY: -0.15 }, 1);
      add({ kind: "chedi", width: 2.42, height: 2.9, x: 0, z: -0.22, label: h0.label, note: h0.note, depth: 0.09 }, 2);
      [-1.55, -0.55, 0.55, 1.55].forEach((ex, i) => {
        add({ kind: "elephant", width: 0.92, height: 0.92, x: ex, z: 0.9, rotY: ex < 0 ? 0.08 : -0.08, label: i === 2 ? h1.label : "", note: i === 2 ? h1.note : "" }, 3);
      });
    } else if (key === "gate") {
      add({ kind: "palm", width: 1.4, height: 2.28, x: -2.05, z: -0.9, rotY: 0.16 }, 1);
      add({ kind: "palm", width: 1.38, height: 2.2, x: 2.05, z: -0.82, rotY: -0.18 }, 1);
      add({ kind: "arch", width: 2.68, height: 2.42, x: 0, z: -0.24, label: h0.label, note: h0.note }, 2);
      add({ kind: "lotus", width: 1.0, height: 0.88, x: -1.45, z: 0.8, floatAmp: 0.025 }, 3);
      add({ kind: "lotus", width: 0.96, height: 0.84, x: 1.45, z: 0.82, floatAmp: 0.025 }, 3);
    } else if (key === "rice") {
      add({ kind: "rice_pan", width: 2.4, height: 1.96, x: 0, z: -0.08, label: h0.label, note: h0.note, floatAmp: 0.02 }, 2);
      add({ kind: "lotus", width: 0.95, height: 0.84, x: -1.7, z: 0.78 }, 3);
      add({ kind: "lotus", width: 0.95, height: 0.84, x: 1.7, z: 0.78 }, 3);
    } else if (key === "fire") {
      add({ kind: "campfire", width: 2.15, height: 2.0, x: 0, z: -0.02, label: h0.label, note: h0.note, floatAmp: 0.03 }, 2);
      add({ kind: "devotee", width: 0.78, height: 1.24, x: -1.55, z: 0.55 }, 3);
      add({ kind: "devotee", width: 0.78, height: 1.24, x: 1.55, z: 0.55 }, 3);
    } else if (key === "namo") {
      add({ kind: "namo", width: 2.15, height: 2.15, x: 0, z: -0.1, label: h0.label, note: h0.note, floatAmp: 0.035 }, 2);
      add({ kind: "lotus", width: 0.92, height: 0.82, x: -1.75, z: 0.8 }, 3);
      add({ kind: "lotus", width: 0.92, height: 0.82, x: 1.75, z: 0.8 }, 3);
    } else if (key === "pillar") {
      add({ kind: "pillar", width: 1.85, height: 2.75, x: 0, z: -0.22, label: h0.label, note: h0.note }, 2);
      add({ kind: "lotus", width: 0.92, height: 0.82, x: -1.65, z: 0.8 }, 3);
      add({ kind: "lotus", width: 0.92, height: 0.82, x: 1.65, z: 0.8 }, 3);
    } else if (key === "fabric") {
      add({ kind: "fabric", width: 1.85, height: 2.52, x: 0, z: -0.18, label: h0.label, note: h0.note }, 2);
      add({ kind: "lotus", width: 0.9, height: 0.8, x: -1.65, z: 0.82 }, 3);
      add({ kind: "lotus", width: 0.9, height: 0.8, x: 1.65, z: 0.82 }, 3);
    } else if (key === "niello") {
      add({ kind: "niello_bowl", width: 2.35, height: 2.02, x: 0, z: 0.02, label: h0.label, note: h0.note }, 2);
      add({ kind: "lotus", width: 0.88, height: 0.78, x: -1.75, z: 0.82 }, 3);
      add({ kind: "lotus", width: 0.88, height: 0.78, x: 1.75, z: 0.82 }, 3);
    } else if (key === "yanlipao") {
      add({ kind: "yanlipao", width: 2.15, height: 2.15, x: 0, z: 0.02, label: h0.label, note: h0.note }, 2);
      add({ kind: "palm", width: 1.2, height: 1.9, x: -2.05, z: -0.78 }, 1);
      add({ kind: "palm", width: 1.2, height: 1.9, x: 2.05, z: -0.78 }, 1);
    } else if (key === "soup") {
      add({ kind: "soup_pot", width: 2.35, height: 2.04, x: 0, z: 0.02, label: h0.label, note: h0.note, floatAmp: 0.025 }, 2);
      add({ kind: "lotus", width: 0.88, height: 0.78, x: -1.75, z: 0.82 }, 3);
      add({ kind: "lotus", width: 0.88, height: 0.78, x: 1.75, z: 0.82 }, 3);
    } else if (key === "mrap") {
      add({ kind: "mrap", width: 2.28, height: 2.28, x: 0, z: -0.1, label: h0.label, note: h0.note }, 2);
      add({ kind: "devotee", width: 0.72, height: 1.15, x: -1.65, z: 0.65 }, 3);
      add({ kind: "devotee", width: 0.72, height: 1.15, x: 1.65, z: 0.65 }, 3);
    } else if (key === "mangosteen") {
      add({ kind: "mangosteen", width: 2.18, height: 2.18, x: 0, z: -0.05, label: h0.label, note: h0.note }, 2);
      add({ kind: "palm", width: 1.15, height: 1.82, x: -2.1, z: -0.78 }, 1);
      add({ kind: "palm", width: 1.15, height: 1.82, x: 2.1, z: -0.78 }, 1);
    } else if (key === "pada") {
      add({ kind: "pada_tea", width: 2.45, height: 2.0, x: 0, z: 0.06, label: h0.label, note: h0.note }, 2);
      add({ kind: "lotus", width: 0.86, height: 0.76, x: -1.75, z: 0.82 }, 3);
      add({ kind: "lotus", width: 0.86, height: 0.76, x: 1.75, z: 0.82 }, 3);
    } else {
      // procession
      add({ kind: "banner", width: 3.1, height: 1.48, x: -0.75, z: -0.68, rotY: 0.14, label: h0.label, note: h0.note, floatAmp: 0.04 }, 1);
      add({ kind: "banner", width: 2.8, height: 1.35, x: 1.0, z: -0.32, rotY: -0.14, floatAmp: 0.04 }, 2);
      add({ kind: "chedi", width: 1.4, height: 1.72, x: 0, z: -0.96 }, 1);
      [-1.5, -0.75, 0, 0.75, 1.5].forEach((dx) => add({ kind: "devotee", width: 0.66, height: 1.05, x: dx, z: 0.94 }, 3));
    }

    interactiveCutouts.length = prevInteractiveLen;
    animatedItems.length = prevAnimLen;
    return spread;
  }

  function mountSpread(spread) {
    currentSpread = spread;
    backdropMaterial = spread.backdropMat;
    theatreGroup.add(spread.leftRoot, spread.rightRoot, spread.centerRoot);
    spread.leftRoot.visible = true;
    spread.rightRoot.visible = true;
    spread.centerRoot.visible = true;
    setBookFloorMaps(spread.leftFloorTex, spread.rightFloorTex);
    interactiveCutouts = spread.interactiveCutouts.slice();
    animatedItems = spread.animatedItems.slice();
  }

  function rebuildStageVisuals(page) {
    clearTheatre();
    const spread = buildPopupSpread(page);
    mountSpread(spread);
    applySpreadFold(spread, state.popupProgress);
    applyWorldAtmosphere(spread.stage.sceneKey, map.motion.matches);
  }

  /* ================= UI Rendering ================= */
  function setBookTitleText(element, title) {
    if (!element) return;
    if (title !== "รอยเรื่อง ร้อยรส เมือง ณ ฅอน") {
      element.textContent = title;
      return;
    }
    const parts = ["รอยเรื่อง", "ร้อยรส", "เมือง ณ ฅอน"].map((text) => {
      const span = document.createElement("span");
      span.className = "book-title-part";
      span.textContent = text;
      return span;
    });
    element.replaceChildren(parts[0], " ", parts[1], " ", parts[2]);
  }

  function renderCoverText() {
    const { bookTitle, bookSubtitle } = state.data;
    const texture = window.BOOK_ARTWORK.createCoverTexture(bookTitle, bookSubtitle, () => {
      coverNeedsRender = true;
      if (!webglAvailable) document.getElementById("cover-art").src = "assets/book-cover.png?v=cover-original-4";
    });
    if (!webglAvailable) document.getElementById("cover-art").src = "assets/book-cover.png?v=cover-original-4";
    setBookTitleText(document.getElementById("cover-title"), bookTitle);
    document.getElementById("cover-subtitle").textContent = bookSubtitle;
    document.getElementById("cover-fallback-btn").setAttribute("aria-label", `เปิดหนังสือ ${bookTitle}`);
    const authTitle = document.querySelector(".auth-title");
    const authSub = document.querySelector(".auth-subtitle");
    setBookTitleText(authTitle, bookTitle);
    if (authSub) authSub.textContent = bookSubtitle;
    document.title = `${bookTitle} ${bookSubtitle} — หนังสือป๊อปอัป 3D`.trim();
    frontCoverMat.map?.dispose();
    frontCoverMat.map = texture;
    frontCoverMat.needsUpdate = true;
    coverNeedsRender = true;
    document.querySelector(".map-subtitle").textContent = `${bookTitle} ${bookSubtitle}`;
  }

  function firstIncomplete() {
    const index = state.data.stages.findIndex((stage) => hasChallenge(stage) && !state.stars[stage.id]);
    return index < 0 ? state.data.stages.length : index;
  }

  function resumeStageIndex() {
    const last = state.data.stages.findIndex((stage) => stage.id === state.lastStageId);
    if (last >= 0 && last <= firstIncomplete()) return last;
    const index = state.data.stages.findIndex((stage) =>
      hasChallenge(stage) ? !state.stars[stage.id] : !state.readIds.has(stage.id)
    );
    return index < 0 ? state.data.stages.length - 1 : index;
  }

  function rememberStage(index) {
    const id = state.data.stages[index]?.id;
    if (!id || id === state.lastStageId) return;
    state.lastStageId = id;
    state.lastVisitedAt = Date.now();
    saveProgress();
  }

  function stageStatus(index, frontier = firstIncomplete()) {
    if (index > frontier) return "locked";
    const stage = state.data.stages[index];
    if (!stage) return "locked";
    if (hasChallenge(stage)) return state.stars[stage.id] ? "completed" : "unlocked";
    return state.readIds.has(stage.id) || index < frontier ? "completed" : "unlocked";
  }

  function countRead() {
    return state.data.stages.filter((stage) => state.readIds.has(stage.id)).length;
  }

  function renderMap() {
    const frontier = firstIncomplete();
    map.render({
      stages: state.data.stages,
      getStatus: (index) => stageStatus(index, frontier),
      stars: state.stars,
      readCount: countRead(),
      resumeIndex: resumeStageIndex(),
      currentIndex: state.currentIndex,
      onSelect: goToStage
    });
  }

  function renderPageSelectAndProgress() {
    els.pageSelect.replaceChildren();
    const frontier = firstIncomplete();
    state.data.stages.forEach((st, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      const mark = state.readIds.has(st.id) ? "✓ " : "";
      const locked = stageStatus(idx, frontier) === "locked";
      opt.disabled = locked;
      opt.textContent = `${mark}หน้า ${st.number} · ${st.title}${locked ? " · ยังล็อก" : ""}`;
      els.pageSelect.appendChild(opt);
    });
    els.pageSelect.value = String(state.currentIndex);
    els.readProgress.textContent = `อ่านแล้ว ${countRead()}/${state.data.stages.length}`;
    els.prevBtn.disabled = !state.isOpen || state.currentIndex <= 0;
    const curStage = state.data.stages[state.currentIndex];
    const hasQuiz = hasChallenge(curStage);
    const nextLocked = state.currentIndex + 1 > frontier;
    const visualReader = state.mode !== "book";
    const last = state.currentIndex >= state.data.stages.length - 1;
    const passed = Boolean(state.stars[curStage?.id]);
    const needsQuiz = visualReader && hasQuiz && (nextLocked || (last && !passed));
    els.nextBtn.hidden = needsQuiz || (visualReader && last);
    els.nextBtn.disabled = nextLocked || last;
    els.nextBtn.title = "ด่านถัดไป";
    paperNext.setAttribute("aria-label", needsQuiz ? (curStage?.minigame ? "มุมขวา · เล่นมินิเกมกวนข้าวยาคูเพื่อไปหน้าถัดไป" : "มุมขวา · ตอบควิซเพื่อปลดล็อกด่านถัดไป") : "มุมขวา · พลิกไปหน้าถัดไป");
    paperNext.textContent = needsQuiz ? (curStage?.minigame ? "🥄" : "?") : "›";
    paperNext.title = needsQuiz ? (curStage?.minigame ? "เล่นมินิเกมกวนข้าวยาคูเพื่อไปหน้าถัดไป" : "ตอบควิซเพื่อปลดล็อกด่านถัดไป") : "พลิกไปหน้าถัดไป";
    paperNext.dataset.locked = String(needsQuiz);
    const canReplayMg = Boolean(curStage?.minigame && passed);
    paperQuiz.hidden = !visualReader || (!needsQuiz && !canReplayMg);
    paperQuiz.textContent = canReplayMg ? "เล่นมินิเกมซ้ำ" : (needsQuiz ? (curStage?.minigame ? "มินิเกม" : (!last ? "ควิซปลดล็อก" : "ตอบควิซ")) : "ตอบควิซ");
    renderCoverProgress();
    renderPopupDock(false);
  }

  function renderPopupDock(resetScroll = false) {
    if (!popupDockEls.dock) return;
    const show = state.isOpen && state.mode === "popup";
    popupDockEls.dock.hidden = !show;
    if (!show) return;
    const st = state.data.stages[state.currentIndex];
    if (!st) return;

    const total = state.data.stages.length;
    const frontier = firstIncomplete();
    const { body, bullets, quote, source } = st.content;
    const score = state.stars[st.id] || 0;

    popupDockEls.chip.textContent = st.category;
    popupDockEls.page.textContent = `หน้า ${st.number} / ${total}${st.sectionLabel ? " · บท " + st.sectionLabel : ""}`;
    popupDockEls.stars.hidden = !score;
    popupDockEls.stars.textContent = score ? "★".repeat(score) + "☆".repeat(3 - score) : "";
    if (score) popupDockEls.stars.setAttribute("aria-label", `ผ่านควิซ ${score} จาก 3 ดาว`);
    if (popupDockEls.replayMgBtn) popupDockEls.replayMgBtn.hidden = !(st.minigame && score);

    popupDockEls.title.textContent = st.title || "";
    popupDockEls.subtitle.textContent = st.subtitle || "";
    popupDockEls.subtitle.hidden = !st.subtitle;
    popupDockEls.quote.hidden = !quote;
    if (quote) renderFormattedText(popupDockEls.quote, quote);
    else popupDockEls.quote.textContent = "";

    popupDockEls.body.replaceChildren();
    body.forEach((para) => {
      if (String(para || "").trim() === "---") return;
      const p = document.createElement("p");
      renderFormattedText(p, para);
      popupDockEls.body.appendChild(p);
    });
    if (bullets.length) {
      const ul = document.createElement("ul");
      bullets.forEach((txt) => {
        const li = document.createElement("li");
        renderFormattedText(li, txt);
        ul.appendChild(li);
      });
      popupDockEls.body.appendChild(ul);
    }

    popupDockEls.source.textContent = source ? `ที่มา: ${source}` : "";
    popupDockEls.source.hidden = !source;
    const notes = Array.isArray(st.popupSceneConfig?.hotspots) ? st.popupSceneConfig.hotspots : [];
    popupDockEls.notes.hidden = !notes.length;
    popupDockEls.notes.open = false;
    popupDockEls.notesList.replaceChildren();
    notes.forEach(({ label, note }) => {
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = note;
      popupDockEls.notesList.append(term, description);
    });

    const last = state.currentIndex >= total - 1;
    const hasQuiz = hasChallenge(st);
    const passed = Boolean(score);
    const needsQuiz = hasQuiz && (state.currentIndex + 1 > frontier || (last && !passed));
    popupDockEls.prevBtn.disabled = state.currentIndex <= 0 || state.travelling;
    popupDockEls.nextBtn.disabled = (last && (!hasQuiz || passed)) || state.travelling;
    const nextLabel = popupDockEls.nextBtn.querySelector(".popup-dock-nav-label");
    if (nextLabel) nextLabel.textContent = last ? (hasQuiz && !passed ? "ควิซท้ายเล่ม" : "จบเล่ม") : (needsQuiz && st.minigame ? "มินิเกม" : "ถัดไป");
    popupDockEls.nextBtn.setAttribute("aria-label", needsQuiz ? (st.minigame ? "เล่นมินิเกมกวนข้าวยาคูเพื่อไปหน้าถัดไป" : "ตอบควิซเพื่อไปหน้าถัดไป") : "หน้าถัดไป");
    popupDockEls.nextBtn.title = needsQuiz ? (st.minigame ? "เล่นมินิเกมกวนข้าวยาคูเพื่อไปหน้าถัดไป" : "ตอบควิซเพื่อไปหน้าถัดไป") : "หน้าถัดไป";

    if (resetScroll && popupDockEls.scroll) popupDockEls.scroll.scrollTop = 0;
  }

  function setLessonSection(section) {
    els.storySheet.dataset.lessonSection = section;
    els.lessonReadTab.setAttribute("aria-pressed", String(section === "read"));
    els.lessonQuizTab.setAttribute("aria-pressed", String(section === "quiz"));
    document.getElementById("paper-leaf-nav").hidden = !readingLeaf || section !== "read";
  }

  function renderQuizStatus(score) {
    const next = state.data.stages[state.currentIndex + 1];
    const stars = document.getElementById("quiz-stars");
    stars.hidden = !score;
    stars.textContent = score ? "★".repeat(score) + "☆".repeat(3 - score) : "";
    const st = state.data.stages[state.currentIndex];
    const savedPts = st ? state.stageScores[st.id] : 0;
    if (kahootEls.pointsPop) {
      if (score && savedPts) {
        kahootEls.pointsPop.hidden = false;
        kahootEls.pointsPop.textContent = `+${savedPts.toLocaleString("th-TH")} คะแนน!${state.streak >= 2 ? ` · 🔥 คอมโบ x${state.streak}` : ""}`;
      } else {
        kahootEls.pointsPop.hidden = true;
      }
    }
    const allDone = firstIncomplete() >= state.data.stages.length;
    els.challengeFeedback.dataset.result = score ? "correct" : "pending";
    const explainText = score && st?.quiz?.explain ? ` — ${st.quiz.explain}` : "";
    els.challengeFeedback.textContent = score
      ? `ตอบถูกแล้ว! ได้ ${score} ดาว 🎉${explainText}`
      : next ? "เลือกคำตอบเพื่อไปด่านถัดไป!" : "เลือกคำตอบสุดท้ายเพื่อรับถ้วยรางวัล!";
    els.lessonStatus.textContent = score ? `ผ่านควิซ · ${score} ดาว` : "รอทำควิซ";
    els.lessonQuizTab.textContent = score ? "ควิซผ่านแล้ว ✓" : "ตอบควิซ";
    els.quizContinueBtn.hidden = !score;
    els.quizContinueBtn.textContent = next
      ? `ไปด่าน ${next.number}`
      : allDone ? "ดูถ้วยรางวัล" : "จบเส้นทาง กลับแผนที่";
  }

  function renderTocGrid() {
    els.tocGrid.replaceChildren();
    const frontier = firstIncomplete();
    let group;
    state.data.stages.forEach((st, idx) => {
      if (group !== st.chapterGroup) {
        group = st.chapterGroup;
        const heading = document.createElement("h3");
        heading.className = "toc-group";
        heading.textContent = group;
        els.tocGrid.appendChild(heading);
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "toc-item";
      if (idx === state.currentIndex && state.isOpen) btn.classList.add("is-active");
      if (state.readIds.has(st.id)) btn.classList.add("is-read");
      const status = stageStatus(idx, frontier);
      btn.disabled = status === "locked";
      btn.innerHTML = '<span class="toc-num"></span><span class="toc-meta"><strong></strong><small></small></span>';
      btn.querySelector(".toc-num").textContent = st.number;
      btn.querySelector("strong").textContent = st.title;
      btn.querySelector("small").textContent = `${map.statusText(status)} · ${hasChallenge(st) ? (status === "completed" ? state.stars[st.id] + " ดาว" : st.minigame ? "มินิเกม" : "มีควิซ") : "อ่านเรื่อง"}`;
      btn.addEventListener("click", () => {
        els.tocModal.close();
        goToStage(idx);
      });
      els.tocGrid.appendChild(btn);
    });
  }

  let activeMinigame = null;
  const minigameHost = document.getElementById("minigame-host");

  function completeMinigameStage(st) {
    if (!st) return;
    if (!state.stars[st.id]) {
      const nextStreak = state.streak + 1;
      const streakBonus = nextStreak >= 2 ? Math.min(500, (nextStreak - 1) * 100) : 0;
      const earnedPoints = 800 + streakBonus;
      state.stars[st.id] = 3;
      state.stageScores[st.id] = earnedPoints;
      state.score += earnedPoints;
      state.streak = nextStreak;
      state.bestStreak = Math.max(state.bestStreak, nextStreak);
      state.readIds.add(st.id);
      saveProgress();
      renderKahootHud();
      renderQuizStatus(3);
      renderPageSelectAndProgress();
    }
    playTone("ok");
    launchConfetti(48);
    mascot?.reactQuiz(true);
  }

  function destroyMinigame() {
    if (activeMinigame) {
      activeMinigame.destroy();
      activeMinigame = null;
    }
  }

  function renderStorySheet() {
    const st = state.data.stages[state.currentIndex];
    if (!st) return;
    const { body, bullets, quote, source } = st.content;
    els.storyChip.textContent = st.category;
    els.storyPageLabel.textContent = `หน้า ${st.number} / ${state.data.stages.length}${st.sectionLabel ? " · บท " + st.sectionLabel : ""}`;
    els.readerLocation.textContent = `ด่าน ${st.number} จาก ${state.data.stages.length}`;
    els.storyTitle.textContent = st.title || "";
    els.storySubtitle.textContent = st.subtitle || "";
    els.storySubtitle.hidden = !st.subtitle;
    els.storyQuote.hidden = !quote;
    if (quote) renderFormattedText(els.storyQuote, quote);
    else els.storyQuote.textContent = "";

    els.storyBody.replaceChildren();
    body.forEach((para, index) => {
      if (String(para || "").trim() === "---") return;
      const p = document.createElement("p");
      renderFormattedText(p, para);
      p.dataset.leafBlock = `body-${index}`;
      els.storyBody.appendChild(p);
    });
    if (bullets.length) {
      const ul = document.createElement("ul");
      bullets.forEach((txt, index) => {
        const li = document.createElement("li");
        renderFormattedText(li, txt);
        li.dataset.leafBlock = `bullet-${index}`;
        ul.appendChild(li);
      });
      els.storyBody.appendChild(ul);
    }

    els.storySource.textContent = source ? `ที่มา: ${source}` : "";
    els.storySource.hidden = !source;
    const notes = Array.isArray(st.popupSceneConfig.hotspots) ? st.popupSceneConfig.hotspots : [];
    els.storyNotes.hidden = !notes.length;
    els.storyNotes.open = false;
    els.storyQuote.dataset.leafBlock = "quote";
    els.storySource.dataset.leafBlock = "source";
    els.storyNotes.dataset.leafBlock = "notes";
    els.storyNotesList.replaceChildren();
    notes.forEach(({ label, note }) => {
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = note;
      els.storyNotesList.append(term, description);
    });

    const isRead = state.readIds.has(st.id);
    els.markReadBtn.classList.toggle("is-read", isRead);
    els.markReadBtn.setAttribute("aria-pressed", String(isRead));
    els.markReadLabel.textContent = isRead ? "อ่านแล้ว" : "ทำเครื่องหมายว่าอ่านแล้ว";

    const mg = st.minigame;
    const ch = st.quiz;
    const score = state.stars[st.id] || 0;
    renderPopupDock(false);
    destroyMinigame();
    els.lessonQuizTab.hidden = !hasChallenge(st);

    els.storySheet.classList.toggle("is-minigame", Boolean(mg && window.YakuMinigame && minigameHost));
    if (mg && window.YakuMinigame && minigameHost) {
      stopQuizTimer();
      els.challengeCard.hidden = true;
      minigameHost.hidden = false;
      els.challengeOptions.replaceChildren();
      renderQuizStatus(score);
      if (!score) {
        els.challengeFeedback.textContent = "แตะหรือลากวัตถุดิบทั้ง 10 ถ้วยลงกระทะ แล้วกด STIR / FLIP กวนให้สุก จากนั้นกด SERVE!";
      } else {
        els.challengeFeedback.textContent = "กวนข้าวยาคูสำเร็จแล้ว! ได้ 3 ดาว 🍲🎉";
      }
      activeMinigame = window.YakuMinigame.mount(minigameHost, mg, {
        alreadyPassed: Boolean(score),
        onIngredientAdd: () => playTone("click"),
        onStirTick: () => playTone("flip"),
        onFlip: () => playTone("correct"),
        onComplete: () => completeMinigameStage(st)
      });
      return;
    }

    if (minigameHost) minigameHost.hidden = true;
    els.challengeCard.hidden = false;

    if (!ch) {
      stopQuizTimer();
      els.challengePrompt.textContent = "";
      els.challengeOptions.replaceChildren();
      els.challengeFeedback.textContent = "หน้านี้ไม่มีควิซ กดไปหน้าถัดไปได้เลย!";
      els.challengeFeedback.dataset.result = "pending";
      els.lessonStatus.textContent = "อ่านเรื่อง";
      els.quizContinueBtn.hidden = true;
      if (kahootEls.pointsPop) kahootEls.pointsPop.hidden = true;
      document.getElementById("quiz-stars").hidden = true;
      if (els.storySheet.dataset.lessonSection === "quiz") setLessonSection("read");
      return;
    }
    els.challengePrompt.textContent = ch.prompt;
    els.challengeOptions.replaceChildren();
    renderQuizStatus(score);
    ch.options.forEach((opt, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `challenge-option kahoot-opt-${i % 4}` + (score && i === ch.correctIndex ? " is-correct" : "");
      if (score) {
        btn.setAttribute("aria-disabled", "true");
        btn.hidden = i !== ch.correctIndex;
      }
      const letter = document.createElement("span");
      letter.className = "quiz-option-letter";
      letter.setAttribute("aria-hidden", "true");
      letter.textContent = KAHOOT_SHAPES[i % 4];
      const label = document.createElement("span");
      label.textContent = opt;
      btn.append(letter, label);
      btn.addEventListener("click", () => {
        if (state.stars[st.id]) return;
        playTone("click");
        els.challengeOptions.querySelectorAll(".challenge-option").forEach((b) => b.classList.remove("is-wrong"));
        if (i === ch.correctIndex) {
          stopQuizTimer();
          const mistakesCount = state.mistakes[st.id] || 0;
          const earned = 3 - mistakesCount;
          const basePoints = 500 - Math.min(200, mistakesCount * 100);
          const speedBonus = Math.round(500 * (state.quizBonusRatio || 0));
          const nextStreak = mistakesCount === 0 ? state.streak + 1 : 1;
          const streakBonus = nextStreak >= 2 ? Math.min(500, (nextStreak - 1) * 100) : 0;
          const earnedPoints = basePoints + speedBonus + streakBonus;

          state.stars[st.id] = earned;
          state.stageScores[st.id] = earnedPoints;
          state.score += earnedPoints;
          state.streak = nextStreak;
          state.bestStreak = Math.max(state.bestStreak, nextStreak);
          delete state.mistakes[st.id];
          btn.classList.add("is-correct");
          els.challengeOptions.querySelectorAll("button").forEach((button) => {
            button.setAttribute("aria-disabled", "true");
            button.hidden = button !== btn;
          });
          state.readIds.add(st.id);
          saveProgress();
          renderKahootHud();
          els.markReadBtn.classList.add("is-read");
          els.markReadBtn.setAttribute("aria-pressed", "true");
          els.markReadLabel.textContent = "อ่านแล้ว";
          renderQuizStatus(earned);
          playTone("ok");
          launchConfetti(38);
          mascot?.reactQuiz(true);
          renderPageSelectAndProgress();
        } else {
          state.mistakes[st.id] = Math.min(2, (state.mistakes[st.id] || 0) + 1);
          state.streak = 0;
          saveProgress();
          renderKahootHud();
          btn.classList.add("is-wrong");
          els.challengeFeedback.dataset.result = "wrong";
          els.challengeFeedback.textContent = ch.wrongHint || "เกือบถูกแล้ว! ลองเลือกอีกทีนะ";
          mascot?.reactQuiz(false);
          playTone("wrong");
        }
      });
      els.challengeOptions.appendChild(btn);
    });
  }

  /* ================= Camera & Navigation ================= */
  let readingLeaf = null;
  let readingOpener = null;

  function setReadingLeaf(side) {
    readingLeaf = side;
    const article = document.getElementById("lesson-article");
    const sides = leftPageMesh.material.map?.userData.readingSides || {};
    const paragraphs = article.querySelectorAll("[data-leaf-block]");
    for (const element of paragraphs) {
      const key = element.dataset.leafBlock;
      const empty = key === "notes" ? !els.storyNotesList.children.length : !element.textContent;
      element.hidden = empty || Boolean(side && side !== (sides[key] || "right"));
    }
    const list = els.storyBody.querySelector("ul");
    if (list) list.hidden = !list.querySelector("li:not([hidden])");
    article.scrollTop = 0;
    document.getElementById("paper-leaf-left").setAttribute("aria-pressed", String(side === "left"));
    document.getElementById("paper-leaf-right").setAttribute("aria-pressed", String(side === "right"));
    setLessonSection(els.storySheet.dataset.lessonSection || "read");
  }

  let camTransition = null;
  let reverseMotion = false;
  function getCoverCameraPose() {
    const scale = Math.max(1, 0.92 / camera.aspect);
    const target = new THREE.Vector3(1.66, 0.16, 0.04);
    const offset = new THREE.Vector3(0, 7.65 * scale, 1.55 * scale);
    return { pos: target.clone().add(offset), target };
  }
  function seedWorldSkyFromCurrent() {
    worldSkyUniforms.uTop.value.copy(scene.background);
    worldSkyUniforms.uHorizon.value.copy(scene.background);
    worldSkyUniforms.uBottom.value.copy(scene.background);
  }
  function startCameraGlide(fromPos, fromTarget, toPos, toTarget, duration = 900, mode = state.mode) {
    if (map.motion.matches) {
      camTransition = null;
      camera.position.copy(toPos);
      controls.target.copy(toTarget);
      if (mode === "popup") {
        popupBasePos.copy(toPos);
        popupBaseTarget.copy(toTarget);
      }
      camera.lookAt(toTarget);
      state.camGoal = null;
      state.targetGoal = null;
      return;
    }
    if (mode === "popup") {
      popupBasePos.copy(fromPos);
      popupBaseTarget.copy(fromTarget);
    }
    camTransition = {
      start: performance.now(),
      duration,
      mode,
      fromPos: fromPos.clone(),
      fromTarget: fromTarget.clone(),
      toPos: toPos.clone(),
      toTarget: toTarget.clone()
    };
    state.camGoal = null;
    state.targetGoal = null;
    coverNeedsRender = true;
  }
  function startPopupCameraGlide(fromPos, fromTarget, duration = 1180) {
    const pose = getPopupCameraPose();
    startCameraGlide(fromPos, fromTarget, new THREE.Vector3(...pose.pos), new THREE.Vector3(...pose.target), duration, "popup");
  }

  function moveCameraTo(pos, target) {
    camTransition = null;
    if (map.motion.matches) {
      camera.position.set(...pos);
      controls.target.set(...target);
      state.camGoal = null;
      state.targetGoal = null;
      return;
    }
    state.camGoal = new THREE.Vector3(...pos);
    state.targetGoal = new THREE.Vector3(...target);
  }

  function setStoryOpen(open) {
    state.storyOpen = Boolean(open);
    if (state.storyOpen) {
      els.storySheet.hidden = false;
      if (!els.storySheet.open) {
        if (state.mode === "book") els.storySheet.show();
        else els.storySheet.showModal();
      }
    } else {
      stopQuizTimer();
      stopSpeakThai();
      destroyMinigame();
      if (els.storySheet.open) els.storySheet.close();
      els.storySheet.hidden = true;
      if (readingLeaf) setReadingLeaf(null);
    }
    document.body.classList.toggle("has-side-sheet", state.storyOpen && state.isOpen && state.mode === "popup");
    els.storyToggleBtn.setAttribute("aria-expanded", String(state.storyOpen));
    els.storyToggleBtn.textContent = state.storyOpen ? "ซ่อนเนื้อหา" : "อ่านเนื้อหา";
    if (state.mode !== "paper") resetCameraForState();
  }

  function openReadingPanel(section, { leaf = null, opener = document.activeElement } = {}) {
    if (state.mode === "book" || state.travelling) return;
    if (!state.storyOpen) readingOpener = opener;
    if (leaf) document.getElementById("paper-tap-hint").hidden = true;
    setReadingLeaf(leaf);
    setLessonSection(section);
    const curStage = state.data.stages[state.currentIndex];
    if (section === "quiz" && curStage?.minigame) renderStorySheet();
    setStoryOpen(true);
    els.quizScroll.scrollTop = 0;
    if (section === "quiz" && curStage?.quiz && !curStage?.minigame) startQuizTimer(curStage);
    else stopQuizTimer();
    const target = section === "quiz" ? (curStage?.minigame ? minigameHost : document.getElementById("challenge-title")) : els.storyTitle;
    target?.focus({ preventScroll: true });
  }

  function closeReadingPanel() {
    const previous = readingOpener;
    readingOpener = null;
    setStoryOpen(false);
    if (state.mode === "paper") placePaperCorners();
    const popupFallback = popupDockEls.nextBtn && !popupDockEls.nextBtn.disabled ? popupDockEls.nextBtn : popupDockEls.prevBtn;
    const fallback = state.mode === "popup" ? popupFallback :
      state.mode === "paper" ? paperText : els.storyToggleBtn;
    const focusTarget = previous?.getClientRects().length ? previous : fallback;
    focusTarget?.focus({ preventScroll: true });
  }

  function requestTurn(direction) {
    const cur = state.data.stages[state.currentIndex];
    const index = state.currentIndex + direction;
    if (state.mode === "book") {
      goToStage(index);
      return;
    }
    if (state.travelling || index < 0) return;
    if (direction > 0 && cur && !hasChallenge(cur) && !state.readIds.has(cur.id)) {
      state.readIds.add(cur.id);
      saveProgress();
    }
    if (index >= state.data.stages.length) {
      if (hasChallenge(cur) && !state.stars[cur.id]) openReadingPanel("quiz");
      return;
    }
    if (stageStatus(index) === "locked") {
      if (hasChallenge(cur)) openReadingPanel("quiz");
      return;
    }
    if (state.mode === "paper") beginTurn(index);
    else goToStage(index);
  }

  function getPopupCameraPose() {
    // Keep one steady straight-on framing lifted into the upper ~72% of viewport above #popup-story-dock
    const framing = Math.max(1, 1.38 / camera.aspect);
    const distance = 9.4 * framing;
    return {
      pos: [0, 4.55 * Math.sqrt(framing), distance],
      target: [0, 0.38, -0.15]
    };
  }

  function getPaperCameraPose() {
    // Locked straight-on overhead framing matching the clean full-spread paper reading view
    const framing = Math.max(1, 1.56 / camera.aspect);
    return {
      pos: [0, 6.55 * framing, 2.25 * framing],
      target: [0, 0.28, 0.12]
    };
  }

  function resetCameraForState() {
    controls.maxDistance = 14.5;
    if (!state.isOpen) {
      moveCameraTo([1.55, 5.4, 8.9], [1.55, 0.35, 0.25]);
    } else if (state.mode === "paper") {
      const pose = getPaperCameraPose();
      controls.maxDistance = Math.max(14.5, pose.pos[1] * 1.5);
      moveCameraTo(pose.pos, pose.target);
    } else if (state.mode === "book") {
      moveCameraTo([0, 7.6, 4.9], [0, 0.28, 0.12]);
    } else {
      const pose = getPopupCameraPose();
      controls.maxDistance = Math.max(14.5, pose.pos[2] + 3);
      moveCameraTo(pose.pos, pose.target);
    }
  }

  function openBook(idx = 0, animateCover = false) {
    state.currentIndex = idx;
    state.isOpen = true;
    rememberStage(idx);
    document.body.dataset.view = "book";
    setLessonSection("read");
    setMode(webglAvailable ? state.preferredMode : "book", animateCover);
    renderStorySheet();
    document.getElementById("lesson-article").scrollTop = 0;
    els.quizScroll.scrollTop = 0;
    renderPageSelectAndProgress();
    playTone("open");
    if (state.mode !== "book") {
      paperAnnouncement.textContent = `ด่าน ${idx + 1} ${state.data.stages[idx].title}`;
      if (state.mode === "popup") {
        renderPopupDock(true);
        const focusTarget = popupDockEls.nextBtn && !popupDockEls.nextBtn.disabled ? popupDockEls.nextBtn : popupDockEls.prevBtn;
        focusTarget?.focus({ preventScroll: true });
      } else {
        const firstAction = state.mode === "paper" ? paperText : paperQuiz.hidden ? els.storyToggleBtn : paperQuiz;
        firstAction.focus({ preventScroll: true });
      }
    } else els.storyTitle.focus({ preventScroll: true });
    mascot?.notifyViewChange();
  }

  async function transitionPopupToPaper() {
    if (state.travelling || !webglAvailable || !state.isOpen || state.mode !== "popup") return;
    if (map.motion.matches) {
      state.preferredMode = "paper";
      try { localStorage.setItem(MODE_KEY, "paper"); } catch {}
      setMode("paper");
      renderPageSelectAndProgress();
      return;
    }
    state.travelling = true;
    reverseMotion = true;
    stopSpeakThai();
    clearSpotlight();
    hoveredCutout = null;
    els.hoverLabel.hidden = true;
    setStoryOpen(false);
    popupDockEls.dock?.classList.add("is-entering");

    const startBg = scene.background.clone();
    const targetBg = new THREE.Color(state.cozyDarkRoom ? "#110e16" : "#efe8dc");
    const startHemi = hemiLight.intensity;
    const startKey = keyLight.intensity;
    const fromPos = camera.position.clone();
    const fromTarget = popupBaseTarget.clone();
    const paperPose = getPaperCameraPose();
    const toPos = new THREE.Vector3(...paperPose.pos);
    const toTarget = new THREE.Vector3(...paperPose.target);

    if (!coverFurniture.visible) coverFurniture.visible = true;
    coverFurniture.position.y = -4.2;
    let swappedToPaper = false;

    try {
      await new Promise((resolve) => {
        const start = performance.now();
        const duration = 950;
        function frame(now) {
          const elapsed = Math.min(1, (now - start) / duration);
          const ease = elapsed < 0.5 ? 4 * elapsed * elapsed * elapsed : 1 - Math.pow(-2 * elapsed + 2, 3) / 2;

          // Fold pop-ups flat during first half (0 -> 0.52)
          const foldT = Math.min(1, elapsed / 0.52);
          state.popupProgress = 1 - foldT;
          if (currentSpread) applySpreadFold(currentSpread, state.popupProgress);

          // Gently rise wooden cover table & soften sky toward library room
          coverFurniture.position.y = -4.2 * (1 - ease);
          worldSkyUniforms.uTop.value.lerpColors(startBg, targetBg, foldT);
          worldSkyUniforms.uHorizon.value.lerpColors(startBg, targetBg, foldT);
          worldSkyUniforms.uBottom.value.lerpColors(startBg, targetBg, foldT);
          scene.background.lerpColors(startBg, targetBg, ease);
          scene.fog.color.lerpColors(startBg, targetBg, ease);
          hemiLight.intensity = startHemi + (0.95 - startHemi) * ease;
          keyLight.intensity = startKey + (1.15 - startKey) * ease;

          // Smoothly glide camera from popup front pose up to locked paper overhead pose
          camera.position.lerpVectors(fromPos, toPos, ease);
          controls.target.lerpVectors(fromTarget, toTarget, ease);
          camera.lookAt(controls.target);

          if (elapsed >= 0.52 && !swappedToPaper) {
            swappedToPaper = true;
            theatreGroup.visible = false;
            popupTurnPivot.visible = false;
            worldBackdropGroup.visible = false;
            worldGoal = null;
            roomGroup.visible = true;
            desk.visible = false;
            state.mode = "paper";
            refreshPrintedSpread();
          }

          if (elapsed < 1) requestAnimationFrame(frame);
          else resolve();
        }
        requestAnimationFrame(frame);
      });

      state.preferredMode = "paper";
      try { localStorage.setItem(MODE_KEY, "paper"); } catch {}
      document.body.dataset.mode = "paper";
      updateModeChoices();
      setCameraInteractions("paper");
      state.popupProgress = 0;
      coverFurniture.position.y = 0;
      popupDockEls.dock?.classList.remove("is-entering");
      renderPopupDock(false);
      renderPageSelectAndProgress();
      mascot?.notifyViewChange();
    } finally {
      reverseMotion = false;
      state.travelling = false;
    }
  }

  async function closeBookToCover(focus = true) {
    if (state.travelling || !state.isOpen || !webglAvailable || state.mode === "book" || map.motion.matches) {
      showCover(focus);
      return;
    }
    state.travelling = true;
    reverseMotion = true;
    camTransition = null;
    stopSpeakThai();
    stopQuizTimer();
    setStoryOpen(false);
    clearSpotlight();
    closeEditor();
    els.readerOptions.open = false;
    popupDockEls.dock?.classList.add("is-entering");

    const fromPopup = state.mode === "popup";
    const fromPos = camera.position.clone();
    const fromTarget = fromPopup ? popupBaseTarget.clone() : controls.target.clone();
    const coverPose = getCoverCameraPose();
    const startBg = scene.background.clone();
    const targetBg = new THREE.Color(state.cozyDarkRoom ? "#110e16" : "#efe8dc");
    if (!coverFurniture.visible) coverFurniture.visible = true;
    if (fromPopup) coverFurniture.position.y = -4.2;

    try {
      await new Promise((resolve) => {
        const start = performance.now();
        const duration = fromPopup ? 1050 : 780;
        const foldCut = fromPopup ? 0.45 : 0;
        function frame(now) {
          const elapsed = Math.min(1, (now - start) / duration);
          const ease = elapsed < 0.5 ? 4 * elapsed * elapsed * elapsed : 1 - Math.pow(-2 * elapsed + 2, 3) / 2;

          if (fromPopup) {
            const foldT = Math.min(1, elapsed / foldCut);
            state.popupProgress = 1 - foldT;
            if (currentSpread) applySpreadFold(currentSpread, state.popupProgress);
            worldSkyUniforms.uTop.value.lerpColors(startBg, targetBg, foldT);
            worldSkyUniforms.uHorizon.value.lerpColors(startBg, targetBg, foldT);
            worldSkyUniforms.uBottom.value.lerpColors(startBg, targetBg, foldT);
            scene.background.lerpColors(startBg, targetBg, ease);
            scene.fog.color.lerpColors(startBg, targetBg, ease);
            coverFurniture.position.y = -4.2 * (1 - foldT);
            if (elapsed >= foldCut) {
              theatreGroup.visible = false;
              worldBackdropGroup.visible = false;
              worldGoal = null;
            }
          }

          const closeT = fromPopup ? Math.max(0, (elapsed - foldCut) / (1 - foldCut)) : elapsed;
          const closeEase = closeT * closeT * (3 - 2 * closeT);
          state.openProgress = 1 - closeEase;
          arrangeBookTable(state.openProgress);

          camera.position.lerpVectors(fromPos, coverPose.pos, ease);
          controls.target.lerpVectors(fromTarget, coverPose.target, ease);
          camera.lookAt(controls.target);

          if (elapsed < 1) requestAnimationFrame(frame);
          else resolve();
        }
        requestAnimationFrame(frame);
      });
    } finally {
      reverseMotion = false;
      state.travelling = false;
      state.openProgress = 0;
      state.popupProgress = 0;
      coverFurniture.position.y = 0;
      arrangeBookTable(0);
      showCover(focus);
      coverNeedsRender = true;
    }
  }

  async function openMapView() {
    if (state.travelling) return;
    const coverEl = document.getElementById("cover-lobby");
    const mapEl = document.getElementById("map-lobby");
    if (map.motion.matches) {
      revealMap();
      const idx = Math.min(firstIncomplete(), state.data.stages.length - 1);
      map.center(idx);
      map.focus(idx);
      return;
    }
    state.travelling = true;
    coverEl?.classList.add("is-cover-leaving");
    mapEl?.classList.add("is-map-entering");
    revealMap();
    requestAnimationFrame(() => mapEl?.classList.remove("is-map-entering"));
    await new Promise((r) => setTimeout(r, 340));
    coverEl?.classList.remove("is-cover-leaving");
    state.travelling = false;
    const idx = Math.min(firstIncomplete(), state.data.stages.length - 1);
    map.center(idx);
    map.focus(idx);
  }

  async function closeMapToCover() {
    if (state.travelling) return;
    const mapEl = document.getElementById("map-lobby");
    if (map.motion.matches) {
      showCover(true);
      return;
    }
    state.travelling = true;
    mapEl?.classList.add("is-map-leaving");
    try {
      await new Promise((r) => setTimeout(r, 300));
    } finally {
      mapEl?.classList.remove("is-map-leaving");
      state.travelling = false;
    }
    showCover(true);
  }

  function revealMap() {
    stopSpeakThai();
    stopQuizTimer();
    document.body.dataset.view = "map";
    renderMap();
    mascot?.notifyViewChange();
  }

  function showCover(focus = true) {
    if (state.travelling) return;
    camTransition = null;
    stopSpeakThai();
    stopQuizTimer();
    const closingBook = state.isOpen && webglAvailable && state.mode !== "book";
    state.isOpen = false;
    if (popupDockEls.dock) popupDockEls.dock.hidden = true;
    setStoryOpen(false);
    clearSpotlight();
    closeEditor();
    els.readerOptions.open = false;
    document.body.dataset.view = "cover";
    const coverCam = document.querySelector(".cover-camera");
    if (coverCam) coverCam.open = false;
    updateModeChoices();
    if (webglAvailable) {
      coverFurniture.visible = true;
      desk.visible = false;
      roomGroup.visible = false;
      worldBackdropGroup.visible = false;
      worldGoal = null;
      setCameraInteractions("cover");
      applyTableAtmosphere();
      if (!closingBook || map.motion.matches) {
        state.openProgress = 0;
        state.popupProgress = 0;
      }
      frameCover(false);
    }
    const button = document.getElementById("cover-start-btn");
    button.firstChild.nodeValue = state.lastStageId ? "อ่านต่อ" : "เปิดหนังสือ";
    if (focus) button.focus({ preventScroll: true });
    else if (webglAvailable) updateCoverFraming(true, 1);
    mascot?.notifyViewChange();
  }

  function setCameraInteractions(view) {
    const lockedReader = view === "cover" || view === "popup" || view === "paper";
    controls.enabled = webglAvailable && !lockedReader;
    controls.enableDamping = !map.motion.matches && !lockedReader;
    controls.enableRotate = !lockedReader;
    controls.enablePan = !lockedReader;
    controls.enableZoom = !lockedReader;
    const paperView = view === "cover" || view === "paper";
    controls.minAzimuthAngle = paperView ? -Math.PI * 0.39 : -Infinity;
    controls.maxAzimuthAngle = paperView ? Math.PI * 0.39 : Infinity;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI * (paperView ? 0.39 : 0.47);
  }

  function frameCover() {
    const pose = getCoverCameraPose();
    const distance = pose.pos.distanceTo(pose.target);
    controls.maxDistance = Math.max(14.5, distance * 1.65);
    camera.position.copy(pose.pos);
    controls.target.copy(pose.target);
    controls.update();
    camera.lookAt(pose.target);
    state.camGoal = null;
    state.targetGoal = null;
    coverNeedsRender = true;
  }

  function openFromCover() {
    if (state.travelling || document.body.dataset.view !== "cover") return;
    openBook(resumeStageIndex(), !map.motion.matches);
    if (!webglAvailable) return;
    const paper = state.mode === "paper";
    if (!paper) {
      // Single unified S-curve dive handled by startPopupCameraGlide inside setMode
      const pose = getPopupCameraPose();
      controls.maxDistance = Math.max(controls.maxDistance, pose.pos[2] + 3);
      return;
    }
    const pose = getPaperCameraPose();
    controls.maxDistance = Math.max(controls.maxDistance, pose.pos[1] * 1.5);
    moveCameraTo(pose.pos, pose.target);
  }

  async function returnToMap() {
    if (!state.isOpen || state.travelling) return;
    await navigate(null);
  }

  async function goToStage(index) {
    if (!Number.isInteger(index) || index < 0 || index >= state.data.stages.length ||
        stageStatus(index) === "locked" || state.travelling ||
        (state.isOpen && index === state.currentIndex)) {
      els.pageSelect.value = String(state.currentIndex);
      return;
    }
    if (state.isOpen && document.body.dataset.view === "book") {
      if (state.mode === "paper") beginTurn(index);
      else await turnScenePage(index);
    } else await navigate(index);
  }

  async function turnScenePage(index) {
    if (state.mode === "popup") return turnPopupScene(index);
    const forward = index > state.currentIndex;
    const commit = () => {
      state.currentIndex = index;
      rememberStage(index);
      clearSpotlight();
      if (state.mode === "popup") {
        rebuildStageVisuals(state.data.stages[index]);
        state.popupProgress = 1;
      }
      setLessonSection("read");
      renderStorySheet();
      renderPageSelectAndProgress();
      if (state.mode === "book") setStoryOpen(true);
      document.getElementById("lesson-article").scrollTop = 0;
      paperAnnouncement.textContent = `ด่าน ${index + 1} ${state.data.stages[index].title}`;
    };
    setStoryOpen(false);
    hoveredCutout = null;
    els.hoverLabel.hidden = true;
    state.travelling = true;
    let veil;
    try {
      if (map.motion.matches || !Element.prototype.animate) {
        commit();
      } else {
        veil = document.createElement("div");
        veil.className = `stage-page-turn ${forward ? "forward" : "backward"}`;
        veil.setAttribute("aria-hidden", "true");
        const leaf = document.createElement("div");
        leaf.className = "stage-page-leaf";
        veil.appendChild(leaf);
        document.body.appendChild(veil);
        const sign = forward ? -1 : 1;
        const timing = { duration: 250, easing: "ease-in-out", fill: "forwards" };
        await leaf.animate([
          { transform: "rotateY(0deg)", opacity: 0.96 },
          { transform: `rotateY(${sign * 90}deg)`, opacity: 0.85 }
        ], timing).finished;
        commit();
        await leaf.animate([
          { transform: `rotateY(${sign * 90}deg)`, opacity: 0.85 },
          { transform: `rotateY(${sign * 180}deg)`, opacity: 0 }
        ], timing).finished;
      }
    } finally {
      veil?.remove();
      state.travelling = false;
      const target = state.mode === "book" ? els.storyTitle : els.storyToggleBtn;
      target.focus({ preventScroll: true });
    }
  }

  async function turnPopupScene(index) {
    stopSpeakThai();
    const forward = index > state.currentIndex;
    const nextStage = state.data.stages[index];
    const finishCommit = () => {
      state.currentIndex = index;
      rememberStage(index);
      clearSpotlight();
      setLessonSection("read");
      renderStorySheet();
      renderPageSelectAndProgress();
      renderPopupDock(true);
      popupDockEls.content?.classList.remove("is-switching");
      paperAnnouncement.textContent = `ด่าน ${index + 1} ${nextStage.title}`;
    };
    setStoryOpen(false);
    hoveredCutout = null;
    els.hoverLabel.hidden = true;
    state.travelling = true;
    popupDockEls.content?.classList.add("is-switching");
    renderPopupDock(false);
    els.container.setAttribute("aria-busy", "true");
    let oldSpread = null;
    let newSpread = null;
    try {
      if (map.motion.matches || !currentSpread) {
        rebuildStageVisuals(nextStage);
        applyWorldAtmosphere(nextStage.popupSceneConfig?.sceneKey || "chedi", true);
        state.popupProgress = 1;
        applySpreadFold(currentSpread, 1);
        finishCommit();
        return;
      }

      oldSpread = currentSpread;
      newSpread = buildPopupSpread(nextStage);
      applyWorldAtmosphere(newSpread.stage.sceneKey, false);
      sceneMotion = { active: true };
      playTone("flip");
      mascot?.onPopupTurnStart(forward, 1450);

      // Clear stage mounts before reparenting roots onto base vs. turning leaf
      theatreGroup.clear();
      popupTurnFrontMount.clear();
      popupTurnBackMount.clear();

      if (forward) {
        // Forward (Right -> Left, rotation.z: 0 -> PI)
        setBookFloorMaps(oldSpread.leftFloorTex, newSpread.rightFloorTex);
        popupTurnFrontMat.map = oldSpread.rightFloorTex;
        popupTurnBackMat.map = newSpread.leftFloorTex;
        popupTurnFrontMat.needsUpdate = true;
        popupTurnBackMat.needsUpdate = true;

        theatreGroup.add(oldSpread.leftRoot, newSpread.rightRoot);
        popupTurnFrontMount.add(oldSpread.rightRoot, oldSpread.centerRoot);
        popupTurnBackMount.add(newSpread.leftRoot, newSpread.centerRoot);
        newSpread.leftRoot.visible = false;
        newSpread.centerRoot.visible = false;
        newSpread.rightRoot.visible = false;
        popupTurnPivot.rotation.z = 0;
      } else {
        // Backward (Left -> Right, rotation.z: PI -> 0)
        setBookFloorMaps(newSpread.leftFloorTex, oldSpread.rightFloorTex);
        popupTurnBackMat.map = oldSpread.leftFloorTex;
        popupTurnFrontMat.map = newSpread.rightFloorTex;
        popupTurnFrontMat.needsUpdate = true;
        popupTurnBackMat.needsUpdate = true;

        theatreGroup.add(oldSpread.rightRoot, newSpread.leftRoot);
        popupTurnBackMount.add(oldSpread.leftRoot, oldSpread.centerRoot);
        popupTurnFrontMount.add(newSpread.rightRoot, newSpread.centerRoot);
        newSpread.leftRoot.visible = false;
        newSpread.rightRoot.visible = false;
        newSpread.centerRoot.visible = false;
        popupTurnPivot.rotation.z = Math.PI;
      }

      applySpreadFold(newSpread, 0);
      popupTurnPivot.visible = true;

      await new Promise((resolve) => {
        const start = performance.now();
        const duration = 1450;
        function frame(now) {
          const elapsed = Math.min(1, (now - start) / duration);
          const t = elapsed * elapsed * (3 - 2 * elapsed);
          const angle = forward ? Math.PI * t : Math.PI * (1 - t);
          popupTurnPivot.rotation.z = angle;

          const oldOpen = Math.max(0, 1 - t / 0.48);
          const newOpen = Math.max(0, (t - 0.46) / 0.54);
          applySpreadFold(oldSpread, oldOpen);
          applySpreadFold(newSpread, newOpen);

          const pastMid = t >= 0.48;
          oldSpread.leftRoot.visible = !pastMid;
          oldSpread.rightRoot.visible = !pastMid;
          oldSpread.centerRoot.visible = !pastMid;

          if (t >= 0.52 && !dockSwapped) {
            dockSwapped = true;
            state.currentIndex = index;
            renderPopupDock(true);
            popupDockEls.content?.classList.remove("is-switching");
          }

          if (forward) {
            newSpread.rightRoot.visible = t >= 0.35;
            newSpread.leftRoot.visible = pastMid;
            newSpread.centerRoot.visible = pastMid;
          } else {
            newSpread.leftRoot.visible = t >= 0.35;
            newSpread.rightRoot.visible = pastMid;
            newSpread.centerRoot.visible = pastMid;
          }

          els.container.dataset.turnPhase = pastMid ? "unfold-with-page" : "fold-with-page";
          if (elapsed < 1) requestAnimationFrame(frame);
          else resolve();
        }
        let dockSwapped = false;
        requestAnimationFrame(frame);
      });

      // Settle arriving spread onto base theatre cleanly BEFORE disposing old spread
      popupTurnFrontMount.clear();
      popupTurnBackMount.clear();
      popupTurnFrontMat.map = null;
      popupTurnBackMat.map = null;
      popupTurnPivot.visible = false;
      mountSpread(newSpread);
      applySpreadFold(newSpread, 1);
      disposeSpread(oldSpread);
      oldSpread = null;
      newSpread = null;
      state.popupProgress = 1;
      finishCommit();
    } finally {
      sceneMotion = null;
      popupTurnPivot.visible = false;
      popupTurnFrontMat.map = null;
      popupTurnBackMat.map = null;
      if (newSpread && newSpread !== currentSpread) {
        popupTurnFrontMount.clear();
        popupTurnBackMount.clear();
        mountSpread(newSpread);
        applySpreadFold(newSpread, 1);
      }
      if (oldSpread && oldSpread !== currentSpread) disposeSpread(oldSpread);
      theatreGroup.position.x = 0;
      state.popupProgress = 1;
      delete els.container.dataset.turnPhase;
      els.container.removeAttribute("aria-busy");
      state.travelling = false;
      popupDockEls.content?.classList.remove("is-switching");
      renderPopupDock(false);
      mascot?.onPopupTurnEnd();
      const focusTarget = popupDockEls.nextBtn && !popupDockEls.nextBtn.disabled ? popupDockEls.nextBtn : popupDockEls.prevBtn;
      focusTarget?.focus({ preventScroll: true });
    }
  }

  async function navigate(destination) {
    const origin = state.isOpen ? state.currentIndex : null;
    const mapEl = document.getElementById("map-lobby");
    setStoryOpen(false);
    hoveredCutout = null;
    els.hoverLabel.hidden = true;
    state.travelling = true;
    clearSpotlight();
    closeEditor();
    els.readerOptions.open = false;
    try {
      await map.travel(origin, destination, () => {
        if (!map.motion.matches && destination === null) mapEl?.classList.add("is-map-entering");
        revealMap();
        if (!map.motion.matches && destination === null) {
          requestAnimationFrame(() => mapEl?.classList.remove("is-map-entering"));
        }
      });
      if (!map.motion.matches && destination !== null) {
        mapEl?.classList.add("is-map-leaving");
        await new Promise((r) => setTimeout(r, 220));
      }
    } finally {
      mapEl?.classList.remove("is-map-leaving", "is-map-entering");
      state.travelling = false;
      if (destination === null) {
        state.isOpen = false;
        revealMap();
        map.center(origin);
        map.focus(origin);
      } else {
        openBook(destination);
      }
    }
  }

  function setMode(nextMode, animateCover = false) {
    const prevMode = state.mode;
    const prevCamPos = camera.position.clone();
    const prevCamTarget = controls.target.clone();
    state.mode = nextMode;
    setPaperImmersive(false);
    updateModeChoices();
    document.body.dataset.mode = nextMode === "book" ? "standard" : nextMode;
    if (nextMode === "paper") {
      camTransition = null;
      worldBackdropGroup.visible = false;
      worldGoal = null;
      hoveredCutout = null;
      els.hoverLabel.hidden = true;
      coverFurniture.position.y = 0;
      popupDockEls.dock?.classList.remove("is-entering");
      if (!coverFurniture.visible) buildRooms("library");
      coverFurniture.visible = true;
      roomGroup.visible = !state.cozyDarkRoom;
      desk.visible = false;
      applyTableAtmosphere();
    } else if (nextMode === "popup") {
      roomGroup.visible = false;
      desk.visible = false;
      coverFurniture.visible = animateCover && state.openProgress < 0.88;
      if (!map.motion.matches) seedWorldSkyFromCurrent();
      worldBackdropGroup.visible = true;
    } else {
      camTransition = null;
      worldBackdropGroup.visible = false;
      worldGoal = null;
      popupDockEls.dock?.classList.remove("is-entering");
    }
    setCameraInteractions(nextMode);
    clearSpotlight();
    if (nextMode !== "book" && webglAvailable) {
      if (!animateCover) state.openProgress = 1;
      if (nextMode === "paper") {
        state.popupProgress = 0;
        theatreGroup.visible = false;
        popupTurnPivot.visible = false;
        preloadNearbyStages(state.currentIndex);
        refreshPrintedSpread();
      } else {
        // Always smoothly unfold the 3D diorama when entering popup mode
        state.popupProgress = map.motion.matches ? 1 : 0;
        rebuildStageVisuals(state.data.stages[state.currentIndex]);
        applyWorldAtmosphere(currentSpread.stage.sceneKey, map.motion.matches);
        if (!map.motion.matches) {
          popupDockEls.dock?.classList.add("is-entering");
          const pose = getPopupCameraPose();
          const comingFromMap = !animateCover && prevMode === "popup";
          const startPos = comingFromMap
            ? new THREE.Vector3(0, pose.pos[1] + 2.2, pose.pos[2] + 3.2)
            : prevCamPos;
          const startTarget = comingFromMap
            ? new THREE.Vector3(0, pose.target[1] - 0.15, pose.target[2])
            : prevCamTarget;
          startPopupCameraGlide(startPos, startTarget, animateCover ? 1320 : 1080);
        } else {
          popupDockEls.dock?.classList.remove("is-entering");
        }
      }
    }
    setStoryOpen(nextMode === "book");
    renderPopupDock(true);
    if (nextMode === "paper") resetCameraForState();
    mascot?.notifyViewChange();
  }

  function updateModeChoices() {
    const selected = webglAvailable ? state.preferredMode : "paper";
    for (const button of els.readingModeButtons) {
      const popup = button.dataset.readingMode === "popup";
      button.setAttribute("aria-pressed", String(button.dataset.readingMode === selected));
      button.disabled = popup && !webglAvailable;
      if (button.disabled) button.title = "อุปกรณ์นี้เปิดโหมด 3D ไม่ได้";
    }
  }

  function chooseReadingMode(mode) {
    if (state.travelling || !webglAvailable || mode === state.preferredMode) return;
    if (state.isOpen && state.mode === "popup" && mode === "paper") {
      transitionPopupToPaper();
      return;
    }
    state.preferredMode = mode;
    try { localStorage.setItem(MODE_KEY, mode); } catch {}
    if (!state.isOpen) {
      updateModeChoices();
      return;
    }
    const quizWasOpen = state.storyOpen && els.storySheet.dataset.lessonSection === "quiz";
    setMode(mode);
    renderPageSelectAndProgress();
    if (quizWasOpen) openReadingPanel("quiz");
  }

  function arrangeBookTable(progress) {
    coverFurniture.position.x = -1.67 * progress;
  }

  function setRoom(roomKey) {
    state.room = roomKey;
    document.querySelectorAll(".room-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.room === roomKey));
    if (state.mode === "popup") {
      if (currentSpread) applyWorldAtmosphere(currentSpread.stage.sceneKey, false);
    } else if (state.mode !== "paper") {
      coverFurniture.visible = false;
      desk.visible = true;
      roomGroup.visible = true;
      buildRooms(roomKey);
    }
  }

  function clearSpotlight() {
    state.spotTarget = null;
    els.spotlightCard.hidden = true;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    updateLighting();
  }

  function activateSpotlight(data) {
    state.spotTarget = data;
    const worldPos = new THREE.Vector3();
    data.targetGroup.getWorldPosition(worldPos);
    worldPos.y += data.focusY || 1.1;
    focusSpot.target.position.copy(worldPos);
    focusSpot.position.set(worldPos.x + 1.2, worldPos.y + 4.2, worldPos.z + 3.4);
    els.spotlightTitle.textContent = data.title;
    els.spotlightNote.textContent = data.note || "";
    els.spotlightCard.hidden = false;
    updateLighting();
    playTone("flip");
    const targetY = 0.45;
    moveCameraTo([worldPos.x * 0.42, 4.35, 8.6], [worldPos.x * 0.42, targetY, worldPos.z * 0.35]);
  }

  // Subtle mouse parallax for locked straight-on popup camera
  const parallaxTarget = { x: 0, y: 0 };
  const parallaxCurrent = { x: 0, y: 0 };
  const popupBasePos = new THREE.Vector3(0, 4.15, 8.4);
  const popupBaseTarget = new THREE.Vector3(0, 1.15, -0.25);
  window.addEventListener("pointermove", (e) => {
    if (map.motion.matches || state.mode !== "popup" || !state.isOpen) {
      parallaxTarget.x = 0;
      parallaxTarget.y = 0;
      return;
    }
    parallaxTarget.x = THREE.MathUtils.clamp((e.clientX / Math.max(1, window.innerWidth)) * 2 - 1, -1, 1);
    parallaxTarget.y = THREE.MathUtils.clamp((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1, -1, 1);
  });
  document.addEventListener("pointerleave", () => {
    parallaxTarget.x = 0;
    parallaxTarget.y = 0;
  });

  /* ================= Raycasting ================= */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let sceneGesture = null;

  function aimRay(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) / rect.width * 2 - 1;
    pointer.y = 1 - (event.clientY - rect.top) / rect.height * 2;
    raycaster.setFromCamera(pointer, camera);
  }

  function canReadPaper() {
    return state.isOpen && state.mode === "paper" && state.openProgress > 0.86 && !state.travelling;
  }

  function popupHotspotAtPointer() {
    return theatreGroup.visible ? raycaster.intersectObjects(interactiveCutouts, false)[0]?.object.userData : null;
  }

  renderer.domElement.addEventListener("pointermove", (e) => {
    if (sceneGesture?.id === e.pointerId && Math.hypot(e.clientX - sceneGesture.x, e.clientY - sceneGesture.y) > 7) {
      sceneGesture.moved = true;
    }
    if (document.body.dataset.view === "cover") {
      aimRay(e);
      renderer.domElement.style.cursor = sceneGesture?.moved ? "grabbing" :
        raycaster.intersectObject(frontCover).length ? "pointer" : "grab";
      return;
    }
    if (canReadPaper()) {
      aimRay(e);
      renderer.domElement.style.cursor = sceneGesture?.moved ? "grabbing" :
        raycaster.intersectObjects(pageMeshes, false).length ? "zoom-in" : "grab";
      return;
    }
    if (!state.isOpen || state.mode !== "popup") {
      els.hoverLabel.hidden = true;
      return;
    }
    aimRay(e);
    const hotspot = popupHotspotAtPointer();
    if (hotspot) {
      hoveredCutout = hotspot;
      els.hoverLabel.textContent = `${hoveredCutout.title} · แตะดูรายละเอียด`;
      els.hoverLabel.style.left = `${e.clientX}px`;
      els.hoverLabel.style.top = `${e.clientY}px`;
      els.hoverLabel.hidden = false;
      renderer.domElement.style.cursor = "pointer";
    } else {
      hoveredCutout = null;
      els.hoverLabel.hidden = true;
      renderer.domElement.style.cursor = "default";
    }
  });

  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.isPrimary && e.button === 0) {
      sceneGesture = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    } else if (sceneGesture) {
      sceneGesture.moved = true;
    }
    state.camGoal = null;
    state.targetGoal = null;
  });

  renderer.domElement.addEventListener("pointerup", (e) => {
    if (sceneGesture?.id !== e.pointerId) return;
    const gesture = sceneGesture;
    sceneGesture = null;
    if (gesture.moved || Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > 7) {
      renderer.domElement.style.cursor = "grab";
      return;
    }
    if (document.body.dataset.view === "cover") {
      aimRay(e);
      if (raycaster.intersectObject(frontCover).length) openFromCover();
      return;
    }
    aimRay(e);
    if (canReadPaper()) {
      const hit = raycaster.intersectObjects(pageMeshes, false)[0];
      if (hit) {
        const leaf = hit.object === leftPageMesh ? "left" : "right";
        openReadingPanel("read", { leaf, opener: null });
      }
      return;
    }
    if (state.isOpen && state.mode === "popup") {
      const hotspot = popupHotspotAtPointer();
      if (hotspot) activateSpotlight(hotspot);
      else if (state.spotTarget) { clearSpotlight(); resetCameraForState(); }
    }
  });
  renderer.domElement.addEventListener("pointercancel", () => { sceneGesture = null; });

  /* ================= Editor Drawer (Removed for clean student UI) ================= */
  function closeEditor() {}

  /* ================= Events ================= */
  els.backCoverBtn.addEventListener("click", returnToMap);
  els.readingModeButtons.forEach((button) => {
    button.addEventListener("click", () => chooseReadingMode(button.dataset.readingMode));
  });
  els.prevBtn.addEventListener("click", () => requestTurn(-1));
  els.nextBtn.addEventListener("click", () => requestTurn(1));
  popupDockEls.prevBtn?.addEventListener("click", () => requestTurn(-1));
  popupDockEls.nextBtn?.addEventListener("click", () => requestTurn(1));
  paperPrev.addEventListener("click", () => requestTurn(-1));
  paperNext.addEventListener("click", () => requestTurn(1));
  paperText.addEventListener("click", () => openReadingPanel("read", { leaf: "left", opener: paperText }));
  paperQuiz.addEventListener("click", () => openReadingPanel("quiz", { opener: paperQuiz }));
  popupDockEls.replayMgBtn?.addEventListener("click", () => openReadingPanel("quiz", { opener: popupDockEls.replayMgBtn }));
  document.getElementById("cover-leaderboard-btn")?.addEventListener("click", () => window.BOOK_AUTH?.openLeaderboard());
  document.getElementById("reader-leaderboard-btn")?.addEventListener("click", () => {
    els.readerOptions.open = false;
    window.BOOK_AUTH?.openLeaderboard();
  });
  document.getElementById("victory-leaderboard-btn")?.addEventListener("click", () => {
    kahootEls.victoryModal?.close();
    window.BOOK_AUTH?.openLeaderboard();
  });
  document.getElementById("cover-teacher-btn")?.addEventListener("click", () => window.BOOK_AUTH?.openTeacherModal());
  document.getElementById("reader-teacher-btn")?.addEventListener("click", () => {
    els.readerOptions.open = false;
    window.BOOK_AUTH?.openTeacherModal();
  });
  document.getElementById("paper-leaf-left").addEventListener("click", () => setReadingLeaf("left"));
  document.getElementById("paper-leaf-right").addEventListener("click", () => setReadingLeaf("right"));
  lightButtons.forEach((button) => button.addEventListener("click", () => {
    setSiteDarkMode(!state.darkTheme);
  }));
  document.getElementById("cover-start-btn").addEventListener("click", openFromCover);
  const fallbackCover = document.getElementById("cover-fallback-btn");
  fallbackCover.hidden = webglAvailable;
  fallbackCover.addEventListener("click", openFromCover);
  document.getElementById("cover-map-btn").addEventListener("click", openMapView);
  document.getElementById("map-cover-btn").addEventListener("click", closeMapToCover);
  document.getElementById("close-book-btn").addEventListener("click", () => closeBookToCover(true));
  els.quizContinueBtn.addEventListener("click", () => {
    stopQuizTimer();
    stopSpeakThai();
    if (state.currentIndex + 1 >= state.data.stages.length) {
      if (firstIncomplete() >= state.data.stages.length) {
        setStoryOpen(false);
        openVictoryModal();
      } else {
        returnToMap();
      }
    } else {
      requestTurn(1);
    }
  });
  els.lessonReadTab.addEventListener("click", () => { setLessonSection("read"); stopQuizTimer(); stopSpeakThai(); });
  els.lessonQuizTab.addEventListener("click", () => { setLessonSection("quiz"); startQuizTimer(state.data.stages[state.currentIndex]); stopSpeakThai(); });

  kahootEls.popupSpeakBtn?.addEventListener("click", () => {
    toggleSpeakThai(getStageReadText(state.data.stages[state.currentIndex]), kahootEls.popupSpeakBtn, "ฟังเสียง");
  });
  kahootEls.sheetSpeakBtn?.addEventListener("click", () => {
    toggleSpeakThai(getStageReadText(state.data.stages[state.currentIndex]), kahootEls.sheetSpeakBtn, "ฟังเสียง");
  });
  kahootEls.quizSpeakBtn?.addEventListener("click", () => {
    toggleSpeakThai(getQuizReadText(state.data.stages[state.currentIndex]), kahootEls.quizSpeakBtn, "ฟังโจทย์");
  });
  kahootEls.sfxBtn?.addEventListener("click", () => {
    state.sfxEnabled = !state.sfxEnabled;
    try { localStorage.setItem(SFX_KEY, state.sfxEnabled ? "1" : "0"); } catch {}
    kahootEls.sfxBtn.setAttribute("aria-pressed", String(state.sfxEnabled));
    kahootEls.sfxBtn.textContent = state.sfxEnabled ? "เสียงเกม: เปิด" : "เสียงเกม: ปิด";
    if (state.sfxEnabled) playTone("click");
  });
  kahootEls.hud?.addEventListener("click", () => {
    if (firstIncomplete() >= state.data.stages.length) openVictoryModal();
    else {
      playTone("click");
      mascot?.reactQuiz(true);
    }
  });
  kahootEls.victoryCloseBtn?.addEventListener("click", () => kahootEls.victoryModal.close());
  kahootEls.victoryMapBtn?.addEventListener("click", () => {
    kahootEls.victoryModal.close();
    returnToMap();
  });
  kahootEls.victoryModal?.addEventListener("click", (e) => {
    if (e.target === kahootEls.victoryModal) kahootEls.victoryModal.close();
  });
  document.addEventListener("click", (event) => {
    if (els.readerOptions.open && !els.readerOptions.contains(event.target)) els.readerOptions.open = false;
  });
  els.pageSelect.addEventListener("change", () => goToStage(Number(els.pageSelect.value)));

  function openToc() {
    if (state.travelling || els.tocModal.open) return;
    renderTocGrid();
    els.readerOptions.open = false;
    els.tocModal.showModal();
    els.tocCloseBtn.focus();
  }
  els.tocOpenBtn.addEventListener("click", openToc);
  document.getElementById("map-toc-btn").addEventListener("click", openToc);
  els.tocCloseBtn.addEventListener("click", () => els.tocModal.close());
  els.tocModal.addEventListener("click", (e) => { if (e.target === els.tocModal) els.tocModal.close(); });

  els.themeBtn.addEventListener("click", () => {
    setSiteDarkMode(!state.darkTheme);
  });

  els.storyToggleBtn.addEventListener("click", () => {
    if (state.storyOpen) closeReadingPanel();
    else openReadingPanel("read", { opener: els.storyToggleBtn });
  });
  els.storyCloseBtn.addEventListener("click", closeReadingPanel);
  els.storySheet.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeReadingPanel();
  });
  els.storySheet.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || state.mode === "book") return;
    const items = [...els.storySheet.querySelectorAll("button:not(:disabled), summary, [tabindex]:not([tabindex='-1'])")]
      .filter((element) => element.getClientRects().length);
    const first = items[0];
    const last = items.at(-1);
    const active = document.activeElement;
    if (!first || (event.shiftKey ? active === first : active === last) || !items.includes(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  });

  els.markReadBtn.addEventListener("click", () => {
    const st = state.data.stages[state.currentIndex];
    if (!st) return;
    if (state.readIds.has(st.id)) state.readIds.delete(st.id);
    else { state.readIds.add(st.id); playTone("ok"); }
    saveProgress();
    els.markReadBtn.classList.toggle("is-read", state.readIds.has(st.id));
    els.markReadBtn.setAttribute("aria-pressed", String(state.readIds.has(st.id)));
    els.markReadLabel.textContent = state.readIds.has(st.id) ? "อ่านแล้ว" : "ทำเครื่องหมายว่าอ่านแล้ว";
    renderPageSelectAndProgress();
  });

  els.fullscreenBtn.addEventListener("click", () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  document.querySelectorAll(".room-btn").forEach((btn) => {
    btn.addEventListener("click", () => setRoom(btn.dataset.room));
  });

  els.spotlightCloseBtn.addEventListener("click", () => { clearSpotlight(); resetCameraForState(); });
  els.spotlightSpeakBtn.addEventListener("click", () => {
    if (state.spotTarget) speakThai(`${state.spotTarget.title}. ${state.spotTarget.note}`);
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (document.body.dataset.view === "cover") frameCover();
    else if (state.isOpen && state.mode !== "book") resetCameraForState();
  });

  window.addEventListener("keydown", (e) => {
    if (els.tocModal.open || (els.storySheet.open && state.mode !== "book") ||
        document.getElementById("leaderboard-modal")?.open ||
        document.getElementById("teacher-modal")?.open ||
        e.target.closest("input, textarea, select, [contenteditable]") || state.travelling) return;
    if (e.key === "Escape") {
      if (els.readerOptions.open) {
        els.readerOptions.open = false;
        els.readerOptions.querySelector("summary").focus();
      }
      clearSpotlight();
    }
    if (els.readerOptions.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.toLowerCase() === "t") openToc();
    if (state.mode === "paper" && state.storyOpen) return;
    if (e.key === "ArrowRight" && state.isOpen) requestTurn(1);
    if (e.key === "ArrowLeft" && state.isOpen) requestTurn(-1);
  });

  /* ================= Render Loop ================= */
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    if (document.hidden) return;
    const dt = clock.getDelta();
    if (document.getElementById("teacher-modal")?.open) {
      coverNeedsRender = true;
      return;
    }
    const t = clock.elapsedTime;
    const view = document.body.dataset.view;
    const isCover = view === "cover";
    const coverMoving = coverNeedsRender || reverseMotion || camTransition || state.camGoal || state.openProgress > 0.002 || state.popupProgress > 0.002;
    if (!webglAvailable || (isCover ? !coverMoving : view !== "book" || state.mode === "book")) return;
    if (state.mode === "paper" && state.storyOpen && state.openProgress > 0.998 && !state.camGoal && !pageTurn && !reverseMotion && !camTransition) return;
    if (isCover) coverNeedsRender = false;
    motes.visible = !isCover && state.mode === "popup";
    const reduce = map.motion.matches;

    if (!reverseMotion) {
      const openTarget = state.isOpen ? 1 : 0;
      const openRate = state.mode === "popup" && state.isOpen && !isCover ? 3.4 : 4.5;
      state.openProgress += (openTarget - state.openProgress) * (reduce ? 1 : 1 - Math.exp(-dt * openRate));
      if (Math.abs(state.openProgress - openTarget) < 0.002) state.openProgress = openTarget;
    }
    if (!reverseMotion && state.mode === "popup" && state.isOpen && !isCover) {
      // Smoothly glide the cover studio table down and crossfade into the book's own sky world
      coverFurniture.visible = state.openProgress < 0.88;
      coverFurniture.position.y = -Math.pow(state.openProgress, 1.6) * 4.8;
      roomGroup.visible = false;
      desk.visible = false;
      worldBackdropGroup.visible = true;
      if (worldGoal) {
        const wAmt = reduce ? 1 : 1 - Math.exp(-dt * 2.4);
        worldSkyUniforms.uTop.value.lerp(worldGoal.skyTop, wAmt);
        worldSkyUniforms.uHorizon.value.lerp(worldGoal.skyHorizon, wAmt);
        worldSkyUniforms.uBottom.value.lerp(worldGoal.skyBottom, wAmt);
        scene.background.lerp(worldGoal.fog, wAmt);
        scene.fog.color.lerp(worldGoal.fog, wAmt);
        hemiLight.color.lerp(worldGoal.hemiSky, wAmt);
        hemiLight.groundColor.lerp(worldGoal.hemiGround, wAmt);
        hemiLight.intensity += (worldGoal.hemiIntensity - hemiLight.intensity) * wAmt;
        keyLight.color.lerp(worldGoal.keyColor, wAmt);
        keyLight.intensity += (worldGoal.keyIntensity - keyLight.intensity) * wAmt;
        motes.material.color.lerp(worldGoal.moteColor, wAmt);
      }
    } else if (!reverseMotion) {
      coverFurniture.position.y = 0;
      if (coverFurniture.visible) arrangeBookTable(state.openProgress);
    }
    coverHinge.rotation.z = state.openProgress * Math.PI;
    coverHinge.position.y = COVER_THICK + PAGE_THICK + 0.04 - state.openProgress * (PAGE_THICK + 0.05);
    leftBlockPivot.visible = state.openProgress > 0.42;
    leftPageMesh.visible = state.openProgress > 0.42;
    ribbon.visible = state.openProgress > 0.3;

    if (!sceneMotion && !reverseMotion) {
      const wantPopup = state.isOpen && state.mode === "popup" && state.openProgress > 0.52;
      const popTarget = wantPopup ? 1 : 0;
      state.popupProgress += (popTarget - state.popupProgress) * (reduce ? 1 : 1 - Math.exp(-dt * 3.0));
      theatreGroup.visible = state.popupProgress > 0.03;
      if (currentSpread && state.mode === "popup") applySpreadFold(currentSpread, state.popupProgress);
      if (state.popupProgress > 0.32 && popupDockEls.dock?.classList.contains("is-entering")) {
        popupDockEls.dock.classList.remove("is-entering");
      }
    } else {
      theatreGroup.visible = true;
    }

    const time = reduce ? 0 : t;
    animatedItems.forEach((item) => {
      item.group.position.y = item.baseY + Math.sin(time * 1.9 + item.phase) * item.amp;
    });
    hangingLanterns.forEach((p) => {
      p.rotation.z = Math.sin(time * 1.1 + p.userData.phase) * 0.06;
    });
    if (motes.visible && !reduce) {
      const mpos = moteGeo.attributes.position;
      for (let i = 0; i < moteCount; i++) {
        let y = mpos.getY(i) + Math.min(dt, 0.05) * 0.14;
        if (y > 5.0) y = 0.5;
        mpos.setY(i, y);
      }
      mpos.needsUpdate = true;
    }

    const lockedPopup = view === "book" && state.mode === "popup";
    const lockedPaper = view === "book" && state.mode === "paper";
    if (reverseMotion) {
      // Handled smoothly inside closeBookToCover / transitionPopupToPaper
    } else if (lockedPopup) {
      const pose = getPopupCameraPose();
      if (camTransition && !reduce) {
        const p = Math.min(1, Math.max(0, (performance.now() - camTransition.start) / camTransition.duration));
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const toP = camTransition.toPos || new THREE.Vector3(...pose.pos);
        const toT = camTransition.toTarget || new THREE.Vector3(...pose.target);
        popupBasePos.lerpVectors(camTransition.fromPos, toP, ease);
        popupBaseTarget.lerpVectors(camTransition.fromTarget, toT, ease);
        if (p >= 1) camTransition = null;
      } else {
        camTransition = null;
        const goalPos = state.camGoal || new THREE.Vector3(...pose.pos);
        const goalTgt = state.targetGoal || new THREE.Vector3(...pose.target);
        const cAmt = reduce ? 1 : 1 - Math.exp(-dt * 4.5);
        popupBasePos.lerp(goalPos, cAmt);
        popupBaseTarget.lerp(goalTgt, cAmt);
        if (state.camGoal && popupBasePos.distanceTo(state.camGoal) < 0.04) {
          state.camGoal = null;
          state.targetGoal = null;
        }
      }
      const pAmt = reduce ? 1 : 1 - Math.exp(-dt * 6.0);
      parallaxCurrent.x += ((reduce ? 0 : parallaxTarget.x) - parallaxCurrent.x) * pAmt;
      parallaxCurrent.y += ((reduce ? 0 : parallaxTarget.y) - parallaxCurrent.y) * pAmt;
      camera.position.set(
        popupBasePos.x + parallaxCurrent.x * 0.42,
        popupBasePos.y - parallaxCurrent.y * 0.18,
        popupBasePos.z
      );
      camera.lookAt(popupBaseTarget);
    } else if (lockedPaper) {
      if (camTransition && !reduce) {
        const p = Math.min(1, Math.max(0, (performance.now() - camTransition.start) / camTransition.duration));
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        camera.position.lerpVectors(camTransition.fromPos, camTransition.toPos, ease);
        controls.target.lerpVectors(camTransition.fromTarget, camTransition.toTarget, ease);
        if (p >= 1) camTransition = null;
      } else {
        const pose = getPaperCameraPose();
        const goalPos = state.camGoal || new THREE.Vector3(...pose.pos);
        const goalTgt = state.targetGoal || new THREE.Vector3(...pose.target);
        const cAmt = reduce ? 1 : 1 - Math.exp(-dt * 6.5);
        camera.position.lerp(goalPos, cAmt);
        controls.target.lerp(goalTgt, cAmt);
        if (state.camGoal && camera.position.distanceTo(state.camGoal) < 0.03) {
          camera.position.copy(goalPos);
          controls.target.copy(goalTgt);
          state.camGoal = null;
          state.targetGoal = null;
        }
      }
      camera.lookAt(controls.target);
    } else {
      if (camTransition && !reduce) {
        const p = Math.min(1, Math.max(0, (performance.now() - camTransition.start) / camTransition.duration));
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        camera.position.lerpVectors(camTransition.fromPos, camTransition.toPos, ease);
        controls.target.lerpVectors(camTransition.fromTarget, camTransition.toTarget, ease);
        camera.lookAt(controls.target);
        if (p >= 1) {
          camTransition = null;
          if (controls.enabled) controls.update();
        }
      } else {
        if (state.camGoal && state.targetGoal) {
          const amount = reduce ? 1 : 1 - Math.exp(-dt * 4.2);
          camera.position.lerp(state.camGoal, amount);
          controls.target.lerp(state.targetGoal, amount);
          if (camera.position.distanceTo(state.camGoal) < 0.05) {
            state.camGoal = null;
            state.targetGoal = null;
          }
        }
        if (controls.enabled) controls.update();
      }
    }
    updateCoverFraming(isCover, reduce ? 1 : 1 - Math.exp(-dt * 6));
    if (view === "book" && state.mode === "paper") {
      animatePageTurn(performance.now());
      placePaperCorners();
    }
    renderer.render(scene, camera);
  }

  /* ================= Interactive Mascot ("น้องมังคุด") ================= */
  const mascotToggleButtons = [
    document.getElementById("cover-mascot-btn"),
    document.getElementById("mascot-toggle-btn")
  ].filter(Boolean);
  const mascotProjVec = new THREE.Vector3();

  function projectWorldPoint(wx, wy, wz) {
    mascotProjVec.set(wx, wy, wz).project(camera);
    return {
      x: (mascotProjVec.x + 1) * window.innerWidth * 0.5,
      y: (1 - mascotProjVec.y) * window.innerHeight * 0.5
    };
  }

  function getMascotHabitat() {
    const view = document.body.dataset.view;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (view === "book" && webglAvailable && state.mode === "popup") {
      const left = projectWorldPoint(-2.55, STAGE_Y, 1.32);
      const right = projectWorldPoint(2.55, STAGE_Y, 1.32);
      const dockTop = popupDockEls.dock && !popupDockEls.dock.hidden
        ? popupDockEls.dock.getBoundingClientRect().top
        : vh - 20;
      const floorY = Math.min(dockTop - 8, (left.y + right.y) * 0.5);
      return {
        mode: "popup",
        floorY: Math.max(160, floorY),
        minX: Math.max(46, left.x),
        maxX: Math.min(vw - 46, right.x),
        pageLeftX: Math.max(46, left.x),
        pageRightX: Math.min(vw - 46, right.x),
        scale: vw < 560 ? 0.8 : 0.92
      };
    }
    if (view === "book" && webglAvailable && state.mode === "paper") {
      const left = projectWorldPoint(-2.72, STAGE_Y, 1.52);
      const right = projectWorldPoint(2.72, STAGE_Y, 1.52);
      const floorY = Math.min(vh - 76, (left.y + right.y) * 0.5);
      return {
        mode: "paper",
        floorY: Math.max(160, floorY),
        minX: Math.max(46, left.x),
        maxX: Math.min(vw - 46, right.x),
        pageLeftX: Math.max(46, left.x),
        pageRightX: Math.min(vw - 46, right.x),
        scale: vw < 560 ? 0.82 : 0.92
      };
    }
    return {
      mode: view || "cover",
      floorY: vh - 14,
      minX: 48,
      maxX: Math.max(60, vw - 48),
      pageLeftX: 48,
      pageRightX: Math.max(60, vw - 48),
      scale: vw < 560 ? 0.85 : 1
    };
  }

  function syncMascotToggleButtons(isShown) {
    mascotToggleButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(isShown));
      btn.textContent = isShown ? "ซ่อนน้องมังคุด" : "แสดงน้องมังคุด";
    });
  }

  const mascot = window.MangosteenMascot?.create({
    getHabitat: getMascotHabitat,
    onVisibilityChange: syncMascotToggleButtons
  });
  if (mascot) {
    window.__mascot = mascot;
    syncMascotToggleButtons(mascot.isVisible());
    mascotToggleButtons.forEach((btn) => {
      btn.addEventListener("click", () => mascot.toggleVisible());
    });
  }

  function resetGameProgress(confirmFirst = true) {
    if (confirmFirst && !window.confirm("ต้องการรีเซ็ตคะแนน ดาว และเริ่มตอบคำถามใหม่ตั้งแต่ด่าน 1 ใช่ไหม?")) return;
    stopQuizTimer();
    stopSpeakThai();
    try {
      localStorage.removeItem(PROGRESS_KEY);
      localStorage.removeItem(LEGACY_READ_KEY);
    } catch {}
    state.readIds.clear();
    state.stars = Object.create(null);
    state.mistakes = Object.create(null);
    state.stageScores = Object.create(null);
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.currentIndex = 0;
    state.lastStageId = "";
    state.lastVisitedAt = 0;
    if (els.readerOptions) els.readerOptions.open = false;
    if (kahootEls.victoryModal?.open) kahootEls.victoryModal.close();
    if (els.storySheet?.open) setStoryOpen(false);
    renderKahootHud();
    renderStorySheet();
    renderPageSelectAndProgress();
    renderPopupDock(true);
    renderMap();
    const coverBtn = document.getElementById("cover-start-btn");
    if (coverBtn?.firstChild) coverBtn.firstChild.nodeValue = "เปิดหนังสือ ";
    if (state.isOpen && webglAvailable) {
      if (state.mode === "popup") rebuildStageVisuals(state.data.stages[0]);
      else if (state.mode === "paper") refreshPrintedSpread();
    }
    playTone("open");
    saveProgress();
    mascot?.notifyViewChange();
  }

  document.getElementById("reset-progress-btn")?.addEventListener("click", () => resetGameProgress(true));
  document.getElementById("cover-reset-btn")?.addEventListener("click", () => resetGameProgress(true));
  document.getElementById("reader-profile-btn")?.addEventListener("click", () => {
    els.readerOptions.open = false;
    window.BOOK_AUTH?.openProfileEditor();
  });
  document.getElementById("reader-logout-btn")?.addEventListener("click", () => {
    els.readerOptions.open = false;
    window.BOOK_AUTH?.signOut();
  });

  function init() {
    const params = new URLSearchParams(window.location.search);
    const shouldReset = params.get("reset") === "1";
    const stageParam = Number.parseInt(params.get("stage") || "", 10);
    const openParam = params.get("open") || "";
    const modeParam = params.get("mode") || "";

    if (shouldReset) {
      resetGameProgress(false);
    }
    if (modeParam === "paper" || modeParam === "popup") {
      state.preferredMode = modeParam;
      try { localStorage.setItem(MODE_KEY, modeParam); } catch {}
    }

    const hasStageJump = Number.isInteger(stageParam) && stageParam >= 1 && stageParam <= state.data.stages.length;
    if (hasStageJump) {
      const targetIdx = stageParam - 1;
      for (let i = 0; i < targetIdx; i++) {
        const prior = state.data.stages[i];
        state.readIds.add(prior.id);
        if (hasChallenge(prior) && !state.stars[prior.id]) {
          state.stars[prior.id] = 3;
          state.stageScores[prior.id] = 1000;
          state.score += 1000;
        }
      }
      saveProgress();
    }
    if (shouldReset || hasStageJump || openParam || modeParam) {
      try { window.history.replaceState({}, "", window.location.pathname); } catch {}
    }
    if (!webglAvailable) buildRooms(state.room);
    if (kahootEls.sfxBtn) {
      kahootEls.sfxBtn.setAttribute("aria-pressed", String(state.sfxEnabled));
      kahootEls.sfxBtn.textContent = state.sfxEnabled ? "เสียงเกม: เปิด" : "เสียงเกม: ปิด";
    }
    renderKahootHud();
    renderCoverText();
    setSiteDarkMode(true);
    for (const [id, kind] of [["map-temple", "chedi"], ["map-lotus", "lotus"], ["map-lantern", "palm"]]) {
      const el = document.getElementById(id);
      if (el) el.src = window.BOOK_ARTWORK.getCutoutTexture(kind).image.toDataURL("image/png");
    }
    if (hasStageJump) {
      openBook(stageParam - 1, false);
      if (openParam === "quiz") {
        openReadingPanel("quiz");
      }
    } else {
      showCover(false);
    }
    animate();

    if (document.fonts && document.fonts.ready) {
      Promise.all([
        document.fonts.load('400 24px "IBM Plex Sans Thai"').catch(() => null),
        document.fonts.load('700 24px "IBM Plex Sans Thai"').catch(() => null),
        document.fonts.load('400 24px "TH SarabunPSK"').catch(() => null),
        document.fonts.load('700 24px "TH SarabunPSK"').catch(() => null),
        document.fonts.ready
      ]).then(() => {
        renderCoverText();
        refreshPrintedSpread();
        if (state.isOpen && state.mode === "popup" && webglAvailable) rebuildStageVisuals(state.data.stages[state.currentIndex]);
      });
    }
  }

  init();
})();
