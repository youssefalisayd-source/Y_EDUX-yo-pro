/* ================================================================
   Y_EDUX — MODULE C: STUDENT CORE
   Lessons library (filter/search + skeleton), single-lesson renderer
   with chrono-line, reading progress + time tracking (state preserved
   across refresh), dashboard KPIs, timeline, and quiz launch.
   ================================================================ */
import { Backend } from "./firebase-config.js";
import { store } from "./state.js";
import { $, $$, toast, escapeHTML, miniMarkdown, setRing, fmtTime, gradeLabel, stageLabel, observeReveals } from "./ui.js";
import { navigate } from "./router.js";
import { parseEvents, renderChronoLine, highlightParagraph } from "./chrono-line.js";
import { launchQuiz, maybeResumeQuiz } from "./quiz-engine.js";

let currentFilter = { stage: "all", q: "" };
let lessonTimer = null;
let scrollHandler = null;
const stageIcon = (s) => (s === "prep" ? "🗺️" : "📜");

/* ---------- lessons library ---------- */
export async function renderLessons(params = {}) {
  const grid = $("#lessons-grid");
  const skel = $("#lessons-skeleton");
  const empty = $("#lessons-empty");
  if (!grid) return;
  if (params.stage) currentFilter.stage = params.stage;
  syncFilterUI();

  skel && (skel.hidden = false);
  grid.hidden = true; empty && (empty.hidden = true);

  let lessons = store.get("lessons");
  if (!lessons || !lessons.length) { lessons = await Backend.lessons.list(); store.set({ lessons }); }

  const q = currentFilter.q.trim();
  const filtered = lessons.filter((l) => {
    const okStage = currentFilter.stage === "all" || l.stage === currentFilter.stage;
    const okQ = !q || (l.title + " " + (l.subtitle || "")).includes(q);
    return okStage && okQ;
  });

  skel && (skel.hidden = true);
  if (!filtered.length) { empty && (empty.hidden = false); return; }
  grid.hidden = false;

  grid.innerHTML = filtered.map((l) => {
    const done = store.getLessonProgress(l.id).status === "completed";
    const count = (l.quiz && l.quiz.questions ? l.quiz.questions.length : 0);
    return (
      '<article class="lesson-card" data-reveal tabindex="0" role="button" data-lesson="' + l.id + '">' +
        '<div class="lesson-card__thumb">' + stageIcon(l.stage) +
          (done ? '<span class="lesson-card__badge">✔ مكتمل</span>' : '') +
        '</div>' +
        '<div class="lesson-card__body">' +
          '<span class="chip">' + escapeHTML(gradeLabel(l.grade)) + '</span>' +
          '<h3>' + escapeHTML(l.title) + '</h3>' +
          '<p class="lesson-card__sub">' + escapeHTML(l.subtitle || '') + '</p>' +
          '<div class="lesson-card__meta"><span>' + count + ' سؤال</span><span class="lesson-card__go">ابدأ ←</span></div>' +
        '</div>' +
      '</article>'
    );
  }).join("");

  $$(".lesson-card", grid).forEach((card) => {
    const go = () => navigate("#/lesson?id=" + card.dataset.lesson);
    card.addEventListener("click", go);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  });

  observeReveals(grid);
}

function syncFilterUI() {
  $$("[data-filter-stage]").forEach((b) => b.classList.toggle("is-active", b.dataset.filterStage === currentFilter.stage));
}

export function initLessonsLibrary() {
  $$("[data-filter-stage]").forEach((b) => b.addEventListener("click", () => { currentFilter.stage = b.dataset.filterStage; renderLessons(); }));
  const search = $("#lesson-search");
  let t; search && search.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { currentFilter.q = search.value; renderLessons(); }, 200); });
}

/* ---------- single lesson ---------- */
function toEmbed(url) {
  if (!url) return "";
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  if (yt) return "https://www.youtube.com/embed/" + yt[1];
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return "https://player.vimeo.com/video/" + vm[1];
  return "";
}

