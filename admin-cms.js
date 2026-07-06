/* ================================================================
   Y_EDUX — MODULE B: TEACHER CMS (مركز التحكم)
   Lesson builder with validation + XSS-safe rendering, markdown
   toolbar over a textarea, dynamic MCQ generator, publish to backend,
   manage/delete lessons, and student roster with tracking IDs.
   ================================================================ */
import { Backend } from "./firebase-config.js";
import { store } from "./state.js";
import { $, $$, toast, escapeHTML, gradeLabel, stageLabel } from "./ui.js";

let qSeq = 0;

/* ---------- markdown toolbar over textarea ---------- */
function wrapSelection(ta, before, after) {
  const s = ta.selectionStart, e = ta.selectionEnd;
  const sel = ta.value.slice(s, e) || "نص";
  ta.value = ta.value.slice(0, s) + before + sel + after + ta.value.slice(e);
  ta.focus(); ta.selectionStart = s + before.length; ta.selectionEnd = s + before.length + sel.length;
}
function initToolbar() {
  const ta = document.querySelector('#lesson-form [name="content"]');
  $$("#lesson-form .rich-toolbar [data-cmd]").forEach((btn) => btn.addEventListener("click", (e) => {
    e.preventDefault();
    const cmd = btn.dataset.cmd;
    if (cmd === "bold") wrapSelection(ta, "**", "**");
    else if (cmd === "italic") wrapSelection(ta, "*", "*");
    else if (cmd === "h2") { const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + "\n## " + ta.value.slice(s); ta.focus(); }
    else if (cmd === "ul") { const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + "\n- " + ta.value.slice(s); ta.focus(); }
  }));
}

/* ---------- dynamic quiz builder ---------- */
function addQuestion(data) {
  const wrap = $("#questions-wrap"); if (!wrap) return;
  const idx = qSeq++;
  const keys = ["أ", "ب", "ج", "د"];
  const el = document.createElement("div");
  el.className = "q-item";
  el.innerHTML =
    '<div class="q-item__head"><span>السؤال <b class="q-num"></b></span>' +
    '<button type="button" class="icon-btn icon-btn--sm" data-remove-q aria-label="حذف">✕</button></div>' +
    '<input class="q-input" data-q-text placeholder="نص السؤال" value="' + (data ? escapeHTML(data.qText) : '') + '" />' +
    '<div class="q-item__opts">' +
      [0, 1, 2, 3].map((i) =>
        '<label class="q-opt"><input type="radio" name="correct-' + idx + '" value="' + i + '" ' +
        ((data && data.correctIdx === i) || (!data && i === 0) ? 'checked' : '') + ' />' +
        '<input class="q-input" data-opt="' + i + '" placeholder="الخيار ' + keys[i] + '" value="' + (data ? escapeHTML(data.options[i] || '') : '') + '" /></label>'
      ).join("") +
    '</div>';
  wrap.appendChild(el);
  el.querySelector("[data-remove-q]").addEventListener("click", () => { el.remove(); renumber(); });
  renumber();
}
function renumber() { $$("#questions-wrap .q-num").forEach((n, i) => (n.textContent = i + 1)); }

function collectQuiz() {
  const questions = [];
  $$("#questions-wrap .q-item").forEach((item) => {
    const qText = item.querySelector("[data-q-text]").value.trim();
    const options = $$("[data-opt]", item).map((o) => o.value.trim());
    const correctIdx = +((item.querySelector('input[type="radio"]:checked') || {}).value || 0);
    if (qText && options.filter(Boolean).length >= 2) questions.push({ qText, options, correctIdx });
  });
  return { questions };
}

