/* برنامج نقاط فيقوري — دخول العميل بالإيميل وكلمة المرور، وبطاقة النقاط */
import { firebaseConfig } from "./firebase-config.js";

const L = window.LOYALTY || { earnPerRiyal: 1, redeemBlock: 100, redeemValue: 10 };
const state = { ready: false, user: null, customer: null };
const emit = () => { window.VG_LOYALTY = state; window.dispatchEvent(new Event("vg:loyalty")); paintButton(); };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $ = id => document.getElementById(id);
const btn = $("acct"), acc = $("acc"), body = $("accBody");

function paintButton() {
  if (!state.ready) return;
  btn.classList.remove("hide"); document.getElementById("fAcct")?.classList.remove("hide");
  $("acctTx").innerHTML = state.customer ? `<b class="num">${state.customer.points}</b> نقطة` : "نقاطي";
}

const toLatin = s => String(s).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const normPhone = raw => { let d = toLatin(raw).replace(/\D/g, ""); if (!d) return ""; if (d.startsWith("00966")) d = d.slice(5); else if (d.startsWith("966")) d = d.slice(3); if (d.startsWith("0")) d = d.slice(1); return /^5\d{8}$/.test(d) ? "+966" + d : null; };
const localOf = p => p ? "0" + p.replace("+966", "") : "";
const errText = e => ({
  "auth/invalid-credential": "الإيميل أو كلمة المرور غير صحيحة",
  "auth/wrong-password": "الإيميل أو كلمة المرور غير صحيحة",
  "auth/user-not-found": "ما فيه حساب بهالإيميل، سوّ حساب جديد",
  "auth/email-already-in-use": "هالإيميل مسجل من قبل، سجّل دخول",
  "auth/invalid-email": "الإيميل غير صحيح",
  "auth/weak-password": "كلمة المرور لازم تكون 6 أحرف أو أكثر",
  "auth/too-many-requests": "محاولات كثيرة، حاول بعد شوي",
  "auth/network-request-failed": "تأكد من اتصالك بالإنترنت"
}[e?.code] || "صار خطأ، حاول مرة ثانية");

document.getElementById("fAcct")?.classList.add("hide");
if (firebaseConfig.apiKey) start().catch(err => console.warn("[vigore] loyalty off:", err));
else emit();