export async function renderLesson(params = {}) {
  const lesson = await Backend.lessons.get(params.id);
  if (!lesson) { toast("الدرس غير موجود", "error"); navigate("#/lessons"); return; }
  store.set({ activeLesson: lesson });

  setText("[data-lesson-crumb]", lesson.title);
  setText("[data-lesson-grade]", stageLabel(lesson.stage) + " · " + gradeLabel(lesson.grade));
  setText("[data-lesson-title]", lesson.title);
  setText("[data-lesson-sub]", lesson.subtitle || "");

  const frame = $("[data-lesson-video]");
  const embed = toEmbed(lesson.videoUrl);
  if (frame) frame.innerHTML = embed
    ? '<iframe src="' + embed + '" title="فيديو الدرس" allowfullscreen loading="lazy"></iframe>'
    : '<div class="video-frame__placeholder">▶ لا يوجد فيديو لهذا الدرس</div>';

  const content = $("#lesson-content");
  content.innerHTML = miniMarkdown(lesson.content || "");

  // table of contents from h2
  const toc = $("#lesson-toc");
  if (toc) {
    const heads = $$("h2", content);
    toc.innerHTML = heads.length ? heads.map((h, i) => {
      h.id = "sec-" + i;
      return '<li><a href="#lesson" data-toc="sec-' + i + '">' + escapeHTML(h.textContent) + '</a></li>';
    }).join("") : '<li class="td-empty">لا توجد محاور</li>';
    $$("[data-toc]", toc).forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); const el = document.getElementById(a.dataset.toc); el && el.scrollIntoView({ behavior: "smooth", block: "start" }); }));
  }

  const events = parseEvents(lesson.content || "");
  renderChronoLine($("#chrono-track"), events, { onSelect: (ev) => highlightParagraph(content, ev) });

  const quizBtn = $("#start-quiz-btn");
  const resume = maybeResumeQuiz(lesson);
  if (quizBtn) {
    quizBtn.textContent = resume ? "➔ استأنف الاختبار" : "🧠 ابدأ اختبار الدرس";
    quizBtn.onclick = () => {
      const user = store.get("user");
      if (!user) { toast("سجّل الدخول لخوض الاختبار", "info"); return; }
      launchQuiz(lesson, maybeResumeQuiz(lesson));
    };
  }

  startLessonTracking(lesson);
}

function startLessonTracking(lesson) {
  stopLessonTracking();
  const saved = store.getLessonProgress(lesson.id);
  let elapsed = saved.elapsed || 0;
  const ring = document.querySelector('.view[data-view="lesson"] .ring-progress');
  const timeEl = $("[data-elapsed]");
  const statusEl = $("[data-lesson-status]");
  const completed = saved.status === "completed";

  const updateScroll = () => {
    const el = document.documentElement;
    const max = el.scrollHeight - el.clientHeight;
    const pct = max > 0 ? Math.min(100, Math.round((window.scrollY || el.scrollTop) / max * 100)) : 0;
    setRing(ring, completed ? 100 : pct);
    store.setLessonProgress(lesson.id, { scroll: pct });
  };
  scrollHandler = updateScroll;
  window.addEventListener("scroll", updateScroll, { passive: true });
  updateScroll();

  if (statusEl) statusEl.textContent = completed ? "مكتمل ✔" : "قيد المتابعة";
  if (timeEl) timeEl.textContent = fmtTime(elapsed);
  lessonTimer = setInterval(() => {
    elapsed++;
    if (timeEl) timeEl.textContent = fmtTime(elapsed);
    if (elapsed % 5 === 0) store.setLessonProgress(lesson.id, { elapsed });
  }, 1000);
}
export function stopLessonTracking() {
  if (lessonTimer) { clearInterval(lessonTimer); lessonTimer = null; }
  if (scrollHandler) { window.removeEventListener("scroll", scrollHandler); scrollHandler = null; }
}

