/* ================================================================
   Y_EDUX — MODULE A: MULTI-ROLE SECURITY & AUTHENTICATION TOWER
   Handles login/register UI, validation, session-driven UI state,
   and role-based visibility (admin/student/parent).
   ================================================================ */
import { Backend } from "./firebase-config.js";
import { store } from "./state.js";
import { $, $$, toast, openModal, closeModal, escapeHTML } from "./ui.js";
import { navigate } from "./router.js";

const RE = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^[+]?[0-9\s-]{7,15}$/,
  name: /^[\u0600-\u06FF a-zA-Z.'-]{2,60}$/,
};

let authMode = "login";

function setError(field, msg) {
  const wrap = field.closest(".field");
  wrap.classList.toggle("is-invalid", !!msg);
  const err = wrap.querySelector("[data-err]"); if (err) err.textContent = msg || "";
  return !msg;
}

function switchMode(mode) {
  authMode = mode;
  $$("[data-auth-mode]").forEach((b) => b.classList.toggle("is-active", b.dataset.authMode === mode));
  $$("[data-auth-register]").forEach((el) => (el.hidden = mode !== "register"));
  $("#auth-title").textContent = mode === "login" ? "مرحباً بعودتك" : "أنشئ حسابك المجاني";
  $("#auth-submit").textContent = mode === "login" ? "دخول" : "إنشاء الحساب";
}

export function reflectAuthUI(user) {
  const isAuthed = !!user;
  $$("[data-auth-guest]").forEach((el) => (el.hidden = isAuthed));
  $$("[data-auth-user]").forEach((el) => (el.hidden = !isAuthed));
  $$('[data-role-only="admin"]').forEach((el) => (el.hidden = !(user && user.role === "admin")));
  if (isAuthed) {
    $$("[data-user-name]").forEach((el) => (el.textContent = user.name || "مستخدم"));
    $$("[data-user-initial]").forEach((el) => (el.textContent = (user.name || "ي").trim().charAt(0)));
    $$("[data-tracking-id]").forEach((el) => (el.textContent = user.trackingId || "—————"));
  }
}

function validate(data) {
  const form = $("#auth-form");
  let ok = true;
  ok = setError(form.email, RE.email.test(data.email) ? "" : "بريد إلكتروني غير صالح") && ok;
  ok = setError(form.password, (data.password || "").length >= 6 ? "" : "6 أحرف على الأقل") && ok;
  if (authMode === "register") {
    ok = setError(form.name, RE.name.test(data.name || "") ? "" : "اكتب اسماً صحيحاً") && ok;
    ok = setError(form.phone, RE.phone.test(data.phone || "") ? "" : "رقم هاتف غير صالح") && ok;
  }
  return ok;
}

export function initAuth() {
  // open modal triggers
  document.addEventListener("click", (e) => {
    const opener = e.target.closest("[data-open-auth]");
    if (opener) { switchMode(opener.dataset.openAuth || "login"); openModal("#auth-modal"); }
    if (e.target.closest("[data-close-modal]")) closeModal("#auth-modal");
  });
  $$("[data-auth-mode]").forEach((b) => b.addEventListener("click", () => switchMode(b.dataset.authMode)));

  // user menu dropdown
  const menu = $(".user-menu");
  if (menu) {
    const trigger = menu.querySelector(".user-menu__trigger");
    trigger.addEventListener("click", () => {
      const open = menu.classList.toggle("is-open");
      trigger.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", (e) => { if (!menu.contains(e.target)) { menu.classList.remove("is-open"); trigger.setAttribute("aria-expanded", "false"); } });
  }

  // logout
  const logout = $("#btn-logout");
  logout && logout.addEventListener("click", async () => { await Backend.auth.signOut(); toast("تم تسجيل الخروج", "info"); navigate("#/"); });

  // submit
  const form = $("#auth-form");
  form && form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    if (!validate(data)) return;
    const btn = $("#auth-submit"); btn.disabled = true; const old = btn.textContent; btn.textContent = "جارٍ…";
    try {
      const user = authMode === "login" ? await Backend.auth.signIn(data) : await Backend.auth.signUp(data);
      store.set({ user });
      reflectAuthUI(user);
      closeModal("#auth-modal"); form.reset();
      toast(authMode === "login" ? `أهلاً بعودتك، ${escapeHTML(user.name || "")}` : "تم إنشاء حسابك بنجاح!", "success");
      navigate(user.role === "admin" ? "#/admin" : user.role === "parent" ? "#/parent" : "#/dashboard");
    } catch (err) {
      toast(err.message || "تعذر إتمام العملية", "error");
    } finally { btn.disabled = false; btn.textContent = old; }
  });

  // react to backend auth changes (e.g. firebase persistence)
  Backend.auth.onChange((user) => { store.set({ user }); reflectAuthUI(user); });
}
