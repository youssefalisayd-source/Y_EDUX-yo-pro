/* ================================================================
   Y_EDUX — CENTRAL STATE MANAGER
   Tiny reactive store + localStorage sync for state preservation
   (Module C: refresh/close mid-lesson or mid-quiz restores state).
   ================================================================ */

const PERSIST_KEY = "yedux_state_v1";

const defaultState = {
  user: null,            // current auth profile
  theme: "dark",
  route: "#/",
  lessons: [],           // cached lessons list
  activeLesson: null,    // lesson being viewed
  lessonProgress: {},    // { [lessonId]: { scroll, elapsed, status } }
  quiz: null,            // { lessonId, index, answers, remaining, startedAt } for resume
};

function loadPersisted() {
  try {
    const raw = JSON.parse(localStorage.getItem(PERSIST_KEY)) || {};
    // Only rehydrate safe, serializable slices
    return {
      theme: raw.theme ?? defaultState.theme,
      lessonProgress: raw.lessonProgress ?? {},
      quiz: raw.quiz ?? null,
    };
  } catch { return {}; }
}

class Store {
  constructor() {
    this.state = { ...defaultState, ...loadPersisted() };
    this._subs = new Map(); // key -> Set(cb)
    this._any = new Set();
  }
  get(key) { return key ? this.state[key] : this.state; }

  set(patch, opts = {}) {
    const prev = this.state;
    this.state = { ...prev, ...patch };
    Object.keys(patch).forEach((k) => {
      if (this._subs.has(k)) this._subs.get(k).forEach((cb) => cb(this.state[k], prev[k]));
    });
    this._any.forEach((cb) => cb(this.state, prev));
    if (opts.persist !== false) this.persist();
  }

  /* nested helpers for progress + quiz resume */
  setLessonProgress(lessonId, data) {
    const lp = { ...this.state.lessonProgress, [lessonId]: { ...(this.state.lessonProgress[lessonId] || {}), ...data } };
    this.set({ lessonProgress: lp });
  }
  getLessonProgress(lessonId) { return this.state.lessonProgress[lessonId] || { scroll: 0, elapsed: 0, status: "in_progress" }; }
  saveQuizState(q) { this.set({ quiz: q }); }
  clearQuizState() { this.set({ quiz: null }); }

  on(key, cb) {
    if (!this._subs.has(key)) this._subs.set(key, new Set());
    this._subs.get(key).add(cb);
    return () => this._subs.get(key).delete(cb);
  }
  onAny(cb) { this._any.add(cb); return () => this._any.delete(cb); }

  persist() {
    const { theme, lessonProgress, quiz } = this.state;
    try { localStorage.setItem(PERSIST_KEY, JSON.stringify({ theme, lessonProgress, quiz })); } catch {}
  }
}

export const store = new Store();
