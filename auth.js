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
  const stepLoading = document.getElementById("auth-step-loading");
  const stepLogin = document.getElementById("auth-step-login");
  const stepProfile = document.getElementById("auth-step-profile");
  const googleBtn = document.getElementById("auth-google-btn");
  const loginError = document.getElementById("auth-login-error");
  const profileForm = document.getElementById("auth-profile-form");
  const profileEmail = document.getElementById("auth-account-email");
  const switchAccountBtn = document.getElementById("auth-switch-account-btn");
  const inputName = document.getElementById("auth-full-name");
  const inputGrade = document.getElementById("auth-grade");
  const inputNo = document.getElementById("auth-student-no");
  const inputSchool = document.getElementById("auth-school");
  const profileError = document.getElementById("auth-profile-error");
  const submitBtn = document.getElementById("auth-submit-btn");
  const editActions = document.getElementById("auth-edit-actions");
  const cancelEditBtn = document.getElementById("auth-cancel-edit-btn");
  const logoutBtn = document.getElementById("auth-logout-btn");
  const coverProfilePill = document.getElementById("student-profile-pill");

  let client = null;
  let currentSession = null;
  let currentProfile = null;
  let syncTimer = 0;
  let pendingProgress = null;
  let editingExisting = false;

  function showStep(step) {
    if (!gate) return;
    gate.hidden = false;
    stepLoading.hidden = step !== "loading";
    stepLogin.hidden = step !== "login";
    stepProfile.hidden = step !== "profile";
    if (loginError) loginError.hidden = true;
    if (profileError) profileError.hidden = true;
  }

  function showError(el, message) {
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
  }

  function hideGate() {
    if (gate) gate.hidden = true;
    editingExisting = false;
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
    submitBtn.textContent = profile ? "บันทึกการแก้ไข ✓" : "บันทึกข้อมูลและเข้าสู่หนังสือ →";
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

    if (!full_name || !grade || !student_no || !school) {
      showError(profileError, "กรุณากรอกข้อมูลให้ครบทั้ง 4 ช่อง (ชื่อ-นามสกุล, ชั้น, เลขที่, โรงเรียน)");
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
    switchAccountBtn?.addEventListener("click", signOut);
    logoutBtn?.addEventListener("click", signOut);
    cancelEditBtn?.addEventListener("click", hideGate);
    coverProfilePill?.addEventListener("click", openProfileEditor);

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
    signOut
  };

  init();
})();
