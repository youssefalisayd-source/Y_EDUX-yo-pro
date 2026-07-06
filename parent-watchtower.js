/* ================================================================
   Y_EDUX — MODULE D: PARENTAL WATCHTOWER (برج متابعة ولي الأمر)
   12-char tracking-ID lookup, CSS analytics (progress ring, completion
   bar, last-10 quizzes bar chart), and a WhatsApp bridge composing a
   pre-filled performance summary to the teacher.
   ================================================================ */
import { Backend, OWNER_WHATSAPP } from "./firebase-config.js";
import { $, $$, toast, escapeHTML, setRing, gradeLabel } from "./ui.js";

let lastReport = null;

async function lookup(e) {
  e && e.preventDefault();
  const form = $("#parent-lookup");
  const input = form.querySelector('[name="trackingId"]');
  const raw = input.value.trim().toUpperCase().replace(/\s|-/g, "");
  if (raw.length !== 12) { toast("معرّف المتابعة يجب أن يكون 12 خانة", "error"); return; }
  const btn = form.querySelector('button[type="submit"]'); btn.disabled = true; const old = btn.textContent; btn.textContent = "جارٍ البحث…";
  try {
    const student = await Backend.students.getByTracking(raw);
    if (!student) { toast("لم يتم العثور على طالب بهذا المعرّف", "error"); $("#parent-report").hidden = true; return; }
    const [subs, lessons] = await Promise.all([
      Backend.submissions.listByStudent(student.uid),
      Backend.lessons.list(),
    ]);
    renderReport(student, subs, lessons);
  } catch (err) { toast(err.message || "تعذر جلب البيانات", "error"); }
  finally { btn.disabled = false; btn.textContent = old; }
}

function renderReport(student, subs, lessons) {
  const report = $("#parent-report"); report.hidden = false;
  const ordered = [...subs].sort((a, b) => toMs(a.completedAt) - toMs(b.completedAt));
  const totalLessons = lessons.length || 1;
  const completed = new Set(subs.map((s) => s.lessonId)).size;
  const completion = Math.round((completed / totalLessons) * 100);
  const avg = subs.length ? Math.round(subs.reduce((n, s) => n + (s.score || 0), 0) / subs.length) : 0;

  setText("[data-report-name]", student.name || "الطالب");
  setText("[data-report-grade]", gradeLabel(student.grade) || "طالب");

  const bar = $("[data-report-completion]"); if (bar) bar.style.width = completion + "%";
  setText("[data-report-completion-label]", completion + "%");
  const ring = document.querySelector('#parent-report .ring-progress'); setRing(ring, avg);

  const chart = $("#parent-chart");
  const last10 = ordered.slice(-10);
  if (chart) {
    chart.innerHTML = last10.length ? last10.map((s) => {
      const title = (lessons.find((l) => l.id === s.lessonId) || {}).title || "اختبار";
      const score = s.score || 0;
      return '<div class="bar-chart__col" title="' + escapeHTML(title) + ': ' + score + '%">' +
        '<span class="bar-chart__val">' + score + '</span>' +
        '<span class="bar-chart__bar" style="height:' + Math.max(4, score) + '%"></span></div>';
    }).join("") : '<p class="td-empty" style="margin:auto">لم يؤدّ الطالب أي اختبار بعد</p>';
  }

  lastReport = { name: student.name, avg, completion, count: subs.length, completed, totalLessons };
}

function toMs(t) { if (!t) return 0; if (typeof t === "number") return t; if (t.seconds) return t.seconds * 1000; return new Date(t).getTime() || 0; }
function setText(sel, text) { const el = $(sel); if (el) el.textContent = text; }

function sendWhatsApp() {
  if (!lastReport) { toast("ابحث عن تقرير أولاً", "info"); return; }
  const r = lastReport;
  const msg = "السلام عليكم أ.يوسف،\n" +
    "استفسار عن مستوى الطالب: " + (r.name || "—") + "\n" +
    "• متوسط الدرجات: " + r.avg + "%\n" +
    "• نسبة إكمال المنهج: " + r.completion + "% (" + r.completed + "/" + r.totalLessons + ")\n" +
    "• عدد الاختبارات: " + r.count + "\nشكراً لحضرتك.";
  const url = "https://wa.me/" + OWNER_WHATSAPP + "?text=" + encodeURIComponent(msg);
  window.open(url, "_blank", "noopener");
}

export function initParentWatchtower() {
  const form = $("#parent-lookup"); if (!form) return;
  form.addEventListener("submit", lookup);
  const wa = $("#whatsapp-bridge"); wa && wa.addEventListener("click", sendWhatsApp);
  const input = form.querySelector('[name="trackingId"]');
  input && input.addEventListener("input", () => {
    const v = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
    input.value = v.replace(/(.{4})/g, "$1-").replace(/-$/, "");
  });
}
