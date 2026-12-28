/* ============================================================
   فريق فيقوري — طبقة البيانات
   - على الموقع: Firebase (دخول بالإيميل، والمهام محفوظة ومشتركة)
   - داخل المعاينة: بيانات تجريبية تنمسح مع التحديث
   المجموعات: team (الأعضاء) ، tasks (المهام) ، tasks/{id}/updates (التحديثات) ، tasks/{id}/updates/{id}/files (المرفقات)
   ============================================================ */
export const STATUS = { todo: "جديدة", doing: "قيد الشغل", review: "بانتظار المدير", done: "مكتملة" };
export const PRIO = { high: "عاجلة", normal: "عادية", low: "على مهلك" };

/* ---------- Firebase ---------- */
export async function cloudStore() {
  const { firebaseConfig } = await import("../firebase-config.js");
  const base = "https://www.gstatic.com/firebasejs/10.12.2/";
  const [{ initializeApp }, AU, FS] = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")]);
  const app = initializeApp(firebaseConfig, "team"), auth = AU.getAuth(app), db = FS.getFirestore(app);
  auth.languageCode = "ar";
  const now = () => FS.serverTimestamp(), ms = t => t?.toMillis?.() ?? Date.now();
  const rows = q => q.docs.map(d => { const v = d.data(); return { id: d.id, ...v, at: ms(v.at), changed: ms(v.changed) }; });
  const watch = (q, cb, bad) => FS.onSnapshot(q, s => cb(rows(s)), e => { console.warn(e); bad?.(e); });
  let me = null;
  const tasks = FS.collection(db, "tasks"), ups = id => FS.collection(db, "tasks", id, "updates");
  return {
    demo: false,
    /* cb(user) : null خارج الحساب ، role = pending ينتظر موافقة المدير */
    onUser(cb) {
      let off = null;
      AU.onAuthStateChanged(auth, u => {
        off?.(); off = null; me = null;
        if (!u) return cb(null);
        off = FS.onSnapshot(FS.doc(db, "team", u.uid), s => { me = s.exists() ? { id: u.uid, email: u.email, ...s.data() } : { id: u.uid, email: u.email, name: "", role: "none" }; cb(me); }, e => { console.warn(e); cb({ id: u.uid, email: u.email, name: "", role: "error" }); });
      });
    },
    login: (email, pw) => AU.signInWithEmailAndPassword(auth, email, pw),
    async signup(name, email, pw) {
      let u;
      try { u = (await AU.createUserWithEmailAndPassword(auth, email, pw)).user; }
      catch (e) { if (e.code !== "auth/email-already-in-use") throw e; u = (await AU.signInWithEmailAndPassword(auth, email, pw)).user; }
      await this.join(name, u);
    },
    join: (name, u = auth.currentUser) => FS.setDoc(FS.doc(db, "team", u.uid), { name, email: (u.email || "").toLowerCase(), role: "pending", at: now() }),
    reset: email => AU.sendPasswordResetEmail(auth, email),
    logout: () => AU.signOut(auth),
    watchTeam: (cb, bad) => watch(FS.collection(db, "team"), cb, bad),
    setMember: (id, v) => FS.updateDoc(FS.doc(db, "team", id), v),
    removeMember: id => FS.deleteDoc(FS.doc(db, "team", id)),
    watchTasks: (cb, bad) => watch(me.role === "manager" ? tasks : FS.query(tasks, FS.where("to", "==", me.id)), cb, bad),
    addTask: v => FS.addDoc(tasks, { ...v, status: "todo", by: me.id, count: 0, at: now(), changed: now() }).then(r => r.id),
    editTask: (id, v) => FS.updateDoc(FS.doc(tasks, id), { ...v, changed: now() }),
    async removeTask(id) {
      const s = await FS.getDocs(ups(id));
      for (const d of s.docs) { const f = await FS.getDocs(FS.collection(d.ref, "files")); for (const x of f.docs) await FS.deleteDoc(x.ref); await FS.deleteDoc(d.ref); }
      await FS.deleteDoc(FS.doc(tasks, id));
    },
    watchUpdates: (id, cb, bad) => watch(FS.query(ups(id), FS.orderBy("at")), cb, bad),
    /* التحديث يغيّر حالة المهمة معه، والمرفق ينحفظ في مستند مستقل */
    async addUpdate(task, { text, status, files }) {
      const u = FS.doc(ups(task.id));
      const b = FS.writeBatch(db);
      b.set(u, { text, by: me.id, name: me.name, status: status || "", files: files.map(f => ({ name: f.name, type: f.type, size: f.size })), at: now() });
      b.update(FS.doc(tasks, task.id), { ...(status ? { status } : {}), count: FS.increment(1), last: text.slice(0, 120), changed: now() });
      await b.commit();
      for (let i = 0; i < files.length; i++) await FS.setDoc(FS.doc(u, "files", String(i)), { data: files[i].data });
    },
    file: async (task, up, i) => { const s = await FS.getDoc(FS.doc(db, "tasks", task, "updates", up, "files", String(i))); return s.data()?.data || ""; }
  };
}

