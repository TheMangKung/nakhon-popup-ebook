/**
 * auth.js — Supabase Google Sign-In Gate + Student Registration Form + Cloud Progress Sync
 * Flow:
 *   1) Not signed in  -> Full-screen "เข้าสู่ระบบด้วย Google" gate BEFORE Cover Lobby
 *   2) Signed in, no row in public.student_profiles -> Form: ชื่อ-นามสกุล / ชั้น / เลขที่ / โรงเรียน
 *   3) Signed in & profile saved -> Hydrate cloud progress, update student pill, enter Cover Lobby
 */
(() => {
  const SUPABASE_URL = "https://qqthouuusyiwrqnpmhqc.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_AyZMJE1pRyUmqCKyACGmzQ_O5TDODCj";
  const PROGRESS_KEY = "nakhon_popup_ebook_game_v1";

  const gate = document.getElementById("auth-gate");
  const authCard = gate?.querySelector(".auth-card");
  const stepper = document.getElementById("auth-stepper");
  const stepInd1 = document.getElementById("auth-step-ind-1");
  const stepInd2 = document.getElementById("auth-step-ind-2");
  const stepLoading = document.getElementById("auth-step-loading");
  const stepLogin = document.getElementById("auth-step-login");
  const stepProfile = document.getElementById("auth-step-profile");
  const profileHeading = document.getElementById("auth-profile-heading");
  const googleBtn = document.getElementById("auth-google-btn");
  const authTeacherBtn = document.getElementById("auth-teacher-btn");
  const loginError = document.getElementById("auth-login-error");
  const profileForm = document.getElementById("auth-profile-form");
  const profileEmail = document.getElementById("auth-account-email");
  const switchAccountBtn = document.getElementById("auth-switch-account-btn");
  const inputName = document.getElementById("auth-full-name");
  const inputGrade = document.getElementById("auth-grade");
  const inputNo = document.getElementById("auth-student-no");
  const inputSchool = document.getElementById("auth-school");
  const PROFILE_FIELDS = [
    { input: inputName, err: document.getElementById("auth-full-name-err"), msg: "กรุณากรอกชื่อ-นามสกุล" },
    { input: inputGrade, err: document.getElementById("auth-grade-err"), msg: "กรุณากรอกชั้น" },
    { input: inputNo, err: document.getElementById("auth-student-no-err"), msg: "กรุณากรอกเลขที่" },
    { input: inputSchool, err: document.getElementById("auth-school-err"), msg: "กรุณากรอกโรงเรียน" }
  ];
  const profileError = document.getElementById("auth-profile-error");
  const submitBtn = document.getElementById("auth-submit-btn");
  const editActions = document.getElementById("auth-edit-actions");
  const cancelEditBtn = document.getElementById("auth-cancel-edit-btn");
  const logoutBtn = document.getElementById("auth-logout-btn");
  const coverProfilePill = document.getElementById("student-profile-pill");

  // Leaderboard & Teacher Dashboard modal elements
  const lbModal = document.getElementById("leaderboard-modal");
  const lbBody = document.getElementById("leaderboard-body");
  const lbRefreshBtn = document.getElementById("leaderboard-refresh-btn");
  const lbCloseBtn = document.getElementById("leaderboard-close-btn");

  const teacherModal = document.getElementById("teacher-modal");
  const teacherCloseBtn = document.getElementById("teacher-close-btn");
  const teacherForm = document.getElementById("teacher-passcode-form");
  const teacherPassInput = document.getElementById("teacher-passcode-input");
  const teacherUnlockBtn = document.getElementById("teacher-unlock-btn");
  const teacherError = document.getElementById("teacher-error");
  const teacherDashboard = document.getElementById("teacher-dashboard");
  const teacherStats = document.getElementById("teacher-stats");
  const teacherSearch = document.getElementById("teacher-search-input");
  const teacherRefreshBtn = document.getElementById("teacher-refresh-btn");
  const teacherExportBtn = document.getElementById("teacher-export-btn");
  const teacherLockBtn = document.getElementById("teacher-lock-btn");
  const teacherTableBody = document.getElementById("teacher-table-body");

  // Teacher 2-Tab & Full Book CMS v2 Editor elements
  const teacherTabScores = document.getElementById("teacher-tab-scores");
  const teacherTabEditor = document.getElementById("teacher-tab-editor");
  const teacherPanelScores = document.getElementById("teacher-panel-scores");
  const teacherPanelEditor = document.getElementById("teacher-panel-editor");
  const teUnsavedBadge = document.getElementById("te-unsaved-badge");
  const teBookTitle = document.getElementById("te-book-title");
  const teBookSubtitle = document.getElementById("te-book-subtitle");
  const teExportJsonBtn = document.getElementById("te-export-json-btn");
  const teImportJsonBtn = document.getElementById("te-import-json-btn");
  const teImportJsonFile = document.getElementById("te-import-json-file");
  const teStageCountLabel = document.getElementById("te-stage-count-label");
  const teStageSearch = document.getElementById("te-stage-search");
  const teCategoryFilter = document.getElementById("te-category-filter");
  const teAddPageBtn = document.getElementById("te-add-page-btn");
  const teDupPageBtn = document.getElementById("te-dup-page-btn");
  const teStageList = document.getElementById("te-stage-list");
  const teEditedCount = document.getElementById("te-edited-count");
  const teStageBadge = document.getElementById("te-stage-badge");
  const teStageCategory = document.getElementById("te-stage-category");
  const teMoveUpBtn = document.getElementById("te-move-up-btn");
  const teMoveDownBtn = document.getElementById("te-move-down-btn");
  const teResetPageBtn = document.getElementById("te-reset-page-btn");
  const teDeletePageBtn = document.getElementById("te-delete-page-btn");
  const teEditorForm = document.getElementById("te-editor-form");
  const teCategory = document.getElementById("te-category");
  const teCategoryDatalist = document.getElementById("te-category-datalist");
  const teRenameCatBtn = document.getElementById("te-rename-cat-btn");
  const teSectionLabel = document.getElementById("te-section-label");
  const tePageType = document.getElementById("te-page-type");
  const teTitle = document.getElementById("te-title");
  const teSubtitle = document.getElementById("te-subtitle");
  const teQuote = document.getElementById("te-quote");
  const teBody = document.getElementById("te-body");
  const teBullets = document.getElementById("te-bullets");
  const teSource = document.getElementById("te-source");
  const teImgPreview = document.getElementById("te-img-preview");
  const teImgEmpty = document.getElementById("te-img-empty");
  const teImgFile = document.getElementById("te-img-file");
  const teImgUploadBtn = document.getElementById("te-img-upload-btn");
  const teImgRemoveBtn = document.getElementById("te-img-remove-btn");
  const teImgHidden = document.getElementById("te-img-hidden");
  const teSceneKey = document.getElementById("te-scene-key");
  const teMatColor = document.getElementById("te-mat-color");
  const teMatColorHex = document.getElementById("te-mat-color-hex");
  const teHotspotsList = document.getElementById("te-hotspots-list");
  const teAddHotspotBtn = document.getElementById("te-add-hotspot-btn");
  const teChallengeBtns = Array.from(document.querySelectorAll("[data-te-challenge]"));
  const teOptCountBtns = Array.from(document.querySelectorAll("[data-te-opt-count]"));
  const teMinigameNote = document.getElementById("te-minigame-note");
  const teQuizFields = document.getElementById("te-quiz-fields");
  const teQuizPrompt = document.getElementById("te-quiz-prompt");
  const teQuizOpts = [0, 1, 2, 3].map((i) => document.getElementById(`te-quiz-opt-${i}`));
  const teQuizExplain = document.getElementById("te-quiz-explain");
  const teStatus = document.getElementById("te-status");
  const teResetAllBtn = document.getElementById("te-reset-all-btn");
  const teSaveBtn = document.getElementById("te-save-btn");

  // Live Split-View Mini-Word Studio elements
  const teacherCard = teacherModal?.querySelector(".teacher-card");
  const teFmtBoldBtn = document.getElementById("te-fmt-bold-btn");
  const teFmtItalicBtn = document.getElementById("te-fmt-italic-btn");
  const teFmtBreakBtn = document.getElementById("te-fmt-break-btn");
  const tePreviewBtns = Array.from(document.querySelectorAll("[data-te-preview]"));
  const tePreviewBookWrap = document.getElementById("te-preview-book-wrap");
  const tePreviewDockWrap = document.getElementById("te-preview-dock-wrap");
  const teFontScale = document.getElementById("te-font-scale");
  const teAlignBtns = Array.from(document.querySelectorAll("[data-te-align]"));
  const teValignBtns = Array.from(document.querySelectorAll("[data-te-valign]"));
  const teQuoteSide = document.getElementById("te-quote-side");
  const teColorTitle = document.getElementById("te-color-title");
  const teColorBody = document.getElementById("te-color-body");
  const teColorAccent = document.getElementById("te-color-accent");
  const teResetLayoutBtn = document.getElementById("te-reset-layout-btn");
  const tePreviewStage = teacherModal?.querySelector(".te-preview-stage");
  const tePreviewCanvas = document.getElementById("te-preview-canvas");
  const teImgOverlay = document.getElementById("te-img-overlay");
  const teImgResizeHandle = document.getElementById("te-img-resize-handle");
  const tePreviewOverflow = document.getElementById("te-preview-overflow");
  const teImgModeBtns = Array.from(document.querySelectorAll("[data-te-img-mode]"));
  const teImgWidthRange = document.getElementById("te-img-width-range");
  const teImgWidthVal = document.getElementById("te-img-width-val");
  const teImgLeftBtn = document.getElementById("te-img-left-btn");
  const teImgRightBtn = document.getElementById("te-img-right-btn");
  const teImgCenterBtn = document.getElementById("te-img-center-btn");
  const tePdChip = document.getElementById("te-pd-chip");
  const tePdPage = document.getElementById("te-pd-page");
  const tePdTitle = document.getElementById("te-pd-title");
  const tePdSubtitle = document.getElementById("te-pd-subtitle");
  const tePdQuote = document.getElementById("te-pd-quote");
  const tePdBody = document.getElementById("te-pd-body");
  const tePdSource = document.getElementById("te-pd-source");
  const tePdHotspots = document.getElementById("te-pd-hotspots");

  const cloneObj = (o) => JSON.parse(JSON.stringify(o));
  const MAX_BOOK_PAGES = 60;
  const normalizePaperLayout = (raw) => window.BOOK_ARTWORK?.normalizePaperLayout
    ? window.BOOK_ARTWORK.normalizePaperLayout(raw)
    : {
        fontScale: "auto", textAlign: "left", quoteSide: "auto",
        titleColor: "#31233c", bodyColor: "#31233c", accentColor: "#705280",
        image: { mode: "auto", side: 1, x: 0.5, y: 0.58, width: 0.56 }
      };

  let client = null;
  let currentSession = null;
  let currentProfile = null;
  let syncTimer = 0;
  let pendingProgress = null;
  let editingExisting = false;
  let teacherPasscode = "";
  let teacherRows = [];
  let cloudOverrides = {};
  let draftBook = null;
  let cloudBookSnapshot = "";
  let editorBaseBook = null;
  let sharedSaveBusy = false;
  let lastSharedNotice = "";
  let snapshotStageImages = {};
  let snapshotExtraImages = new Map();
  let cloudStageImages = {};
  let draftStageImages = {};
  let selectedStageId = "";
  let activeChallengeMode = "none";
  let activeOptCount = 4;
  let activeTeacherTab = "scores";
  let activePreviewMode = "book";
  let previewRaf = 0;
  let lastPreviewMeta = { imageRect: null, regions: [] };
  let lastFocusedTextEl = null;
  let imgDragState = null;
  let justDraggedOverlay = false;

  function setFieldError(input, errEl, message) {
    if (input) {
      input.classList.toggle("is-invalid", Boolean(message));
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    if (errEl) {
      errEl.textContent = message || "";
      errEl.hidden = !message;
    }
  }

  function clearAllFieldErrors() {
    PROFILE_FIELDS.forEach(({ input, err }) => setFieldError(input, err, ""));
  }

  function showStep(step) {
    if (!gate) return;
    gate.classList.remove("is-leaving");
    gate.hidden = false;
    authCard?.classList.toggle("is-profile-step", step === "profile");
    stepLoading.hidden = step !== "loading";
    stepLogin.hidden = step !== "login";
    stepProfile.hidden = step !== "profile";
    if (stepper && stepInd1 && stepInd2) {
      if (step === "loading" || (step === "profile" && (editingExisting || currentProfile))) {
        stepper.hidden = true;
      } else if (step === "login") {
        stepper.hidden = false;
        stepInd1.classList.add("is-active");
        stepInd1.classList.remove("is-done");
        stepInd1.setAttribute("aria-current", "step");
        stepInd2.classList.remove("is-active", "is-done");
        stepInd2.removeAttribute("aria-current");
      } else if (step === "profile") {
        stepper.hidden = false;
        stepInd1.classList.remove("is-active");
        stepInd1.classList.add("is-done");
        stepInd1.removeAttribute("aria-current");
        stepInd2.classList.add("is-active");
        stepInd2.classList.remove("is-done");
        stepInd2.setAttribute("aria-current", "step");
      }
    }
    clearAllFieldErrors();
    if (loginError) loginError.hidden = true;
    if (profileError) profileError.hidden = true;
  }

  function showError(el, message) {
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
  }

  function hideGate() {
    editingExisting = false;
    if (!gate || gate.hidden) return;
    const reduce = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
    if (reduce) {
      gate.classList.remove("is-leaving");
      gate.hidden = true;
      return;
    }
    gate.classList.add("is-leaving");
    window.setTimeout(() => {
      if (gate.classList.contains("is-leaving")) {
        gate.hidden = true;
        gate.classList.remove("is-leaving");
      }
    }, 310);
  }

  function readLocalProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null");
      if (raw && typeof raw === "object") return raw;
    } catch {}
    return { read: [], stars: {}, mistakes: {}, stageScores: {}, score: 0, streak: 0, bestStreak: 0 };
  }

  function sumStars(starsObj) {
    if (!starsObj || typeof starsObj !== "object") return 0;
    return Object.values(starsObj).reduce((acc, v) => acc + (Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0), 0);
  }

  function updateStudentPill() {
    if (!coverProfilePill) return;
    if (!currentProfile) {
      coverProfilePill.hidden = true;
      coverProfilePill.textContent = "";
      return;
    }
    const shortName = currentProfile.full_name.trim().split(/\s+/)[0] || currentProfile.full_name;
    coverProfilePill.textContent = `${shortName} · ${currentProfile.grade}`;
    coverProfilePill.title = `${currentProfile.full_name} (${currentProfile.grade} เลขที่ ${currentProfile.student_no} · ${currentProfile.school}) — กดเพื่อแก้ไขหรือออกจากระบบ`;
    coverProfilePill.hidden = false;
  }

  function populateForm(profile, session) {
    const metaName = session?.user?.user_metadata?.full_name || session?.user?.user_metadata?.name || "";
    profileEmail.textContent = session?.user?.email || profile?.email || "";
    inputName.value = profile?.full_name || metaName || "";
    inputGrade.value = profile?.grade || "";
    inputNo.value = profile?.student_no || "";
    inputSchool.value = profile?.school || "";
    editActions.hidden = !profile;
    if (profileHeading) profileHeading.textContent = profile ? "แก้ไขข้อมูลนักเรียน" : "กรอกข้อมูลนักเรียน";
    submitBtn.textContent = profile ? "บันทึกการแก้ไข" : "เริ่มอ่านหนังสือ";
  }

  function formatAuthError(err) {
    const msg = String(err?.message || err || "");
    if (/provider is not enabled|Unsupported provider/i.test(msg)) {
      return "ยังไม่ได้เปิดใช้งาน Google Login ใน Supabase Dashboard — กรุณาไปที่ Authentication → Sign In / Providers → Google แล้วใส่ Client ID / Client Secret ให้เรียบร้อยก่อนนะครับ";
    }
    if (/redirect|origin|not allowed/i.test(msg)) {
      return "URL ของเว็บยังไม่ได้รับอนุญาตใน Supabase Redirect URLs — กรุณาเพิ่ม URL นี้ใน Authentication → URL Configuration";
    }
    return `เกิดข้อผิดพลาดในการเข้าสู่ระบบ: ${msg}`;
  }

  async function loadProfileForSession(session) {
    currentSession = session;
    if (!session?.user) {
      currentProfile = null;
      updateStudentPill();
      showStep("login");
      return;
    }

    try {
      const { data, error } = await client
        .from("student_profiles")
        .select("user_id, email, full_name, grade, student_no, school, score, stars_total, best_streak, progress")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (error) throw error;

      if (data && data.full_name && data.grade && data.student_no && data.school) {
        currentProfile = data;
        updateStudentPill();
        const resetAt = await fetchProgressResetAt().catch(() => 0);
        if (resetAt > (Number(data.progress?.resetAt) || 0)) {
          if ((Number(readLocalProgress().resetAt) || 0) < resetAt) {
            window.BOOK_APPLY_CLOUD_PROGRESS?.(emptyProgressForRound(resetAt));
          }
          syncProgress(readLocalProgress());
        } else if (data.progress && typeof data.progress === "object" && Object.keys(data.progress).length > 0) {
          window.BOOK_APPLY_CLOUD_PROGRESS?.(data.progress);
        }
        if (!editingExisting) hideGate();
        return;
      }

      // First-time student: ask for ชื่อ-สกุล / ชั้น / เลขที่ / โรงเรียน
      currentProfile = null;
      updateStudentPill();
      populateForm(null, session);
      showStep("profile");
      setTimeout(() => inputName?.focus({ preventScroll: true }), 60);
    } catch (err) {
      populateForm(currentProfile, session);
      showStep("profile");
      showError(profileError, `ไม่สามารถโหลดข้อมูลนักเรียนได้: ${err?.message || err}`);
    }
  }

  async function handleGoogleLogin() {
    if (!client) {
      showError(loginError, "ยังเชื่อมต่อระบบ Supabase ไม่สำเร็จ กรุณารีเฟรชหน้าเว็บ");
      return;
    }
    googleBtn.disabled = true;
    loginError.hidden = true;
    try {
      const redirectTo = `${window.location.origin}${window.location.pathname}`;
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { prompt: "select_account" }
        }
      });
      if (error) throw error;
    } catch (err) {
      googleBtn.disabled = false;
      showError(loginError, formatAuthError(err));
    }
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    if (!client || !currentSession?.user) {
      showStep("login");
      return;
    }

    const full_name = inputName.value.trim();
    const grade = inputGrade.value.trim();
    const student_no = inputNo.value.trim();
    const school = inputSchool.value.trim();

    let firstInvalid = null;
    PROFILE_FIELDS.forEach(({ input, err, msg }) => {
      const empty = !input?.value.trim();
      setFieldError(input, err, empty ? msg : "");
      if (empty && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) {
      profileError.hidden = true;
      firstInvalid.focus({ preventScroll: true });
      return;
    }

    submitBtn.disabled = true;
    profileError.hidden = true;
    const progress = pendingProgress || readLocalProgress();
    const payload = {
      user_id: currentSession.user.id,
      email: currentSession.user.email || "",
      full_name,
      grade,
      student_no,
      school,
      score: Math.max(0, Math.round(Number(progress.score) || 0)),
      stars_total: sumStars(progress.stars),
      best_streak: Math.max(0, Math.round(Number(progress.bestStreak) || 0)),
      progress
    };

    try {
      const { data, error } = await client
        .from("student_profiles")
        .upsert(payload, { onConflict: "user_id" })
        .select("user_id, email, full_name, grade, student_no, school, score, stars_total, best_streak, progress")
        .single();

      if (error) throw error;
      currentProfile = data;
      updateStudentPill();
      hideGate();
    } catch (err) {
      showError(profileError, `บันทึกข้อมูลไม่สำเร็จ: ${err?.message || err}`);
    } finally {
      submitBtn.disabled = false;
    }
  }

  async function signOut() {
    clearTimeout(syncTimer);
    pendingProgress = null;
    editingExisting = false;
    if (client) {
      try { await client.auth.signOut(); } catch {}
    }
    currentSession = null;
    currentProfile = null;
    updateStudentPill();
    showStep("login");
  }

  function openProfileEditor() {
    if (!currentSession?.user) {
      showStep("login");
      return;
    }
    editingExisting = true;
    populateForm(currentProfile, currentSession);
    showStep("profile");
  }

  async function fetchProgressResetAt() {
    const { data, error } = await client.from("book_content_overrides")
      .select("reset_at:stage_overrides->>__progressResetAt").eq("id", 1).maybeSingle();
    if (error) throw error;
    return Number(data?.reset_at) || 0;
  }

  function emptyProgressForRound(resetAt) {
    return { resetAt, read: [], stars: {}, mistakes: {}, stageScores: {}, score: 0,
      streak: 0, bestStreak: 0, lastStageId: "", lastVisitedAt: 0 };
  }

  async function checkProgressRound(progress) {
    const resetAt = await fetchProgressResetAt();
    if (resetAt <= (Number(progress?.resetAt) || 0)) return false;
    const local = readLocalProgress();
    if ((Number(local.resetAt) || 0) >= resetAt) {
      syncProgress(local);
      return true;
    }
    const empty = emptyProgressForRound(resetAt);
    window.BOOK_APPLY_CLOUD_PROGRESS?.(empty);
    syncProgress(empty);
    return true;
  }

  function syncProgress(progress) {
    pendingProgress = progress;
    if (!client || !currentSession?.user || !currentProfile) return;
    clearTimeout(syncTimer);
    syncTimer = window.setTimeout(async () => {
      const latest = pendingProgress;
      if (!latest || !currentSession?.user || !currentProfile) return;
      try {
        if (await checkProgressRound(latest)) return;
        const { data: existing, error: readError } = await client
          .from("student_profiles").select("progress")
          .eq("user_id", currentSession.user.id).maybeSingle();
        if (readError) throw readError;
        if (Number(existing?.progress?.resetAt) > (Number(latest.resetAt) || 0)) {
          pendingProgress = null;
          window.BOOK_APPLY_CLOUD_PROGRESS?.(existing.progress);
          return;
        }
        await client
          .from("student_profiles")
          .update({
            score: Math.max(0, Math.round(Number(latest.score) || 0)),
            stars_total: sumStars(latest.stars),
            best_streak: Math.max(0, Math.round(Number(latest.bestStreak) || 0)),
            progress: latest
          })
          .eq("user_id", currentSession.user.id);
      } catch {}
    }, 450);
  }

  function checkVisibleProgressRound() {
    if (!client || !currentProfile || document.hidden) return;
    checkProgressRound(readLocalProgress()).catch(() => {});
  }
  document.addEventListener("visibilitychange", checkVisibleProgressRound);
  window.setInterval(checkVisibleProgressRound, 30000);

  function requireClientSession() {
    if (!client || !currentSession?.user) {
      showStep("login");
      return false;
    }
    return true;
  }

  async function refreshLeaderboard() {
    if (!lbBody || !requireClientSession()) return;
    lbBody.innerHTML = '<div class="lb-empty">กำลังโหลดอันดับ...</div>';
    try {
      const { data, error } = await client.rpc("get_leaderboard", { limit_rows: 10 });
      if (error) throw error;
      if (!Array.isArray(data) || !data.length) {
        lbBody.innerHTML = '<div class="lb-empty">ยังไม่มีคะแนนในกระดานอันดับ มาเป็นคนแรกกันเลย</div>';
        return;
      }
      const list = document.createElement("div");
      list.className = "lb-list";
      data.forEach((row) => {
        const el = document.createElement("div");
        el.className = "lb-row" + (row.is_me ? " is-me" : "");
        const rank = document.createElement("div");
        rank.className = "lb-rank" + (row.rank >= 1 && row.rank <= 3 ? ` is-top-${row.rank}` : "");
        rank.textContent = String(row.rank);
        const info = document.createElement("div");
        info.className = "lb-info";
        const name = document.createElement("div");
        name.className = "lb-name";
        name.textContent = `${row.display_name}${row.is_me ? " (คุณ)" : ""}`;
        const meta = document.createElement("div");
        meta.className = "lb-meta";
        meta.textContent = `${row.grade || "-"} / ${row.school || "-"}`;
        info.append(name, meta);
        const stars = document.createElement("div");
        stars.className = "lb-stars";
        stars.textContent = `${row.stars_total || 0}/${getChallengeCount() * 3} ดาว`;
        const score = document.createElement("div");
        score.className = "lb-score";
        score.textContent = `${Number(row.score || 0).toLocaleString("th-TH")}`;
        el.append(rank, info, stars, score);
        list.appendChild(el);
      });
      lbBody.replaceChildren(list);
    } catch (err) {
      lbBody.innerHTML = `<div class="lb-empty">โหลดอันดับไม่สำเร็จ: ${String(err?.message || err)}</div>`;
    }
  }

  function openLeaderboard() {
    if (!lbModal || !requireClientSession()) return;
    if (!lbModal.open) lbModal.showModal();
    refreshLeaderboard();
  }

  function getChallengeCount() {
    const n = window.BOOK_CONTENT_API?.getChallengeCount?.();
    return Number.isInteger(n) && n > 0 ? n : 12;
  }

  function renderTeacherStats(rows) {
    if (!teacherStats) return;
    const total = rows.length;
    const quizTotal = getChallengeCount();
    const avgScore = total ? Math.round(rows.reduce((s, r) => s + Number(r.score || 0), 0) / total) : 0;
    const finished = rows.filter((r) => Number(r.quizzes_done || 0) >= quizTotal).length;
    teacherStats.innerHTML = `
      <div class="teacher-stat-card"><strong>${total}</strong><span>นักเรียนทั้งหมด (คน)</span></div>
      <div class="teacher-stat-card"><strong>${avgScore.toLocaleString("th-TH")}</strong><span>คะแนนเฉลี่ย</span></div>
      <div class="teacher-stat-card"><strong>${finished}/${total}</strong><span>ผ่านครบ ${quizTotal} ด่าน</span></div>
    `;
  }

  async function resetAllStudentProgress() {
    const button = document.getElementById("teacher-reset-progress-btn");
    const status = document.getElementById("teacher-reset-progress-status");
    if (!client || !teacherPasscode || !button || !status) return;
    if (!window.confirm("เริ่มรอบใหม่ให้นักเรียนทุกคนใช่ไหม? ประวัติจะล้างเมื่อแต่ละคนซิงก์ข้อมูล โปรไฟล์จะยังอยู่")) return;
    button.disabled = true;
    status.textContent = "กำลังล้างประวัติการเล่น...";
    try {
      const ok = await persistOverridesToCloud({ ...cloudOverrides, __progressResetAt: Date.now() });
      if (!ok) throw new Error("บันทึกรอบใหม่ไม่สำเร็จ");
      status.textContent = "เริ่มรอบใหม่แล้ว ประวัติจะล้างเมื่อแต่ละคนซิงก์ข้อมูล";
      await loadTeacherReport(teacherPasscode).catch(() => {});
    } catch (err) {
      status.textContent = `ล้างประวัติไม่สำเร็จ: ${String(err?.message || err)}`;
    } finally {
      button.disabled = false;
    }
  }

  function renderTeacherTable() {
    if (!teacherTableBody) return;
    const quizTotal = getChallengeCount();
    const maxStars = quizTotal * 3;
    const q = (teacherSearch?.value || "").trim().toLowerCase();
    const filtered = q
      ? teacherRows.filter((r) =>
          [r.full_name, r.grade, r.student_no, r.school, r.email]
            .some((v) => String(v || "").toLowerCase().includes(q))
        )
      : teacherRows;

    teacherTableBody.replaceChildren();
    if (!filtered.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 8;
      td.style.textAlign = "center";
      td.style.padding = "22px";
      td.textContent = q ? "ไม่พบรายชื่อที่ตรงกับคำค้นหา" : "ยังไม่มีนักเรียนบันทึกข้อมูล";
      tr.appendChild(td);
      teacherTableBody.appendChild(tr);
      return;
    }

    filtered.forEach((r) => {
      const tr = document.createElement("tr");
      const cells = [
        r.full_name || "-",
        r.grade || "-",
        r.student_no || "-",
        r.school || "-",
        `${Number(r.quizzes_done || 0)}/${quizTotal}`,
        `${Number(r.stars_total || 0)}/${maxStars}`,
        Number(r.score || 0).toLocaleString("th-TH"),
        `x${Number(r.best_streak || 0)}`
      ];
      cells.forEach((text) => {
        const td = document.createElement("td");
        td.textContent = text;
        tr.appendChild(td);
      });
      teacherTableBody.appendChild(tr);
    });
  }

  async function loadTeacherReport(passcode) {
    const { data, error } = await client.rpc("get_teacher_report", { input_passcode: passcode });
    if (error) throw error;
    const resetAt = Number(cloudOverrides.__progressResetAt) || 0;
    teacherRows = (Array.isArray(data) ? data : []).map((row) => {
      const updated = Date.parse(row.updated_at || "");
      if (resetAt && (!Number.isFinite(updated) || updated < resetAt)) {
        return { ...row, quizzes_done: 0, stars_total: 0, score: 0, best_streak: 0 };
      }
      return row;
    });
    renderTeacherStats(teacherRows);
    renderTeacherTable();
  }

  const STORAGE_PUBLIC_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/book-stage-images/`;

  function isValidStorageImageUrl(value) {
    return typeof value === "string"
      && value.length <= 512
      && value.startsWith(STORAGE_PUBLIC_PREFIX)
      && !value.includes("..");
  }

  function isValidStageImageValue(value) {
    return isValidStorageImageUrl(value)
      || (typeof value === "string" && /^data:image\/(jpeg|png|webp);base64,/i.test(value) && value.length <= 450000);
  }

  async function withRetry(fn, delays = [0, 800, 2000]) {
    let lastErr;
    for (let i = 0; i < delays.length; i++) {
      if (delays[i] > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, delays[i]));
      }
      try {
        return await fn();
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr;
  }

  /* ================= Cloud Book Overrides & Teacher Content/Quiz Editor ================= */
  async function loadCloudBookOverrides() {
    if (!client) return;
    try {
      const data = await withRetry(async () => {
        const { data, error } = await client
          .from("book_content_overrides")
          .select("stage_overrides, updated_at")
          .eq("id", 1)
          .maybeSingle();
        if (error) throw error;
        return data;
      });
      cloudOverrides = data?.stage_overrides && typeof data.stage_overrides === "object" && !Array.isArray(data.stage_overrides)
        ? data.stage_overrides
        : {};
      window.BOOK_CONTENT_API?.applyOverrides(cloudOverrides);
    } catch (err) {
      console.warn("loadCloudBookOverrides failed:", err);
    }
  }

  async function loadCloudStageImages() {
    if (!client) return;
    try {
      const data = await withRetry(async () => {
        const { data, error } = await client
          .from("book_stage_images")
          .select("stage_id, image_data");
        if (error) throw error;
        return data;
      });
      const next = {};
      if (Array.isArray(data)) {
        data.forEach((row) => {
          if (typeof row?.stage_id === "string" && isValidStageImageValue(row?.image_data)) {
            next[row.stage_id] = row.image_data;
          }
        });
      }
      cloudStageImages = next;
      window.BOOK_CONTENT_API?.applyStageImages(cloudStageImages);
    } catch (err) {
      console.warn("loadCloudStageImages failed:", err);
    }
  }

  async function uploadStageImageToStorage(stageId, dataUrl) {
    if (!dataUrl || !dataUrl.startsWith("data:image/")) return dataUrl;
    const res = await fetch(`${SUPABASE_URL}/functions/v1/upload-stage-image`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_PUBLISHABLE_KEY
      },
      body: JSON.stringify({
        passcode: teacherPasscode,
        stageId,
        dataUrl
      })
    });
    const json = await res.json().catch(() => null);
    if (res.status === 401 || json?.error === "INVALID_PASSCODE") {
      throw new Error("INVALID_PASSCODE");
    }
    if (res.ok && json?.ok && isValidStorageImageUrl(json?.url)) {
      return json.url;
    }
    console.warn("uploadStageImageToStorage fallback to data URL:", stageId, json?.error || res.status);
    if (dataUrl.length <= 440000) return dataUrl;
    throw new Error(json?.error || `อัปโหลดรูปภาพหน้า ${stageId} ไม่สำเร็จ (${res.status})`);
  }

  const MAX_STAGE_IMG_CHARS = 440000;
  const MAX_STAGE_IMG_BYTES = 15 * 1024 * 1024;
  const ALLOWED_IMG_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

  async function canvasExport(canvas, mime, quality) {
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
      if (!blob || blob.type !== mime) return "";
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => resolve("");
        reader.readAsDataURL(blob);
      });
    } catch {
      return "";
    }
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !ALLOWED_IMG_TYPES.has(file.type)) {
        reject(new Error("รองรับเฉพาะไฟล์รูป JPG, PNG หรือ WebP"));
        return;
      }
      if (file.size > MAX_STAGE_IMG_BYTES) {
        reject(new Error("ไฟล์รูปใหญ่เกิน 15 MB กรุณาเลือกไฟล์ที่เล็กลง"));
        return;
      }
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = async () => {
        try {
          const w0 = img.naturalWidth || img.width;
          const h0 = img.naturalHeight || img.height;
          if (!w0 || !h0) {
            reject(new Error("ไม่สามารถอ่านขนาดรูปภาพได้"));
            return;
          }
          const renderScaled = (maxDim, bg) => {
            const scale = Math.min(1, maxDim / Math.max(w0, h0));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(w0 * scale));
            canvas.height = Math.max(1, Math.round(h0 * scale));
            const ctx = canvas.getContext("2d");
            if (bg) {
              ctx.fillStyle = bg;
              ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            return canvas;
          };

          // 1) WebP preserves transparency for PNG/WebP and compresses well
          for (const [maxDim, q] of [[920, 0.84], [720, 0.76], [560, 0.68]]) {
            const c = renderScaled(maxDim, null);
            const url = await canvasExport(c, "image/webp", q);
            if (url.startsWith("data:image/webp") && url.length <= MAX_STAGE_IMG_CHARS) {
              resolve(url);
              return;
            }
          }

          // 2) Fallback PNG (preserves transparency when WebP export unsupported)
          if (file.type === "image/png" || file.type === "image/webp") {
            for (const maxDim of [600, 440]) {
              const c = renderScaled(maxDim, null);
              const url = await canvasExport(c, "image/png");
              if (url.startsWith("data:image/png") && url.length <= MAX_STAGE_IMG_CHARS) {
                resolve(url);
                return;
              }
            }
          }

          // 3) Final fallback JPEG on warm parchment background
          for (const [maxDim, q] of [[720, 0.82], [560, 0.72]]) {
            const c = renderScaled(maxDim, "#fffaf1");
            const url = await canvasExport(c, "image/jpeg", q);
            if (url.startsWith("data:image/jpeg") && url.length <= MAX_STAGE_IMG_CHARS) {
              resolve(url);
              return;
            }
          }

          reject(new Error("รูปภาพมีรายละเอียดสูงเกินไป กรุณาลองย่อขนาดหรือใช้ไฟล์อื่น"));
        } catch (err) {
          reject(err);
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("ไม่สามารถเปิดไฟล์รูปภาพนี้ได้"));
      };
      img.src = objectUrl;
    });
  }

  function updateStageImagePreview() {
    renderPageImageList();
    const dataUrl = selectedStageId ? (draftStageImages[selectedStageId] || "") : "";
    if (teImgPreview && teImgEmpty) {
      if (dataUrl) {
        teImgPreview.src = dataUrl;
        teImgPreview.hidden = false;
        teImgEmpty.hidden = true;
      } else {
        teImgPreview.removeAttribute("src");
        teImgPreview.hidden = true;
        teImgEmpty.hidden = false;
      }
    }
    if (teImgRemoveBtn) teImgRemoveBtn.disabled = !dataUrl;
    if (teResetPageBtn && selectedStageId) {
      teResetPageBtn.disabled = !draftOverrides[selectedStageId]
        && !cloudOverrides[selectedStageId]
        && !draftStageImages[selectedStageId]
        && !cloudStageImages[selectedStageId];
    }
  }

  function getDefaultBook() {
    return window.BOOK_CONTENT_API?.getDefaultBook?.() || { bookTitle: "", bookSubtitle: "", stages: [] };
  }

  function getDefaultStages() {
    return window.BOOK_CONTENT_API?.getDefaultStages?.() || [];
  }

  function getDefaultMinigame() {
    return window.BOOK_CONTENT_API?.getDefaultMinigame?.() || { type: "stir-yaku", title: "มินิเกมกวนข้าวยาคู" };
  }

  function getSceneCatalog() {
    return window.BOOK_CONTENT_API?.getSceneCatalog?.() || [{ key: "chedi", label: "วัดพระมหาธาตุวรมหาวิหาร", matColor: "#e6d2a4" }];
  }

  function populateSceneOptions() {
    if (!teSceneKey || teSceneKey.options.length > 0) return;
    getSceneCatalog().forEach((item) => {
      const opt = document.createElement("option");
      opt.value = item.key;
      opt.textContent = item.label;
      teSceneKey.appendChild(opt);
    });
  }

  function normalizeStageForCompare(s, includeImages = true) {
    const c = s?.content || {};
    const sc = s?.popupSceneConfig || {};
    const hs = Array.isArray(sc.hotspots)
      ? sc.hotspots.map((h) => ({ label: String(h?.label || "").trim(), note: String(h?.note || "").trim() })).filter((h) => h.label)
      : [];
    const mg = s?.minigame && s.minigame.type === "stir-yaku" ? { type: "stir-yaku" } : null;
    const quiz = !mg && s?.quiz && typeof s.quiz === "object"
      ? {
          prompt: String(s.quiz.prompt || "").trim(),
          options: Array.isArray(s.quiz.options) ? s.quiz.options.map((o) => String(o || "").trim()) : [],
          correctIndex: Number.isInteger(s.quiz.correctIndex) ? s.quiz.correctIndex : 0,
          explain: String(s.quiz.explain || "").trim()
        }
      : null;
    return {
      id: String(s?.id || "").trim(),
      title: String(s?.title || "").trim(),
      subtitle: String(s?.subtitle || "").trim(),
      category: String(s?.category || s?.chapterGroup || "").trim(),
      sectionLabel: String(s?.sectionLabel || "").trim(),
      pageType: s?.pageType === "standard" ? "standard" : "popup3d",
      content: {
        quote: String(c.quote || "").trim(),
        body: (Array.isArray(c.body) ? c.body : []).map((x) => String(x || "").trim()).filter(Boolean),
        bullets: (Array.isArray(c.bullets) ? c.bullets : []).map((x) => String(x || "").trim()).filter(Boolean),
        source: String(c.source || "").trim()
      },
      popupSceneConfig: {
        sceneKey: String(sc.sceneKey || "chedi").trim(),
        theme: { matColor: String(sc.theme?.matColor || "#ebe2cf").toLowerCase() },
        hotspots: hs
      },
      paperLayout: normalizePaperLayout(s?.paperLayout),
      ...(includeImages !== false ? { paperExtras: normalizeExtraImages(s?.paperExtras) } : {}),
      minigame: mg,
      quiz
    };
  }

  function normalizeExtraImages(images) {
    return Array.isArray(images)
      ? images.filter((v) => isValidStageImageValue(v)).slice(0, 3)
      : [];
  }

  function getPageImages(stageId) {
    const stage = draftBook?.stages.find((s) => s.id === stageId);
    return [draftStageImages[stageId], ...(stage?.paperExtras || [])].filter(Boolean);
  }

  function setPageImages(stageId, images) {
    const stage = draftBook?.stages.find((s) => s.id === stageId);
    if (!stage) return;
    const [first, ...rest] = images.slice(0, 4);
    if (first) draftStageImages[stageId] = first;
    else delete draftStageImages[stageId];
    stage.paperExtras = rest;
  }

  function renderPageImageList() {
    const list = document.getElementById("te-img-list");
    if (!list) return;
    const images = getPageImages(selectedStageId);
    list.replaceChildren();
    if (teImgUploadBtn) teImgUploadBtn.disabled = images.length >= 4;
    if (teImgRemoveBtn) teImgRemoveBtn.disabled = !images.length;
    images.forEach((src, index) => {
      const row = document.createElement("div");
      row.className = "te-img-item";
      const img = document.createElement("img");
      img.src = src;
      img.alt = `รูปที่ ${index + 1}`;
      const label = document.createElement("span");
      label.textContent = `รูปที่ ${index + 1}`;
      row.append(img, label);
      const addAction = (text, action, disabled = false) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pill-btn small";
        button.textContent = text;
        button.disabled = disabled;
        button.addEventListener("click", () => {
          const next = getPageImages(selectedStageId);
          action(next);
          setPageImages(selectedStageId, next);
          updateStageImagePreview();
          renderEditorStageList();
          updateUnsavedIndicator();
          scheduleLivePreview();
        });
        row.append(button);
      };
      addAction("ขึ้น", (next) => { [next[index - 1], next[index]] = [next[index], next[index - 1]]; }, index === 0);
      addAction("ลบ", (next) => { next.splice(index, 1); });
      list.append(row);
    });
  }

  function appendFormattedRuns(el, text) {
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

  function ensureStagePaperLayout(st) {
    if (!st) return null;
    st.paperLayout = normalizePaperLayout(st.paperLayout);
    return st.paperLayout;
  }

  function syncLayoutControlsFromStage(st) {
    const cfg = ensureStagePaperLayout(st);
    if (!cfg) return;
    if (teImgHidden) teImgHidden.checked = cfg.image.mode === "hidden";
    if (teFontScale) teFontScale.value = cfg.fontScale;
    teAlignBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.teAlign === cfg.textAlign)));
    teValignBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.teValign === cfg.verticalAlign)));
    if (teQuoteSide) teQuoteSide.value = cfg.quoteSide;
    if (teColorTitle) teColorTitle.value = cfg.titleColor;
    if (teColorBody) teColorBody.value = cfg.bodyColor;
    if (teColorAccent) teColorAccent.value = cfg.accentColor;
    teImgModeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.teImgMode === cfg.image.mode)));
    const pct = (cfg.image.mode === "full" || cfg.image.mode === "spread") ? 100 : Math.round(cfg.image.width * 670 / 780 * 100);
    if (teImgWidthRange) teImgWidthRange.value = String(pct);
    if (teImgWidthVal) teImgWidthVal.textContent = `${pct}%`;
  }

  function positionImageOverlay(imageRect) {
    if (!teImgOverlay) return;
    if (!imageRect || !imageRect.hasImage) {
      teImgOverlay.hidden = true;
      return;
    }
    const leftPx = imageRect.spread ? 0 : (imageRect.side === 1 ? 780 : 0) + imageRect.x;
    const widthPx = imageRect.spread ? 1560 : imageRect.w;
    teImgOverlay.style.left = `${(leftPx / 1560) * 100}%`;
    teImgOverlay.style.top = `${(imageRect.y / 972) * 100}%`;
    teImgOverlay.style.width = `${(widthPx / 1560) * 100}%`;
    teImgOverlay.style.height = `${(imageRect.h / 972) * 100}%`;
    teImgOverlay.hidden = false;
  }

  function renderDockLivePreview(st, idx, total) {
    if (!tePdTitle) return;
    if (tePdChip) tePdChip.textContent = st.category || "";
    if (tePdPage) tePdPage.textContent = `หน้า ${idx + 1} / ${total}${st.sectionLabel ? " · บท " + st.sectionLabel : ""}`;
    tePdTitle.textContent = st.title || "";
    if (tePdSubtitle) {
      tePdSubtitle.textContent = st.subtitle || "";
      tePdSubtitle.hidden = !st.subtitle;
    }
    if (tePdQuote) {
      const q = st.content?.quote || "";
      tePdQuote.hidden = !q;
      if (q) appendFormattedRuns(tePdQuote, q);
      else tePdQuote.textContent = "";
    }
    if (tePdBody) {
      tePdBody.replaceChildren();
      (st.content?.body || []).forEach((para) => {
        if (String(para || "").trim() === "---") return;
        const p = document.createElement("p");
        appendFormattedRuns(p, para);
        tePdBody.appendChild(p);
      });
      const bullets = st.content?.bullets || [];
      if (bullets.length) {
        const ul = document.createElement("ul");
        bullets.forEach((b) => {
          const li = document.createElement("li");
          appendFormattedRuns(li, b);
          ul.appendChild(li);
        });
        tePdBody.appendChild(ul);
      }
    }
    if (tePdSource) {
      const src = st.content?.source || "";
      tePdSource.textContent = src ? `ที่มา: ${src}` : "";
      tePdSource.hidden = !src;
    }
    if (tePdHotspots) {
      const hs = st.popupSceneConfig?.hotspots || [];
      tePdHotspots.replaceChildren();
      tePdHotspots.hidden = !hs.length;
      hs.forEach((h) => {
        const div = document.createElement("div");
        const b = document.createElement("strong");
        b.textContent = `${h.label}: `;
        div.append(b, document.createTextNode(h.note || ""));
        tePdHotspots.appendChild(div);
      });
    }
  }

  function renderLivePreviewNow() {
    previewRaf = 0;
    if (activeTeacherTab !== "editor" || !draftBook) return;
    const idx = getSelectedStageIndex();
    if (idx < 0) return;
    const st = draftBook.stages[idx];
    const total = draftBook.stages.length;
    const previewStage = {
      ...st,
      number: idx + 1,
      paperImage: draftStageImages[st.id] || "",
      paperExtras: st.paperExtras || [],
      paperLayout: ensureStagePaperLayout(st)
    };

    if (activePreviewMode === "dock") {
      renderDockLivePreview(previewStage, idx, total);
      return;
    }

    if (!tePreviewCanvas || !window.BOOK_ARTWORK?.renderPrintedSpreadCanvases) return;
    const res = window.BOOK_ARTWORK.renderPrintedSpreadCanvases(
      previewStage,
      total,
      () => scheduleLivePreview(),
      { scale: 1.0 }
    );
    const ctx = tePreviewCanvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 1560, 972);
    ctx.drawImage(res.canvases[0], 0, 0, 780, 972);
    ctx.drawImage(res.canvases[1], 780, 0, 780, 972);
    // Subtle center spine crease divider
    ctx.fillStyle = "rgba(70, 50, 82, 0.22)";
    ctx.fillRect(778, 0, 4, 972);

    lastPreviewMeta = {
      imageRect: res.imageRect,
      regions: res.regions || []
    };
    if (tePreviewOverflow) tePreviewOverflow.hidden = !res.overflow;
    positionImageOverlay(res.imageRect);
  }

  let typedPreviewTimer = 0;
  function scheduleTypedPreview() {
    clearTimeout(typedPreviewTimer);
    typedPreviewTimer = setTimeout(scheduleLivePreview, 140);
  }

  function scheduleLivePreview() {
    clearTimeout(typedPreviewTimer);
    typedPreviewTimer = 0;
    if (previewRaf) return;
    previewRaf = requestAnimationFrame(renderLivePreviewNow);
  }

  function setPreviewMode(mode) {
    activePreviewMode = mode === "dock" ? "dock" : "book";
    tePreviewBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tePreview === activePreviewMode)));
    if (tePreviewBookWrap) tePreviewBookWrap.hidden = activePreviewMode !== "book";
    if (tePreviewDockWrap) tePreviewDockWrap.hidden = activePreviewMode !== "dock";
    scheduleLivePreview();
  }

  function flashAndFocusField(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => {
      el.focus({ preventScroll: true });
      el.classList.remove("te-field-flash");
      void el.offsetWidth;
      el.classList.add("te-field-flash");
    }, 60);
  }

  function applyTextWrapFormat(marker, placeholder) {
    const target = (lastFocusedTextEl && [teBody, teBullets, teQuote].includes(lastFocusedTextEl))
      ? lastFocusedTextEl
      : teBody;
    if (!target) return;
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? target.value.length;
    const selected = target.value.slice(start, end) || placeholder;
    const replacement = `${marker}${selected}${marker}`;
    target.value = target.value.slice(0, start) + replacement + target.value.slice(end);
    target.focus({ preventScroll: true });
    target.setSelectionRange(start + marker.length, start + marker.length + selected.length);
    captureCurrentFormIntoDraft();
    scheduleLivePreview();
    updateUnsavedIndicator();
  }

  function insertPageBreakInBody() {
    if (!teBody) return;
    const start = teBody.selectionStart ?? teBody.value.length;
    const end = teBody.selectionEnd ?? teBody.value.length;
    const before = teBody.value.slice(0, start);
    const after = teBody.value.slice(end);
    const lead = before && !before.endsWith("\n") ? "\n" : "";
    const trail = after && !after.startsWith("\n") ? "\n" : "";
    const ins = `${lead}---${trail}`;
    teBody.value = before + ins + after;
    const pos = before.length + ins.length;
    teBody.focus({ preventScroll: true });
    teBody.setSelectionRange(pos, pos);
    captureCurrentFormIntoDraft();
    scheduleLivePreview();
    updateUnsavedIndicator();
  }

  function promoteImageModeToWrap(cfg) {
    if (cfg.image.mode === "auto" || cfg.image.mode === "hidden") {
      if (lastPreviewMeta.imageRect && cfg.image.mode === "auto") {
        const r = lastPreviewMeta.imageRect;
        cfg.image.side = r.side;
        cfg.image.x = Number(Math.max(0, Math.min(1, (r.x + r.w / 2) / 780)).toFixed(4));
        cfg.image.y = Number(Math.max(0, Math.min(1, (r.y + r.h / 2) / 972)).toFixed(4));
        cfg.image.width = Number(Math.max(0.18, Math.min(780 / 670, r.w / 670)).toFixed(4));
      }
      cfg.image.mode = "wrap";
    }
  }

  function buildV2PayloadFromBook(book) {
    if (!book || !Array.isArray(book.stages) || !book.stages.length) return {};
    const def = getDefaultBook();
    const normDraft = {
      bookMeta: {
        bookTitle: String(book.bookTitle || "").trim(),
        bookSubtitle: String(book.bookSubtitle || "").trim()
      },
      stages: book.stages.map(normalizeStageForCompare)
    };
    const normDef = {
      bookMeta: {
        bookTitle: String(def.bookTitle || "").trim(),
        bookSubtitle: String(def.bookSubtitle || "").trim()
      },
      stages: def.stages.map(normalizeStageForCompare)
    };
    if (JSON.stringify(normDraft) === JSON.stringify(normDef)) return {};
    return { __schema: 2, ...normDraft };
  }

  function computeBookSnapshot(book) {
    return JSON.stringify({
      book: {
        bookTitle: String(book?.bookTitle || "").trim(),
        bookSubtitle: String(book?.bookSubtitle || "").trim(),
        stages: (book?.stages || []).map((stage) => normalizeStageForCompare(stage, false))
      }
    });
  }

  function hasUnsavedChanges() {
    if (!teacherPasscode || !draftBook || !cloudBookSnapshot) return false;
    const imageIds = new Set([...Object.keys(snapshotStageImages), ...Object.keys(draftStageImages)]);
    for (const id of imageIds) {
      if ((snapshotStageImages[id] || "") !== (draftStageImages[id] || "")) return true;
    }
    for (const stage of draftBook.stages) {
      const old = snapshotExtraImages.get(stage.id) || [];
      const next = stage.paperExtras || [];
      if (old.length !== next.length || old.some((img, i) => img !== next[i])) return true;
    }
    return computeBookSnapshot(draftBook) !== cloudBookSnapshot;
  }

  function updateUnsavedIndicator() {
    const dirty = hasUnsavedChanges();
    if (teUnsavedBadge) teUnsavedBadge.hidden = !dirty;
  }

  let indicatorTimer = 0;
  function scheduleUnsavedIndicator() {
    clearTimeout(indicatorTimer);
    indicatorTimer = setTimeout(updateUnsavedIndicator, 160);
  }

  function confirmDiscardIfDirty() {
    if (!hasUnsavedChanges()) return true;
    return window.confirm("มีการแก้ไขที่ยังไม่บันทึกขึ้นระบบ ต้องการปิดโดยไม่บันทึกใช่ไหม?");
  }

  function initDraftFromCurrentCloud() {
    const current = window.BOOK_CONTENT_API?.getCurrentBook?.() || getDefaultBook();
    draftBook = {
      bookTitle: current.bookTitle || "",
      bookSubtitle: current.bookSubtitle || "",
      stages: cloneObj(current.stages || []).map(normalizeStageForCompare)
    };
    editorBaseBook = cloneObj(draftBook);
    draftStageImages = { ...cloudStageImages };
    cloudBookSnapshot = computeBookSnapshot(draftBook);
    snapshotStageImages = { ...draftStageImages };
    snapshotExtraImages = new Map(draftBook.stages.map((s) => [s.id, [...(s.paperExtras || [])]]));
    if (teBookTitle) teBookTitle.value = draftBook.bookTitle;
    if (teBookSubtitle) teBookSubtitle.value = draftBook.bookSubtitle;
    updateUnsavedIndicator();
  }

  function getSelectedStageIndex() {
    if (!draftBook?.stages?.length) return -1;
    return draftBook.stages.findIndex((s) => s.id === selectedStageId);
  }

  function getSelectedStage() {
    const idx = getSelectedStageIndex();
    return idx >= 0 ? draftBook.stages[idx] : null;
  }

  function isStageModifiedFromDefault(stage) {
    const def = getDefaultStages().find((s) => s.id === stage.id);
    if (!def) return true;
    return JSON.stringify(normalizeStageForCompare(stage)) !== JSON.stringify(normalizeStageForCompare(def));
  }

  function updateStageImagePreview() {
    renderPageImageList();
    const dataUrl = selectedStageId ? (draftStageImages[selectedStageId] || "") : "";
    if (teImgPreview && teImgEmpty) {
      if (dataUrl) {
        teImgPreview.src = dataUrl;
        teImgPreview.hidden = false;
        teImgEmpty.hidden = true;
      } else {
        teImgPreview.removeAttribute("src");
        teImgPreview.hidden = true;
        teImgEmpty.hidden = false;
      }
    }
    if (teImgRemoveBtn) teImgRemoveBtn.disabled = !dataUrl;
    if (teResetPageBtn && selectedStageId) {
      const defExists = getDefaultStages().some((s) => s.id === selectedStageId);
      const st = getSelectedStage();
      const dirty = Boolean(st && (isStageModifiedFromDefault(st) || draftStageImages[selectedStageId] || cloudStageImages[selectedStageId]));
      teResetPageBtn.disabled = !defExists || !dirty;
    }
  }

  function showTeStatus(message, ok = true) {
    if (!teStatus) return;
    teStatus.textContent = message;
    teStatus.classList.toggle("is-ok", ok);
    teStatus.classList.toggle("is-err", !ok);
    teStatus.hidden = !message;
  }

  function normalizeLines(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }

  function refreshCategoryOptions() {
    const cats = [];
    const seen = new Set();
    (draftBook?.stages || []).forEach((s) => {
      const c = String(s.category || "").trim();
      if (c && !seen.has(c)) {
        seen.add(c);
        cats.push(c);
      }
    });
    if (teCategoryDatalist) {
      teCategoryDatalist.replaceChildren();
      cats.forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c;
        teCategoryDatalist.appendChild(opt);
      });
    }
    if (teCategoryFilter) {
      const prev = teCategoryFilter.value;
      teCategoryFilter.replaceChildren();
      const allOpt = document.createElement("option");
      allOpt.value = "";
      allOpt.textContent = "ทุกหมวดหมู่";
      teCategoryFilter.appendChild(allOpt);
      cats.forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c;
        opt.textContent = c;
        teCategoryFilter.appendChild(opt);
      });
      if (cats.includes(prev)) teCategoryFilter.value = prev;
    }
  }

  function renderHotspotsEditor(hotspots) {
    if (!teHotspotsList) return;
    teHotspotsList.replaceChildren();
    const list = Array.isArray(hotspots) ? hotspots : [];
    if (!list.length) {
      const empty = document.createElement("p");
      empty.className = "te-hotspot-empty";
      empty.textContent = "ยังไม่มีจุดเกร็ดความรู้ — กด \"+ เพิ่มจุดเกร็ดความรู้\" ได้เลย";
      teHotspotsList.appendChild(empty);
      return;
    }
    list.forEach((spot, idx) => {
      const row = document.createElement("div");
      row.className = "te-hotspot-row";
      const labelInput = document.createElement("input");
      labelInput.type = "text";
      labelInput.placeholder = "ชื่อจุด (เช่น พระบรมธาตุเจดีย์)";
      labelInput.value = spot.label || "";
      labelInput.dataset.hsField = "label";
      const noteInput = document.createElement("input");
      noteInput.type = "text";
      noteInput.placeholder = "คำอธิบายสั้น ๆ เมื่อคลิก";
      noteInput.value = spot.note || "";
      noteInput.dataset.hsField = "note";
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "pill-btn danger small te-hotspot-del";
      delBtn.textContent = "ลบ";
      delBtn.addEventListener("click", () => {
        row.remove();
        if (!teHotspotsList.querySelector(".te-hotspot-row")) {
          renderHotspotsEditor([]);
        }
        captureCurrentFormIntoDraft();
        updateUnsavedIndicator();
      });
      [labelInput, noteInput].forEach((inp) => {
        inp.addEventListener("input", () => {
          captureCurrentFormIntoDraft();
          updateUnsavedIndicator();
        });
      });
      row.append(labelInput, noteInput, delBtn);
      teHotspotsList.appendChild(row);
    });
    if (!list[0]) return;
  }

  function readHotspotsFromDom() {
    if (!teHotspotsList) return [];
    const out = [];
    teHotspotsList.querySelectorAll(".te-hotspot-row").forEach((row) => {
      const label = String(row.querySelector('[data-hs-field="label"]')?.value || "").trim();
      const note = String(row.querySelector('[data-hs-field="note"]')?.value || "").trim();
      if (label || note) out.push({ label, note });
    });
    return out;
  }

  function applyChallengeModeUI(mode) {
    activeChallengeMode = ["none", "quiz", "minigame"].includes(mode) ? mode : "none";
    teChallengeBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.teChallenge === activeChallengeMode));
    });
    if (teMinigameNote) teMinigameNote.hidden = activeChallengeMode !== "minigame";
    if (teQuizFields) teQuizFields.hidden = activeChallengeMode !== "quiz";
  }

  function applyQuizOptCountUI(count) {
    activeOptCount = Math.max(2, Math.min(4, Number(count) || 4));
    teOptCountBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.teOptCount) === activeOptCount));
    });
    teEditorForm?.querySelectorAll(".te-opt-card").forEach((card) => {
      const idx = Number(card.dataset.optIdx);
      card.hidden = idx >= activeOptCount;
    });
    const checked = teEditorForm?.querySelector('input[name="te-correct-index"]:checked');
    if (checked && Number(checked.value) >= activeOptCount) {
      const first = teEditorForm.querySelector('input[name="te-correct-index"][value="0"]');
      if (first) first.checked = true;
    }
    updateCorrectChoiceHighlight();
  }

  function captureCurrentFormIntoDraft() {
    if (!draftBook) return;
    if (teBookTitle) draftBook.bookTitle = String(teBookTitle.value || "").trim();
    if (teBookSubtitle) draftBook.bookSubtitle = String(teBookSubtitle.value || "").trim();

    const st = getSelectedStage();
    if (!st || !teEditorForm) return;

    st.category = String(teCategory?.value || "").trim();
    st.sectionLabel = String(teSectionLabel?.value || "").trim();
    st.pageType = tePageType?.value === "standard" ? "standard" : "popup3d";
    st.title = String(teTitle?.value || "").trim();
    st.subtitle = String(teSubtitle?.value || "").trim();
    st.content = {
      quote: String(teQuote?.value || "").trim(),
      body: normalizeLines(teBody?.value || ""),
      bullets: normalizeLines(teBullets?.value || ""),
      source: String(teSource?.value || "").trim()
    };
    st.popupSceneConfig = {
      sceneKey: String(teSceneKey?.value || "chedi"),
      theme: { matColor: String(teMatColor?.value || "#ebe2cf").toLowerCase() },
      hotspots: readHotspotsFromDom()
    };

    if (activeChallengeMode === "minigame") {
      st.minigame = { type: "stir-yaku" };
      st.quiz = null;
    } else if (activeChallengeMode === "quiz") {
      const checkedRadio = teEditorForm.querySelector('input[name="te-correct-index"]:checked');
      const opts = teQuizOpts.slice(0, activeOptCount).map((el) => String(el?.value || "").trim());
      const cIdx = checkedRadio ? Math.min(activeOptCount - 1, Math.max(0, Number(checkedRadio.value))) : 0;
      st.minigame = null;
      st.quiz = {
        prompt: String(teQuizPrompt?.value || "").trim(),
        options: opts,
        correctIndex: cIdx,
        explain: String(teQuizExplain?.value || "").trim()
      };
    } else {
      st.minigame = null;
      st.quiz = null;
    }
  }

  function updateCorrectChoiceHighlight() {
    if (!teEditorForm) return;
    const checkedRadio = teEditorForm.querySelector('input[name="te-correct-index"]:checked');
    const chosen = checkedRadio ? Number(checkedRadio.value) : 0;
    teEditorForm.querySelectorAll(".te-opt-card").forEach((card) => {
      card.classList.toggle("is-correct-choice", Number(card.dataset.optIdx) === chosen);
    });
  }

  function renderEditorStageList() {
    if (!teStageList || !draftBook) return;
    refreshCategoryOptions();
    const stages = draftBook.stages;
    const defaultIds = new Set(getDefaultStages().map((s) => s.id));
    const editedCount = stages.filter((s) => isStageModifiedFromDefault(s) || Boolean(draftStageImages[s.id])).length;
    if (teStageCountLabel) teStageCountLabel.textContent = `รายการหน้า (${stages.length} หน้า)`;
    if (teEditedCount) teEditedCount.textContent = editedCount ? `ปรับแล้ว ${editedCount} หน้า` : "ค่าเริ่มต้น";

    const q = String(teStageSearch?.value || "").trim().toLowerCase();
    const catFilter = String(teCategoryFilter?.value || "").trim();

    teStageList.replaceChildren();
    let shown = 0;
    stages.forEach((st, idx) => {
      if (catFilter && st.category !== catFilter) return;
      if (q) {
        const hay = `${idx + 1} ${st.title} ${st.subtitle} ${st.category}`.toLowerCase();
        if (!hay.includes(q)) return;
      }
      shown++;
      const isCustom = !defaultIds.has(st.id);
      const isEdited = !isCustom && isStageModifiedFromDefault(st);
      const hasCustomImg = Boolean(draftStageImages[st.id]);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "te-stage-btn" + (st.id === selectedStageId ? " is-selected" : "");
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(st.id === selectedStageId));

      const top = document.createElement("div");
      top.className = "te-stage-btn-top";
      const num = document.createElement("span");
      num.className = "te-stage-num";
      num.textContent = String(idx + 1).padStart(2, "0");
      const title = document.createElement("span");
      title.className = "te-stage-title";
      title.textContent = st.title || `(ยังไม่ตั้งชื่อหน้า ${idx + 1})`;
      top.append(num, title);

      const tags = document.createElement("div");
      tags.className = "te-stage-tags";
      if (st.minigame) {
        const tg = document.createElement("span");
        tg.className = "te-tag is-mg";
        tg.textContent = "มินิเกม";
        tags.appendChild(tg);
      } else if (st.quiz) {
        const tg = document.createElement("span");
        tg.className = "te-tag is-quiz";
        tg.textContent = `ควิซ ${st.quiz.options.length} ข้อ`;
        tags.appendChild(tg);
      }
      if (hasCustomImg) {
        const tg = document.createElement("span");
        tg.className = "te-tag is-img";
        tg.textContent = "มีรูปใหม่";
        tags.appendChild(tg);
      }
      if (isCustom) {
        const tg = document.createElement("span");
        tg.className = "te-tag is-custom";
        tg.textContent = "หน้าใหม่";
        tags.appendChild(tg);
      } else if (isEdited) {
        const tg = document.createElement("span");
        tg.className = "te-tag is-edited";
        tg.textContent = "แก้ไขแล้ว";
        tags.appendChild(tg);
      }

      btn.append(top);
      if (tags.childElementCount) btn.append(tags);
      btn.addEventListener("click", () => selectEditorStage(st.id));
      teStageList.appendChild(btn);
    });

    if (!shown) {
      const empty = document.createElement("div");
      empty.className = "te-stage-empty";
      empty.textContent = "ไม่พบหน้าที่ตรงกับตัวกรอง";
      teStageList.appendChild(empty);
    }

    const curIdx = getSelectedStageIndex();
    if (teMoveUpBtn) teMoveUpBtn.disabled = curIdx <= 0;
    if (teMoveDownBtn) teMoveDownBtn.disabled = curIdx < 0 || curIdx >= stages.length - 1;
    if (teDeletePageBtn) teDeletePageBtn.disabled = stages.length <= 1;
    if (teAddPageBtn) teAddPageBtn.disabled = stages.length >= MAX_BOOK_PAGES;
    if (teDupPageBtn) teDupPageBtn.disabled = stages.length >= MAX_BOOK_PAGES || curIdx < 0;
  }

  function loadEditorFormForStage(stageId) {
    populateSceneOptions();
    const idx = draftBook?.stages?.findIndex((s) => s.id === stageId) ?? -1;
    if (idx < 0) return;
    const st = draftBook.stages[idx];

    if (teStageBadge) teStageBadge.textContent = `หน้า ${idx + 1} / ${draftBook.stages.length}`;
    if (teStageCategory) teStageCategory.textContent = st.category || "";
    updateStageImagePreview();

    if (teCategory) teCategory.value = st.category || "";
    if (teSectionLabel) teSectionLabel.value = st.sectionLabel || "";
    if (tePageType) tePageType.value = st.pageType === "standard" ? "standard" : "popup3d";
    if (teTitle) teTitle.value = st.title || "";
    if (teSubtitle) teSubtitle.value = st.subtitle || "";
    if (teQuote) teQuote.value = st.content?.quote || "";
    if (teBody) teBody.value = (st.content?.body || []).join("\n");
    if (teBullets) teBullets.value = (st.content?.bullets || []).join("\n");
    if (teSource) teSource.value = st.content?.source || "";

    const sc = st.popupSceneConfig || {};
    if (teSceneKey) teSceneKey.value = sc.sceneKey || "chedi";
    const matHex = /^#[0-9a-f]{6}$/i.test(sc.theme?.matColor || "") ? sc.theme.matColor.toLowerCase() : "#ebe2cf";
    if (teMatColor) teMatColor.value = matHex;
    if (teMatColorHex) teMatColorHex.textContent = matHex;
    renderHotspotsEditor(sc.hotspots || []);
    syncLayoutControlsFromStage(st);

    if (st.minigame) {
      applyChallengeModeUI("minigame");
      applyQuizOptCountUI(4);
    } else if (st.quiz) {
      applyChallengeModeUI("quiz");
      const q = st.quiz;
      const optLen = Array.isArray(q.options) ? Math.max(2, Math.min(4, q.options.length)) : 4;
      if (teQuizPrompt) teQuizPrompt.value = q.prompt || "";
      teQuizOpts.forEach((input, i) => {
        if (input) input.value = Array.isArray(q.options) ? (q.options[i] || "") : "";
      });
      const cIdx = Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < optLen ? q.correctIndex : 0;
      const radio = teEditorForm?.querySelector(`input[name="te-correct-index"][value="${cIdx}"]`);
      if (radio) radio.checked = true;
      if (teQuizExplain) teQuizExplain.value = q.explain || "";
      applyQuizOptCountUI(optLen);
    } else {
      applyChallengeModeUI("none");
      if (teQuizPrompt) teQuizPrompt.value = "";
      teQuizOpts.forEach((input) => { if (input) input.value = ""; });
      if (teQuizExplain) teQuizExplain.value = "";
      const first = teEditorForm?.querySelector('input[name="te-correct-index"][value="0"]');
      if (first) first.checked = true;
      applyQuizOptCountUI(4);
    }
    updateUnsavedIndicator();
    scheduleLivePreview();
  }

  function selectEditorStage(stageId, savePrev = true) {
    if (savePrev && selectedStageId) captureCurrentFormIntoDraft();
    selectedStageId = stageId;
    if (teStatus) teStatus.hidden = true;
    renderEditorStageList();
    loadEditorFormForStage(stageId);
  }

  function setTeacherTab(tab) {
    activeTeacherTab = tab === "editor" ? "editor" : "scores";
    const isEditor = activeTeacherTab === "editor";
    teacherModal?.classList.toggle("is-editor-fullscreen", isEditor);
    teacherCard?.classList.toggle("is-editor-mode", isEditor);
    teacherTabScores?.setAttribute("aria-selected", String(!isEditor));
    teacherTabEditor?.setAttribute("aria-selected", String(isEditor));
    if (teacherPanelScores) teacherPanelScores.hidden = isEditor;
    if (teacherPanelEditor) teacherPanelEditor.hidden = !isEditor;

    if (isEditor) {
      if (!draftBook) initDraftFromCurrentCloud();
      if ((!selectedStageId || getSelectedStageIndex() < 0) && draftBook.stages.length) {
        selectedStageId = draftBook.stages[0].id;
      }
      renderEditorStageList();
      if (selectedStageId) loadEditorFormForStage(selectedStageId);
      scheduleLivePreview();
    }
  }

  function makeUniqueStageId() {
    return `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function handleAddPage() {
    if (!draftBook) return;
    if (draftBook.stages.length >= MAX_BOOK_PAGES) {
      showTeStatus(`เพิ่มได้สูงสุด ${MAX_BOOK_PAGES} หน้า`, false);
      return;
    }
    captureCurrentFormIntoDraft();
    const curIdx = getSelectedStageIndex();
    const cur = curIdx >= 0 ? draftBook.stages[curIdx] : draftBook.stages[draftBook.stages.length - 1];
    const insertAt = curIdx >= 0 ? curIdx + 1 : draftBook.stages.length;
    const newStage = normalizeStageForCompare({
      id: makeUniqueStageId(),
      title: `หน้าใหม่ ${draftBook.stages.length + 1}`,
      subtitle: "",
      category: cur?.category || "ส่วนนำ",
      sectionLabel: "",
      pageType: "popup3d",
      content: { quote: "", body: [], bullets: [], source: "" },
      popupSceneConfig: {
        sceneKey: cur?.popupSceneConfig?.sceneKey || "chedi",
        theme: { matColor: cur?.popupSceneConfig?.theme?.matColor || "#ebe2cf" },
        hotspots: []
      },
      minigame: null,
      quiz: null
    });
    draftBook.stages.splice(insertAt, 0, newStage);
    selectedStageId = newStage.id;
    renderEditorStageList();
    loadEditorFormForStage(newStage.id);
    showTeStatus(`เพิ่มหน้าใหม่ที่ตำแหน่งหน้า ${insertAt + 1} แล้ว กด "บันทึกขึ้นระบบ" เมื่อแก้ไขเสร็จ`, true);
    teTitle?.focus({ preventScroll: true });
  }

  function handleDuplicatePage() {
    if (!draftBook) return;
    if (draftBook.stages.length >= MAX_BOOK_PAGES) {
      showTeStatus(`เพิ่มได้สูงสุด ${MAX_BOOK_PAGES} หน้า`, false);
      return;
    }
    captureCurrentFormIntoDraft();
    const curIdx = getSelectedStageIndex();
    if (curIdx < 0) return;
    const orig = draftBook.stages[curIdx];
    const copy = cloneObj(orig);
    copy.id = makeUniqueStageId();
    copy.title = `${orig.title || "หน้า"} (สำเนา)`;
    if (draftStageImages[orig.id]) {
      draftStageImages[copy.id] = draftStageImages[orig.id];
    }
    draftBook.stages.splice(curIdx + 1, 0, copy);
    selectedStageId = copy.id;
    renderEditorStageList();
    loadEditorFormForStage(copy.id);
    showTeStatus(`คัดลอกหน้าไปยังตำแหน่งหน้า ${curIdx + 2} แล้ว`, true);
  }

  function handleMovePage(delta) {
    if (!draftBook) return;
    captureCurrentFormIntoDraft();
    const idx = getSelectedStageIndex();
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= draftBook.stages.length) return;
    const [moved] = draftBook.stages.splice(idx, 1);
    draftBook.stages.splice(target, 0, moved);
    renderEditorStageList();
    loadEditorFormForStage(moved.id);
    showTeStatus(`ย้ายหน้าไปลำดับที่ ${target + 1} แล้ว กด "บันทึกขึ้นระบบ" เพื่ออัปเดต`, true);
  }

  function handleDeletePage() {
    if (!draftBook || draftBook.stages.length <= 1) {
      showTeStatus("ต้องมีอย่างน้อย 1 หน้าในหนังสือ", false);
      return;
    }
    captureCurrentFormIntoDraft();
    const idx = getSelectedStageIndex();
    if (idx < 0) return;
    const st = draftBook.stages[idx];
    if (!window.confirm(`ลบหน้า ${idx + 1} "${st.title || "(ไม่มีชื่อ)"}" ออกจากแบบร่างใช่ไหม?`)) return;
    draftBook.stages.splice(idx, 1);
    delete draftStageImages[st.id];
    const nextIdx = Math.min(idx, draftBook.stages.length - 1);
    selectedStageId = draftBook.stages[nextIdx].id;
    renderEditorStageList();
    loadEditorFormForStage(selectedStageId);
    showTeStatus(`ลบหน้าแล้ว (เหลือ ${draftBook.stages.length} หน้า) กด "บันทึกขึ้นระบบ" เพื่อยืนยัน`, true);
  }

  function handleRenameCategoryBulk() {
    if (!draftBook) return;
    captureCurrentFormIntoDraft();
    const oldCat = String(teCategory?.value || "").trim();
    if (!oldCat) {
      showTeStatus("กรุณากรอกชื่อหมวดหมู่ก่อนเปลี่ยนชื่อ", false);
      return;
    }
    const nextCatRaw = window.prompt(`เปลี่ยนชื่อหมวด "${oldCat}" ในทุกหน้าเป็น:`, oldCat);
    if (nextCatRaw === null) return;
    const nextCat = nextCatRaw.trim();
    if (!nextCat || nextCat === oldCat) return;
    let count = 0;
    draftBook.stages.forEach((s) => {
      if (s.category === oldCat) {
        s.category = nextCat;
        count++;
      }
    });
    if (teCategory) teCategory.value = nextCat;
    if (teStageCategory) teStageCategory.textContent = nextCat;
    renderEditorStageList();
    updateUnsavedIndicator();
    showTeStatus(`เปลี่ยนชื่อหมวด "${oldCat}" เป็น "${nextCat}" แล้ว ${count} หน้า`, true);
  }

  function validateDraftBook(book) {
    if (!book || !String(book.bookTitle || "").trim()) {
      return { stageId: "", msg: "กรุณากรอกชื่อหนังสือในกล่องตั้งค่าด้านบน" };
    }
    if (!Array.isArray(book.stages) || !book.stages.length) {
      return { stageId: "", msg: "หนังสือต้องมีอย่างน้อย 1 หน้า" };
    }
    for (let i = 0; i < book.stages.length; i++) {
      const s = book.stages[i];
      if (!String(s.category || "").trim()) {
        return { stageId: s.id, msg: `หน้า ${i + 1}: กรุณากรอกชื่อหมวดหมู่ด้านบน` };
      }
      if (!String(s.title || "").trim()) {
        return { stageId: s.id, msg: `หน้า ${i + 1}: กรุณากรอกชื่อเรื่อง` };
      }
      if (!s.minigame && s.quiz) {
        if (!String(s.quiz.prompt || "").trim()) {
          return { stageId: s.id, msg: `หน้า ${i + 1}: กรุณากรอกคำถามควิซ หรือเลือก "ไม่มีกิจกรรม"` };
        }
        const opts = Array.isArray(s.quiz.options) ? s.quiz.options : [];
        if (opts.length < 2 || opts.length > 4 || opts.some((o) => !String(o || "").trim())) {
          return { stageId: s.id, msg: `หน้า ${i + 1}: กรุณากรอกตัวเลือกควิซให้ครบทั้ง ${opts.length} ข้อ` };
        }
        if (!Number.isInteger(s.quiz.correctIndex) || s.quiz.correctIndex < 0 || s.quiz.correctIndex >= opts.length) {
          return { stageId: s.id, msg: `หน้า ${i + 1}: กรุณาเลือกคำตอบที่ถูกต้อง` };
        }
      }
    }
    return null;
  }

  function exportBookJsonBackup() {
    if (!draftBook) return;
    captureCurrentFormIntoDraft();
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      bookOverrides: buildV2PayloadFromBook(draftBook),
      stageImages: draftStageImages
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `nakhon-ebook-backup-${today}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showTeStatus("ดาวน์โหลดไฟล์สำรอง JSON เรียบร้อยแล้ว", true);
  }

  async function importBookJsonBackup(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const ov = parsed?.bookOverrides;
      let nextBook;
      if (ov && ov.__schema === 2 && Array.isArray(ov.stages) && ov.stages.length >= 1 && ov.stages.length <= MAX_BOOK_PAGES) {
        nextBook = {
          bookTitle: String(ov.bookMeta?.bookTitle || getDefaultBook().bookTitle).trim(),
          bookSubtitle: String(ov.bookMeta?.bookSubtitle ?? getDefaultBook().bookSubtitle).trim(),
          stages: ov.stages.map(normalizeStageForCompare)
        };
      } else if (ov && typeof ov === "object" && Object.keys(ov).length === 0) {
        const def = getDefaultBook();
        nextBook = {
          bookTitle: def.bookTitle,
          bookSubtitle: def.bookSubtitle,
          stages: def.stages.map(normalizeStageForCompare)
        };
      } else {
        throw new Error("โครงสร้างไฟล์ JSON ไม่ถูกต้อง (ต้องเป็นไฟล์สำรองเวอร์ชัน 2)");
      }
      const nextImgs = {};
      if (parsed?.stageImages && typeof parsed.stageImages === "object") {
        Object.entries(parsed.stageImages).forEach(([k, v]) => {
          if (isValidStageImageValue(v)) {
            nextImgs[k] = v;
          }
        });
      }
      draftBook = nextBook;
      draftStageImages = nextImgs;
      if (teBookTitle) teBookTitle.value = draftBook.bookTitle;
      if (teBookSubtitle) teBookSubtitle.value = draftBook.bookSubtitle;
      selectedStageId = draftBook.stages[0]?.id || "";
      renderEditorStageList();
      if (selectedStageId) loadEditorFormForStage(selectedStageId);
      updateUnsavedIndicator();
      showTeStatus(`นำเข้าไฟล์สำรองแล้ว (${draftBook.stages.length} หน้า) กรุณาตรวจสอบและกด "บันทึกขึ้นระบบ"`, true);
    } catch (err) {
      showTeStatus(`นำเข้าไฟล์ไม่สำเร็จ: ${String(err?.message || err)}`, false);
    }
  }

  async function persistOverridesToCloud(nextOverrides, successMessage) {
    if (!client || !teacherPasscode) {
      showTeStatus("กรุณาเข้าสู่ระบบหน้าครูใหม่อีกครั้ง", false);
      return false;
    }
    try {
      if (cloudOverrides.__progressResetAt && !nextOverrides.__progressResetAt) {
        nextOverrides = { ...nextOverrides, __progressResetAt: cloudOverrides.__progressResetAt };
      }
      const { data, error } = await client.rpc("save_book_content_overrides", {
        input_passcode: teacherPasscode,
        new_overrides: nextOverrides
      });
      if (error) throw error;
      const saved = Array.isArray(data) ? data[0]?.stage_overrides : data?.stage_overrides;
      cloudOverrides = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : cloneObj(nextOverrides);
      window.BOOK_CONTENT_API?.applyOverrides(cloudOverrides);
      renderTeacherStats(teacherRows);
      renderTeacherTable();
      if (successMessage) showTeStatus(successMessage, true);
      return true;
    } catch (err) {
      const msg = String(err?.message || err);
      showTeStatus(/INVALID_PASSCODE/i.test(msg)
        ? "รหัสผ่านครูไม่ถูกต้อง กรุณาล็อกออกแล้วเข้าใหม่"
        : `บันทึกไม่สำเร็จ: ${msg}`, false);
      return false;
    }
  }

  async function syncStageImageChanges(nextImages) {
    const allIds = new Set([...Object.keys(cloudStageImages), ...Object.keys(nextImages)]);
    const changed = [...allIds].filter((id) => (cloudStageImages[id] || "") !== (nextImages[id] || ""));
    if (!changed.length) return { ok: true, count: 0 };

    for (const id of changed) {
      let payload = nextImages[id] || "";
      if (payload.startsWith("data:image/")) {
        payload = await uploadStageImageToStorage(id, payload);
      }
      const { error } = await client.rpc("save_book_stage_image", {
        input_passcode: teacherPasscode,
        p_stage_id: id,
        p_image_data: payload
      });
      if (error) return { ok: false, error };
      if (payload) cloudStageImages[id] = payload;
      else delete cloudStageImages[id];
    }
    draftStageImages = { ...cloudStageImages };
    window.BOOK_CONTENT_API?.applyStageImages(cloudStageImages);
    return { ok: true, count: changed.length };
  }

  function setEditorBusy(busy) {
    [teSaveBtn, teResetPageBtn, teResetAllBtn, teAddPageBtn, teDupPageBtn, teDeletePageBtn, teMoveUpBtn, teMoveDownBtn].forEach((b) => {
      if (b) b.disabled = busy;
    });
  }

  function comparableBook(book) {
    return {
      bookTitle: String(book.bookTitle || "").trim(),
      bookSubtitle: String(book.bookSubtitle || "").trim(),
      stages: (book.stages || []).map((stage) => normalizeStageForCompare(stage))
    };
  }

  async function readSharedEditorState() {
    const [bookResult, imagesResult] = await Promise.all([
      client.from("book_content_overrides").select("stage_overrides").eq("id", 1).single(),
      client.from("book_stage_images").select("stage_id, image_data")
    ]);
    if (bookResult.error) throw bookResult.error;
    if (imagesResult.error) throw imagesResult.error;
    const overrides = bookResult.data.stage_overrides || {};
    const images = {};
    for (const row of imagesResult.data || []) {
      if (row.stage_id && row.image_data) images[row.stage_id] = row.image_data;
    }
    const book = window.BOOK_CONTENT_API.resolveOverrides(overrides);
    return { overrides, images, book: comparableBook(book) };
  }

  async function saveSharedEditorDraft() {
    const base = comparableBook(editorBaseBook);
    const local = comparableBook(draftBook);
    for (let attempt = 0; attempt < 3; attempt++) {
      const remote = await readSharedEditorState();
      const merged = window.BookMerge.mergeBooks(base, local, remote.book);
      const images = window.BookMerge.mergeImages(snapshotStageImages, draftStageImages, remote.images);
      const conflicts = [...merged.conflicts, ...images.conflicts.map((id) => `รูปภาพหน้า ${id}`)];
      if (conflicts.length) {
        showTeStatus(`พบการแก้ไขซ้อนกันที่ ${conflicts.join(", ")} กรุณาเก็บงานของคุณไว้ แล้วเปิดตัวแก้ไขใหม่เพื่อเทียบกับข้อมูลล่าสุด`, false);
        return false;
      }
      const invalid = validateDraftBook(merged.book);
      if (invalid) {
        showTeStatus(invalid.msg, false);
        return false;
      }
      const payload = buildV2PayloadFromBook(merged.book);
      if (payload.__schema === 2 && remote.overrides.bookMeta) {
        for (const key of ["coverTagline", "coverAuthorNote"]) {
          if (typeof remote.overrides.bookMeta[key] === "string") payload.bookMeta[key] = remote.overrides.bookMeta[key];
        }
      }
      // Upload any new data:image/* main images and paperExtras to Supabase Storage CDN first
      for (const [id, entry] of Object.entries(images.changes)) {
        if (entry?.value && entry.value.startsWith("data:image/")) {
          const uploadedUrl = await uploadStageImageToStorage(id, entry.value);
          entry.value = uploadedUrl;
          images.images[id] = uploadedUrl;
          draftStageImages[id] = uploadedUrl;
        }
      }
      if (Array.isArray(payload.stages)) {
        for (const stage of payload.stages) {
          if (!Array.isArray(stage.paperExtras) || !stage.paperExtras.length) continue;
          const draftStage = draftBook.stages.find((s) => s.id === stage.id);
          for (let i = 0; i < stage.paperExtras.length; i++) {
            const val = stage.paperExtras[i];
            if (typeof val === "string" && val.startsWith("data:image/")) {
              const uploadedUrl = await uploadStageImageToStorage(`${stage.id}-extra-${i}`, val);
              stage.paperExtras[i] = uploadedUrl;
              if (draftStage && Array.isArray(draftStage.paperExtras) && draftStage.paperExtras[i] === val) {
                draftStage.paperExtras[i] = uploadedUrl;
              }
            }
          }
        }
      }
      const { data, error } = await client.rpc("save_book_collaborative", {
        input_passcode: teacherPasscode,
        expected_overrides: remote.overrides,
        new_overrides: payload,
        image_changes: images.changes
      });
      if (error) throw error;
      if (!data?.ok) continue;
      cloudOverrides = payload;
      cloudStageImages = images.images;
      window.BOOK_CONTENT_API.applyOverrides(cloudOverrides);
      window.BOOK_CONTENT_API.applyStageImages(cloudStageImages);
      return true;
    }
    showTeStatus("มีการบันทึกพร้อมกันหลายครั้ง กรุณาลองบันทึกอีกครั้ง งานของคุณยังอยู่", false);
    return false;
  }

  async function checkSharedEditorUpdates() {
    if (!client || !teacherPasscode || !draftBook || !editorBaseBook ||
        teacherDashboard.hidden || activeTeacherTab !== "editor" || sharedSaveBusy || document.hidden) return;
    try {
      const { data, error } = await client.from("book_content_overrides")
        .select("stage_overrides").eq("id", 1).single();
      if (error || !data || sharedSaveBusy || !editorBaseBook || !draftBook) return;
      const remote = comparableBook(window.BOOK_CONTENT_API.resolveOverrides(data.stage_overrides || {}));
      const base = comparableBook(editorBaseBook);
      const local = comparableBook(draftBook);
      const result = window.BookMerge.mergeBooks(base, local, remote);
      const notice = result.conflicts.length ? result.conflicts.join(", ") : "";
      if (notice && notice !== lastSharedNotice) {
        showTeStatus(`พบการแก้ไขซ้อนกันที่ ${notice} กรุณาตรวจสอบก่อนบันทึก งานที่พิมพ์ยังอยู่`, false);
      }
      lastSharedNotice = notice;
    } catch {}
  }

  window.addEventListener("focus", checkSharedEditorUpdates);
  window.setInterval(checkSharedEditorUpdates, 60000);

  async function handleEditorSave(e) {
    e.preventDefault();
    if (!draftBook) return;
    captureCurrentFormIntoDraft();
    const invalid = validateDraftBook(draftBook);
    if (invalid) {
      if (invalid.stageId) selectEditorStage(invalid.stageId, false);
      showTeStatus(invalid.msg, false);
      return;
    }
    if (!client || !teacherPasscode) {
      showTeStatus("กรุณาเข้าสู่ระบบหน้าครูใหม่อีกครั้ง", false);
      return;
    }

    sharedSaveBusy = true;
    setEditorBusy(true);
    try {
      if (!await saveSharedEditorDraft()) return;
      initDraftFromCurrentCloud();
      renderEditorStageList();
      if (selectedStageId && getSelectedStageIndex() >= 0) loadEditorFormForStage(selectedStageId);
      showTeStatus(`บันทึกหนังสือ (${draftBook.stages.length} หน้า) ขึ้นระบบแล้ว นักเรียนทุกคนจะเห็นข้อมูลใหม่ทันที`, true);
    } catch (err) {
      const msg = String(err?.message || err);
      showTeStatus(/save_book_collaborative|PGRST202/i.test(msg)
        ? "ยังไม่ได้เปิดระบบบันทึกร่วมกันในฐานข้อมูล กรุณาติดตั้ง SQL migration ก่อน งานของคุณยังอยู่"
        : `บันทึกไม่สำเร็จ: ${msg}`, false);
    } finally {
      sharedSaveBusy = false;
      setEditorBusy(false);
      renderEditorStageList();
      updateStageImagePreview();
      updateUnsavedIndicator();
    }
  }

  function handleResetPage() {
    if (!draftBook) return;
    const idx = getSelectedStageIndex();
    if (idx < 0) return;
    const def = getDefaultStages().find((s) => s.id === selectedStageId);
    if (!def) return;
    if (!window.confirm(`คืนค่าหน้า ${idx + 1} (${def.title}) กลับเป็นค่าเริ่มต้นในแบบร่างใช่ไหม?`)) return;
    draftBook.stages[idx] = normalizeStageForCompare(def);
    delete draftStageImages[selectedStageId];
    renderEditorStageList();
    loadEditorFormForStage(selectedStageId);
    showTeStatus(`คืนค่าหน้า ${idx + 1} ในแบบร่างแล้ว กด "บันทึกขึ้นระบบ" เพื่อเผยแพร่`, true);
  }

  async function handleResetAll() {
    if (!window.confirm("คืนค่าชื่อหนังสือ เนื้อหา ควิซ ลำดับหน้า และรูปภาพทั้งหมดกลับเป็นค่าเริ่มต้นใช่ไหม?")) return;
    setEditorBusy(true);
    try {
      const remote = await readSharedEditorState();
      const sameBook = window.BookMerge.equal(remote.book, comparableBook(editorBaseBook));
      const sameImages = window.BookMerge.mergeImages(snapshotStageImages, {}, remote.images);
      if (!sameBook || sameImages.conflicts.length ||
          !window.BookMerge.equal(Object.keys(snapshotStageImages).sort(), Object.keys(remote.images).sort())) {
        showTeStatus("มีผู้แก้ไขหนังสือหรือรูปภาพหลังจากคุณเปิดตัวแก้ไข กรุณาเปิดข้อมูลล่าสุดก่อนคืนค่าทั้งเล่ม", false);
        return;
      }
      const changes = Object.fromEntries(Object.entries(remote.images).map(([id, value]) => [id, { expected: value, value: "" }]));
      const { data, error } = await client.rpc("save_book_collaborative", {
        input_passcode: teacherPasscode, expected_overrides: remote.overrides,
        new_overrides: {}, image_changes: changes
      });
      if (error) throw error;
      if (!data?.ok) {
        showTeStatus("มีผู้บันทึกข้อมูลพร้อมกัน กรุณาเปิดข้อมูลล่าสุดก่อนคืนค่าทั้งเล่ม", false);
        return;
      }
      cloudOverrides = {};
      window.BOOK_CONTENT_API.applyOverrides({});
      cloudStageImages = {};
      draftStageImages = {};
      window.BOOK_CONTENT_API?.applyStageImages({});
      initDraftFromCurrentCloud();
      selectedStageId = draftBook.stages[0]?.id || "";
      renderEditorStageList();
      if (selectedStageId) loadEditorFormForStage(selectedStageId);
      showTeStatus("คืนค่าหนังสือและรูปภาพทั้งเล่มกลับเป็นค่าเริ่มต้นแล้ว", true);
    } catch (err) {
      showTeStatus(`คืนค่าไม่สำเร็จ: ${String(err?.message || err)}`, false);
    } finally {
      setEditorBusy(false);
      renderEditorStageList();
      updateStageImagePreview();
      updateUnsavedIndicator();
    }
  }

  function csvCell(val) {
    const s = String(val ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function exportTeacherCsv() {
    if (!teacherRows.length) return;
    const quizTotal = getChallengeCount();
    const maxStars = quizTotal * 3;
    const header = ["ชื่อ-นามสกุล", "ชั้น", "เลขที่", "โรงเรียน", "อีเมล", `ผ่านควิซ (เต็ม ${quizTotal})`, `ดาวสะสม (เต็ม ${maxStars})`, "คะแนนรวม", "คอมโบสูงสุด", "อัปเดตล่าสุด"];
    const lines = [header.map(csvCell).join(",")];
    teacherRows.forEach((r) => {
      lines.push([
        r.full_name, r.grade, r.student_no, r.school, r.email,
        r.quizzes_done, r.stars_total, r.score, r.best_streak,
        r.updated_at ? new Date(r.updated_at).toLocaleString("th-TH") : ""
      ].map(csvCell).join(","));
    });
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `nakhon-ebook-scores-${today}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function lockTeacherModal() {
    teacherPasscode = "";
    teacherRows = [];
    draftBook = null;
    cloudBookSnapshot = "";
    draftStageImages = {};
    selectedStageId = "";
    if (teImgFile) teImgFile.value = "";
    if (teImportJsonFile) teImportJsonFile.value = "";
    if (teStageSearch) teStageSearch.value = "";
    if (teCategoryFilter) teCategoryFilter.value = "";
    if (teUnsavedBadge) teUnsavedBadge.hidden = true;
    setTeacherTab("scores");
    if (teStatus) teStatus.hidden = true;
    if (teacherPassInput) teacherPassInput.value = "";
    if (teacherForm) teacherForm.hidden = false;
    if (teacherDashboard) teacherDashboard.hidden = true;
    if (teacherError) teacherError.hidden = true;
  }

  function openTeacherModal() {
    if (!teacherModal) return;
    if (!teacherModal.open) teacherModal.showModal();
    if (!client) {
      lockTeacherModal();
      showError(teacherError, "ยังเชื่อมต่อระบบไม่สำเร็จ กรุณารีเฟรชหน้าเว็บ");
      return;
    }
    if (teacherPasscode) {
      teacherForm.hidden = true;
      teacherDashboard.hidden = false;
      loadTeacherReport(teacherPasscode).catch(() => lockTeacherModal());
    } else {
      lockTeacherModal();
      setTimeout(() => teacherPassInput?.focus({ preventScroll: true }), 60);
    }
  }

  async function init() {
    if (!gate) return;
    showStep("loading");

    if (!window.supabase?.createClient) {
      showStep("login");
      showError(loginError, "โหลดไลบรารี Supabase ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วรีเฟรชหน้าเว็บ");
      return;
    }

    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true
      }
    });

    loadCloudBookOverrides();
    loadCloudStageImages();

    googleBtn?.addEventListener("click", handleGoogleLogin);
    authTeacherBtn?.addEventListener("click", openTeacherModal);
    profileForm?.addEventListener("submit", handleProfileSubmit);
    PROFILE_FIELDS.forEach(({ input, err }) => {
      input?.addEventListener("input", () => {
        if (input.value.trim()) setFieldError(input, err, "");
      });
    });
    switchAccountBtn?.addEventListener("click", signOut);
    logoutBtn?.addEventListener("click", signOut);
    cancelEditBtn?.addEventListener("click", hideGate);
    coverProfilePill?.addEventListener("click", openProfileEditor);

    lbCloseBtn?.addEventListener("click", () => lbModal?.close());
    lbRefreshBtn?.addEventListener("click", refreshLeaderboard);
    lbModal?.addEventListener("click", (e) => { if (e.target === lbModal) lbModal.close(); });

    teacherCloseBtn?.addEventListener("click", () => {
      if (!confirmDiscardIfDirty()) return;
      teacherModal?.close();
    });
    teacherModal?.addEventListener("click", (e) => {
      if (e.target === teacherModal && confirmDiscardIfDirty()) teacherModal.close();
    });
    teacherSearch?.addEventListener("input", renderTeacherTable);
    teacherExportBtn?.addEventListener("click", exportTeacherCsv);
    teacherLockBtn?.addEventListener("click", () => {
      if (!confirmDiscardIfDirty()) return;
      lockTeacherModal();
    });
    teacherRefreshBtn?.addEventListener("click", () => {
      if (teacherPasscode) loadTeacherReport(teacherPasscode).catch(() => lockTeacherModal());
    });
    document.getElementById("teacher-reset-progress-btn")?.addEventListener("click", resetAllStudentProgress);
    teacherTabScores?.addEventListener("click", () => setTeacherTab("scores"));
    teacherTabEditor?.addEventListener("click", () => setTeacherTab("editor"));
    teEditorForm?.addEventListener("submit", handleEditorSave);
    teEditorForm?.addEventListener("input", () => {
      captureCurrentFormIntoDraft();
      if (teStageCategory) teStageCategory.textContent = String(teCategory?.value || "").trim();
      scheduleUnsavedIndicator();
      scheduleTypedPreview();
    });
    teEditorForm?.addEventListener("change", () => {
      captureCurrentFormIntoDraft();
      renderEditorStageList();
      updateUnsavedIndicator();
      scheduleLivePreview();
    });
    [teBody, teBullets, teQuote].forEach((el) => {
      el?.addEventListener("focus", () => { lastFocusedTextEl = el; });
    });
    teFmtBoldBtn?.addEventListener("click", () => applyTextWrapFormat("**", "ข้อความตัวหนา"));
    teFmtItalicBtn?.addEventListener("click", () => applyTextWrapFormat("*", "ข้อความตัวเอียง"));
    teFmtBreakBtn?.addEventListener("click", insertPageBreakInBody);

    tePreviewBtns.forEach((btn) => {
      btn.addEventListener("click", () => setPreviewMode(btn.dataset.tePreview));
    });
    teFontScale?.addEventListener("change", () => {
      const st = getSelectedStage();
      if (!st) return;
      ensureStagePaperLayout(st).fontScale = teFontScale.value;
      scheduleLivePreview();
      updateUnsavedIndicator();
    });
    teAlignBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const st = getSelectedStage();
        if (!st) return;
        ensureStagePaperLayout(st).textAlign = btn.dataset.teAlign;
        syncLayoutControlsFromStage(st);
        scheduleLivePreview();
        updateUnsavedIndicator();
      });
    });
    teQuoteSide?.addEventListener("change", () => {
      const st = getSelectedStage();
      if (!st) return;
      ensureStagePaperLayout(st).quoteSide = teQuoteSide.value;
      scheduleLivePreview();
      updateUnsavedIndicator();
    });
    teValignBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const st = getSelectedStage();
        if (!st) return;
        ensureStagePaperLayout(st).verticalAlign = btn.dataset.teValign;
        syncLayoutControlsFromStage(st);
        scheduleLivePreview();
        updateUnsavedIndicator();
      });
    });
    [
      [teColorTitle, "titleColor"],
      [teColorBody, "bodyColor"],
      [teColorAccent, "accentColor"]
    ].forEach(([input, prop]) => {
      input?.addEventListener("input", () => {
        const st = getSelectedStage();
        if (!st) return;
        ensureStagePaperLayout(st)[prop] = input.value.toLowerCase();
        scheduleLivePreview();
        updateUnsavedIndicator();
      });
    });
    teResetLayoutBtn?.addEventListener("click", () => {
      const st = getSelectedStage();
      if (!st) return;
      st.paperLayout = normalizePaperLayout({});
      syncLayoutControlsFromStage(st);
      scheduleLivePreview();
      updateUnsavedIndicator();
      showTeStatus("รีเซ็ตการจัดหน้าและตำแหน่งรูปกลับเป็นอัตโนมัติแล้ว", true);
    });
    teImgHidden?.addEventListener("change", () => {
      const st = getSelectedStage();
      if (!st) return;
      ensureStagePaperLayout(st).image.mode = teImgHidden.checked ? "hidden" : "auto";
      syncLayoutControlsFromStage(st);
      scheduleLivePreview();
      updateUnsavedIndicator();
    });
    teImgModeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const st = getSelectedStage();
        if (!st) return;
        const cfg = ensureStagePaperLayout(st);
        const nextMode = btn.dataset.teImgMode;
        if ((nextMode === "wrap" || nextMode === "float") && cfg.image.mode === "auto" && lastPreviewMeta.imageRect) {
          promoteImageModeToWrap(cfg);
        }
        if (nextMode === "full" && cfg.image.mode === "auto" && lastPreviewMeta.imageRect) {
          cfg.image.side = lastPreviewMeta.imageRect.side;
        }
        if ((cfg.image.mode === "full" || cfg.image.mode === "spread") && (nextMode === "wrap" || nextMode === "float")) {
          cfg.image.width = 780 / 670;
          cfg.image.x = 0.5;
          cfg.image.y = 0.5;
        }
        cfg.image.mode = nextMode;
        syncLayoutControlsFromStage(st);
        scheduleLivePreview();
        updateUnsavedIndicator();
      });
    });
    teImgWidthRange?.addEventListener("input", () => {
      const st = getSelectedStage();
      if (!st) return;
      const cfg = ensureStagePaperLayout(st);
      promoteImageModeToWrap(cfg);
      if (cfg.image.mode === "full" || cfg.image.mode === "spread") cfg.image.mode = "float";
      const pct = Math.max(16, Math.min(100, Number(teImgWidthRange.value) || 56));
      cfg.image.width = Number((pct / 100 * 780 / 670).toFixed(4));
      if (teImgWidthVal) teImgWidthVal.textContent = `${pct}%`;
      syncLayoutControlsFromStage(st);
      scheduleLivePreview();
      updateUnsavedIndicator();
    });
    teImgLeftBtn?.addEventListener("click", () => {
      const st = getSelectedStage();
      if (!st) return;
      const cfg = ensureStagePaperLayout(st);
      promoteImageModeToWrap(cfg);
      cfg.image.side = 0;
      cfg.image.x = 0.5;
      syncLayoutControlsFromStage(st);
      scheduleLivePreview();
      updateUnsavedIndicator();
    });
    teImgRightBtn?.addEventListener("click", () => {
      const st = getSelectedStage();
      if (!st) return;
      const cfg = ensureStagePaperLayout(st);
      promoteImageModeToWrap(cfg);
      cfg.image.side = 1;
      cfg.image.x = 0.5;
      syncLayoutControlsFromStage(st);
      scheduleLivePreview();
      updateUnsavedIndicator();
    });
    teImgCenterBtn?.addEventListener("click", () => {
      const st = getSelectedStage();
      if (!st) return;
      const cfg = ensureStagePaperLayout(st);
      promoteImageModeToWrap(cfg);
      cfg.image.x = 0.5;
      cfg.image.y = 0.52;
      syncLayoutControlsFromStage(st);
      scheduleLivePreview();
      updateUnsavedIndicator();
    });

    // Click-to-focus text fields on live preview canvas
    tePreviewCanvas?.addEventListener("click", (e) => {
      if (justDraggedOverlay) {
        justDraggedOverlay = false;
        return;
      }
      const rect = tePreviewCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = ((e.clientX - rect.left) / rect.width) * 1560;
      const py = ((e.clientY - rect.top) / rect.height) * 972;
      const side = px >= 780 ? 1 : 0;
      const localX = side === 1 ? px - 780 : px;
      const hit = (lastPreviewMeta.regions || []).find((r) =>
        r.side === side && localX >= r.x - 8 && localX <= r.x + r.w + 8 && py >= r.y - 6 && py <= r.y + r.h + 6
      );
      if (!hit) return;
      const mapEl = {
        category: teCategory,
        title: teTitle,
        subtitle: teSubtitle,
        body: teBody,
        bullets: teBullets,
        quote: teQuote,
        source: teSource
      }[hit.field];
      flashAndFocusField(mapEl);
    });

    // Drag & Resize image overlay on live spread (Pointer Events + Pointer Capture)
    teImgOverlay?.addEventListener("pointerdown", (e) => {
      if (e.target === teImgResizeHandle) return;
      const st = getSelectedStage();
      const rect = tePreviewStage?.getBoundingClientRect();
      if (!st || !rect || !lastPreviewMeta.imageRect) return;
      e.preventDefault();
      e.stopPropagation();
      const cfg = ensureStagePaperLayout(st);
      promoteImageModeToWrap(cfg);
      if (cfg.image.mode === "full" || cfg.image.mode === "spread") cfg.image.mode = "float";
      const r = lastPreviewMeta.imageRect;
      imgDragState = {
        type: "move",
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        stageW: rect.width,
        stageH: rect.height,
        origCenterSpreadX: (r.side === 1 ? 780 : 0) + r.x + r.w / 2,
        origCenterY: r.y + r.h / 2,
        moved: false
      };
      teImgOverlay.setPointerCapture(e.pointerId);
    });

    teImgResizeHandle?.addEventListener("pointerdown", (e) => {
      const st = getSelectedStage();
      const rect = tePreviewStage?.getBoundingClientRect();
      if (!st || !rect || !lastPreviewMeta.imageRect) return;
      e.preventDefault();
      e.stopPropagation();
      const cfg = ensureStagePaperLayout(st);
      promoteImageModeToWrap(cfg);
      if (cfg.image.mode === "full" || cfg.image.mode === "spread") cfg.image.mode = "float";
      imgDragState = {
        type: "resize",
        pointerId: e.pointerId,
        startX: e.clientX,
        stageW: rect.width,
        origW: lastPreviewMeta.imageRect.w,
        moved: false
      };
      teImgResizeHandle.setPointerCapture(e.pointerId);
    });

    const handleOverlayPointerMove = (e) => {
      if (!imgDragState || e.pointerId !== imgDragState.pointerId) return;
      const st = getSelectedStage();
      if (!st) return;
      const cfg = ensureStagePaperLayout(st);
      if (imgDragState.type === "move") {
        const dx = ((e.clientX - imgDragState.startX) / imgDragState.stageW) * 1560;
        const dy = ((e.clientY - imgDragState.startY) / imgDragState.stageH) * 972;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) imgDragState.moved = true;
        const spreadX = Math.max(0, Math.min(1559, imgDragState.origCenterSpreadX + dx));
        const spreadY = Math.max(0, Math.min(972, imgDragState.origCenterY + dy));
        const side = spreadX >= 780 ? 1 : 0;
        const localX = side === 1 ? spreadX - 780 : spreadX;
        cfg.image.side = side;
        cfg.image.x = Number(Math.max(0, Math.min(1, localX / 780)).toFixed(4));
        cfg.image.y = Number(Math.max(0, Math.min(1, spreadY / 972)).toFixed(4));
      } else {
        const dx = ((e.clientX - imgDragState.startX) / imgDragState.stageW) * 1560;
        if (Math.abs(dx) > 2) imgDragState.moved = true;
        const nextW = Math.max(125, Math.min(780, imgDragState.origW + dx));
        cfg.image.width = Number(Math.max(0.18, Math.min(780 / 670, nextW / 670)).toFixed(4));
      }
      syncLayoutControlsFromStage(st);
      scheduleLivePreview();
      scheduleUnsavedIndicator();
    };
    const handleOverlayPointerUp = (e) => {
      if (!imgDragState || e.pointerId !== imgDragState.pointerId) return;
      if (imgDragState.moved) justDraggedOverlay = true;
      imgDragState = null;
    };
    teImgOverlay?.addEventListener("pointermove", handleOverlayPointerMove);
    teImgOverlay?.addEventListener("pointerup", handleOverlayPointerUp);
    teImgOverlay?.addEventListener("pointercancel", handleOverlayPointerUp);
    teImgResizeHandle?.addEventListener("pointermove", handleOverlayPointerMove);
    teImgResizeHandle?.addEventListener("pointerup", handleOverlayPointerUp);
    teImgResizeHandle?.addEventListener("pointercancel", handleOverlayPointerUp);
    teBookTitle?.addEventListener("input", () => { captureCurrentFormIntoDraft(); updateUnsavedIndicator(); });
    teBookSubtitle?.addEventListener("input", () => { captureCurrentFormIntoDraft(); updateUnsavedIndicator(); });
    teExportJsonBtn?.addEventListener("click", exportBookJsonBackup);
    teImportJsonBtn?.addEventListener("click", () => teImportJsonFile?.click());
    teImportJsonFile?.addEventListener("change", async () => {
      const f = teImportJsonFile.files?.[0];
      teImportJsonFile.value = "";
      if (f) await importBookJsonBackup(f);
    });
    teStageSearch?.addEventListener("input", renderEditorStageList);
    teCategoryFilter?.addEventListener("change", renderEditorStageList);
    teAddPageBtn?.addEventListener("click", handleAddPage);
    teDupPageBtn?.addEventListener("click", handleDuplicatePage);
    teMoveUpBtn?.addEventListener("click", () => handleMovePage(-1));
    teMoveDownBtn?.addEventListener("click", () => handleMovePage(1));
    teDeletePageBtn?.addEventListener("click", handleDeletePage);
    teRenameCatBtn?.addEventListener("click", handleRenameCategoryBulk);
    teMatColor?.addEventListener("input", () => {
      if (teMatColorHex) teMatColorHex.textContent = teMatColor.value.toLowerCase();
    });
    teAddHotspotBtn?.addEventListener("click", () => {
      const st = getSelectedStage();
      if (!st) return;
      captureCurrentFormIntoDraft();
      const next = [...(st.popupSceneConfig?.hotspots || []), { label: "", note: "" }];
      st.popupSceneConfig.hotspots = next;
      renderHotspotsEditor(next);
      const inputs = teHotspotsList?.querySelectorAll(".te-hotspot-row input");
      if (inputs && inputs.length >= 2) inputs[inputs.length - 2].focus({ preventScroll: true });
      updateUnsavedIndicator();
    });
    teChallengeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        applyChallengeModeUI(btn.dataset.teChallenge);
        captureCurrentFormIntoDraft();
        renderEditorStageList();
        updateUnsavedIndicator();
      });
    });
    teOptCountBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        applyQuizOptCountUI(Number(btn.dataset.teOptCount));
        captureCurrentFormIntoDraft();
        renderEditorStageList();
        updateUnsavedIndicator();
      });
    });
    teResetPageBtn?.addEventListener("click", handleResetPage);
    teResetAllBtn?.addEventListener("click", handleResetAll);
    teImgUploadBtn?.addEventListener("click", () => teImgFile?.click());
    teImgFile?.addEventListener("change", async () => {
      const files = Array.from(teImgFile.files || []);
      const stageId = selectedStageId;
      teImgFile.value = "";
      if (!files.length || !stageId) return;
      if (teImgUploadBtn) teImgUploadBtn.disabled = true;
      try {
        const remaining = 4 - getPageImages(stageId).length;
        if (files.length > remaining) throw new Error(`เพิ่มได้อีก ${remaining} รูปต่อหน้านี้`);
        const prepared = [];
        for (const file of files) prepared.push(await compressImageFile(file));
        if (!draftBook?.stages.some((stage) => stage.id === stageId)) return;
        setPageImages(stageId, [...getPageImages(stageId), ...prepared]);
        updateStageImagePreview();
        renderEditorStageList();
        updateUnsavedIndicator();
        scheduleLivePreview();
        showTeStatus(`เพิ่ม ${prepared.length} รูปแล้ว กด "บันทึกขึ้นระบบ" เพื่อเผยแพร่`, true);
      } catch (err) {
        showTeStatus(String(err?.message || err), false);
      } finally {
        renderPageImageList();
      }
    });
    teImgRemoveBtn?.addEventListener("click", () => {
      if (!selectedStageId) return;
      setPageImages(selectedStageId, []);
      updateStageImagePreview();
      renderEditorStageList();
      updateUnsavedIndicator();
      scheduleLivePreview();
      showTeStatus("นำรูปใหม่ออกแล้ว กด \"บันทึกขึ้นระบบ\" เพื่อกลับไปใช้ภาพเดิม", true);
    });
    teEditorForm?.querySelectorAll('input[name="te-correct-index"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        updateCorrectChoiceHighlight();
        captureCurrentFormIntoDraft();
        updateUnsavedIndicator();
      });
    });
    teacherForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!client) {
        showError(teacherError, "ยังเชื่อมต่อระบบไม่สำเร็จ กรุณารีเฟรชหน้าเว็บ");
        return;
      }
      const code = teacherPassInput.value.trim();
      if (!code) return;
      teacherUnlockBtn.disabled = true;
      teacherError.hidden = true;
      try {
        await Promise.all([loadCloudBookOverrides(), loadCloudStageImages()]);
        await loadTeacherReport(code);
        teacherPasscode = code;
        initDraftFromCurrentCloud();
        teacherForm.hidden = true;
        teacherDashboard.hidden = false;
        setTeacherTab("scores");
      } catch (err) {
        const msg = String(err?.message || err);
        showError(teacherError, /INVALID_PASSCODE/i.test(msg)
          ? "รหัสผ่านสำหรับครูไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง"
          : `เข้าสู่หน้าครูไม่สำเร็จ: ${msg}`);
      } finally {
        teacherUnlockBtn.disabled = false;
      }
    });

    client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        currentSession = null;
        currentProfile = null;
        updateStudentPill();
        showStep("login");
      } else if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session?.user) {
        loadProfileForSession(session);
      }
    });

    try {
      const { data: { session }, error } = await client.auth.getSession();
      if (error) throw error;
      if (session?.user) {
        await loadProfileForSession(session);
      } else {
        // Also check URL hash/query error from OAuth redirect
        const urlErr = new URLSearchParams(window.location.search).get("error_description")
          || new URLSearchParams(window.location.hash.replace(/^#/, "")).get("error_description");
        showStep("login");
        if (urlErr) showError(loginError, formatAuthError(decodeURIComponent(urlErr)));
      }
    } catch (err) {
      showStep("login");
      showError(loginError, formatAuthError(err));
    }
  }

  window.BOOK_AUTH = {
    syncProgress,
    getProfile: () => currentProfile,
    openProfileEditor,
    openLeaderboard,
    openTeacherModal,
    signOut
  };

  init();
})();