async function start() {
  const V = "10.12.2", base = `https://www.gstatic.com/firebasejs/${V}/`;
  const [{ initializeApp }, AU, FS] = await Promise.all([
    import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = AU.getAuth(app); auth.languageCode = "ar";
  const db = FS.getFirestore(app);
  state.ready = true; emit();

  let unsub = null, step = "login", history = [], draft = { email: "", name: "", phone: "" };

  AU.onAuthStateChanged(auth, async user => {
    state.user = user; state.customer = null; unsub?.(); unsub = null;
    if (!user) { step = step === "signup" ? "signup" : "login"; emit(); if (acc.open) render(); return; }
    if (!user.emailVerified) {
      try { await user.reload(); if (auth.currentUser?.emailVerified) { await auth.currentUser.getIdToken(true); state.user = auth.currentUser; watchCustomer(auth.currentUser); return; } } catch (e) {}
      step = "verify"; emit(); if (acc.open) render(); return;
    }
    watchCustomer(user);
  });

  function watchCustomer(user) {
    unsub?.();
    unsub = FS.onSnapshot(FS.doc(db, "customers", user.uid), snap => {
      if (snap.exists()) {
        const c = snap.data();
        state.customer = { ...c, uid: user.uid, phoneLocal: localOf(c.phone) };
        step = "card"; store.del(); loadHistory(user.uid);
      } else {
        state.customer = null;
        const saved = store.get();
        if (saved?.name) { saveProfile(saved); return; }
        step = "profile";
      }
      emit(); if (acc.open) render();
    }, err => console.warn(err));
  }
  const store = {
    get() { try { return JSON.parse(localStorage.getItem("vg-prof")); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem("vg-prof", JSON.stringify(v)); } catch (e) {} },
    del() { try { localStorage.removeItem("vg-prof"); } catch (e) {} }
  };
  const verifyUrl = () => ({ url: location.origin + location.pathname + "#points" });

  async function loadHistory(uid) {
    try {
      const qs = await FS.getDocs(FS.query(FS.collection(db, "transactions"), FS.where("uid", "==", uid), FS.limit(30)));
      history = qs.docs.map(d => d.data()).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).slice(0, 10);
      if (acc.open && step === "card") render();
    } catch (e) { console.warn(e); }
  }

  const profileFields = () => `
    <div class="fld"><label for="nm">الاسم</label><input id="nm" autocomplete="given-name" maxlength="40" value="${esc(draft.name)}" required></div>
    <div class="fld"><label for="ph">رقم الجوال (اختياري، عشان الكاشير يلاقيك أسرع)</label>
      <div class="ph-in"><input id="ph" inputmode="tel" autocomplete="tel" placeholder="05XXXXXXXX" value="${esc(draft.phone)}"></div></div>
    <label class="consent"><input type="checkbox" id="ok" required> أوافق إن فيقوري يحفظ إيميلي واسمي ورقمي ونقاطي لبرنامج الولاء، وأقدر أطلب حذفها في أي وقت.</label>`;

  function render(msg = "", good = "") {
    if (step === "login" || step === "signup") {
      const su = step === "signup";
      body.innerHTML = `
        <h3>${su ? "حساب جديد" : "نقاط فيقوري"}</h3>
        <p>${su ? "سجّل واجمع نقطة على كل ريال." : `اجمع نقطة على كل ريال. كل ${L.redeemBlock} نقطة = ${L.redeemValue} ريال خصم.`}</p>
        <form id="fAuth" novalidate>
          <div class="fld"><label for="em">الإيميل</label><input id="em" type="email" class="ltr" dir="ltr" autocomplete="email" value="${esc(draft.email)}" required></div>
          <div class="fld"><label for="pw">كلمة المرور${su ? " (6 أحرف أو أكثر)" : ""}</label><input id="pw" type="password" dir="ltr" autocomplete="${su ? "new-password" : "current-password"}" minlength="6" required></div>
          ${su ? profileFields() : ""}
          <div class="err" id="er">${esc(msg)}</div>${good ? `<p class="ok-msg" style="color:var(--lime-d);margin:0">${esc(good)}</p>` : ""}
          <div class="acts"><button class="btn pri" id="go" type="submit">${su ? "سجّل" : "دخول"}</button></div>
        </form>
        <p class="note">${su ? `عندك حساب؟ <a href="#" id="sw">سجّل دخول</a>` : `ما عندك حساب؟ <a href="#" id="sw">سوّ حساب جديد</a> · <a href="#" id="fg">نسيت كلمة المرور</a>`}</p>`;
      $("sw").addEventListener("click", e => { e.preventDefault(); keep(); step = su ? "login" : "signup"; render(); });
      $("fg")?.addEventListener("click", forgot);
      $("fAuth").addEventListener("submit", su ? signup : login);
    } else if (step === "verify") {
      body.innerHTML = `
        <h3>أكّد إيميلك</h3>
        <p>أرسلنا رابط تأكيد إلى <b class="num" dir="ltr">${esc(state.user?.email || "")}</b>. افتحه واضغط الرابط، وبعدها ارجع هنا.</p>
        <p style="font-size:14px">ما وصلك؟ شيّك على مجلد الرسائل غير المرغوب فيها (Spam).</p>
        <div class="err" id="er">${esc(msg)}</div>${good ? `<p style="color:var(--lime-d);margin:0">${esc(good)}</p>` : ""}
        <div class="acts"><button class="btn pri" type="button" id="go">أكّدت إيميلي</button></div>
        <div class="acts" style="margin-top:8px"><button class="btn ghost" type="button" id="re">إعادة الإرسال</button><button class="btn ghost" type="button" id="out">خروج</button></div>`;
      $("go").addEventListener("click", checkVerified);
      $("re").addEventListener("click", async () => {
        try { await AU.sendEmailVerification(auth.currentUser, verifyUrl()); render("", "أرسلنا الرابط مرة ثانية"); }
        catch (err) { console.warn(err); render(errText(err)); }
      });
      $("out").addEventListener("click", () => { step = "login"; AU.signOut(auth); });
    } else if (step === "profile") {
      body.innerHTML = `
        <h3>كمّل بياناتك</h3><p>آخر خطوة وتبدأ تجمع نقاط.</p>
        <form id="fProf" novalidate>${profileFields()}
          <div class="err" id="er">${esc(msg)}</div>
          <div class="acts"><button class="btn ghost" type="button" id="out">خروج</button><button class="btn pri" type="submit" id="go">حفظ</button></div>
        </form>`;
      $("out").addEventListener("click", () => AU.signOut(auth));
      $("fProf").addEventListener("submit", async e => { e.preventDefault(); const p = readProfile(); if (p) await saveProfile(p); });
    } else {
      const c = state.customer, pts = c.points || 0, rem = pts % L.redeemBlock;
      body.innerHTML = `
        <div class="card">
          <div class="hi">هلا ${esc(c.name)}</div>
          <div class="pts num">${pts} <small>نقطة</small></div>
          <div class="val">تساوي <b class="num">${Math.floor(pts / L.redeemBlock) * L.redeemValue}</b> ريال خصم</div>
          <div class="bar2"><i style="width:${(rem / L.redeemBlock) * 100}%"></i></div>
          <div class="nx">باقي <span class="num">${L.redeemBlock - rem}</span> نقطة على الخصم الجاي</div>
          <div class="phn num">${esc(c.phoneLocal || c.email || "")}</div>
        </div>
        <p style="margin-top:14px">عند الدفع اعطِ الكاشير ${c.phone ? "رقم جوالك أو إيميلك" : "إيميلك"}، وتنضاف نقاطك.</p>
        <div class="hist"><h4>آخر العمليات</h4>${history.length ? history.map(h => `
          <div class="h"><span>${h.type === "redeem" ? "استبدال نقاط" : "مشتريات"} <small class="num">${h.createdAt ? new Date(h.createdAt.seconds * 1000).toLocaleDateString("ar-SA-u-nu-latn", { day: "numeric", month: "short" }) : ""}</small></span>
          <span class="${h.points >= 0 ? "plus" : "minus"} num" dir="ltr">${h.points >= 0 ? "+" : ""}${h.points}</span></div>`).join("") : `<p>ما فيه عمليات للحين</p>`}</div>
        <p class="rules">نقطة على كل ريال · كل ${L.redeemBlock} نقطة = ${L.redeemValue} ريال خصم · الاستبدال عند الكاشير</p>
        <div class="acts"><button class="btn ghost" type="button" id="out">تسجيل خروج</button></div>`;
      $("out").addEventListener("click", () => { step = "login"; AU.signOut(auth); });
    }
  }

  const keep = () => {
    if ($("em")) draft.email = $("em").value.trim();
    if ($("nm")) draft.name = $("nm").value.trim();
    if ($("ph")) draft.phone = $("ph").value.trim();
  };
  const busy = t => { const b = $("go"); if (b) { b.disabled = true; b.textContent = t; } };

  function readProfile() {
    keep();
    const name = draft.name.slice(0, 40), phone = normPhone(draft.phone);
    if (!name) { render("اكتب اسمك"); return null; }
    if (phone === null) { render("رقم الجوال غير صحيح، اكتبه مثل 05XXXXXXXX أو خلّه فاضي"); return null; }
    if (!$("ok").checked) { render("لازم توافق على حفظ بياناتك عشان نسجلك"); return null; }
    return { name, phone };
  }
  async function saveProfile({ name, phone }) {
    busy("جاري الحفظ…");
    try {
      await FS.setDoc(FS.doc(db, "customers", state.user.uid), {
        name, email: (state.user.email || "").toLowerCase(), phone, points: 0, totalSpent: 0, visits: 0, createdAt: FS.serverTimestamp()
      });
    } catch (err) { console.warn(err); render("ما قدرنا نحفظ بياناتك، حاول مرة ثانية"); }
  }

  async function checkVerified() {
    busy("جاري التحقق…");
    try {
      const u = auth.currentUser; await u.reload(); await u.getIdToken(true);
      if (!auth.currentUser.emailVerified) return render("لسا ما تأكد الإيميل. اضغط الرابط اللي في رسالتنا أول.");
      state.user = auth.currentUser; step = "profile"; watchCustomer(auth.currentUser);
    } catch (err) { console.warn(err); render(errText(err)); }
  }

  async function login(e) {
    e.preventDefault(); keep();
    const pw = $("pw").value;
    if (!draft.email || !pw) return render("اكتب الإيميل وكلمة المرور");
    busy("جاري الدخول…");
    try { await AU.signInWithEmailAndPassword(auth, draft.email, pw); }
    catch (err) { console.warn(err); render(errText(err)); }
  }
  async function signup(e) {
    e.preventDefault();
    const pw = $("pw").value, prof = readProfile(); if (!prof) return;
    if (!draft.email) return render("اكتب الإيميل");
    if (pw.length < 6) return render("كلمة المرور لازم تكون 6 أحرف أو أكثر");
    busy("جاري التسجيل…");
    try {
      store.set(prof);
      const cred = await AU.createUserWithEmailAndPassword(auth, draft.email, pw);
      state.user = cred.user;
      await AU.sendEmailVerification(cred.user, verifyUrl());
      step = "verify"; render();
    } catch (err) { console.warn(err); render(errText(err)); }
  }
  async function forgot(e) {
    e.preventDefault(); keep();
    if (!draft.email) return render("اكتب إيميلك أول، وبعدها اضغط نسيت كلمة المرور");
    try { await AU.sendPasswordResetEmail(auth, draft.email); render("", "أرسلنا لك رابط تغيير كلمة المرور على إيميلك"); }
    catch (err) { console.warn(err); render(errText(err)); }
  }

  window.VG_openAccount = () => { render(); if (!acc.open) acc.showModal(); };
  if (location.hash === "#points") { window.history.replaceState(null, "", location.pathname); setTimeout(() => window.VG_openAccount(), 400); }
  btn.addEventListener("click", window.VG_openAccount);
  document.getElementById("fAcct")?.addEventListener("click", window.VG_openAccount);
  $("accX").addEventListener("click", () => acc.close());
}
