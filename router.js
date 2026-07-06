/* ================================================================
   Y_EDUX — CLIENT-SIDE HASH ROUTER + ROUTE GUARDS
   Guards Admin Tower via role verification; unauthorized attempts
   are redirected and logged as a security event.
   ================================================================ */
import { store } from "./state.js";
import { $, $$, progress, observeReveals, animateCounters, toast } from "./ui.js";

const routes = {
  "/": { view: "home", title: "الرئيسية" },
  "/lessons": { view: "lessons", title: "الدروس" },
  "/lesson": { view: "lesson", title: "الدرس" },
  "/dashboard": { view: "dashboard", title: "لوحتي", auth: true },
  "/admin": { view: "admin", title: "مركز التحكم", role: "admin" },
  "/parent": { view: "parent", title: "متابعة ولي الأمر" },
  "/timeline": { view: "timeline", title: "حائط الزمن" },
  "/about": { view: "about", title: "عن المنصة" },
};

const handlers = {}; // view -> async fn(params)
export function onView(view, fn) { handlers[view] = fn; }

export function parseHash() {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [path, qs] = raw.split("?");
  const params = Object.fromEntries(new URLSearchParams(qs || ""));
  return { path: path || "/", params };
}

export function navigate(hash) { if (location.hash === hash) handle(); else location.hash = hash; }

function logSecurityEvent(detail) {
  const log = JSON.parse(localStorage.getItem("yedux_seclog") || "[]");
  log.push({ ...detail, at: new Date().toISOString() });
  localStorage.setItem("yedux_seclog", JSON.stringify(log.slice(-50)));
  console.warn("[Y_EDUX][SECURITY]", detail);
}

export async function handle() {
  const { path, params } = parseHash();
  let route = routes[path];
  const user = store.get("user");

  if (!route) return showView("notfound", "غير موجود");

  // Route guards
  if (route.role && (!user || user.role !== route.role)) {
    logSecurityEvent({ type: "unauthorized_access", path, uid: user?.uid || "guest" });
    toast("لا تملك صلاحية الوصول إلى هذه الصفحة", "error");
    return navigate(user ? "#/dashboard" : "#/");
  }
  if (route.auth && !user) { toast("يرجى تسجيل الدخول أولاً", "info"); return navigate("#/"); }

  progress.start();
  showView(route.view, route.title);
  store.set({ route: location.hash }, { persist: false });
  syncNavActive(path);
  try { if (handlers[route.view]) await handlers[route.view](params); } catch (e) { console.error(e); toast("حدث خطأ أثناء تحميل الصفحة", "error"); }
  progress.done();

  const outlet = $("#view-outlet");
  outlet && outlet.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "instant" in document.documentElement.style ? "instant" : "auto" });
}

function showView(view, title) {
  $$(".view").forEach((v) => (v.hidden = v.dataset.view !== view));
  document.title = `Y_EDUX | ${title}`;
  const active = $(`.view[data-view="${view}"]`);
  if (active) { observeReveals(active); animateCounters(active); }
}

function syncNavActive(path) {
  $$(".nav__link").forEach((a) => {
    const target = a.getAttribute("href").replace(/^#/, "").split("?")[0];
    a.classList.toggle("is-active", target === path);
  });
}

export function initRouter() {
  window.addEventListener("hashchange", handle);
  // Intercept internal route links for closing menus etc.
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-route-link]");
    if (link) {
      const mobile = $("#mobile-nav"); mobile && mobile.classList.remove("is-open");
      const burger = $("#nav-burger"); burger && burger.setAttribute("aria-expanded", "false");
    }
  });
  handle();
}
