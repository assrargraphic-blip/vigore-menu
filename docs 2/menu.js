/* ============================================================
   منيو فيقوري — ملف البيانات
   لإضافة صنف جديد: انسخ أي سطر صنف داخل القسم المناسب وعدّل قيمه.

   name    : اسم الصنف
   note    : وصف صغير بجانب الاسم (اختياري)
   price   : السعر — رقم واحد مثل 15 ، أو حجمين مثل [5, 7]
   img     : اسم الصورة داخل مجلد img (اختياري — بدونها تظهر شارة V)
   cal     : السعرات الحرارية (اختياري)
   min     : دقائق الجري لحرق السعرات (اختياري)
   best    : true لإظهار شارة "الأكثر طلباً"
   allergens: من هذه القائمة فقط: nuts, eggs, milk, wheat, soy, cinnamon

   لإضافة قسم جديد: انسخ قسماً كاملاً { id, title, items: [...] }
   ============================================================ */

window.MENU = [
  {
    id: "sweets",
    title: "الحلويات",
    items: [
      { name: "كوب فرنش توست", price: 15, img: "french-toast", cal: 350, min: 43, best: true, allergens: ["nuts", "eggs", "milk", "wheat"] },
      { name: "كوب فرنش توست", note: "شوكليت بلجيكي", price: 19, img: "french-toast", cal: 375, min: 50, allergens: ["nuts", "eggs", "milk", "wheat"] },
      { name: "ترامسيو", price: 16, img: "tiramisu", cal: 275, min: 34, allergens: ["eggs", "milk", "wheat"] },
      { name: "تشيز كيك مدريد", price: 19, img: "cheesecake", cal: 370, min: 46, best: true, allergens: ["eggs", "milk", "wheat"] },
      { name: "تشوكو ترامسيو", price: 17, img: "choco-tiramisu", cal: 295, min: 37, allergens: ["nuts", "eggs", "milk", "wheat"] },
      { name: "كوكيز فيقوري", price: 6, img: "cookie", cal: 180, min: 22, allergens: ["nuts", "eggs", "milk", "wheat"] }
    ]
  },
  {
    id: "hot",
    title: "المشروبات الساخنة",
    items: [
      { name: "قهوة اليوم", price: [5, 7], img: "coffee", cal: 2, min: 1 }
    ]
  },
  {
    id: "cold",
    title: "المشروبات الباردة",
    items: [
      { name: "ايس قهوة اليوم", price: 5, img: "ice-coffee", cal: 2, min: 1 },
      { name: "ايس كركدية", price: [7, 10], img: "karkade", cal: 72, min: 9 },
      { name: "ايس ماتشا فيقوري", price: 16, img: "matcha", cal: 200, min: 25, best: true },
      { name: "مياه", price: 1 }
    ]
  },
  {
    id: "boxes",
    title: "بوكسات الجمعات",
    items: [
      { name: "بوكس قهوة اليوم", price: 29, img: "box", cal: 2, min: 1 },
      { name: "بوكس ايس كركدية", price: 35, img: "box", cal: 72, min: 9 },
      { name: "بوكس ايس ماتشا", price: 49, img: "box", cal: 200, min: 25 }
    ]
  },
  {
    id: "addons",
    title: "الإضافات",
    compact: true,
    items: [
      { name: "شوكليت", price: 3, allergens: ["milk", "soy", "nuts"] },
      { name: "كندر", price: 3, allergens: ["milk", "soy", "nuts"] },
      { name: "بستاشيو", price: 3, allergens: ["milk", "soy", "nuts"] },
      { name: "سينابون", price: 3, allergens: ["milk", "cinnamon", "nuts"] },
      { name: "قشطة", price: 3, allergens: ["milk"] }
    ]
  }
];

window.ALLERGENS = {
  nuts: "مكسرات",
  eggs: "بيض",
  milk: "حليب",
  wheat: "قمح (جلوتين)",
  soy: "صويا",
  cinnamon: "قرفة"
};

/* الفروع — id يدخل في رابط QR مثل vigorecafe.online/?b=zahra */
window.BRANCHES = [
  { id: "olaya2",  name: "فرع العليا 2" },
  { id: "granada", name: "فرع غرناطة" },
  { id: "zahra",   name: "فرع الزهراء" },
  { id: "muruj",   name: "فرع المروج" },
  { id: "bawadi",  name: "فرع البوادي" }
];
