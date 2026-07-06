/* ================================================================
   Y_EDUX — FIREBASE INTEGRATION HUB + DATA SERVICE (Module core)
   ----------------------------------------------------------------
   Uses Firebase v10 Modular SDK via CDN when configured. Falls back
   to a fully-working localStorage "demo" backend so the SPA runs on
   GitHub Pages out-of-the-box before real keys are added.

   ▶ To go live: fill firebaseConfig below with your project keys and
     set the Admin UID in ADMIN_UID. Everything else auto-switches.
   ================================================================ */

/* 1) PROJECT CONFIG — replace placeholders with your Firebase keys */
export const firebaseConfig = {
  apiKey: "AIzaSyDGAzsc332H7SZM8fAeR8wc45HtAUCGZCA",
  authDomain: "yeudex.firebaseapp.com",
  projectId: "yeudex",
  storageBucket: " yeudex.firebasestorage.app ",
  messagingSenderId: "324654044894",
  appId: "1:324654044894:web:83bcad3bf48c80c657144f",
};

/* Admin is strictly Mr. Youssef Ali via UID verification */
export const ADMIN_UID = "bYt2FoqiFsSmbQxa9NExOoqzhR92";
export const ADMIN_EMAIL = "youssef3lisayd@gmail.com";
export const OWNER_WHATSAPP = "201034288343";

const SDK = "https://www.gstatic.com/firebasejs/10.12.2";
const isConfigured = !/^YOUR_/.test(firebaseConfig.apiKey);

const LS = {
  users: "yedux_users",
  session: "yedux_session",
  lessons: "yedux_lessons",
  submissions: "yedux_submissions",
};

/* ---------- utilities ---------- */
const uid = () => "id_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
export const genTrackingId = () => {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 12; i++) s += c[Math.floor(Math.random() * c.length)];
  return s;
};

/* ---------- demo seed (real history content) ---------- */
function seedDemo() {
  if (read(LS.lessons, null)) return;
  const now = Date.now();
  const lessons = [
    {
      id: uid(), stage: "secondary", grade: "s1",
      title: "خلفاء محمد علي وازدياد النفوذ الأجنبي",
      subtitle: "من عباس الأول حتى الاحتلال البريطاني",
      videoUrl: "",
      content: "## مقدمة\nبعد وفاة محمد علي سنة 1849 تولّى حكم مصر خلفاؤه، وقد شهدت البلاد تزايداً في النفوذ الأجنبي.\n\n## عصر عباس الأول (1849)\nاتسم عهده بالتحفظ تجاه النفوذ الأوروبي.\n\n## عصر سعيد (1854)\nمنح امتياز حفر قناة السويس لدو لسبس.\n\n## عصر إسماعيل (1863)\nتوسّع في الإصلاحات لكن تراكمت الديون حتى افتتاح قناة السويس 1869.\n\n## الاحتلال البريطاني (1882)\nانتهت الأحداث باحتلال بريطانيا لمصر بعد الثورة العرابية.",
      quiz: { questions: [
        { qText: "متى توفّي محمد علي؟", options: ["1848", "1849", "1850", "1854"], correctIdx: 1 },
        { qText: "من منح امتياز حفر قناة السويس؟", options: ["عباس الأول", "سعيد", "إسماعيل", "توفيق"], correctIdx: 1 },
        { qText: "في أي عام افتتحت قناة السويس؟", options: ["1863", "1869", "1875", "1882"], correctIdx: 1 },
        { qText: "في أي عام بدأ الاحتلال البريطاني لمصر؟", options: ["1879", "1881", "1882", "1885"], correctIdx: 2 },
      ] },
      createdAt: now - 86400000 * 3,
    },
    {
      id: uid(), stage: "secondary", grade: "s1",
      title: "الحملة الفرنسية على مصر",
      subtitle: "أسبابها ونتائجها (1798 - 1801)",
      videoUrl: "",
      content: "## قائد الحملة\nقاد الحملة الفرنسية نابليون بونابرت سنة 1798.\n\n## أسباب الحملة\nالسيطرة على طريق الهند وضرب المصالح البريطانية.\n\n## النهاية\nجلاء الفرنسيين سنة 1801.",
      quiz: { questions: [
        { qText: "قائد الحملة الفرنسية على مصر هو ........ .", options: ["كليبر", "نابليون بونابرت", "دو لسبس", "منو"], correctIdx: 1 },
        { qText: "متى بدأت الحملة الفرنسية؟", options: ["1798", "1801", "1805", "1811"], correctIdx: 0 },
        { qText: "متى جلا الفرنسيون عن مصر؟", options: ["1799", "1800", "1801", "1802"], correctIdx: 2 },
      ] },
      createdAt: now - 86400000 * 6,
    },
    {
      id: uid(), stage: "prep", grade: "p1",
      title: "الموقع الجغرافي لمصر",
      subtitle: "أهمية الموقع ومظاهر السطح",
      videoUrl: "",
      content: "## موقع مصر\nتقع مصر في الركن الشمالي الشرقي لقارة أفريقيا.\n\n## الأهمية\nتوسّط مصر لقارات العالم القديم جعلها ملتقى طرق التجارة.",
      quiz: { questions: [
        { qText: "تقع مصر في الركن ........ من أفريقيا.", options: ["الشمالي الشرقي", "الجنوبي الغربي", "الشمالي الغربي", "الجنوبي الشرقي"], correctIdx: 0 },
        { qText: "يحد مصر شمالاً ........ .", options: ["البحر الأحمر", "البحر المتوسط", "ليبيا", "السودان"], correctIdx: 1 },
      ] },
      createdAt: now - 86400000 * 1,
    },
  ];
  write(LS.lessons, lessons);
  write(LS.submissions, []);
  if (!read(LS.users, null)) write(LS.users, []);
}