/* ---------- dashboard ---------- */
export async function renderDashboard() {
  const user = store.get("user"); if (!user) return;
  $$("[data-user-name]").forEach((el) => (el.textContent = user.name || "طالب"));
  const badge = $(".tracking-id-badge"); if (badge) badge.hidden = user.role !== "student";
  $$("[data-tracking-id]").forEach((el) => (el.textContent = user.trackingId || "—"));

  const copy = $("#copy-tracking");
  if (copy) copy.onclick = () => { if (user.trackingId) { navigator.clipboard && navigator.clipboard.writeText(user.trackingId); toast("تم نسخ المعرّف", "success"); } };

  const [subs, lessons] = await Promise.all([
    user.role === "student" ? Backend.submissions.listByStudent(user.uid) : Promise.resolve([]),
    Backend.lessons.list(),
  ]);
  const completedIds = new Set(subs.map((s) => s.lessonId));
  const avg = subs.length ? Math.round(subs.reduce((n, s) => n + (s.score || 0), 0) / subs.length) : 0;
  setKpi("completed", completedIds.size);
  setKpi("avg", avg + "%");
  setKpi("quizzes", subs.length);
  setKpi("streak", subs.length ? Math.min(subs.length, 7) : 0);

  const cont = $("#continue-list");
  if (cont) {
    const todo = lessons.filter((l) => !completedIds.has(l.id)).slice(0, 4);
    cont.innerHTML = todo.length ? todo.map((l) =>
      '<button class="panel-item" data-lesson="' + l.id + '"><span>' + escapeHTML(l.title) + '</span><span class="panel-item__go">←</span></button>'
    ).join("") : '<p class="td-empty">أنجزت كل الدروس 🎉</p>';
    $$(".panel-item", cont).forEach((b) => b.addEventListener("click", () => navigate("#/lesson?id=" + b.dataset.lesson)));
  }
  const rec = $("#recent-scores");
  if (rec) {
    const recent = [...subs].sort((a, b) => toMs(b.completedAt) - toMs(a.completedAt)).slice(0, 5);
    rec.innerHTML = recent.length ? recent.map((s) => {
      const title = (lessons.find((l) => l.id === s.lessonId) || {}).title || "اختبار";
      const tone = (s.score || 0) >= 50 ? "good" : "low";
      return '<div class="score-row"><span>' + escapeHTML(title) + '</span><b class="score-row__val score-row__val--' + tone + '">' + (s.score || 0) + '%</b></div>';
    }).join("") : '<p class="td-empty">لم تؤدّ أي اختبار بعد</p>';
  }
}
function setKpi(key, val) { const el = document.querySelector('[data-kpi="' + key + '"]'); if (el) el.textContent = typeof val === "number" ? val.toLocaleString("ar-EG") : val; }
function toMs(t) { if (!t) return 0; if (typeof t === "number") return t; if (t.seconds) return t.seconds * 1000; return new Date(t).getTime() || 0; }

/* ---------- global timeline ---------- */
export async function renderTimeline() {
  const track = $("#global-chrono-track"); if (!track) return;
  const lessons = await Backend.lessons.list();
  const all = [];
  lessons.forEach((l) => parseEvents(l.content || "").forEach((e) => all.push(Object.assign({}, e, { lessonId: l.id }))));
  const dedup = []; const seen = new Set();
  all.sort((a, b) => a.sortKey - b.sortKey).forEach((e) => { const k = e.year + ":" + e.bc; if (!seen.has(k)) { seen.add(k); dedup.push(e); } });
  renderChronoLine(track, dedup, { onSelect: (ev) => { const m = all.find((x) => x.year === ev.year); if (m) navigate("#/lesson?id=" + m.lessonId); } });
}

function setText(sel, text) { const el = $(sel); if (el) el.textContent = text; }