/* ---------- publish ---------- */
async function publish(e) {
  e.preventDefault();
  const form = $("#lesson-form");
  const stage = form.stage.value;
  const grade = form.grade.value;
  const title = form.title.value.trim();
  const subtitle = form.subtitle.value.trim();
  const videoUrl = form.videoUrl.value.trim();
  const content = form.content.value.trim();

  if (!stage) return toast("اختر المرحلة", "error");
  if (!grade) return toast("اختر الصف", "error");
  if (title.length < 3) return toast("اكتب عنواناً للدرس", "error");
  if (content.length < 10) return toast("محتوى الدرس قصير جداً", "error");
  if (videoUrl && !/^https?:\/\//.test(videoUrl)) return toast("رابط الفيديو غير صالح", "error");

  const quiz = collectQuiz();
  const btn = $("#publish-lesson"); btn.disabled = true; const old = btn.textContent; btn.textContent = "جارٍ النشر…";
  try {
    await Backend.lessons.create({ stage, grade, title, subtitle, videoUrl, content, quiz });
    toast("تم نشر الدرس بنجاح ✅", "success");
    form.reset(); $("#questions-wrap").innerHTML = ""; qSeq = 0; addQuestion();
    store.set({ lessons: await Backend.lessons.list() });
    await renderManage();
  } catch (err) { toast(err.message || "تعذر النشر", "error"); }
  finally { btn.disabled = false; btn.textContent = old; }
}

/* ---------- manage lessons ---------- */
export async function renderManage() {
  const body = $("#manage-tbody"); if (!body) return;
  const lessons = await Backend.lessons.list();
  store.set({ lessons });
  if (!lessons.length) { body.innerHTML = '<tr><td colspan="5" class="td-empty">لا توجد دروس بعد</td></tr>'; return; }
  body.innerHTML = lessons.map((l) =>
    '<tr><td>' + escapeHTML(l.title) + '</td><td>' + stageLabel(l.stage) + '</td><td>' + gradeLabel(l.grade) + '</td>' +
    '<td>' + fmtDate(l.createdAt) + '</td>' +
    '<td><button class="btn btn--ghost btn--sm" data-del-lesson="' + l.id + '">حذف</button></td></tr>'
  ).join("");
  $$("[data-del-lesson]", body).forEach((b) => b.addEventListener("click", async () => {
    if (!confirm("حذف هذا الدرس نهائياً؟")) return;
    await Backend.lessons.remove(b.dataset.delLesson); toast("تم الحذف", "info");
    store.set({ lessons: await Backend.lessons.list() }); renderManage();
  }));
}
function fmtDate(t) { const ms = typeof t === "number" ? t : (t && t.seconds ? t.seconds * 1000 : Date.now()); return new Date(ms).toLocaleDateString("ar-EG"); }

/* ---------- students roster ---------- */
export async function renderStudents() {
  const body = $("#students-tbody"); if (!body) return;
  const [students, subs] = await Promise.all([Backend.students.list(), Backend.submissions.all ? Backend.submissions.all() : Promise.resolve([])]);
  const lessons = store.get("lessons") || await Backend.lessons.list();
  if (!students.length) { body.innerHTML = '<tr><td colspan="4" class="td-empty">لا يوجد طلاب مسجلون</td></tr>'; return; }
  body.innerHTML = students.map((s) => {
    const mine = subs.filter((x) => x.studentId === s.uid);
    const completed = new Set(mine.map((x) => x.lessonId)).size;
    const avg = mine.length ? Math.round(mine.reduce((n, x) => n + (x.score || 0), 0) / mine.length) : 0;
    return '<tr><td>' + escapeHTML(s.name || "—") + '</td>' +
      '<td><code class="track-code">' + escapeHTML(s.trackingId || "—") + '</code></td>' +
      '<td>' + completed + ' / ' + lessons.length + '</td><td>' + avg + '%</td></tr>';
  }).join("");
}

/* ---------- tabs ---------- */
function initTabs() {
  $$(".admin-tabs [data-admin-tab]").forEach((btn) => btn.addEventListener("click", () => {
    const tab = btn.dataset.adminTab;
    $$(".admin-tabs [data-admin-tab]").forEach((b) => b.classList.toggle("is-active", b === btn));
    $$("[data-admin-pane]").forEach((p) => (p.hidden = p.dataset.adminPane !== tab));
    if (tab === "manage") renderManage();
    if (tab === "students") renderStudents();
  }));
}

export function initAdminCMS() {
  const form = $("#lesson-form"); if (!form) return;
  initToolbar();
  initTabs();
  const add = $("#add-question"); add && add.addEventListener("click", () => addQuestion());
  const preview = $("#preview-lesson"); preview && preview.addEventListener("click", () => toast("المعاينة: المحتوى يُحفظ كما يُكتب ويُعرض في صفحة الدرس", "info"));
  form.addEventListener("submit", publish);
  addQuestion();
}

export async function onAdminEnter() { await renderManage(); }