/* ================================================================
   DEMO BACKEND (localStorage)
   ================================================================ */
const DemoBackend = {
  mode: "demo",
  _listeners: new Set(),
  async init() { seedDemo(); const s = read(LS.session, null); this._notify(s); return s; },
  _notify(u) { this._listeners.forEach((cb) => cb(u)); },
  auth: {
    onChange(cb) { DemoBackend._listeners.add(cb); return () => DemoBackend._listeners.delete(cb); },
    current() { return read(LS.session, null); },
    async signUp({ name, email, password, phone, role }) {
      const users = read(LS.users, []);
      if (users.some((u) => u.email === email)) throw new Error("البريد مستخدم بالفعل");
      const user = {
        uid: uid(), name, email, password, phone: phone || "", role: role || "student",
        trackingId: role === "student" ? genTrackingId() : null, createdAt: Date.now(),
      };
      users.push(user); write(LS.users, users);
      const safe = { ...user }; delete safe.password;
      write(LS.session, safe); DemoBackend._notify(safe); return safe;
    },
    async signIn({ email, password }) {
      const users = read(LS.users, []);
      const u = users.find((x) => x.email === email && x.password === password);
      if (!u) throw new Error("بيانات الدخول غير صحيحة");
      const safe = { ...u }; delete safe.password;
      write(LS.session, safe); DemoBackend._notify(safe); return safe;
    },
    async signOut() { localStorage.removeItem(LS.session); DemoBackend._notify(null); },
  },
  lessons: {
    async list() { return read(LS.lessons, []).sort((a, b) => b.createdAt - a.createdAt); },
    async get(id) { return read(LS.lessons, []).find((l) => l.id === id) || null; },
    async create(data) {
      const lessons = read(LS.lessons, []);
      const lesson = { id: uid(), createdAt: Date.now(), ...data };
      lessons.push(lesson); write(LS.lessons, lessons); return lesson;
    },
    async remove(id) { write(LS.lessons, read(LS.lessons, []).filter((l) => l.id !== id)); },
  },
  submissions: {
    async add(data) {
      const subs = read(LS.submissions, []);
      const sub = { id: uid(), completedAt: Date.now(), ...data };
      subs.push(sub); write(LS.submissions, subs); return sub;
    },
    async listByStudent(studentId) { return read(LS.submissions, []).filter((s) => s.studentId === studentId); },
    async all() { return read(LS.submissions, []); },
  },
  students: {
    async getByTracking(trackingId) {
      const u = read(LS.users, []).find((x) => x.trackingId === trackingId);
      if (!u) return null;
      const safe = { ...u }; delete safe.password; return safe;
    },
    async list() { return read(LS.users, []).filter((u) => u.role === "student").map((u) => { const s = { ...u }; delete s.password; return s; }); },
  },
};

