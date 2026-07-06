/* ================================================================
   Y_EDUX — UI UTILITIES
   Toasts, theme, boot splash, reveal-on-scroll, magnetic buttons,
   counters, progress bar, modal/drawer helpers, HTML escaping.
   ================================================================ */
import { store } from "./state.js";

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* ---------- security: escape untrusted strings before DOM insert ---------- */
export function escapeHTML(str = "") {
  return String(str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;").replace(/'/g, "&#39;");
}

/* ---------- toasts ---------- */
let toastId = 0;
export function toast(message, type = "info", timeout = 3600) {
  const stack = $("#toast-stack");
  if (!stack) return;
  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.setAttribute("role", "status");
  const icon = { success: "✔", error: "⚠", info: "ℹ" }[type] || "ℹ";
  el.innerHTML = `<span aria-hidden="true">${icon}</span><span>${escapeHTML(message)}</span>`;
  const id = ++toastId; el.dataset.id = id;
  stack.appendChild(el);
  setTimeout(() => {
    el.classList.add("is-leaving");
    el.addEventListener("animationend", () => el.remove(), { once: true });
  }, timeout);
}

/* ---------- global progress bar ---------- */
export const progress = {
  start() { const p = $("#global-progress"); if (p) { p.classList.remove("is-done"); p.classList.add("is-active"); } },
  done() { const p = $("#global-progress"); if (p) { p.classList.remove("is-active"); p.classList.add("is-done"); } },
};

/* ---------- boot splash ---------- */
export function hideBoot() {
  const b = $("#app-boot");
  if (b) { b.classList.add("is-hidden"); setTimeout(() => (b.style.display = "none"), 700); }
}

/* ---------- theme ---------- */
export function initTheme() {
  const saved = store.get("theme") || "dark";
  applyTheme(saved);
  const btn = $("#theme-toggle");
  btn && btn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next); store.set({ theme: next });
  });
}
export function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  meta && meta.setAttribute("content", theme === "dark" ? "#0A1128" : "#F4F7F6");
}

/* ---------- reveal on scroll (Intersection Observer) ---------- */
let revealObserver;
export function initReveal() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $$("[data-reveal]").forEach((el) => el.classList.add("is-visible")); return;
  }
  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-visible"); revealObserver.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  observeReveals();
}
export function observeReveals(root = document) {
  if (!revealObserver) { $$("[data-reveal]", root).forEach((el) => el.classList.add("is-visible")); return; }
  $$("[data-reveal]:not(.is-visible)", root).forEach((el) => revealObserver.observe(el));
}

/* ---------- magnetic buttons ---------- */
export function initMagnetic() {
  if (matchMedia("(hover: none)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const R = 15;
  document.addEventListener("mousemove", (e) => {
    $$(".magnetic").forEach((el) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = e.clientX - cx, dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < 90) {
        const pull = Math.min(R, R * (1 - dist / 90));
        el.style.transform = `translate(${(dx / dist) * pull || 0}px, ${(dy / dist) * pull || 0}px)`;
      } else if (el.style.transform) { el.style.transform = ""; }
    });
  });
}

/* ---------- animated counters ---------- */
export function animateCounters(root = document) {
  $$("[data-count]", root).forEach((el) => {
    const target = parseInt(el.dataset.count, 10) || 0;
    const dur = 1400; const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString("ar-EG");
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/* ---------- ring progress ---------- */
export function setRing(el, percent) {
  if (!el) return;
  el.style.setProperty("--p", Math.max(0, Math.min(100, percent)));
  const span = el.querySelector("span"); if (span) span.textContent = Math.round(percent) + "%";
}

/* ---------- modal + drawer helpers ---------- */
export function openModal(id) { const m = $(id); if (m) { m.classList.add("is-open"); m.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; const f = m.querySelector("input,button,select"); f && f.focus(); } }
export function closeModal(id) { const m = $(id); if (m) { m.classList.remove("is-open"); m.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; } }
export function openDrawer(id) { const d = $(id); if (d) { d.classList.add("is-open"); d.setAttribute("aria-hidden", "false"); } }
export function closeDrawer(id) { const d = $(id); if (d) { d.classList.remove("is-open"); d.setAttribute("aria-hidden", "true"); } }

/* ---------- header elevation ---------- */
export function initHeaderElevation() {
  const header = $("#app-header");
  const onScroll = () => header && header.setAttribute("data-elevated", String(window.scrollY > 8));
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
}

/* ---------- tiny markdown -> safe HTML (headings, bold, lists) ---------- */
export function miniMarkdown(md = "") {
  const esc = escapeHTML(md);
  const lines = esc.split(/\r?\n/);
  let html = "", inList = false;
  const closeList = () => { if (inList) { html += "</ul>"; inList = false; } };
  for (const line of lines) {
    if (/^##\s+/.test(line)) { closeList(); html += `<h2>${line.replace(/^##\s+/, "")}</h2>`; }
    else if (/^#\s+/.test(line)) { closeList(); html += `<h2>${line.replace(/^#\s+/, "")}</h2>`; }
    else if (/^[-*]\s+/.test(line)) { if (!inList) { html += "<ul>"; inList = true; } html += `<li>${line.replace(/^[-*]\s+/, "")}</li>`; }
    else if (line.trim() === "") { closeList(); }
    else { closeList(); html += `<p>${line}</p>`; }
  }
  closeList();
  return html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

/* ---------- format helpers ---------- */
export const fmtTime = (s) => { const m = Math.floor(s / 60), sec = s % 60; return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`; };
export const gradeLabel = (g) => ({ p1: "الأول الإعدادي", p2: "الثاني الإعدادي", p3: "الثالث الإعدادي", s1: "الأول الثانوي", s2: "الثاني الثانوي", s3: "الثالث الثانوي" }[g] || g || "");
export const stageLabel = (s) => (s === "prep" ? "إعدادي" : s === "secondary" ? "ثانوي" : s);
