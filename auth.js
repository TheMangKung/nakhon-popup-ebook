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

  let client = null;
  let currentSession = null;
  let currentProfile = null;
  let syncTimer = 0;
  let pendingProgress = null;
  let editingExisting = false;
  let teacherPasscode = "";
  let teacherRows = [];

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
        if (data.progress && typeof data.progress === "object" && Object.keys(data.progress).length > 0) {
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

  function syncProgress(progress) {
    pendingProgress = progress;
    if (!client || !currentSession?.user || !currentProfile) return;
    clearTimeout(syncTimer);
    syncTimer = window.setTimeout(async () => {
      const latest = pendingProgress;
      if (!latest || !currentSession?.user || !currentProfile) return;
      try {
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
        lbBody.innerHTML = '<div class="lb-empty">ยังไม่มีคะแนนในกระดานอันดับ มาเป็นคนแรกกันเลย! 🏆</div>';
        return;
      }
      const list = document.createElement("div");
      list.className = "lb-list";
      const medals = ["🥇", "🥈", "🥉"];
      data.forEach((row) => {
        const el = document.createElement("div");
        el.className = "lb-row" + (row.is_me ? " is-me" : "");
        const rank = document.createElement("div");
        rank.className = "lb-rank";
        rank.textContent = row.rank <= 3 ? medals[row.rank - 1] : `#${row.rank}`;
        const info = document.createElement("div");
        info.className = "lb-info";
        const name = document.createElement("div");
        name.className = "lb-name";
        name.textContent = `${row.display_name}${row.is_me ? " (คุณ)" : ""}`;
        const meta = document.createElement("div");
        meta.className = "lb-meta";
        meta.textContent = `${row.grade || "-"} · ${row.school || "-"}`;
        info.append(name, meta);
        const stars = document.createElement("div");
        stars.className = "lb-stars";
        stars.textContent = `★ ${row.stars_total || 0}/36`;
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

  function renderTeacherStats(rows) {
    if (!teacherStats) return;
    const total = rows.length;
    const avgScore = total ? Math.round(rows.reduce((s, r) => s + Number(r.score || 0), 0) / total) : 0;
    const finished = rows.filter((r) => Number(r.quizzes_done || 0) >= 12).length;
    teacherStats.innerHTML = `
      <div class="teacher-stat-card"><strong>${total}</strong><span>นักเรียนทั้งหมด (คน)</span></div>
      <div class="teacher-stat-card"><strong>${avgScore.toLocaleString("th-TH")}</strong><span>คะแนนเฉลี่ย</span></div>
      <div class="teacher-stat-card"><strong>${finished}/${total}</strong><span>ผ่านครบ 12 ด่าน</span></div>
    `;
  }

  function renderTeacherTable() {
    if (!teacherTableBody) return;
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
        `${Number(r.quizzes_done || 0)}/12`,
        `${Number(r.stars_total || 0)}/36`,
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
    teacherRows = Array.isArray(data) ? data : [];
    renderTeacherStats(teacherRows);
    renderTeacherTable();
  }

  function csvCell(val) {
    const s = String(val ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function exportTeacherCsv() {
    if (!teacherRows.length) return;
    const header = ["ชื่อ-นามสกุล", "ชั้น", "เลขที่", "โรงเรียน", "อีเมล", "ผ่านควิซ (เต็ม 12)", "ดาวสะสม (เต็ม 36)", "คะแนนรวม", "คอมโบสูงสุด", "อัปเดตล่าสุด"];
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
    if (teacherPassInput) teacherPassInput.value = "";
    if (teacherForm) teacherForm.hidden = false;
    if (teacherDashboard) teacherDashboard.hidden = true;
    if (teacherError) teacherError.hidden = true;
  }

  function openTeacherModal() {
    if (!teacherModal || !requireClientSession()) return;
    if (!teacherModal.open) teacherModal.showModal();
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

    googleBtn?.addEventListener("click", handleGoogleLogin);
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

    teacherCloseBtn?.addEventListener("click", () => teacherModal?.close());
    teacherModal?.addEventListener("click", (e) => { if (e.target === teacherModal) teacherModal.close(); });
    teacherSearch?.addEventListener("input", renderTeacherTable);
    teacherExportBtn?.addEventListener("click", exportTeacherCsv);
    teacherLockBtn?.addEventListener("click", lockTeacherModal);
    teacherRefreshBtn?.addEventListener("click", () => {
      if (teacherPasscode) loadTeacherReport(teacherPasscode).catch(() => lockTeacherModal());
    });
    teacherForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!requireClientSession()) return;
      const code = teacherPassInput.value.trim();
      if (!code) return;
      teacherUnlockBtn.disabled = true;
      teacherError.hidden = true;
      try {
        await loadTeacherReport(code);
        teacherPasscode = code;
        teacherForm.hidden = true;
        teacherDashboard.hidden = false;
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
