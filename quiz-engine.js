/* ================================================================
   Y_EDUX — MODULE C: GAMIFIED QUIZ ENGINE
   Per-question countdown with auto-submit, instant micro-feedback
   (green pulse / red shake), progress, resume-from-localStorage,
   confetti on pass, and submission persistence to the backend.
   ================================================================ */
import { Backend } from "./firebase-config.js";
import { store } from "./state.js";
import { $, toast, openModal, closeModal, escapeHTML } from "./ui.js";
import { fireConfetti } from "./confetti.js";

const PER_Q_SECONDS = 30;
const PASS_RATIO = 0.5;
const RING_LEN = 100.5; // matches CSS stroke-dasharray (r=16)

let state = null;
let timer = null;
let finished = false;

function persist() {
  if (!state) return;
  store.saveQuizState({ lessonId: state.lesson.id, index: state.index, answers: state.answers, remaining: state.remaining, startedAt: state.startedAt });
}

export function maybeResumeQuiz(lesson) {
  const saved = store.get("quiz");
  return saved && saved.lessonId === lesson.id ? saved : null;
}

export function startQuiz(lesson, resume) {
  const questions = (lesson.quiz && lesson.quiz.questions) || [];
  if (!questions.length) { toast("لا يوجد اختبار لهذا الدرس بعد", "info"); return; }
  finished = false;
  state = {
    lesson, questions,
    index: (resume && resume.index) || 0,
    answers: (resume && resume.answers) || [],
    remaining: (resume && resume.remaining) || PER_Q_SECONDS,
    startedAt: (resume && resume.startedAt) || Date.now(),
    locked: false,
  };
  $("#quiz-title").textContent = "اختبار: " + lesson.title;
  openModal("#quiz-modal");
  renderQuestion();
}
export { startQuiz as launchQuiz };

function renderQuestion() {
  const q = state.questions[state.index];
  const keys = ["أ", "ب", "ج", "د"];
  $("#quiz-stage").innerHTML =
    '<p class="quiz-q">' + escapeHTML(q.qText) + '</p>' +
    '<div class="quiz-options">' +
    q.options.map((opt, i) =>
      '<button class="quiz-option" type="button" data-i="' + i + '">' +
      '<span class="quiz-option__key">' + (keys[i] || i + 1) + '</span><span>' + escapeHTML(opt) + '</span></button>'
    ).join("") + '</div>';
  $("#quiz-stage").querySelectorAll(".quiz-option").forEach((b) => b.addEventListener("click", () => choose(+b.dataset.i)));
  $("#quiz-counter").textContent = (state.index + 1) + " / " + state.questions.length;
  $("#quiz-progress-bar").style.width = (state.index / state.questions.length) * 100 + "%";
  $("#quiz-next").textContent = state.index === state.questions.length - 1 ? "إنهاء" : "التالي";
  state.locked = false;
  startTimer();
  persist();
}

function startTimer() {
  stopTimer(); updateRing();
  timer = setInterval(() => {
    state.remaining--;
    updateRing();
    if (state.remaining <= 0) { toast("انتهى الوقت!", "info"); lockAndReveal(-1); setTimeout(advance, 900); }
    else persist();
  }, 1000);
}
function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

function updateRing() {
  const num = $("#quiz-timer-num"); if (num) num.textContent = Math.max(0, state.remaining);
  const ring = $("#quiz-timer-ring");
  if (ring) {
    const ratio = Math.max(0, state.remaining) / PER_Q_SECONDS;
    ring.style.strokeDashoffset = String(RING_LEN * (1 - ratio));
    ring.style.stroke = state.remaining <= 5 ? "var(--danger)" : "var(--imperial-gold)";
  }
}

function lockAndReveal(chosen) {
  if (state.locked) return;
  state.locked = true; stopTimer();
  const q = state.questions[state.index];
  const opts = $("#quiz-stage").querySelectorAll(".quiz-option");
  opts.forEach((o) => (o.style.pointerEvents = "none"));
  if (chosen >= 0) opts[chosen].classList.add(chosen === q.correctIdx ? "is-correct" : "is-wrong");
  if (chosen !== q.correctIdx && opts[q.correctIdx]) opts[q.correctIdx].classList.add("is-correct");
  state.answers[state.index] = chosen;
  persist();
}
function choose(i) { lockAndReveal(i); }

function advance() {
  if (state.index < state.questions.length - 1) { state.index++; state.remaining = PER_Q_SECONDS; renderQuestion(); }
  else finish();
}

async function finish() {
  stopTimer(); finished = true;
  const correct = state.answers.reduce((n, a, i) => n + (a === state.questions[i].correctIdx ? 1 : 0), 0);
  const total = state.questions.length;
  const score = Math.round((correct / total) * 100);
  const passed = correct / total >= PASS_RATIO;
  $("#quiz-progress-bar").style.width = "100%";

  $("#quiz-stage").innerHTML =
    '<div style="text-align:center;padding:16px">' +
    '<div style="font-size:3rem">' + (passed ? "🎉" : "💪") + '</div>' +
    '<h3 style="font-family:var(--font-head);font-size:1.6rem;margin:8px 0">' + (passed ? "أحسنت!" : "حاول مرة أخرى") + '</h3>' +
    '<p style="color:var(--text-soft)">نتيجتك: <b style="color:var(--accent)">' + correct + ' / ' + total + '</b> (' + score + '%)</p></div>';
  const nextBtn = $("#quiz-next"); nextBtn.textContent = "إغلاق";
  $("#quiz-counter").textContent = total + " / " + total;

  if (passed) fireConfetti($("#confetti-canvas"));

  const user = store.get("user");
  if (user && user.role === "student") {
    try {
      await Backend.submissions.add({ studentId: user.uid, lessonId: state.lesson.id, score, totalQuestions: total });
      store.setLessonProgress(state.lesson.id, { status: "completed" });
    } catch (e) { console.warn("submission failed", e); }
  }
  store.clearQuizState();
  toast(passed ? "تم حفظ نتيجتك" : "يمكنك إعادة المحاولة", passed ? "success" : "info");
}

function onNext() {
  if (finished) { closeModal("#quiz-modal"); return; }
  if (!state.locked) { toast("اختر إجابة أولاً", "info"); return; }
  advance();
}

export function initQuizEngine() {
  const next = $("#quiz-next"); next && next.addEventListener("click", onNext);
  const close = document.querySelector("[data-close-quiz]");
  close && close.addEventListener("click", () => { stopTimer(); closeModal("#quiz-modal"); });
}