/* ================================================================
   FIREBASE BACKEND (v10 modular, loaded on demand)
   ================================================================ */
async function makeFirebaseBackend() {
  const [{ initializeApp }, authMod, fsMod] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = authMod.getAuth(app);
  await authMod.setPersistence(auth, authMod.browserLocalPersistence);
  const db = fsMod.getFirestore(app);
  const { collection, doc, getDoc, getDocs, setDoc, addDoc, deleteDoc, query, where, orderBy, serverTimestamp } = fsMod;

  async function profileFor(user) {
    if (!user) return null;
    const snap = await getDoc(doc(db, "users", user.uid));
    const data = snap.exists() ? snap.data() : {};
    return { uid: user.uid, email: user.email, role: user.uid === ADMIN_UID ? "admin" : (data.role || "student"), ...data };
  }

  return {
    mode: "firebase",
    async init() { return new Promise((res) => authMod.onAuthStateChanged(auth, async (u) => res(await profileFor(u)))); },
    auth: {
      onChange(cb) { return authMod.onAuthStateChanged(auth, async (u) => cb(await profileFor(u))); },
      current() { return auth.currentUser; },
      async signUp({ name, email, password, phone, role }) {
        const cred = await authMod.createUserWithEmailAndPassword(auth, email, password);
        const isStudent = (role || "student") === "student";
        const profile = { uid: cred.user.uid, name, email, phone: phone || "", role: role || "student", trackingId: isStudent ? genTrackingId() : null, createdAt: serverTimestamp() };
        await setDoc(doc(db, "users", cred.user.uid), profile);
        return profileFor(cred.user);
      },
      async signIn({ email, password }) { const c = await authMod.signInWithEmailAndPassword(auth, email, password); return profileFor(c.user); },
      async signOut() { return authMod.signOut(auth); },
    },
    lessons: {
      async list() { const q = query(collection(db, "lessons"), orderBy("createdAt", "desc")); return (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() })); },
      async get(id) { const s = await getDoc(doc(db, "lessons", id)); return s.exists() ? { id: s.id, ...s.data() } : null; },
      async create(data) { const ref = await addDoc(collection(db, "lessons"), { ...data, createdAt: serverTimestamp() }); return { id: ref.id, ...data }; },
      async remove(id) { return deleteDoc(doc(db, "lessons", id)); },
    },
    submissions: {
      async add(data) { const ref = await addDoc(collection(db, "submissions"), { ...data, completedAt: serverTimestamp() }); return { id: ref.id, ...data }; },
      async listByStudent(studentId) { const q = query(collection(db, "submissions"), where("studentId", "==", studentId)); return (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() })); },
      async all() { return (await getDocs(collection(db, "submissions"))).docs.map((d) => ({ id: d.id, ...d.data() })); },
    },
    students: {
      async getByTracking(trackingId) { const q = query(collection(db, "users"), where("trackingId", "==", trackingId)); const r = await getDocs(q); return r.empty ? null : { uid: r.docs[0].id, ...r.docs[0].data() }; },
      async list() { const q = query(collection(db, "users"), where("role", "==", "student")); return (await getDocs(q)).docs.map((d) => ({ uid: d.id, ...d.data() })); },
    },
  };
}

/* ================================================================
   PUBLIC EXPORT: Backend (resolves to demo or firebase)
   ================================================================ */
export let Backend = DemoBackend;
export async function initBackend() {
  if (isConfigured) {
    try { Backend = await makeFirebaseBackend(); }
    catch (e) { console.warn("[Y_EDUX] Firebase init failed — using demo backend.", e); Backend = DemoBackend; }
  }
  const user = await Backend.init();
  return { user, mode: Backend.mode };
}
