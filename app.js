/* ================================================================
   Y_EDUX — APPLICATION BOOTSTRAP / WIRING
   Single ES-module entry point. Initializes backend, state, UI
   engine, auth tower, router + view handlers, and all feature
   modules (A/B/C/D). Loaded via <script type="module">.
   ================================================================ */
import { initBackend, Backend } from "./firebase-config.js";
import { store } from "./state.js";
import {
  initTheme, initReveal, initMagnetic, initHeaderElevation,
  hideBoot, toast, $, $$, closeModal, closeDrawer, openDrawer,
} from "./ui.js";
import { initRouter, onView } from "./router.js";
import { initAuth, reflectAuthUI } from "./auth.js";
import { initQuizEngine } from "./quiz-engine.js";
import {
  initLessonsLibrary, renderLessons, renderLesson, stopLessonTracking,
  renderDashboard, renderTimeline,
} from "./student-core.js";
import { initAdminCMS, onAdminEnter } from "./admin-cms.js";
import { initParentWatchtower } from "./parent-watchtower.js";

/* ---------- global chrome (header, nav, chatbot) ---------- */
function initChrome() {
  const burger = $("#nav-burger");
  const mobile = $("#mobile-nav");
  burger && burger.addEventListener("click", () => {
    const open = mobile.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", String(open));
  });
  // close mobile nav on link tap
  $$("#mobile-nav a").forEach((a) => a.addEventListener("click", () => { mobile.classList.remove("is-open"); burger && burger.setAttribute("aria-expanded", "false"); }));

  // modal overlay + close buttons
  $$(".modal__overlay").forEach((o) => o.addEventListener("click", () => { closeModal("#auth-modal"); }));
  $$("[data-close-modal]").forEach((b) => b.addEventListener("click", () => closeModal("#auth-modal")));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeModal("#auth-modal"); closeModal("#quiz-modal"); closeDrawer("#chatbot-drawer"); } });

  // chatbot drawer
  const chatOpen = $("#open-chatbot");
  chatOpen && chatOpen.addEventListener("click", () => openDrawer("#chatbot-drawer"));
  $$("[data-close-drawer]").forEach((b) => b.addEventListener("click", () => closeDrawer("#chatbot-drawer")));
  initChatbot();
}

/* ---------- lightweight rule-based assistant (offline-friendly) ---------- */
function initChatbot() {
  const form = $("#chat-form"); if (!form) return;
  const log = $("#chat-log");
  const push = (text, who) => {
    const el = document.createElement("div");
    el.className = "chat-msg chat-msg--" + who;
    el.textContent = text; log.appendChild(el); log.scrollTop = log.scrollHeight;
  };
  const answer = (q) => {
    const t = q.toLowerCase();
    if (t.includes("دخول") || t.includes("حساب")) return "لإنشاء حساب اضغط زر (حساب جديد) أعلى الصفحة، ثم اختر دورك (طالب / ولي أمر).";
    if (t.includes("متابعة") || t.includes("ولي")) return "ولي الأمر يدخل معرّف المتابعة (12 خانة) في صفحة (متابعة ولي الأمر) لعرض تقرير الأداء.";
    if (t.includes("اختبار") || t.includes("كويز")) return "كل درس ينتهي باختبار تفاعلي مؤقّت، وتُحفظ نتيجتك تلقائياً في لوحتك.";
    if (t.includes("تواصل") || t.includes("واتس") || t.includes("رقم")) return "يمكنك التواصل مع أ.يوسف علي عبر واتساب: +201034288343";
    return "أنا مساعد Y_EDUX 🤖 — اسألني عن: الدروس، الاختبارات، متابعة ولي الأمر، أو إنشاء حساب.";
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#chat-text"); const q = input.value.trim(); if (!q) return;
    push(q, "user"); input.value = "";
    setTimeout(() => push(answer(q), "bot"), 350);
  });
}

/* ---------- register view handlers ---------- */
let lastView = "";
function registerViews() {
  onView("lessons", (params) => renderLessons(params));
  onView("lesson", (params) => renderLesson(params));
  onView("dashboard", () => renderDashboard());
  onView("admin", () => onAdminEnter());
  onView("parent", () => {});
  onView("timeline", () => renderTimeline());
  onView("about", () => {});
  onView("home", () => {});
  // Stop lesson time-tracking whenever we navigate away from a lesson.
  store.on("route", (hash) => {
    const isLesson = (hash || "").indexOf("#/lesson") === 0;
    if (lastView === "lesson" && !isLesson) stopLessonTracking();
    lastView = isLesson ? "lesson" : "other";
  });
}

/* ---------- boot sequence ---------- */
function withTimeout(promise, ms, label) {
  return Promise.race([
    Promise.resolve(promise),
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout:" + (label || ""))), ms)),
  ]);
}

async function boot() {
  try {
    initTheme();
    initHeaderElevation();
    initChrome();
    initAuth();
    initQuizEngine();
    initLessonsLibrary();
    initAdminCMS();
    initParentWatchtower();
    registerViews();

    try {
      const { user, mode } = await withTimeout(initBackend(), 12000, "backend");
      store.set({ user });
      reflectAuthUI(user);
      if (mode === "demo") console.info("[Y_EDUX] Running in DEMO mode (localStorage). Add Firebase keys in js/firebase-config.js to go live.");
    } catch (e) {
      console.error("boot backend error", e);
      toast("تعذر الاتصال بالخادم، تم التشغيل في الوضع المحلي", "info");
    }

    try { store.set({ lessons: await withTimeout(Backend.lessons.list(), 12000, "lessons") }); } catch (e) {}

    initReveal();
    initMagnetic();
    initRouter();
  } catch (e) {
    console.error("[Y_EDUX] boot fatal", e);
  } finally {
    try { if (window.__yeduxBooted) window.__yeduxBooted(); } catch (e) {}
    hideBoot();
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