/* ---------- المعاينة التجريبية ---------- */
export function demoStore() {
  const H = 36e5, D = 24 * H, t0 = Date.now(), day = n => { const d = new Date(t0 + n * D); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const team = [
    { id: "m", name: "المدير", email: "manager@example.com", role: "manager", at: t0 },
    { id: "a", name: "أسرار", email: "asrar@example.com", role: "staff", job: "تصميم", at: t0 },
    { id: "b", name: "موظف تجريبي", email: "staff@example.com", role: "staff", job: "تشغيل", at: t0 },
    { id: "c", name: "طلب انضمام تجريبي", email: "new@example.com", role: "pending", at: t0 }
  ];
  const mk = (id, title, note, to, prio, due, status, h, up = []) => ({ id, title, note, to, prio, due, status, by: "m", at: t0 - 3 * D, changed: t0 - h * H, count: up.length, last: up.at(-1)?.text || "", up: up.map((u, i) => ({ id: "u" + i, files: [], status: "", name: team.find(x => x.id === u.by).name, at: t0 - (h + up.length - 1 - i) * H, ...u })) });
  let tasks = [
    mk("1", "تصميم ستيكر المشروبات الشتوية", "مقاس 7×7 سم، بألوان الهوية. نحتاج نسختين نختار منها.", "a", "high", day(1), "doing", 2, [{ by: "a", text: "بدأت، وبرسل النسختين اليوم.", status: "doing" }]),
    mk("2", "بوستات الأسبوع للانستقرام", "3 بوستات و3 ستوري عن بوكسات الجمعات.", "a", "normal", day(3), "todo", 20),
    mk("3", "تحديث أسعار المنيو", "راجعي الأسعار في الموقع مع القائمة الجديدة.", "a", "normal", day(0), "review", 1, [{ by: "a", text: "حدّثت كل الأسعار، راجعها من الموقع.", status: "review" }]),
    mk("4", "جرد أكواب فرع غرناطة", "العدد المتبقي من كل مقاس، مع صورة للرف.", "b", "high", day(-1), "todo", 30),
    mk("5", "تصوير التشيز كيك", "خلفية بيضاء، 4 زوايا.", "a", "low", day(-2), "done", 40, [{ by: "a", text: "خلّصت التصوير.", status: "review" }, { by: "m", text: "ممتاز، معتمد.", status: "done" }])
  ];
  let me = null, n = 10; const L = new Set(), emit = () => L.forEach(f => f());
  const sub = f => { L.add(f); f(); return () => L.delete(f); };
  const find = id => tasks.find(t => t.id === id), ok = v => { emit(); return Promise.resolve(v); };
  let userCb = null;
  return {
    demo: true, people: team,
    onUser(cb) { userCb = cb; cb(me); },
    as(id) { me = team.find(x => x.id === id) || null; L.clear(); userCb(me); },
    login: async () => {}, signup: async () => {}, join: async () => {}, reset: async () => {},
    logout: async () => { me = null; L.clear(); userCb(null); },
    watchTeam: cb => sub(() => cb([...team])),
    setMember: (id, v) => { Object.assign(team.find(x => x.id === id), v); return ok(); },
    removeMember: id => { team.splice(team.findIndex(x => x.id === id), 1); return ok(); },
    watchTasks: cb => sub(() => cb(tasks.filter(t => me && (me.role === "manager" || t.to === me.id)).map(t => ({ ...t })))),
    addTask: v => { const id = String(n++); tasks.push({ ...v, id, status: "todo", by: me.id, count: 0, at: Date.now(), changed: Date.now(), up: [] }); return ok(id); },
    editTask: (id, v) => { Object.assign(find(id), v, { changed: Date.now() }); return ok(); },
    removeTask: id => { tasks = tasks.filter(t => t.id !== id); return ok(); },
    watchUpdates: (id, cb) => sub(() => find(id) && cb(find(id).up.map(u => ({ ...u })))),
    addUpdate: (task, { text, status, files }) => { const t = find(task.id); t.up.push({ id: "u" + n++, by: me.id, name: me.name, text, status: status || "", files, at: Date.now() }); if (status) t.status = status; t.count++; t.last = text; t.changed = Date.now(); return ok(); },
    file: async (task, up, i) => find(task).up.find(u => u.id === up).files[i].data
  };
}
