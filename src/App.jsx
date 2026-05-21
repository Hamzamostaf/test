import { useState, useEffect, useRef, createContext, useContext, useCallback } from "react";
import { initializeApp, getApps } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc, onSnapshot } from "firebase/firestore";

/* ─────────────────────────────────────────
   PASSWORD HASHING  (SHA-256 via Web Crypto)
   كلمات المرور تُخزَّن كـ hash فقط، لا يمكن
   قراءة النص الأصلي من DevTools أبداً.
───────────────────────────────────────── */
async function hashPassword(plain) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

/* ─────────────────────────────────────────
   I18N SYSTEM
───────────────────────────────────────── */
const STRINGS = {
  ar: {
    // App name & general
    appName: "مُوازن",
    appTagline: "تتبع ميزانيتك بذكاء",
    lang: "English",
    langShort: "EN",
    // Login
    login: "تسجيل الدخول",
    register: "حساب جديد",
    fullName: "الاسم الكامل",
    email: "الإيميل",
    password: "كلمة المرور",
    loginBtn: "تسجيل الدخول →",
    registerBtn: "إنشاء الحساب →",
    checking: "جارٍ التحقق...",
    localNote: "بياناتك محفوظة محلياً على جهازك 🔒",
    errFillAll: "يرجى تعبئة جميع الحقول",
    errEmailFmt: "صيغة الإيميل غير صحيحة",
    errPassLen: "كلمة المرور 6 أحرف على الأقل",
    errNameReq: "يرجى إدخال الاسم",
    errEmailExists: "هذا الإيميل مسجل مسبقاً، سجّل دخولك",
    errEmailNotFound: "الإيميل غير مسجل، أنشئ حساباً جديداً",
    errPassWrong: "كلمة المرور غير صحيحة",
    // Salary setup
    hi: "أهلاً،",
    enterSalary: "ادخل راتبك الشهري لنبدأ تتبع ميزانيتك",
    monthlySalary: "الراتب الشهري",
    currency: "ر.س",
    startNow: "ابدأ الآن →",
    // Home
    greeting: "مرحباً",
    wave: "👋",
    syncOk: "☁️ البيانات متزامنة",
    syncErr: "⚠️ تعذّر المزامنة",
    syncOffline: "📵 غير متصل — محلي",
    local: "💾 محلي",
    remaining: "المتبقي من الراتب",
    spentOf: "من أصل",
    spentPct: "% صُرف",
    todayExpenses: "مصاريف اليوم",
    openCalendar: "التقويم 📅",
    noTodayExpenses: "لا توجد مصاريف اليوم",
    tapToAdd: "اضغط + لإضافة أول مصروف",
    addExpense: "أضف مصروفاً",
    spent: "صُرف",
    transactions: "معاملات",
    today: "اليوم",
    // Nav
    home: "الرئيسية",
    calendar: "التقويم",
    history: "السجل",
    stats: "الإحصائيات",
    account: "حسابي",
    // Calendar tab
    monthlyCalendar: "التقويم الشهري",
    monthlyCalendarEmoji: "📅",
    tapDayHint: "اضغط على أي يوم لعرض مصاريفه",
    calendarTip: "الألوان الداكنة تعني إنفاقاً أعلى في ذلك اليوم. اضغط على أي يوم ملوّن لتفاصيله.",
    weekdays: ["أح","إث","ث","أر","خ","ج","س"],
    // History tab
    fullHistory: "السجل الكامل",
    transaction: "معاملة",
    noExpensesMonth: "لا توجد مصاريف هذا الشهر",
    // Stats tab
    statsTitle: "الإحصائيات",
    statsTitleEmoji: "📊",
    catDistribution: "توزيع الفئات",
    noDataYet: "لا توجد بيانات بعد",
    highestSpending: "أعلى إنفاق في",
    byPercent: "بنسبة",
    // Account tab
    myAccount: "حسابي",
    appearance: "المظهر",
    darkMode: "الوضع الداكن",
    lightMode: "الوضع الفاتح",
    nameLbl: "الاسم",
    emailLbl: "الإيميل",
    salaryLbl: "الراتب",
    syncLbl: "المزامنة",
    synced: "✅ متزامن",
    syncFail: "⚠️ تعذّرت",
    syncOfflineShort: "📵 غير متصل",
    localOnly: "💾 محلي فقط",
    editName: "تعديل الاسم",
    editNameTitle: "تعديل الاسم",
    editPhoto: "تغيير صورة الملف الشخصي",
    editPhotoTitle: "صورة الملف الشخصي",
    editPhotoBtn: "اختيار صورة",
    editPhotoRemove: "حذف الصورة",
    editPhotoHint: "اضغط على صورتك لتغييرها",
    namePlaceholder: "أدخل اسمك",
    editSalary: "تعديل الراتب والعملة",
    editSalaryTitle: "تعديل الراتب",
    save: "حفظ",
    cancel: "إلغاء",
    switchAccount: "تبديل الحساب",
    switchAccountSub: "تسجيل الدخول بحساب آخر",
    logout: "تسجيل الخروج",
    logoutSub: "الخروج من هذا الجهاز",
    version: "مُوازن · نسخة 1.1",
    language: "اللغة",
    languageValue: "العربية",
    // Switch confirm modal
    switchConfirmTitle: "تبديل الحساب",
    switchConfirmDesc: "اختر حساباً للتبديل إليه أو ابقَ في حسابك الحالي",
    yesSwitch: "تسجيل دخول بحساب آخر",
    noStay: "البقاء في حسابي",
    savedAccountsTitle: "حسابات محفوظة",
    savedAccountsNone: "لا توجد حسابات محفوظة",
    // Logout confirm modal
    logoutConfirmTitle: "تسجيل الخروج؟",
    logoutConfirmDesc: "سيتم تسجيل خروجك من هذا الجهاز\nبياناتك محفوظة وستعود عند الدخول مجدداً",
    yesLogout: "نعم، تسجيل الخروج",
    noLogout: "لا، البقاء في حسابي",
    // Loading
    loadingData: "جارٍ تحميل بياناتك...",
    // Day modal
    noExpensesDay: "لا توجد مصاريف في هذا اليوم",
    totalLabel: "إجمالي",
    // Chat overlay
    chatTitle: "المساعد المالي",
    chatActive: "نشط الآن",
    chatRemaining: "المتبقي",
    chatPlaceholder: "أخبرني عن مصروفك اليومي...",
    chatWelcome: `مرحباً! 👋 أخبرني بأي مصروف وسأسجله فوراً.\n\nمثلاً:\n• "صرفت 50 على الغداء"\n• "دفعت 200 بنزين"\n• "اشتريت ملابس بـ300"`,
    chatError: "حدث خطأ، حاول مرة أخرى.",
    micListening: "جارٍ الاستماع...",
    micNotSupported: "المتصفح لا يدعم التعرف على الصوت",
    micError: "تعذّر الوصول للمايكروفون",
    micTap: "اضغط للتحدث",
    // Categories
    catFood: "طعام",
    catTransport: "مواصلات",
    catClothes: "ملابس",
    catHealth: "صحة",
    catEntertainment: "ترفيه",
    catBills: "فواتير",
    catEducation: "تعليم",
    catOther: "أخرى",
    // Date locale
    dateLocale: "ar-EG",
    dir: "rtl",
    // Currency picker
    selectCurrency: "اختر العملة",
    currencyLabel: "العملة",
    // Forgot password
    forgotPass: "نسيت كلمة المرور؟",
    forgotTitle: "استعادة كلمة المرور",
    forgotDesc: "أدخل إيميلك وسنرسل لك رمزاً للتحقق",
    sendCode: "إرسال الرمز →",
    sending: "جارٍ الإرسال...",
    codeSent: "تم إرسال الرمز إلى",
    enterCode: "أدخل الرمز المكوّن من 6 أرقام",
    codePlaceholder: "_ _ _ _ _ _",
    verifyCode: "التحقق من الرمز →",
    verifying: "جارٍ التحقق...",
    codeWrong: "الرمز غير صحيح، حاول مرة أخرى",
    codeExpired: "انتهت صلاحية الرمز، أعد الإرسال",
    resendCode: "إعادة إرسال الرمز",
    newPassTitle: "كلمة المرور الجديدة",
    newPass: "كلمة المرور الجديدة",
    confirmPass: "تأكيد كلمة المرور",
    passNoMatch: "كلمتا المرور غير متطابقتين",
    saveNewPass: "حفظ كلمة المرور →",
    passChanged: "تم تغيير كلمة المرور بنجاح! ✅",
    emailNotReg: "هذا الإيميل غير مسجل",
    backToLogin: "→ العودة لتسجيل الدخول",
    codeInfo: "تحقق من صندوق الوارد والبريد المزعج",
    resendIn: "إعادة الإرسال بعد",
    sec: "ث",
    burnRate: "معدل الاستهلاك",
    burnRateDaily: "يومياً",
    burnRateSentence: "سينفذ الراتب بيوم",
    burnRateSentence2: "بالإنفاق بهذا المعدل",
    burnRateSentenceNext: "من الشهر القادم",
    burnRateNoData: "لا توجد مصاريف بعد",
    // Manual add
    addManual: "إضافة يدوية",
    addAI: "بالمساعد الذكي ✨",
    manualTitle: "إضافة مصروف",
    amountLabel: "المبلغ",
    amountPlaceholder: "0.00",
    descLabel: "الوصف",
    descPlaceholder: "مثل: غداء، بنزين، تسوق...",
    categoryLabel: "الفئة",
    addBtn: "إضافة المصروف",
    errAmount: "أدخل مبلغاً صحيحاً",
    chooseHow: "كيف تريد الإضافة؟",
  },
  en: {
    appName: "Muwazin",
    appTagline: "Track your budget smartly",
    lang: "عربي",
    langShort: "ع",
    login: "Sign In",
    register: "New Account",
    fullName: "Full Name",
    email: "Email",
    password: "Password",
    loginBtn: "Sign In →",
    registerBtn: "Create Account →",
    checking: "Verifying...",
    localNote: "Your data is stored locally on your device 🔒",
    errFillAll: "Please fill all fields",
    errEmailFmt: "Invalid email format",
    errPassLen: "Password must be at least 6 characters",
    errNameReq: "Please enter your name",
    errEmailExists: "Email already registered, sign in instead",
    errEmailNotFound: "Email not registered, create a new account",
    errPassWrong: "Incorrect password",
    hi: "Hello,",
    enterSalary: "Enter your monthly salary to start tracking",
    monthlySalary: "Monthly Salary",
    currency: "SAR",
    startNow: "Get Started →",
    greeting: "Hello",
    wave: "👋",
    syncOk: "☁️ Data synced",
    syncErr: "⚠️ Sync failed",
    syncOffline: "📵 Offline — local",
    local: "💾 Local",
    remaining: "Remaining Balance",
    spentOf: "of",
    spentPct: "% spent",
    todayExpenses: "Today's Expenses",
    openCalendar: "Calendar 📅",
    noTodayExpenses: "No expenses today",
    tapToAdd: "Tap + to add your first expense",
    addExpense: "Add Expense",
    spent: "Spent",
    transactions: "Transactions",
    today: "Today",
    home: "Home",
    calendar: "Calendar",
    history: "History",
    stats: "Stats",
    account: "Account",
    monthlyCalendar: "Monthly Calendar",
    monthlyCalendarEmoji: "📅",
    tapDayHint: "Tap any day to see its expenses",
    calendarTip: "Darker colors mean higher spending that day. Tap any colored day for details.",
    weekdays: ["Su","Mo","Tu","We","Th","Fr","Sa"],
    fullHistory: "Full History",
    transaction: "transaction",
    noExpensesMonth: "No expenses this month",
    statsTitle: "Statistics",
    statsTitleEmoji: "📊",
    catDistribution: "Category Breakdown",
    noDataYet: "No data yet",
    highestSpending: "Highest spending in",
    byPercent: "at",
    myAccount: "My Account",
    appearance: "Appearance",
    darkMode: "Dark Mode",
    lightMode: "Light Mode",
    nameLbl: "Name",
    emailLbl: "Email",
    salaryLbl: "Salary",
    syncLbl: "Sync",
    synced: "✅ Synced",
    syncFail: "⚠️ Failed",
    syncOfflineShort: "📵 Offline",
    localOnly: "💾 Local only",
    editName: "Edit Name",
    editNameTitle: "Edit Name",
    editPhoto: "Change Profile Photo",
    editPhotoTitle: "Profile Photo",
    editPhotoBtn: "Choose Photo",
    editPhotoRemove: "Remove Photo",
    editPhotoHint: "Tap your photo to change it",
    namePlaceholder: "Enter your name",
    editSalary: "Edit Salary & Currency",
    editSalaryTitle: "Edit Salary",
    save: "Save",
    cancel: "Cancel",
    switchAccount: "Switch Account",
    switchAccountSub: "Sign in with another account",
    logout: "Sign Out",
    logoutSub: "Sign out from this device",
    version: "Muwazin · v1.1",
    language: "Language",
    languageValue: "English",
    switchConfirmTitle: "Switch Account",
    switchConfirmDesc: "Choose an account to switch to, or stay in your current account.",
    yesSwitch: "Sign in with another account",
    noStay: "Stay in My Account",
    savedAccountsTitle: "Saved Accounts",
    savedAccountsNone: "No saved accounts",
    // Logout confirm modal
    logoutConfirmTitle: "Sign Out?",
    logoutConfirmDesc: "You'll be signed out from this device.\nYour data is saved and will return when you sign in again.",
    yesLogout: "Yes, Sign Out",
    noLogout: "No, Stay in My Account",
    loadingData: "Loading your data...",
    noExpensesDay: "No expenses on this day",
    totalLabel: "Total",
    chatTitle: "Financial Assistant",
    chatActive: "Active now",
    chatRemaining: "Remaining",
    chatPlaceholder: "Tell me about your daily expense...",
    chatWelcome: `Hello! 👋 Tell me about any expense and I'll log it instantly.\n\nFor example:\n• "Spent 50 on lunch"\n• "Paid 200 for gas"\n• "Bought clothes for 300"`,
    chatError: "An error occurred, please try again.",
    micListening: "Listening...",
    micNotSupported: "Browser doesn't support speech recognition",
    micError: "Couldn't access microphone",
    micTap: "Tap to speak",
    catFood: "Food",
    catTransport: "Transport",
    catClothes: "Clothes",
    catHealth: "Health",
    catEntertainment: "Entertainment",
    catBills: "Bills",
    catEducation: "Education",
    catOther: "Other",
    dateLocale: "en-US",
    dir: "ltr",
    // Currency picker
    selectCurrency: "Select Currency",
    currencyLabel: "Currency",
    // Forgot password
    forgotPass: "Forgot Password?",
    forgotTitle: "Reset Password",
    forgotDesc: "Enter your email and we'll send you a verification code",
    sendCode: "Send Code →",
    sending: "Sending...",
    codeSent: "Code sent to",
    enterCode: "Enter the 6-digit code",
    codePlaceholder: "_ _ _ _ _ _",
    verifyCode: "Verify Code →",
    verifying: "Verifying...",
    codeWrong: "Incorrect code, please try again",
    codeExpired: "Code expired, please resend",
    resendCode: "Resend Code",
    newPassTitle: "New Password",
    newPass: "New Password",
    confirmPass: "Confirm Password",
    passNoMatch: "Passwords do not match",
    saveNewPass: "Save Password →",
    passChanged: "Password changed successfully! ✅",
    emailNotReg: "This email is not registered",
    backToLogin: "← Back to Sign In",
    codeInfo: "Check your inbox and spam folder",
    resendIn: "Resend in",
    sec: "s",
    burnRate: "Burn Rate",
    burnRateDaily: "/ day",
    burnRateSentence: "Salary runs out on day",
    burnRateSentence2: "at this rate",
    burnRateSentenceNext: "of next month",
    burnRateNoData: "No expenses yet",
    // Manual add
    addManual: "Manual Entry",
    addAI: "AI Assistant ✨",
    manualTitle: "Add Expense",
    amountLabel: "Amount",
    amountPlaceholder: "0.00",
    descLabel: "Description",
    descPlaceholder: "e.g. Lunch, Gas, Shopping...",
    categoryLabel: "Category",
    addBtn: "Add Expense",
    errAmount: "Enter a valid amount",
    chooseHow: "How would you like to add?",
  }
};

/* ─────────────────────────────────────────
   CURRENCIES
───────────────────────────────────────── */
const CURRENCIES = [
  { code:"SAR", symbol:"ر.س",  ar:"ريال سعودي",       en:"Saudi Riyal" },
  { code:"AED", symbol:"د.إ",  ar:"درهم إماراتي",      en:"UAE Dirham" },
  { code:"KWD", symbol:"د.ك",  ar:"دينار كويتي",       en:"Kuwaiti Dinar" },
  { code:"BHD", symbol:"د.ب",  ar:"دينار بحريني",      en:"Bahraini Dinar" },
  { code:"QAR", symbol:"ر.ق",  ar:"ريال قطري",         en:"Qatari Riyal" },
  { code:"OMR", symbol:"ر.ع",  ar:"ريال عماني",        en:"Omani Rial" },
  { code:"EGP", symbol:"ج.م",  ar:"جنيه مصري",         en:"Egyptian Pound" },
  { code:"JOD", symbol:"د.أ",  ar:"دينار أردني",       en:"Jordanian Dinar" },
  { code:"USD", symbol:"$",    ar:"دولار أمريكي",      en:"US Dollar" },
  { code:"EUR", symbol:"€",    ar:"يورو",              en:"Euro" },
  { code:"GBP", symbol:"£",    ar:"جنيه إسترليني",     en:"British Pound" },
  { code:"TRY", symbol:"₺",    ar:"ليرة تركية",        en:"Turkish Lira" },
  { code:"MAD", symbol:"د.م",  ar:"درهم مغربي",        en:"Moroccan Dirham" },
  { code:"IQD", symbol:"د.ع",  ar:"دينار عراقي",       en:"Iraqi Dinar" },
  { code:"LYD", symbol:"د.ل",  ar:"دينار ليبي",        en:"Libyan Dinar" },
];

/* ─────────────────────────────────────────
   LANG CONTEXT
───────────────────────────────────────── */
const LangCtx = createContext({ lang: "ar", s: STRINGS.ar, toggleLang: () => {} });
const useLang = () => useContext(LangCtx);

/* ─────────────────────────────────────────
   THEME SYSTEM
───────────────────────────────────────── */
const ThemeCtx = createContext({ dark: false, T: {} });
const useTheme = () => useContext(ThemeCtx);

function makeTheme(dark) {
  return dark ? {
    bg:        "#0F0F13",
    bgCard:    "#1C1C24",
    bgInput:   "#252530",
    bgMuted:   "#1A1A22",
    bgSubtle:  "#23232E",
    border:    "#2E2E3E",
    borderSoft:"#252533",
    textPrimary: "#F0F0F6",
    textSecondary:"#8E8EA0",
    textMuted:  "#5A5A70",
    accent:    "#6366F1",
    accentBg:  "#1E1E3A",
    positive:  "#10B981",
    danger:    "#EF4444",
    warning:   "#F59E0B",
    navBg:     "#16161E",
    navBorder: "#252530",
    navActive: "#F0F0F6",
    shadow:    "rgba(0,0,0,0.4)",
    shadowSoft:"rgba(0,0,0,0.3)",
    catBgMod:  "1",
  } : {
    bg:        "#F8FAFC",
    bgCard:    "#FFFFFF",
    bgInput:   "#F8FAFC",
    bgMuted:   "#F1F5F9",
    bgSubtle:  "#F8FAFC",
    border:    "#E2E8F0",
    borderSoft:"#F1F5F9",
    textPrimary: "#1C1C1E",
    textSecondary:"#94A3B8",
    textMuted:  "#CBD5E1",
    accent:    "#6366F1",
    accentBg:  "#EEF2FF",
    positive:  "#10B981",
    danger:    "#EF4444",
    warning:   "#F59E0B",
    navBg:     "#FFFFFF",
    navBorder: "#F1F5F9",
    navActive: "#1C1C1E",
    shadow:    "rgba(0,0,0,0.06)",
    shadowSoft:"rgba(0,0,0,0.04)",
    catBgMod:  "0",
  };
}

function catBg(hex, dark) {
  if (!dark) return hex;
  const map = {
    "#FFF0F0":"#2A1A1A","#EFF6FF":"#1A1F2E","#F5F3FF":"#1E1A2E",
    "#ECFDF5":"#1A2620","#FFFBEB":"#2A2210","#EEF2FF":"#1E1E30",
    "#F0FDFA":"#1A2624","#F8FAFC":"#1E1E28",
  };
  return map[hex] || "#1E1E28";
}

/* ─────────────────────────────────────────
   DATA
───────────────────────────────────────── */
function getCategories(s) {
  return {
    food:          { label: s.catFood,          icon:"🍔", color:"#FF6B6B", bg:"#FFF0F0" },
    transport:     { label: s.catTransport,     icon:"🚗", color:"#3B82F6", bg:"#EFF6FF" },
    clothes:       { label: s.catClothes,       icon:"👕", color:"#8B5CF6", bg:"#F5F3FF" },
    health:        { label: s.catHealth,        icon:"💊", color:"#10B981", bg:"#ECFDF5" },
    entertainment: { label: s.catEntertainment, icon:"🎬", color:"#F59E0B", bg:"#FFFBEB" },
    bills:         { label: s.catBills,         icon:"📱", color:"#6366F1", bg:"#EEF2FF" },
    education:     { label: s.catEducation,     icon:"📚", color:"#14B8A6", bg:"#F0FDFA" },
    other:         { label: s.catOther,         icon:"📦", color:"#94A3B8", bg:"#F8FAFC" },
  };
}

const KW = {
  food:[
    // عربي - وجبات
    "أكل","طعام","غداء","عشاء","فطور","سحور","وجبة","أكلة",
    // عربي - مطاعم وكافيهات
    "مطعم","كافيه","كافيتيريا","مقهى","فول","شاورما","برجر","بيتزا","كنتاكي","ماكدونالدز","ماك","هرفي","هارديز","صب واي","دومينوز","بيتزا هت",
    // عربي - مشروبات
    "قهوة","شاي","عصير","مياه","كولا","بيبسي","نسكافيه","لاتيه","كابتشينو",
    // عربي - خضروات ومواد غذائية
    "بطاطس","خضار","خضروات","فاكهة","فواكه","لحم","دجاج","سمك","بيض","جبن","حليب","لبن","خبز","عيش","رز","أرز","مكرونة","معكرونة","تمر","حلويات","كيك","شوكولاته","مثلجات","آيس كريم",
    // عربي - تسوق غذائي
    "بقالة","سوبرماركت","هايبر","كارفور","لولو","بنده","العثيم","اسواق","تموينات","جرين","فريش",
    // إنجليزي
    "food","eat","lunch","dinner","breakfast","restaurant","coffee","grocery","cafe","snack","meal","vegetables","fruits","chicken","meat","fish","milk","bread","rice","pasta","chocolate","icecream","pizza","burger","shawarma"
  ],
  transport:[
    // عربي
    "سيارة","عربية","وقود","بنزين","ديزل","غاز","باص","أتوبيس","مترو","تكسي","تاكسي","أوبر","كريم","إندرايف","مواصلات","نقل","توصيلة","موتسيكل","دراجة","قطار","طيارة","طائرة","تذكرة","بارات","كراء",
    // إنجليزي
    "car","fuel","bus","taxi","uber","careem","transport","gas","metro","train","flight","ticket","parking","toll","petrol"
  ],
  clothes:[
    // عربي
    "ملابس","هدوم","قميص","بنطلون","بنطال","فستان","جاكيت","جاكت","معطف","حذاء","جزمة","شبشب","صندل","شنطة","حقيبة","تيشيرت","بلوزة","جوارب","شراب","طاقية","عباية","ثوب","غترة","بشت","ساعة","نظارة","اكسسوار","مجوهرات","ذهب","عطر",
    // إنجليزي
    "clothes","shirt","pants","shoes","bag","dress","jacket","coat","socks","hat","watch","perfume","accessory","jewelry","gold"
  ],
  health:[
    // عربي
    "دواء","دوا","دكتور","طبيب","كشف","عيادة","مستشفى","صيدلية","صيدلياني","علاج","تحاليل","أشعة","عملية","مختبر","لقاح","تطعيم","نظارة طبية","عدسات","اسنان","طبيب أسنان","ضغط","سكر","فيتامين",
    // إنجليزي
    "medicine","doctor","pharmacy","hospital","health","clinic","treatment","lab","xray","vaccine","dental","vitamin","supplement"
  ],
  entertainment:[
    // عربي
    "سينما","فيلم","ترفيه","العاب","لعبة","بلايستيشن","ps","xbox","موسيقى","حفلة","مسرح","ملاهي","رياضة","جيم","نادي","اشتراك","نتفليكس","شاهد","وياك","osn","يوتيوب بريميوم","سبوتيفاي","رحلة","سفر","فندق","منتجع",
    // إنجليزي
    "game","cinema","movie","music","book","entertainment","netflix","spotify","gym","club","trip","hotel","resort","travel","playstation","subscription"
  ],
  bills:[
    // عربي
    "فاتورة","كهرباء","ماء","مياه","غاز","إنترنت","نت","هاتف","موبايل","جوال","تليفون","إيجار","أجار","شقة","بيت","تأمين","ضريبة","رسوم","اشتراك","تلفزيون","دش",
    // إنجليزي
    "bill","electricity","water","internet","phone","rent","mobile","insurance","tax","fee","subscription","cable"
  ],
  education:[
    // عربي
    "دراسة","كورس","كتاب","كتب","تعليم","جامعة","مدرسة","مصاريف","رسوم دراسية","قسط","أقساط","دروس","مدرس","استاذ","قرطاسية","أدوات مدرسية","حقيبة مدرسية","دورة","تدريب",
    // إنجليزي
    "course","study","university","education","school","learning","tuition","training","book","stationery"
  ],
};

function detectCat(text){ const l=text.toLowerCase(); for(const[c,kw] of Object.entries(KW)) if(kw.some(k=>l.includes(k))) return c; return "other"; }
function getMonthKey(d=new Date()){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; }
function getMonthName(d=new Date(), locale="ar-EG"){ return d.toLocaleDateString(locale,{month:"long",year:"numeric"}); }
function fmtTime(iso, locale="ar-EG"){ return new Date(iso).toLocaleTimeString(locale,{hour:"2-digit",minute:"2-digit"}); }
function sameDay(a,b){ return new Date(a).toDateString()===new Date(b).toDateString(); }

/* ─────────────────────────────────────────
   AI AVATAR — embedded base64 mask image
───────────────────────────────────────── */
const AI_AVATAR_B64 = "data:image/png;base64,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";

function AiAvatar({ size=42, borderRadius=14, style={} }){
  return (
    <div style={{
      width:size, height:size,
      borderRadius,
      overflow:"hidden",
      flexShrink:0,
      ...style,
    }}>
      <img
        src={AI_AVATAR_B64}
        alt="AI"
        style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }}
      />
    </div>
  );
}


/* ─────────────────────────────────────────
   LANG TOGGLE BUTTON
───────────────────────────────────────── */
function LangToggle({ lang, onToggle, T }) {
  const isAr = lang === "ar";
  return (
    <button
      onClick={onToggle}
      style={{
        height: 28,
        minWidth: 52,
        borderRadius: 99,
        border: `1.5px solid ${T.border}`,
        cursor: "pointer",
        padding: "0 10px",
        background: T.bgMuted,
        transition: "background 0.3s, border 0.3s",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: 13, lineHeight: 1, userSelect: "none" }}>🌐</span>
      <span style={{ fontSize: 12, fontWeight: 700, color: T.textPrimary, fontFamily: "Cairo,sans-serif", lineHeight: 1, userSelect: "none" }}>
        {isAr ? "EN" : "ع"}
      </span>
    </button>
  );
}

/* ─────────────────────────────────────────
   DARK MODE TOGGLE BUTTON
───────────────────────────────────────── */
function DarkToggle({ dark, onToggle }) {
  return (
    <button
      onClick={onToggle}
      style={{
        width: 52, height: 28,
        borderRadius: 99,
        border: "none",
        cursor: "pointer",
        padding: "3px",
        background: dark
          ? "linear-gradient(135deg,#6366F1,#8B5CF6)"
          : "#E2E8F0",
        transition: "background 0.4s cubic-bezier(.4,0,.2,1)",
        display: "flex",
        alignItems: "center",
        direction: "ltr",
        position: "relative",
        flexShrink: 0,
        overflow: "hidden",
        boxShadow: dark ? "0 0 12px rgba(99,102,241,0.4)" : "none",
      }}
    >
      <span style={{
        position:"absolute", left:7, fontSize:11, lineHeight:1,
        opacity: dark ? 1 : 0, transition:"opacity 0.25s",
        pointerEvents:"none", userSelect:"none",
      }}>🌙</span>
      <span style={{
        position:"absolute", right:7, fontSize:11, lineHeight:1,
        opacity: dark ? 0 : 1, transition:"opacity 0.25s",
        pointerEvents:"none", userSelect:"none",
      }}>☀️</span>
      <div style={{
        width: 22, height: 22,
        borderRadius: "50%",
        background: "#fff",
        boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
        marginLeft: dark ? 24 : 0,
        transition: "margin-left 0.35s cubic-bezier(.34,1.56,.64,1)",
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize: 10, lineHeight: 1,
        flexShrink: 0,
        zIndex: 1,
      }}>
        {dark ? "🌙" : "☀️"}
      </div>
    </button>
  );
}

/* ─────────────────────────────────────────
   MINI COMPONENTS
───────────────────────────────────────── */
function Avatar({ user, size=38 }){
  if(user?.photo) return <img src={user.photo} alt="" style={{ width:size,height:size,borderRadius:"50%",objectFit:"cover",border:"2px solid rgba(255,255,255,0.3)",boxShadow:"0 2px 8px rgba(0,0,0,0.15)" }}/>;
  const initials=(user?.name||"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
  const colors=["#6366F1","#F59E0B","#10B981","#EF4444","#8B5CF6","#14B8A6"];
  const bg=colors[(user?.name||"").charCodeAt(0)%colors.length]||"#6366F1";
  return <div style={{ width:size,height:size,borderRadius:"50%",background:bg,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*0.38,fontWeight:700,fontFamily:"Cairo,sans-serif",border:"2px solid rgba(255,255,255,0.3)",boxShadow:"0 2px 8px rgba(0,0,0,0.15)" }}>{initials}</div>;
}

function ExpenseRow({ exp, onDelete }){
  const { dark, T } = useTheme();
  const { s } = useLang();
  const CATEGORIES = getCategories(s);
  const cat=CATEGORIES[exp.category]||CATEGORIES.other;
  return (
    <div className="btn-press" style={{ background:T.bgCard, borderRadius:16, padding:"12px 14px", display:"flex", alignItems:"center", gap:12, boxShadow:`0 1px 8px ${T.shadow}`, transition:"background 0.3s,box-shadow 0.3s" }}>
      <div style={{ width:44,height:44,borderRadius:14,background:catBg(cat.bg,dark),display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:20,transition:"background 0.3s" }}>{cat.icon}</div>
      <div style={{ flex:1,minWidth:0 }}>
        <p style={{ fontSize:14,fontWeight:600,color:T.textPrimary,margin:"0 0 2px",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",transition:"color 0.3s" }}>{exp.description}</p>
        <p style={{ fontSize:11,color:T.textSecondary,margin:0,transition:"color 0.3s" }}>{cat.label} · {fmtTime(exp.date, s.dateLocale)}</p>
      </div>
      <div style={{ display:"flex",alignItems:"center",gap:8,flexShrink:0 }}>
        <span style={{ fontSize:15,fontWeight:800,color:cat.color }}>-{exp.amount.toLocaleString()}</span>
        {onDelete && <button onClick={()=>onDelete(exp.id)} style={{ background:"none",border:"none",color:T.textMuted,cursor:"pointer",fontSize:13,padding:2,lineHeight:1,transition:"color 0.3s" }}>✕</button>}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   CALENDAR
───────────────────────────────────────── */
function CalendarView({ expenses, onSelectDay, selectedDay }){
  const { dark, T } = useTheme();
  const { s, lang } = useLang();
  const [viewDate, setViewDate] = useState(new Date());
  const [pressedDay, setPressedDay] = useState(null);
  const year=viewDate.getFullYear(), month=viewDate.getMonth();
  const firstDay=new Date(year,month,1).getDay();
  const daysInMonth=new Date(year,month+1,0).getDate();
  const today=new Date();

  const spendMap={};
  expenses.forEach(e=>{
    const d=new Date(e.date);
    if(d.getFullYear()===year && d.getMonth()===month){
      const k=d.getDate(); spendMap[k]=(spendMap[k]||0)+e.amount;
    }
  });
  const maxSpend=Math.max(...Object.values(spendMap),1);
  const totalMonthSpend=Object.values(spendMap).reduce((a,b)=>a+b,0);
  const activeDays=Object.keys(spendMap).length;

  const weekdays = s.weekdays;
  const cells=[];
  for(let i=0;i<firstDay;i++) cells.push(null);
  for(let d=1;d<=daysInMonth;d++) cells.push(d);

  const isSelected=d=>selectedDay && new Date(selectedDay).getDate()===d && new Date(selectedDay).getMonth()===month && new Date(selectedDay).getFullYear()===year;
  const isToday=d=>d===today.getDate()&&month===today.getMonth()&&year===today.getFullYear();

  // Spend tier for color depth
  function getSpendTier(spend){
    if(!spend) return 0;
    const r=spend/maxSpend;
    if(r<0.25) return 1;
    if(r<0.5)  return 2;
    if(r<0.75) return 3;
    return 4;
  }

  const tierColors = dark
    ? ["transparent","rgba(99,102,241,0.18)","rgba(99,102,241,0.34)","rgba(99,102,241,0.52)","rgba(99,102,241,0.72)"]
    : ["transparent","rgba(99,102,241,0.10)","rgba(99,102,241,0.22)","rgba(99,102,241,0.38)","rgba(99,102,241,0.58)"];

  const tierDots = ["","#A5B4FC","#818CF8","#6366F1","#4F46E5"];

  function formatCompact(n){
    if(n>=1000000) return (n/1000000).toFixed(1)+"M";
    if(n>=1000) return (n/1000).toFixed(0)+"K";
    return n.toLocaleString();
  }

  return (
    <div style={{ margin:"0 16px 16px",direction:lang==="ar"?"rtl":"ltr" }}>

      {/* ── Month navigator ── */}
      <div style={{
        background: dark
          ? "linear-gradient(135deg,#1E1E30 0%,#16162A 100%)"
          : "linear-gradient(135deg,#6366F1 0%,#8B5CF6 60%,#A78BFA 100%)",
        borderRadius:"24px 24px 0 0",
        padding:"20px 20px 28px",
        position:"relative",
        overflow:"hidden",
      }}>
        {/* decorative blur blobs */}
        <div style={{ position:"absolute",top:-30,right:-30,width:120,height:120,borderRadius:"50%",background:"rgba(255,255,255,0.06)",pointerEvents:"none" }}/>
        <div style={{ position:"absolute",bottom:-20,left:20,width:80,height:80,borderRadius:"50%",background:"rgba(255,255,255,0.04)",pointerEvents:"none" }}/>

        {/* Month + nav */}
        <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18,position:"relative",zIndex:1 }}>
          <button
            onClick={()=>setViewDate(new Date(year,month-1,1))}
            style={{ width:36,height:36,borderRadius:12,background:"rgba(255,255,255,0.15)",border:"1px solid rgba(255,255,255,0.2)",color:"#fff",cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(8px)",transition:"all 0.18s",fontFamily:"Cairo,sans-serif" }}
          >‹</button>

          <div style={{ textAlign:"center" }}>
            <p style={{ fontSize:20,fontWeight:900,color:"#fff",margin:0,letterSpacing:"-0.3px",textShadow:"0 1px 8px rgba(0,0,0,0.2)" }}>
              {viewDate.toLocaleDateString(s.dateLocale,{month:"long"})}
            </p>
            <p style={{ fontSize:12,color:"rgba(255,255,255,0.65)",margin:"2px 0 0",fontWeight:600 }}>{year}</p>
          </div>

          <button
            onClick={()=>setViewDate(new Date(year,month+1,1))}
            style={{ width:36,height:36,borderRadius:12,background:"rgba(255,255,255,0.15)",border:"1px solid rgba(255,255,255,0.2)",color:"#fff",cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(8px)",transition:"all 0.18s",fontFamily:"Cairo,sans-serif" }}
          >›</button>
        </div>

        {/* Month summary pills */}
        <div style={{ display:"flex",gap:8,justifyContent:"center",position:"relative",zIndex:1 }}>
          <div style={{ background:"rgba(255,255,255,0.15)",backdropFilter:"blur(8px)",borderRadius:20,padding:"6px 14px",border:"1px solid rgba(255,255,255,0.2)" }}>
            <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:0,fontWeight:600 }}>{lang==="ar"?"إجمالي الشهر":"Month Total"}</p>
            <p style={{ fontSize:14,color:"#fff",margin:0,fontWeight:800 }}>{formatCompact(totalMonthSpend)}</p>
          </div>
          <div style={{ background:"rgba(255,255,255,0.15)",backdropFilter:"blur(8px)",borderRadius:20,padding:"6px 14px",border:"1px solid rgba(255,255,255,0.2)" }}>
            <p style={{ fontSize:11,color:"rgba(255,255,255,0.7)",margin:0,fontWeight:600 }}>{lang==="ar"?"أيام بمصاريف":"Active Days"}</p>
            <p style={{ fontSize:14,color:"#fff",margin:0,fontWeight:800 }}>{activeDays}</p>
          </div>
        </div>
      </div>

      {/* ── Calendar grid card ── */}
      <div style={{
        background:T.bgCard,
        borderRadius:"0 0 24px 24px",
        padding:"16px 14px 20px",
        boxShadow:`0 8px 32px ${T.shadow}`,
        transition:"background 0.3s",
      }}>
        {/* Weekday headers */}
        <div style={{ display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3,marginBottom:8 }}>
          {weekdays.map(w=>(
            <div key={w} style={{ textAlign:"center",fontSize:11,color:T.textSecondary,fontWeight:700,padding:"4px 0",letterSpacing:"0.5px" }}>{w}</div>
          ))}
        </div>

        {/* Day cells */}
        <div style={{ display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3 }}>
          {cells.map((d,i)=>{
            if(!d) return <div key={i}/>;
            const spend=spendMap[d]||0;
            const tier=getSpendTier(spend);
            const sel=isSelected(d);
            const tod=isToday(d);
            const pressed=pressedDay===d;

            return (
              <button
                key={i}
                onPointerDown={()=>setPressedDay(d)}
                onPointerUp={()=>setPressedDay(null)}
                onPointerLeave={()=>setPressedDay(null)}
                onClick={()=>{ const dt=new Date(year,month,d); onSelectDay(isSelected(d)?null:dt); }}
                style={{
                  position:"relative",
                  border:"none",
                  borderRadius:14,
                  cursor:"pointer",
                  padding:"10px 2px 8px",
                  display:"flex",flexDirection:"column",alignItems:"center",gap:2,
                  background: sel
                    ? "linear-gradient(135deg,#6366F1,#8B5CF6)"
                    : tod
                      ? (dark?"rgba(99,102,241,0.20)":"rgba(99,102,241,0.12)")
                      : tierColors[tier],
                  boxShadow: sel
                    ? "0 4px 16px rgba(99,102,241,0.45)"
                    : tod
                      ? "0 2px 10px rgba(99,102,241,0.18)"
                      : "none",
                  outline: tod && !sel ? `2px solid ${dark?"rgba(99,102,241,0.6)":"rgba(99,102,241,0.4)"}` : "none",
                  outlineOffset:"-2px",
                  transform: pressed ? "scale(0.90)" : sel ? "scale(1.06)" : "scale(1)",
                  transition:"transform 0.12s cubic-bezier(0.34,1.56,0.64,1),box-shadow 0.18s,background 0.18s",
                  WebkitTapHighlightColor:"transparent",
                  userSelect:"none",
                }}
              >
                <span style={{
                  fontSize:14,
                  fontWeight: sel||tod ? 800 : spend>0 ? 600 : 400,
                  color: sel ? "#fff" : tod ? (dark?"#A5B4FC":"#6366F1") : spend>0 ? (dark?"#E0E0FF":T.textPrimary) : T.textSecondary,
                  lineHeight:1,
                  letterSpacing:"-0.2px",
                }}>{d}</span>

                {/* Spend indicator */}
                {spend>0 && !sel && (
                  <span style={{
                    width:5,height:5,borderRadius:"50%",
                    background:tierDots[tier],
                    display:"block",flexShrink:0,
                    boxShadow:`0 0 4px ${tierDots[tier]}88`,
                  }}/>
                )}
                {spend>0 && sel && (
                  <span style={{
                    fontSize:9,color:"rgba(255,255,255,0.9)",fontWeight:700,
                    lineHeight:1,letterSpacing:"-0.2px",
                  }}>{formatCompact(spend)}</span>
                )}
                {tod && !sel && (
                  <span style={{ fontSize:8,color:dark?"#A5B4FC":"#6366F1",fontWeight:800,lineHeight:1,letterSpacing:"0px" }}>•</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div style={{ display:"flex",alignItems:"center",justifyContent:"center",gap:6,marginTop:16,paddingTop:14,borderTop:`1px solid ${T.border}` }}>
          <span style={{ fontSize:10,color:T.textSecondary,fontWeight:600 }}>{lang==="ar"?"منخفض":"Low"}</span>
          {[1,2,3,4].map(t=>(
            <div key={t} style={{ width:20,height:8,borderRadius:4,background:tierColors[t],border:`1px solid ${t===4?(dark?"rgba(99,102,241,0.5)":"rgba(99,102,241,0.3)"):"transparent"}` }}/>
          ))}
          <span style={{ fontSize:10,color:T.textSecondary,fontWeight:600 }}>{lang==="ar"?"مرتفع":"High"}</span>
        </div>
      </div>

      {/* ── Selected day banner ── */}
      {selectedDay && (()=>{
        const selD=new Date(selectedDay).getDate();
        const selSpend=spendMap[selD]||0;
        return (
          <div style={{ marginTop:12,background:T.bgCard,borderRadius:18,border:`1.5px solid ${T.accent}33`,boxShadow:`0 4px 20px rgba(99,102,241,0.12)`,overflow:"hidden",transition:"background 0.3s" }}>
            <div style={{ background:"linear-gradient(135deg,rgba(99,102,241,0.08),rgba(139,92,246,0.06))",padding:"14px 16px",display:"flex",alignItems:"center",justifyContent:"space-between",direction:lang==="ar"?"rtl":"ltr" }}>
              <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                <div style={{ width:40,height:40,borderRadius:14,background:"linear-gradient(135deg,#6366F1,#8B5CF6)",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 3px 12px rgba(99,102,241,0.35)" }}>
                  <span style={{ fontSize:18 }}>📅</span>
                </div>
                <div>
                  <p style={{ fontSize:13,fontWeight:800,color:T.textPrimary,margin:0 }}>
                    {new Date(selectedDay).toLocaleDateString(s.dateLocale,{weekday:"long",day:"numeric",month:"long"})}
                  </p>
                  {selSpend>0 && (
                    <p style={{ fontSize:11,color:T.accent,margin:"2px 0 0",fontWeight:700 }}>
                      {lang==="ar"?"إجمالي: ":"Total: "}{selSpend.toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
              <button onClick={()=>onSelectDay(null)} style={{ width:28,height:28,borderRadius:10,background:T.bgMuted,border:`1px solid ${T.border}`,color:T.textSecondary,cursor:"pointer",fontSize:13,display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.15s" }}>✕</button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

/* ─────────────────────────────────────────
   FORGOT PASSWORD SCREEN
───────────────────────────────────────── */

// EmailJS config — fill these from emailjs.com (free, no backend needed)
const EMAILJS_SERVICE_ID  = "service_qh392sd";
const EMAILJS_TEMPLATE_ID = "template_gosybcl";
const EMAILJS_PUBLIC_KEY  = "6jUkYNsZ45VYSSh37";

async function sendResetEmail(toEmail, code, lang) {
  try {
    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id:  EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id:     EMAILJS_PUBLIC_KEY,
        template_params: {
          to_email:   toEmail,
          reset_code: code,
          passcode:   code,
          app_name:   lang === "ar" ? "مُوازن" : "Muwazin",
          time:       new Date(Date.now() + 10*60000).toLocaleTimeString(),
          message:    lang === "ar"
            ? `رمز استعادة كلمة المرور الخاص بك هو: ${code}\nصالح لمدة 10 دقائق.`
            : `Your password reset code is: ${code}\nValid for 10 minutes.`,
        }
      })
    });
    const responseText = await res.text();
    console.log("EmailJS status:", res.status, responseText);
    if (res.status === 200) return { ok: true };
    throw new Error(`EmailJS error ${res.status}: ${responseText}`);
  } catch(e) {
    console.error("EmailJS failed:", e);
    throw e;
  }
}

function ForgotPasswordScreen({ dark, lang, onBack, onToggleDark, onToggleLang }) {
  const T = makeTheme(dark);
  const s = STRINGS[lang];
  const isRtl = lang === "ar";

  // step: "email" | "code" | "newpass" | "done"
  const [step, setStep]           = useState("email");
  const [email, setEmail]         = useState("");
  const [code, setCode]           = useState("");
  const [sentCode, setSentCode]   = useState("");
  const [codeExpiry, setCodeExpiry] = useState(null);
  const [newPass, setNewPass]     = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showNew, setShowNew]     = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError]         = useState("");
  const [info, setInfo]           = useState("");
  const [loading, setLoading]     = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const codeInputRef = useRef(null);

  // Resend countdown
  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer(r => r - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  function getUsers() { try { return JSON.parse(localStorage.getItem("muwazin_users") || "{}"); } catch { return {}; } }
  function saveUsers(u) { localStorage.setItem("muwazin_users", JSON.stringify(u)); }

  function generateCode() { return String(Math.floor(100000 + Math.random() * 900000)); }

  async function handleSendCode() {
    setError(""); setInfo("");
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!email || !emailValid) { setError(s.errEmailFmt); return; }
    const users = getUsers();
    if (!users[email]) { setError(s.emailNotReg); return; }
    setLoading(true);
    const newCode = generateCode();
    const expiry  = Date.now() + 10 * 60 * 1000; // 10 minutes
    try {
      await sendResetEmail(email, newCode, lang);
      setSentCode(newCode);
      setCodeExpiry(expiry);
      setStep("code");
      setResendTimer(60);
      setTimeout(() => codeInputRef.current?.focus(), 200);
    } catch(e) {
      setError("فشل إرسال الرمز: " + e.message);
    }
    setLoading(false);
  }

  async function handleResend() {
    setError(""); setInfo("");
    setLoading(true);
    const newCode = generateCode();
    const expiry  = Date.now() + 10 * 60 * 1000;
    try {
      await sendResetEmail(email, newCode, lang);
      setSentCode(newCode);
      setCodeExpiry(expiry);
      setResendTimer(60);
      setInfo(s.codeSent + " " + email);
      setCode("");
      setTimeout(() => codeInputRef.current?.focus(), 200);
    } catch(e) {
      setError("فشل إرسال الرمز: " + e.message);
    }
    setLoading(false);
  }

  function handleVerifyCode() {
    setError("");
    if (!code || code.length !== 6) { setError(s.codeWrong); return; }
    if (Date.now() > codeExpiry) { setError(s.codeExpired); return; }
    if (code !== sentCode) { setError(s.codeWrong); return; }
    setStep("newpass");
  }

  async function handleSavePass() {
    setError("");
    if (!newPass || newPass.length < 6) { setError(s.errPassLen); return; }
    if (newPass !== confirmPass) { setError(s.passNoMatch); return; }
    const users = getUsers();
    if (users[email]) {
      users[email].pass = await hashPassword(newPass);
      saveUsers(users);
    }
    setStep("done");
  }

  const inputStyle = {
    width: "100%", background: T.bgInput, border: `1.5px solid ${T.border}`,
    borderRadius: 14, padding: "13px 16px", fontSize: 14, fontFamily: "Cairo,sans-serif",
    color: T.textPrimary, outline: "none", boxSizing: "border-box",
    direction: isRtl ? "rtl" : "ltr", transition: "background 0.3s,border 0.3s,color 0.3s",
  };
  const codeInputStyle = {
    ...inputStyle,
    textAlign: "center", fontSize: 28, fontWeight: 900, letterSpacing: 10,
    direction: "ltr", padding: "16px",
  };

  return (
    <div style={{
      width: "100%", maxWidth: 430, height: "100vh",
      background: dark ? "#0F0F13" : "linear-gradient(160deg, #f8faff 0%, #eef2ff 40%, #f0fdf4 100%)",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "Cairo,sans-serif", direction: isRtl ? "rtl" : "ltr",
      padding: "0 20px", boxSizing: "border-box", position: "relative", overflow: "hidden",
    }}>
      {!dark && <>
        <div style={{ position:"absolute",top:-80,right:-80,width:300,height:300,borderRadius:"50%",background:"radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)",pointerEvents:"none" }}/>
        <div style={{ position:"absolute",bottom:-60,left:-60,width:260,height:260,borderRadius:"50%",background:"radial-gradient(circle, rgba(16,185,129,0.10) 0%, transparent 70%)",pointerEvents:"none" }}/>
      </>}

      <div style={{ background: T.bgCard, borderRadius: 28, padding: "36px 24px", width: "100%",
        boxShadow: dark ? "0 20px 60px rgba(0,0,0,0.5)" : "0 8px 40px rgba(99,102,241,0.10)",
        border: dark ? "1px solid #2E2E3E" : "1px solid rgba(99,102,241,0.08)",
        position: "relative", boxSizing: "border-box" }}>

        {/* Top controls */}
        <div style={{ position: "absolute", top: 20, left: 20 }}>
          <DarkToggle dark={dark} onToggle={onToggleDark}/>
        </div>
        <div style={{ position: "absolute", top: 20, right: 20 }}>
          <LangToggle lang={lang} onToggle={onToggleLang} T={T}/>
        </div>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 28, marginTop: 8 }}>
          <div style={{ width: 72, height: 72, borderRadius: 22,
            background: step === "done" ? "linear-gradient(135deg,#10B981,#059669)" : "linear-gradient(135deg,#667eea,#764ba2)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 14px", fontSize: 36, boxShadow: "0 8px 24px rgba(102,126,234,0.35)",
            transition: "background 0.5s" }}>
            {step === "email" ? "🔑" : step === "code" ? "📨" : step === "newpass" ? "🔒" : "✅"}
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 900, color: T.textPrimary, margin: "0 0 6px" }}>
            {step === "done" ? s.passChanged.split("!")[0] + "!" : step === "newpass" ? s.newPassTitle : s.forgotTitle}
          </h1>
          {step !== "done" && (
            <p style={{ fontSize: 12, color: T.textSecondary, margin: 0, lineHeight: 1.6 }}>
              {step === "email" ? s.forgotDesc : step === "code" ? `${s.codeSent} ${email}` : s.newPass}
            </p>
          )}
        </div>

        {/* STEP: email */}
        {step === "email" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input value={email} onChange={e => setEmail(e.target.value)}
              placeholder={s.email} type="email" style={inputStyle}
              onKeyDown={e => e.key === "Enter" && handleSendCode()}/>
          </div>
        )}

        {/* STEP: code */}
        {step === "code" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ fontSize: 11, color: T.textSecondary, textAlign: "center", margin: "0 0 4px" }}>
              📬 {s.codeInfo}
            </p>
            <input ref={codeInputRef} value={code}
              onChange={e => { const v = e.target.value.replace(/\D/g,""); if(v.length<=6) setCode(v); }}
              placeholder="000000" type="text" inputMode="numeric" maxLength={6}
              style={codeInputStyle}
              onKeyDown={e => e.key === "Enter" && handleVerifyCode()}/>
            <div style={{ textAlign: "center", marginTop: 4 }}>
              {resendTimer > 0 ? (
                <p style={{ fontSize: 12, color: T.textSecondary, margin: 0 }}>
                  {s.resendIn} {resendTimer} {s.sec}
                </p>
              ) : (
                <button onClick={handleResend} disabled={loading} style={{
                  background: "none", border: "none", cursor: "pointer",
                  color: T.accent, fontSize: 13, fontWeight: 700, fontFamily: "Cairo,sans-serif"
                }}>{s.resendCode}</button>
              )}
            </div>
          </div>
        )}

        {/* STEP: new password */}
        {step === "newpass" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ position: "relative" }}>
              <input value={newPass} onChange={e => setNewPass(e.target.value)}
                placeholder={s.newPass} type={showNew ? "text" : "password"} style={{ ...inputStyle, paddingLeft: 44 }}
                onKeyDown={e => e.key === "Enter" && handleSavePass()}/>
              <button onClick={() => setShowNew(p => !p)} type="button" style={{ position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",fontSize:18,color:T.textSecondary,padding:0 }}>{showNew ? "👁️" : "🙈"}</button>
            </div>
            <div style={{ position: "relative" }}>
              <input value={confirmPass} onChange={e => setConfirmPass(e.target.value)}
                placeholder={s.confirmPass} type={showConfirm ? "text" : "password"} style={{ ...inputStyle, paddingLeft: 44 }}
                onKeyDown={e => e.key === "Enter" && handleSavePass()}/>
              <button onClick={() => setShowConfirm(p => !p)} type="button" style={{ position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",fontSize:18,color:T.textSecondary,padding:0 }}>{showConfirm ? "👁️" : "🙈"}</button>
            </div>
          </div>
        )}

        {/* STEP: done */}
        {step === "done" && (
          <div style={{ textAlign: "center", padding: "8px 0 16px" }}>
            <p style={{ fontSize: 14, color: T.textSecondary, lineHeight: 1.7 }}>
              {lang === "ar" ? "يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة" : "You can now sign in with your new password"}
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ marginTop: 12, padding: "10px 14px", background: dark ? "#2A1A1A" : "#FEF2F2", border: `1px solid ${dark ? "#5A2020" : "#FECACA"}`, borderRadius: 12, fontSize: 12, color: "#EF4444", textAlign: isRtl ? "right" : "left" }}>
            ⚠️ {error}
          </div>
        )}

        {/* Info */}
        {info && (
          <div style={{ marginTop: 12, padding: "10px 14px", background: dark ? "#0A2A1A" : "#F0FDF4", border: `1px solid ${dark ? "#1A5A2A" : "#BBF7D0"}`, borderRadius: 12, fontSize: 12, color: "#10B981", textAlign: isRtl ? "right" : "left" }}>
            ✅ {info}
          </div>
        )}

        {/* Action button */}
        {step !== "done" && (
          <button
            onClick={step === "email" ? handleSendCode : step === "code" ? handleVerifyCode : handleSavePass}
            disabled={loading}
            style={{ width: "100%", marginTop: 20, padding: 15,
              background: loading ? T.bgMuted : "linear-gradient(135deg,#667eea,#764ba2)",
              border: "none", borderRadius: 16, color: loading ? T.textSecondary : "#fff",
              fontSize: 15, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer",
              fontFamily: "Cairo,sans-serif", boxShadow: loading ? "none" : "0 4px 20px rgba(102,126,234,0.4)",
              transition: "all 0.2s" }}>
            {loading
              ? (step === "email" ? s.sending : s.verifying)
              : step === "email" ? s.sendCode
              : step === "code" ? s.verifyCode
              : s.saveNewPass}
          </button>
        )}

        {/* Back to login */}
        <button onClick={onBack} style={{ width: "100%", marginTop: step === "done" ? 16 : 12,
          background: step === "done" ? "linear-gradient(135deg,#10B981,#059669)" : "none",
          border: step === "done" ? "none" : "none",
          borderRadius: step === "done" ? 16 : 0,
          padding: step === "done" ? 15 : 0,
          color: step === "done" ? "#fff" : T.accent,
          fontSize: step === "done" ? 15 : 13,
          fontWeight: 700, cursor: "pointer", fontFamily: "Cairo,sans-serif",
          boxShadow: step === "done" ? "0 4px 20px rgba(16,185,129,0.4)" : "none",
          transition: "all 0.2s" }}>
          {step === "done" ? (lang === "ar" ? "→ تسجيل الدخول" : "→ Sign In") : s.backToLogin}
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   LOGIN SCREEN
───────────────────────────────────────── */
function GoogleLoginScreen({ onLogin, dark, onToggleDark, lang, onToggleLang, onForgot, getSavedAccounts, onSavedAccountLogin }){
  const [tab, setTab]       = useState("login");
  const [name, setName]     = useState("");
  const [emailInput, setEmailInput] = useState(""); // raw input
  const [pass, setPass]     = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError]   = useState("");
  const [loading, setLoading] = useState(false);
  const [savedAccounts]     = useState(() => getSavedAccounts ? getSavedAccounts() : []);

  const T = makeTheme(dark);
  const s = STRINGS[lang];

  // If user typed a full email (contains @), use as-is; otherwise append @gmail.com
  const email = emailInput.includes("@") ? emailInput.trim().toLowerCase() : (emailInput.trim() ? emailInput.trim().toLowerCase() + "@gmail.com" : "");
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const showSuffix = emailInput.trim() !== "" && !emailInput.includes("@");

  // When language switches, clear errors
  useEffect(() => { setError(""); }, [lang]);

  function getUsers(){ try{ return JSON.parse(localStorage.getItem("muwazin_users")||"{}"); }catch{ return {}; } }
  function saveUsers(u){ localStorage.setItem("muwazin_users", JSON.stringify(u)); }

  async function handleSubmit(){
    setError("");
    if(!email || !pass){ setError(s.errFillAll); return; }
    if(!emailValid){ setError(s.errEmailFmt); return; }
    if(pass.length < 6){ setError(s.errPassLen); return; }
    setLoading(true);
    const emailKey2 = (e) => e.replace(/[.#$[\]]/g,"_");
    if(tab === "register"){
      const users = getUsers();
      if(!name.trim()){ setError(s.errNameReq); setLoading(false); return; }
      if(users[email]){ setError(s.errEmailExists); setLoading(false); return; }
      // Check Firebase too
      try {
        const fbUser = await fbGet(`users/${emailKey2(email)}`);
        if(fbUser && fbUser.pass){ setError(s.errEmailExists); setLoading(false); return; }
      } catch(e){}
      const user = { name: name.trim(), email, photo: null };
      users[email] = { ...user, pass: await hashPassword(pass) };
      saveUsers(users);
      onLogin(user);
      setLoading(false);
    } else {
      // Check local first
      const users = getUsers();
      let found = users[email];
      // If not found locally, check Firebase
      if(!found){
        try {
          const fbUser = await fbGet(`users/${emailKey2(email)}`);
          if(fbUser && fbUser.pass){
            found = fbUser;
            // Cache locally
            users[email] = found;
            saveUsers(users);
          }
        } catch(e){}
      }
      if(!found){ setError(s.errEmailNotFound); setLoading(false); return; }
      const inputHash = await hashPassword(pass);
      if(found.pass !== inputHash){ setError(s.errPassWrong); setLoading(false); return; }
      onLogin({ name: found.name, email: found.email, photo: found.photo || null });
      setLoading(false);
    }
  }

  const inputStyle = {
    width:"100%", background:T.bgInput, border:`1.5px solid ${T.border}`,
    borderRadius:14, padding:"13px 16px", fontSize:14, fontFamily:"Cairo,sans-serif",
    color:T.textPrimary, outline:"none", boxSizing:"border-box", direction:"rtl",
    transition:"background 0.3s,border 0.3s,color 0.3s",
  };

  return (
    <div style={{
      width:"100%", maxWidth:430, height:"100vh",
      background: dark
        ? "#0F0F13"
        : "linear-gradient(160deg, #f8faff 0%, #eef2ff 40%, #f0fdf4 100%)",
      display:"flex", alignItems:"center", justifyContent:"center",
      fontFamily:"Cairo,sans-serif", direction:"rtl", padding:"0 20px",
      transition:"background 0.4s", position:"relative", overflow:"hidden",
      boxSizing:"border-box",
    }}>
      {/* Decorative blobs - light mode only */}
      {!dark && <>
        <div style={{ position:"absolute",top:-80,right:-80,width:300,height:300,borderRadius:"50%",background:"radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)",pointerEvents:"none" }}/>
        <div style={{ position:"absolute",bottom:-60,left:-60,width:260,height:260,borderRadius:"50%",background:"radial-gradient(circle, rgba(16,185,129,0.10) 0%, transparent 70%)",pointerEvents:"none" }}/>
        <div style={{ position:"absolute",top:"40%",left:"10%",width:180,height:180,borderRadius:"50%",background:"radial-gradient(circle, rgba(139,92,246,0.07) 0%, transparent 70%)",pointerEvents:"none" }}/>
      </>}

      <div style={{ background:T.bgCard, borderRadius:28, padding:"36px 24px", width:"100%", boxShadow: dark ? `0 20px 60px rgba(0,0,0,0.5)` : `0 8px 40px rgba(99,102,241,0.10), 0 2px 8px rgba(0,0,0,0.06)`, position:"relative", transition:"background 0.3s,box-shadow 0.3s", border: dark ? "1px solid #2E2E3E" : "1px solid rgba(99,102,241,0.08)", boxSizing:"border-box" }}>

        {/* Top-left: Dark toggle | Top-right: Lang toggle */}
        <div style={{ position:"absolute", top:20, left:20 }}>
          <DarkToggle dark={dark} onToggle={onToggleDark}/>
        </div>
        <div style={{ position:"absolute", top:20, right:20 }}>
          <LangToggle lang={lang} onToggle={onToggleLang} T={T}/>
        </div>

        {/* Logo */}
        <div style={{ textAlign:"center", marginBottom:24, marginTop:8 }}>
          <div style={{ width:72, height:72, borderRadius:22, background:"linear-gradient(135deg,#667eea,#764ba2)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 14px", fontSize:36, boxShadow:"0 8px 24px rgba(102,126,234,0.35)" }}>💰</div>
          <h1 style={{ fontSize:26, fontWeight:900, color:T.textPrimary, margin:"0 0 4px", transition:"color 0.3s" }}>{s.appName}</h1>
          <p style={{ fontSize:12, color:T.textSecondary, margin:0, transition:"color 0.3s" }}>{s.appTagline}</p>
        </div>

        {/* Tabs */}
        <div style={{ display:"flex", background:T.bgMuted, borderRadius:14, padding:4, marginBottom:24, transition:"background 0.3s" }}>
          {[{id:"login",label:s.login},{id:"register",label:s.register}].map(t=>(
            <button key={t.id} onClick={()=>{ setTab(t.id); setError(""); }} style={{ flex:1, padding:"9px 0", borderRadius:11, border:"none", cursor:"pointer", fontFamily:"Cairo,sans-serif", fontSize:13, fontWeight:700, background:tab===t.id?T.bgCard:"transparent", color:tab===t.id?T.textPrimary:T.textSecondary, boxShadow:tab===t.id?`0 2px 8px ${T.shadow}`:"none", transition:"all 0.2s" }}>{t.label}</button>
          ))}
        </div>

        {/* Fields */}
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {tab==="register" && (
            <input value={name} onChange={e=>setName(e.target.value)} placeholder={s.fullName} style={inputStyle}/>
          )}
          <div style={{ position:"relative" }}>
            <input
              value={emailInput}
              onChange={e=>{ setEmailInput(e.target.value); setError(""); }}
              placeholder={lang==="ar" ? "اسم المستخدم أو الإيميل" : "Username or email"}
              type="text"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              style={{ ...inputStyle, paddingRight: showSuffix ? "115px" : "16px" }}
            />
            {showSuffix && (
              <span style={{
                position:"absolute", right:12, top:"50%", transform:"translateY(-50%)",
                fontSize:13, color:T.textSecondary, fontWeight:600,
                pointerEvents:"none", direction:"ltr", letterSpacing:"-0.2px",
                background: dark ? "rgba(37,37,48,0.95)" : "rgba(248,250,252,0.95)",
                borderRadius:6, padding:"2px 6px",
                border:`1px solid ${T.border}`,
              }}>@gmail.com</span>
            )}
          </div>
          <div style={{ position:"relative" }}>
            <input value={pass} onChange={e=>setPass(e.target.value)} placeholder={s.password} type={showPass?"text":"password"} onKeyDown={e=>e.key==="Enter"&&handleSubmit()} style={{ ...inputStyle, paddingLeft:44 }}/>
            <button onClick={()=>setShowPass(p=>!p)} type="button" style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", fontSize:18, color:T.textSecondary, padding:0, lineHeight:1 }}>{showPass?"👁️":"🙈"}</button>
          </div>
        </div>

        {error && (
          <div style={{ marginTop:12, padding:"10px 14px", background: dark?"#2A1A1A":"#FEF2F2", border:`1px solid ${dark?"#5A2020":"#FECACA"}`, borderRadius:12, fontSize:12, color:"#EF4444", textAlign:"right" }}>
            ⚠️ {error}
          </div>
        )}

        <button onClick={handleSubmit} disabled={loading} style={{ width:"100%", marginTop:16, padding:15, background:loading?T.bgMuted:"linear-gradient(135deg,#667eea,#764ba2)", border:"none", borderRadius:16, color:loading?T.textSecondary:"#fff", fontSize:15, fontWeight:700, cursor:loading?"not-allowed":"pointer", fontFamily:"Cairo,sans-serif", boxShadow:loading?"none":"0 4px 20px rgba(102,126,234,0.4)", transition:"all 0.2s" }}>
          {loading ? s.checking : tab==="login" ? s.loginBtn : s.registerBtn}
        </button>

        {/* Forgot password link - only show on login tab */}
        {tab === "login" && onForgot && (
          <div style={{ textAlign:"center", marginTop:12 }}>
            <button onClick={onForgot} style={{ background:"none", border:"none", cursor:"pointer", color:T.accent, fontSize:13, fontWeight:600, fontFamily:"Cairo,sans-serif", padding:4, textDecoration:"underline", textDecorationStyle:"dotted", textUnderlineOffset:3 }}>
              {s.forgotPass}
            </button>
          </div>
        )}

        {/* Saved accounts - local only */}
        {tab === "login" && savedAccounts && savedAccounts.length > 0 && (
          <div style={{ marginTop:20 }}>
            <p style={{ fontSize:11, fontWeight:700, color:T.textSecondary, margin:"0 0 10px", textAlign:"center", letterSpacing:0.5, textTransform:"uppercase", transition:"color 0.3s" }}>
              {s.savedAccountsTitle || (lang==="ar" ? "حسابات محفوظة" : "Saved Accounts")}
            </p>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {savedAccounts.map(acct => (
                <button
                  key={acct.email}
                  onClick={() => onSavedAccountLogin && onSavedAccountLogin(acct)}
                  style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 14px", background:T.bgMuted, border:`1.5px solid ${T.border}`, borderRadius:14, cursor:"pointer", fontFamily:"Cairo,sans-serif", direction:lang==="en"?"ltr":"rtl", transition:"background 0.2s,border 0.2s", width:"100%" }}
                >
                  <div style={{ width:36, height:36, borderRadius:"50%", background:"linear-gradient(135deg,#667eea,#764ba2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, color:"#fff", fontWeight:700, flexShrink:0 }}>
                    {acct.photo ? <img src={acct.photo} style={{ width:36, height:36, borderRadius:"50%", objectFit:"cover" }} alt=""/> : acct.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ textAlign:lang==="en"?"left":"right", flex:1, overflow:"hidden" }}>
                    <p style={{ fontSize:13, fontWeight:700, color:T.textPrimary, margin:0, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", transition:"color 0.3s" }}>{acct.name}</p>
                    <p style={{ fontSize:11, color:T.textSecondary, margin:0, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", transition:"color 0.3s" }}>{acct.email}</p>
                  </div>
                  <span style={{ fontSize:18, color:T.textSecondary, flexShrink:0 }}>{lang==="ar" ? "←" : "→"}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <p style={{ fontSize:11, color:T.textMuted, marginTop:16, textAlign:"center", lineHeight:1.6, transition:"color 0.3s" }}>
          {s.localNote}
        </p>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   SETUP (salary)
───────────────────────────────────────── */
function SalarySetup({ user, onDone }){
  const { T } = useTheme();
  const { s, lang } = useLang();
  const [val,setVal]=useState("");
  const [selectedCur,setSelectedCur]=useState("SAR");
  const [showPicker,setShowPicker]=useState(false);
  const curObj = CURRENCIES.find(c=>c.code===selectedCur)||CURRENCIES[0];
  function submit(){ const v=parseFloat(val); if(v>0) onDone(v, selectedCur); }
  return (
    <div style={{ width:"100%",maxWidth:430,height:"100vh",background:T.bg,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"Cairo,sans-serif",direction:lang==="en"?"ltr":"rtl",padding:"0 20px",transition:"background 0.3s",boxSizing:"border-box" }}>
      <div style={{ background:T.bgCard,borderRadius:28,padding:"40px 24px",width:"100%",boxShadow:`0 8px 40px ${T.shadow}`,textAlign:"center",transition:"background 0.3s",boxSizing:"border-box" }}>
        <Avatar user={user} size={60}/>
        <h2 style={{ fontSize:20,fontWeight:900,color:T.textPrimary,margin:"14px 0 4px",transition:"color 0.3s" }}>{s.hi} {user.name.split(" ")[0]}!</h2>
        <p style={{ fontSize:13,color:T.textSecondary,margin:"0 0 32px",transition:"color 0.3s" }}>{s.enterSalary}</p>

        {/* Currency selector */}
        <div style={{ textAlign:lang==="en"?"left":"right",marginBottom:14 }}>
          <label style={{ fontSize:13,color:T.textSecondary,fontWeight:600,display:"block",marginBottom:8,transition:"color 0.3s" }}>{s.currencyLabel}</label>
          <div style={{ position:"relative" }}>
            <button onClick={()=>setShowPicker(p=>!p)} style={{ width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",background:T.bgInput,border:`1.5px solid ${showPicker?T.accent:T.border}`,borderRadius:16,padding:"12px 16px",cursor:"pointer",fontFamily:"Cairo,sans-serif",transition:"border 0.2s,background 0.3s",flexDirection:lang==="en"?"row":"row-reverse" }}>
              <div style={{ display:"flex",alignItems:"center",gap:10,flexDirection:lang==="en"?"row":"row-reverse" }}>
                <span style={{ fontSize:16,fontWeight:700,color:T.accent }}>{lang==="en"?curObj.code:curObj.symbol}</span>
                <span style={{ fontSize:14,fontWeight:600,color:T.textPrimary }}>{lang==="en"?curObj.en:curObj.ar}</span>
              </div>
              <span style={{ fontSize:12,color:T.textSecondary,transition:"transform 0.2s",display:"inline-block",transform:showPicker?"rotate(180deg)":"rotate(0deg)" }}>▼</span>
            </button>
            {showPicker && (
              <div style={{ position:"absolute",top:"calc(100% + 6px)",left:0,right:0,background:T.bgCard,border:`1.5px solid ${T.border}`,borderRadius:16,zIndex:50,boxShadow:`0 8px 32px ${T.shadow}`,maxHeight:260,overflowY:"auto",transition:"background 0.3s" }}>
                {CURRENCIES.map((c,i)=>(
                  <button key={c.code} onClick={()=>{ setSelectedCur(c.code); setShowPicker(false); }} style={{ width:"100%",display:"flex",alignItems:"center",padding:"11px 16px",background:selectedCur===c.code?(T.accentBg):"transparent",border:"none",cursor:"pointer",fontFamily:"Cairo,sans-serif",borderBottom:i<CURRENCIES.length-1?`1px solid ${T.border}`:"none",transition:"background 0.15s",flexDirection:lang==="en"?"row":"row-reverse",gap:10 }}>
                    <span style={{ fontSize:15,fontWeight:700,color:T.accent,minWidth:28,textAlign:"center" }}>{lang==="en"?c.code:c.symbol}</span>
                    <span style={{ fontSize:13,fontWeight:600,color:T.textPrimary,flex:1,textAlign:lang==="en"?"left":"right" }}>{lang==="en"?c.en:c.ar}</span>
                    <span style={{ fontSize:11,color:T.textSecondary }}>{c.code}</span>
                    {selectedCur===c.code && <span style={{ fontSize:14,color:T.accent }}>✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Salary input */}
        <div style={{ textAlign:lang==="en"?"left":"right",marginBottom:20 }}>
          <label style={{ fontSize:13,color:T.textSecondary,fontWeight:600,display:"block",marginBottom:8,transition:"color 0.3s" }}>{s.monthlySalary}</label>
          <div style={{ position:"relative" }}>
            <input type="number" value={val} onChange={e=>setVal(e.target.value)} onKeyDown={e=>e.key==="Enter"&&submit()} placeholder="0" style={{ width:"100%",boxSizing:"border-box",background:T.bgInput,border:`1.5px solid ${T.border}`,borderRadius:16,padding:lang==="en"?"15px 70px 15px 16px":"15px 16px 15px 70px",fontSize:24,fontFamily:"Cairo,sans-serif",color:T.textPrimary,fontWeight:700,outline:"none",textAlign:lang==="en"?"left":"right",transition:"color 0.3s,background 0.3s,border 0.3s" }} autoFocus/>
            <div style={{ position:"absolute",top:"50%",transform:"translateY(-50%)",[lang==="en"?"right":"left"]:10,background:"linear-gradient(135deg,#667eea,#764ba2)",borderRadius:8,padding:"4px 10px",pointerEvents:"none" }}>
              <span style={{ color:"#fff",fontSize:13,fontWeight:800,letterSpacing:0.3 }}>{lang==="en"?curObj.code:curObj.symbol}</span>
            </div>
          </div>
        </div>

        <button onClick={submit} disabled={!val||parseFloat(val)<=0} style={{ width:"100%",padding:"16px 0",background:!val||parseFloat(val)<=0?T.bgMuted:"linear-gradient(135deg,#667eea 0%,#764ba2 100%)",border:"none",borderRadius:18,color:!val||parseFloat(val)<=0?T.textSecondary:"#fff",fontSize:16,fontWeight:800,cursor:!val||parseFloat(val)<=0?"not-allowed":"pointer",fontFamily:"Cairo,sans-serif",transition:"all 0.25s",boxShadow:!val||parseFloat(val)<=0?"none":"0 6px 24px rgba(102,126,234,0.45)",letterSpacing:0.3,display:"flex",alignItems:"center",justifyContent:"center",gap:8 }}>
          <span style={{ fontSize:18 }}>{!val||parseFloat(val)<=0?"":"🚀"}</span>
          {s.startNow}
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   CHAT OVERLAY — redesigned to match app perfectly
───────────────────────────────────────── */
/* ─────────────────────────────────────────
   MANUAL ADD MODAL
───────────────────────────────────────── */
function ManualAddModal({ onClose, onExpense, currencySymbol }) {
  const { s, lang } = useLang();
  const { T, dark } = useTheme();
  const CATEGORIES = getCategories(s);
  const isRtl = lang === "ar";

  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("other");
  const [err, setErr] = useState("");
  const [success, setSuccess] = useState(false);

  function handleAdd() {
    const num = parseFloat(amount);
    if (!amount || isNaN(num) || num <= 0) { setErr(s.errAmount); return; }
    const exp = {
      id: Date.now(),
      amount: num,
      description: desc.trim() || CATEGORIES[category].label,
      category,
      date: new Date().toISOString(),
      month: `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,"0")}`,
    };
    onExpense(exp);
    setSuccess(true);
    setTimeout(() => onClose(), 700);
  }

  return (
    <div
      onClick={onClose}
      style={{ position:"fixed",top:0,bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,zIndex:450,display:"flex",alignItems:"flex-end",justifyContent:"center",background:"rgba(0,0,0,0.45)",backdropFilter:"blur(4px)",fontFamily:"Cairo,sans-serif" }}
    >
      <div
        onClick={e=>e.stopPropagation()}
        style={{ width:"100%",background:T.bgCard,borderRadius:"28px 28px 0 0",padding:"8px 0 0",boxShadow:"0 -8px 40px rgba(0,0,0,0.18)",maxHeight:"92vh",overflowY:"auto",animation:"slideUp 0.28s cubic-bezier(0.34,1.56,0.64,1)" }}
      >
        {/* Handle */}
        <div style={{ width:40,height:4,background:T.border,borderRadius:4,margin:"0 auto 4px" }}/>

        {/* Header */}
        <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 20px 10px",direction:isRtl?"rtl":"ltr" }}>
          <p style={{ fontSize:18,fontWeight:900,color:T.textPrimary,margin:0 }}>✏️ {s.manualTitle}</p>
          <button onClick={onClose} style={{ background:"none",border:"none",cursor:"pointer",fontSize:20,color:T.textSecondary,padding:4,lineHeight:1 }}>✕</button>
        </div>

        <div style={{ padding:"0 20px 32px",direction:isRtl?"rtl":"ltr" }}>

          {/* Amount */}
          <div style={{ marginBottom:16 }}>
            <label style={{ fontSize:12,fontWeight:700,color:T.textSecondary,display:"block",marginBottom:6,letterSpacing:0.3 }}>{s.amountLabel}</label>
            <div style={{ position:"relative" }}>
              <input
                autoFocus
                type="number"
                inputMode="decimal"
                value={amount}
                onChange={e=>{ setAmount(e.target.value); setErr(""); }}
                placeholder={s.amountPlaceholder}
                style={{ width:"100%",boxSizing:"border-box",background:T.bgInput,border:`2px solid ${err?"#EF4444":amount?T.accent:T.border}`,borderRadius:16,padding:isRtl?"16px 60px 16px 16px":"16px 16px 16px 60px",fontSize:26,fontFamily:"Cairo,sans-serif",color:T.textPrimary,fontWeight:800,outline:"none",textAlign:isRtl?"right":"left",transition:"border 0.2s",WebkitAppearance:"none" }}
              />
              <span style={{ position:"absolute",top:"50%",transform:"translateY(-50%)",[isRtl?"right":"left"]:16,fontSize:13,fontWeight:700,color:T.accent,pointerEvents:"none" }}>{currencySymbol}</span>
            </div>
            {err && <p style={{ color:"#EF4444",fontSize:12,margin:"6px 0 0",fontWeight:600 }}>{err}</p>}
          </div>

          {/* Description */}
          <div style={{ marginBottom:16 }}>
            <label style={{ fontSize:12,fontWeight:700,color:T.textSecondary,display:"block",marginBottom:6,letterSpacing:0.3 }}>{s.descLabel}</label>
            <input
              type="text"
              value={desc}
              onChange={e=>setDesc(e.target.value)}
              placeholder={s.descPlaceholder}
              style={{ width:"100%",boxSizing:"border-box",background:T.bgInput,border:`2px solid ${T.border}`,borderRadius:14,padding:"13px 16px",fontSize:15,fontFamily:"Cairo,sans-serif",color:T.textPrimary,outline:"none",textAlign:isRtl?"right":"left",transition:"border 0.2s" }}
              onFocus={e=>e.target.style.borderColor=T.accent}
              onBlur={e=>e.target.style.borderColor=T.border}
            />
          </div>

          {/* Category */}
          <div style={{ marginBottom:24 }}>
            <label style={{ fontSize:12,fontWeight:700,color:T.textSecondary,display:"block",marginBottom:10,letterSpacing:0.3 }}>{s.categoryLabel}</label>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8 }}>
              {Object.entries(CATEGORIES).map(([key,cat])=>{
                const sel = category===key;
                return (
                  <button
                    key={key}
                    onClick={()=>setCategory(key)}
                    style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"10px 6px",borderRadius:14,border:`2px solid ${sel?cat.color:T.border}`,background:sel?catBg(cat.bg,dark):T.bgInput,cursor:"pointer",transition:"all 0.18s",boxShadow:sel?`0 2px 10px ${cat.color}33`:"none" }}
                  >
                    <span style={{ fontSize:20 }}>{cat.icon}</span>
                    <span style={{ fontSize:10,fontWeight:700,color:sel?cat.color:T.textSecondary,textAlign:"center",lineHeight:1.2 }}>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add button */}
          <button
            onClick={handleAdd}
            style={{ width:"100%",padding:"16px",background:success?"#10B981":"linear-gradient(135deg,#6366F1,#8B5CF6)",border:"none",borderRadius:18,color:"#fff",fontSize:16,fontWeight:800,cursor:"pointer",fontFamily:"Cairo,sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:8,boxShadow:success?"0 4px 20px rgba(16,185,129,0.4)":"0 4px 20px rgba(99,102,241,0.4)",transition:"all 0.25s",letterSpacing:"0.02em" }}
          >
            {success ? "✅" : "➕"} {success ? (isRtl?"تمت الإضافة!":"Added!") : s.addBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

function ChatOverlay({ onClose, salary, totalSpent, remaining, onExpense, user, chatMessages, setChatMessages, startChatMic, stopChatMic, autoStartMic }){
  const { dark, T } = useTheme();
  const { s, lang } = useLang();
  const isRtl = lang !== "en";

  // ── Chat persistence: stored per user+day, clears automatically on new day ──
  const todayKey = `muwazin_chat_${user?.email||"guest"}_${new Date().toISOString().slice(0,10)}`;

  function loadTodayMessages(){
    try {
      const raw = localStorage.getItem(todayKey);
      if(!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed.map(m=>({ ...m, time: m.time ? new Date(m.time) : new Date() }));
    } catch { return null; }
  }

  function saveTodayMessages(msgs){
    try {
      // Serialize with time as ISO string
      const toSave = msgs.map(m=>({ ...m, time: m.time instanceof Date ? m.time.toISOString() : m.time }));
      localStorage.setItem(todayKey, JSON.stringify(toSave));
    } catch {}
    // Clean up old day keys
    try {
      const prefix = `muwazin_chat_${user?.email||"guest"}_`;
      Object.keys(localStorage).forEach(k=>{
        if(k.startsWith(prefix) && k !== todayKey) localStorage.removeItem(k);
      });
    } catch {}
  }

  // Initialize messages: use parent state if already loaded, else read from localStorage
  const getInitialMessages = () => {
    if(chatMessages !== null) return chatMessages;
    return loadTodayMessages() || [{ role:"assistant", content:s.chatWelcome, time:new Date() }];
  };

  const [messages, setMessagesLocal] = useState(getInitialMessages);

  // Keep parent state in sync so messages survive open/close
  function setMessages(msgs){
    const resolved = typeof msgs === "function" ? msgs(messages) : msgs;
    setMessagesLocal(resolved);
    setChatMessages(resolved);
    saveTodayMessages(resolved);
  }

  const [input,setInput]=useState("");
  const [loading,setLoading]=useState(false);
  const [inputFocused,setInputFocused]=useState(false);
  const endRef=useRef(null);
  const inputRef=useRef(null);

  // ── Voice / Mic — powered by unified voice system via startChatMic/stopChatMic ──
  const [isListening,  setIsListening]  = useState(false);
  const [micError,     setMicError]     = useState("");
  const [micCountdown, setMicCountdown] = useState(0); // 3→2→1 then mic starts
  const continuousRef  = useRef(false);
  const micLang        = isRtl ? "ar-SA" : "en-US";

  // Keep a stable ref to openMic so the onEnd restart always calls the latest version
  const openMicRef = useRef(null);

  function openMic(continuous = false) {
    continuousRef.current = continuous;
    startChatMic(micLang, {
      onStart:      () => { if (isMounted.current) setIsListening(true); },
      onTranscript: (text) => { if (isMounted.current) setInput(text); },
      onEnd: () => {
        if (!isMounted.current) return;
        setIsListening(false);
        if (continuousRef.current) {
          // Use ref so we always call the latest openMic, not a stale closure
          setTimeout(() => {
            if (isMounted.current && continuousRef.current) openMicRef.current?.(true);
          }, 250);
        }
      },
      onError: (err) => {
        if (!isMounted.current) return;
        setIsListening(false);
        if (err === "not-supported") { setMicError(s.micNotSupported); setTimeout(()=>{ if(isMounted.current) setMicError(""); },3000); return; }
        if (err === "no-speech") return;
        continuousRef.current = false;
        setMicError(s.micError);
        setTimeout(()=>{ if(isMounted.current) setMicError(""); },3000);
      },
    });
  }
  // Keep the ref in sync after every render
  openMicRef.current = openMic;

  function closeMic() {
    continuousRef.current = false;
    stopChatMic();
    setIsListening(false);
  }

  function toggleMic() {
    if (isListening || continuousRef.current) { closeMic(); }
    else { openMic(false); }
  }

  // Auto-start mic when chat opened by PRO wake-word.
  // Shows a 3→2→1 countdown so the user knows the mic is about to start.
  // didAutoStart guards against double-fire on StrictMode double-mount.
  const didAutoStart = useRef(false);
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    const timers = [];
    if (autoStartMic && !didAutoStart.current) {
      didAutoStart.current = true;
      // Start countdown: 3 → 2 → 1 → mic opens
      setMicCountdown(3);
      timers.push(setTimeout(() => { if (isMounted.current) setMicCountdown(2); }, 1000));
      timers.push(setTimeout(() => { if (isMounted.current) setMicCountdown(1); }, 2000));
      timers.push(setTimeout(() => {
        if (isMounted.current) {
          setMicCountdown(0);
          openMic(true);
        }
      }, 3000));
    }
    return () => {
      isMounted.current = false;
      timers.forEach(t => clearTimeout(t));
      setMicCountdown(0);
      closeMic();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(()=>{ endRef.current?.scrollIntoView({behavior:"smooth"}); },[messages]);

  // ── Groq API key state ──
  const [groqApiKey, setGroqApiKey] = useState(() => {
    try { return localStorage.getItem("muwazin_groq_key") || ""; } catch { return ""; }
  });
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [tempKey, setTempKey] = useState("");

  function saveGroqKey() {
    const k = tempKey.trim();
    setGroqApiKey(k);
    try { localStorage.setItem("muwazin_groq_key", k); } catch {}
    setShowKeyModal(false);
    setTempKey("");
  }

  async function callGroq(userMsg) {
    const systemPrompt = `أنت مساعد مالي ودود لتطبيق "مُوازن" لتتبع المصروفات. تتحدث باللغة ${isRtl ? "العربية" : "الإنجليزية"}.

لديك هدفان:
1. تسجيل المصروفات عندما يذكر المستخدم مبلغاً أو عملية شراء.
2. الإجابة بشكل طبيعي وودود على أي سؤال أو موضوع آخر.

قاعدة مهمة جداً: يجب أن تُرجع دائماً JSON فقط بدون أي نص خارجه، بهذا الشكل:
{"amount":<رقم أو 0>,"category":<food|transport|clothes|health|entertainment|bills|education|other>,"description":<وصف أو "">,"reply":<ردك>}

إذا كانت رسالة مصروف → اجعل amount > 0 وأكد التسجيل في reply.
إذا كانت محادثة أو سؤال → اجعل amount = 0 وأجب بشكل طبيعي وودود في reply مع إمكانية ربطه بالمال.

قواعد التصنيف:
- food: طعام، مطعم، كافيه، بقالة، restaurant، cafe، food، grocery
- transport: وقود، سيارة، أوبر، كريم، تاكسي، بنزين، uber، taxi، gas، fuel
- clothes: ملابس، أحذية، شنطة، عطر، clothes، shoes، bag
- health: دواء، صيدلية، دكتور، مستشفى، medicine، pharmacy، doctor
- entertainment: سينما، ترفيه، العاب، جيم، سفر، cinema، game، gym، travel
- bills: فاتورة، إيجار، كهرباء، إنترنت، bill، rent، electricity، internet
- education: دراسة، كورس، كتاب، جامعة، course، school، book
- other: أي شيء آخر
`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${groqApiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: 600,
        temperature: 0.1,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMsg },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error?.message || `Groq error ${response.status}`);
    }

    const data = await response.json();
    const raw = data.choices?.[0]?.message?.content || "";
    const cleaned = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
  }

  async function send(){
    if(!input.trim()||loading) return;

    // If no Groq key, prompt user to enter one
    if (!groqApiKey) {
      setTempKey("");
      setShowKeyModal(true);
      return;
    }

    const msg=input.trim(); setInput("");
    // Stop mic while processing to avoid picking up background noise
    const wasContinuous = continuousRef.current;
    if (isListening || wasContinuous) closeMic();
    const now=new Date();
    const newMsgs=[...messages,{role:"user",content:msg,time:now}];
    setMessages(newMsgs); setLoading(true);
    try{
      const parsed = await callGroq(msg);
      const amount = typeof parsed.amount === "number" ? parsed.amount : parseFloat(parsed.amount) || 0;
      const category = parsed.category || "other";
      const description = parsed.description || msg;
      const reply = parsed.reply || "";

      if(amount > 0){
        const exp = {id:Date.now(),amount,description,category,date:new Date().toISOString(),month:getMonthKey()};
        const confirmMsg = reply || (isRtl
          ? `✅ تم تسجيل ${amount.toLocaleString()} بنجاح!`
          : `✅ Logged ${amount.toLocaleString()} successfully!`);
        const final = [...newMsgs,{role:"assistant",content:confirmMsg,time:new Date()}];
        setMessages(final);
        onExpense(exp);
      } else {
        const replyMsg = reply || (isRtl
          ? "لم أجد مبلغاً واضحاً. مثلاً: صرفت 50 على الغداء"
          : "I couldn't find a clear amount. Example: Spent 50 on lunch");
        setMessages([...newMsgs,{role:"assistant",content:replyMsg,time:new Date()}]);
      }
    }catch(err){
      const isAuth = err?.message?.includes("401") || err?.message?.includes("api_key") || err?.message?.includes("Invalid API Key");
      const errMsg = isAuth
        ? (isRtl ? "❌ مفتاح Groq غير صحيح. اضغط هنا لتغييره." : "❌ Invalid Groq key. Tap to change it.")
        : s.chatError;
      setMessages(p=>[...p,{role:"assistant",content:errMsg,time:new Date()}]);
      if (isAuth) { setTimeout(() => { setTempKey(""); setShowKeyModal(true); }, 800); }
    }
    finally{
      setLoading(false);
      // Re-open mic in continuous mode if it was running before (PRO auto-start flow)
      if (wasContinuous && isMounted.current) {
        setTimeout(() => { if (isMounted.current) openMicRef.current?.(true); }, 600);
      }
    }
  }

  const CATEGORIES = getCategories(s);

  // measure header height for messages top padding
  const HEADER_H = 72;

  return (
    <div style={{
      position:"fixed",
      top:0, bottom:0,
      left:"50%", transform:"translateX(-50%)",
      width:"100%", maxWidth:430,
      zIndex:300,
      fontFamily:"Cairo,sans-serif",
      direction: isRtl ? "rtl" : "ltr",
      background:T.bg,
      transition:"background 0.3s",
      overflow:"hidden",
    }}>

      {/* ── Header — TRUE glassmorphism: fixed so backdrop-filter sees content below ── */}
      <div style={{
        position:"fixed",
        top:0,left:"50%",
        transform:"translateX(-50%)",
        width:"100%",maxWidth:430,
        display:"flex", alignItems:"center",
        gap:12, padding:"14px 16px 14px",
        background: dark
          ? "rgba(16,16,22,0.55)"
          : "rgba(255,255,255,0.55)",
        backdropFilter:"blur(28px) saturate(220%) brightness(1.04)",
        WebkitBackdropFilter:"blur(28px) saturate(220%) brightness(1.04)",
        borderBottom:`1px solid ${dark?"rgba(255,255,255,0.09)":"rgba(255,255,255,0.7)"}`,
        boxShadow: dark
          ? "0 1px 0 rgba(255,255,255,0.06), 0 8px 32px rgba(0,0,0,0.5)"
          : "0 1px 0 rgba(255,255,255,0.9), 0 8px 32px rgba(0,0,0,0.07)",
        zIndex:10,
        willChange:"transform",
        boxSizing:"border-box",
      }}>
        {/* Back button — glass style */}
        <button
          onClick={onClose}
          className="btn-press"
          style={{
            width:38,height:38,borderRadius:12,
            background: dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)",
            border:`1.5px solid ${dark?"rgba(255,255,255,0.12)":"rgba(0,0,0,0.08)"}`,
            color:T.textPrimary,cursor:"pointer",
            fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",
            flexShrink:0,transition:"background 0.3s,border 0.3s,color 0.3s",
            backdropFilter:"blur(8px)",
          }}
        >{isRtl ? "‹" : "›"}</button>

        {/* Avatar — circular mask image profile style */}
        <AiAvatar size={42} borderRadius={21} style={{ boxShadow:`0 4px 14px ${T.accent}44` }}/>

        {/* Title block */}
        <div style={{ flex:1,minWidth:0 }}>
          <p style={{
            fontSize:15,fontWeight:800,
            color:T.textPrimary,margin:0,lineHeight:1.2,
            transition:"color 0.3s",
          }}>{s.chatTitle}</p>
          <div style={{ display:"flex",alignItems:"center",gap:5,marginTop:2 }}>
            <div style={{
              width:6,height:6,borderRadius:"50%",
              background:"#10B981",
              boxShadow:"0 0 6px #10B98166",
              animation:"pulse 2s ease-in-out infinite",
            }}/>
            <p style={{ fontSize:11,color:"#10B981",margin:0,fontWeight:600 }}>{s.chatActive}</p>
          </div>
        </div>

        {/* Remaining balance chip — glass style */}
        <div style={{
          background: dark ? "rgba(99,102,241,0.15)" : "rgba(99,102,241,0.10)",
          borderRadius:14,padding:"6px 14px",
          border:`1.5px solid ${dark?"rgba(99,102,241,0.28)":"rgba(99,102,241,0.22)"}`,
          backdropFilter:"blur(12px)",
          WebkitBackdropFilter:"blur(12px)",
          textAlign:"center",flexShrink:0,
        }}>
          <p style={{ fontSize:9,color:T.accent,margin:0,fontWeight:700,letterSpacing:0.3 }}>{s.chatRemaining}</p>
          <p style={{
            fontSize:15,fontWeight:900,
            color:remaining>=0?"#10B981":"#EF4444",
            margin:0,lineHeight:1.1,
            transition:"color 0.3s",
          }}>{remaining.toLocaleString()}</p>
        </div>
      </div>

      {/* ── Messages area ── */}
      <div style={{
        position:"absolute",inset:0,
        overflowY:"auto",
        paddingTop: HEADER_H + 12,
        paddingBottom:100,
        paddingLeft:14,paddingRight:14,
        display:"flex",flexDirection:"column",gap:10,
      }}>
        {messages.map((m,i)=>{
          const isUser = m.role==="user";
          const timeStr = m.time
            ? m.time.toLocaleTimeString(s.dateLocale,{hour:"2-digit",minute:"2-digit"})
            : "";

          // detect if it's a success confirmation
          const isSuccess = !isUser && m.content.startsWith("✅");

          return (
            <div key={i} style={{
              display:"flex",
              flexDirection:"column",
              alignItems: isUser ? "flex-end" : "flex-start",
              gap:3,
            }}>
              {/* Bot avatar for assistant messages */}
              {!isUser && (
                <div style={{
                  display:"flex",alignItems:"flex-end",gap:8,
                  flexDirection: isRtl ? "row" : "row",
                }}>
                  <AiAvatar size={28} borderRadius={14} style={{ boxShadow:`0 2px 8px ${T.accent}33` }}/>

                  {/* Bubble */}
                  <div style={{
                    maxWidth:"78%",
                    padding:"12px 16px 10px",
                    borderRadius: isRtl
                      ? "18px 18px 18px 4px"
                      : "18px 18px 18px 4px",
                    background: isSuccess
                      ? (dark ? "#14281F" : "#ECFDF5")
                      : T.bgCard,
                    boxShadow:`0 2px 12px ${T.shadow}`,
                    border: isSuccess
                      ? `1.5px solid ${dark?"#1a4a30":"#D1FAE5"}`
                      : `1.5px solid ${T.border}`,
                    transition:"background 0.3s,border 0.3s,box-shadow 0.3s",
                  }}>
                    <p style={{
                      fontSize:14,
                      color: isSuccess ? "#10B981" : T.textPrimary,
                      margin:0,lineHeight:1.65,
                      whiteSpace:"pre-wrap",
                      fontFamily:"Cairo,sans-serif",
                      wordBreak:"break-word",
                      fontWeight: isSuccess ? 700 : 400,
                      transition:"color 0.3s",
                    }}>{m.content}</p>
                    <p style={{
                      fontSize:10,color:T.textMuted,
                      margin:"5px 0 0",lineHeight:1,
                      textAlign: isRtl ? "left" : "right",
                      transition:"color 0.3s",
                    }}>{timeStr}</p>
                  </div>
                </div>
              )}

              {/* User bubble */}
              {isUser && (
                <div style={{
                  maxWidth:"78%",
                  padding:"12px 16px 10px",
                  borderRadius: isRtl
                    ? "18px 18px 4px 18px"
                    : "18px 18px 18px 4px",
                  background:`linear-gradient(135deg,${T.accent},#8B5CF6)`,
                  boxShadow:`0 4px 18px ${T.accent}44`,
                  border:"none",
                }}>
                  <p style={{
                    fontSize:14,color:"#fff",
                    margin:0,lineHeight:1.65,
                    whiteSpace:"pre-wrap",
                    fontFamily:"Cairo,sans-serif",
                    wordBreak:"break-word",
                    fontWeight:500,
                  }}>{m.content}</p>
                  <p style={{
                    fontSize:10,
                    color:"rgba(255,255,255,0.6)",
                    margin:"5px 0 0",lineHeight:1,
                    textAlign: isRtl ? "left" : "right",
                    display:"flex",alignItems:"center",
                    justifyContent:"flex-end",gap:3,
                  }}>
                    {timeStr}
                    <span style={{ opacity:0.9 }}>✓✓</span>
                  </p>
                </div>
              )}
            </div>
          );
        })}

        {/* Typing indicator */}
        {loading && (
          <div style={{ display:"flex",alignItems:"flex-end",gap:8 }}>
            <AiAvatar size={28} borderRadius={14}/>
            <div style={{
              padding:"14px 18px",
              background:T.bgCard,
              borderRadius:"18px 18px 18px 4px",
              boxShadow:`0 2px 12px ${T.shadow}`,
              border:`1.5px solid ${T.border}`,
              display:"flex",gap:5,alignItems:"center",
              transition:"background 0.3s",
            }}>
              {[0,1,2].map(j=>(
                <div key={j} style={{
                  width:7,height:7,borderRadius:"50%",
                  background:T.accent,
                  animation:"pulse 1.2s ease-in-out infinite",
                  animationDelay:`${j*0.18}s`,
                  opacity:0.8,
                }}/>
              ))}
            </div>
          </div>
        )}
        <div ref={endRef}/>
      </div>

      {/* ── Input bar — Telegram-style glassmorphism, fixed like header ── */}
      <div style={{
        position:"fixed",
        bottom:0,left:"50%",
        transform:"translateX(-50%)",
        width:"100%",maxWidth:430,
        padding:"10px 12px 22px",
        background: dark
          ? "rgba(16,16,22,0.55)"
          : "rgba(255,255,255,0.55)",
        backdropFilter:"blur(28px) saturate(220%) brightness(1.04)",
        WebkitBackdropFilter:"blur(28px) saturate(220%) brightness(1.04)",
        borderTop:`1px solid ${dark?"rgba(255,255,255,0.09)":"rgba(255,255,255,0.7)"}`,
        boxShadow: dark
          ? "0 -1px 0 rgba(255,255,255,0.06), 0 -24px 48px rgba(0,0,0,0.6)"
          : "0 -1px 0 rgba(255,255,255,0.9), 0 -24px 48px rgba(0,0,0,0.10)",
        display:"flex",alignItems:"flex-end",gap:8,
        zIndex:10,
        boxSizing:"border-box",
        willChange:"transform",
      }}>
        {/* Mic button — standalone outside pill, matches send button style */}
        <button
          onClick={toggleMic}
          disabled={micCountdown > 0}
          title={micCountdown > 0 ? "" : isListening ? s.micListening : s.micTap}
          className="btn-press"
          style={{
            width:46,height:46,
            borderRadius:"50%",
            flexShrink:0,border:"none",
            cursor: micCountdown > 0 ? "default" : "pointer",
            display:"flex",alignItems:"center",justifyContent:"center",
            background: micCountdown > 0
              ? `radial-gradient(circle at 40% 35%, rgba(99,102,241,0.25) 0%, rgba(99,102,241,0.10) 100%)`
              : isListening
                ? `radial-gradient(circle at 40% 35%, rgba(239,68,68,0.18) 0%, rgba(239,68,68,0.07) 100%)`
                : (dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"),
            boxShadow: micCountdown > 0
              ? `0 0 0 1.5px rgba(99,102,241,0.5), 0 0 20px rgba(99,102,241,0.25)`
              : isListening
                ? `0 0 0 1.5px rgba(239,68,68,0.4), 0 0 20px rgba(239,68,68,0.22), inset 0 1px 0 rgba(255,255,255,0.08)`
                : (dark
                    ? "inset 0 1px 0 rgba(255,255,255,0.06)"
                    : "inset 0 1px 0 rgba(255,255,255,0.7), 0 1px 4px rgba(0,0,0,0.06)"),
            backdropFilter:"blur(8px)",
            WebkitBackdropFilter:"blur(8px)",
            outline:"none",
            WebkitTapHighlightColor:"transparent",
            transition:"background 0.28s, box-shadow 0.28s",
          }}
        >
          {micCountdown > 0 ? (
            <span style={{
              fontSize:16, fontWeight:900, color:"#818CF8", lineHeight:1,
              userSelect:"none",
            }}>{micCountdown}</span>
          ) : (
            <span style={{
              fontSize: 20,
              lineHeight: 1,
              filter: isListening ? "drop-shadow(0 0 6px rgba(239,68,68,0.9))" : "none",
              transition: "filter 0.3s",
              userSelect: "none",
            }}>🎙️</span>
          )}
          {/* Ripple ring when counting down */}
          {micCountdown > 0 && (
            <div style={{
              position:"absolute",
              width:46,height:46,borderRadius:"50%",
              border:"1.5px solid rgba(99,102,241,0.4)",
              animation:"ping 1s cubic-bezier(0,0,0.2,1) infinite",
              pointerEvents:"none",
            }}/>
          )}
          {/* Ripple ring when listening */}
          {isListening && (
            <div style={{
              position:"absolute",
              width:46,height:46,borderRadius:"50%",
              border:"1.5px solid rgba(239,68,68,0.35)",
              animation:"ping 1.4s cubic-bezier(0,0,0.2,1) infinite",
              pointerEvents:"none",
            }}/>
          )}
        </button>

        {/* Input pill — clean, no mic inside */}
        <div style={{
          flex:1,
          display:"flex",alignItems:"center",
          background: dark
            ? "rgba(255,255,255,0.07)"
            : "rgba(0,0,0,0.05)",
          borderRadius:24,
          border:`1.5px solid ${
            inputFocused
              ? (dark ? "rgba(99,102,241,0.55)" : "rgba(99,102,241,0.4)")
              : isListening
                ? "rgba(239,68,68,0.38)"
                : (dark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.09)")
          }`,
          boxShadow: inputFocused
            ? `0 0 0 3px ${dark?"rgba(99,102,241,0.15)":"rgba(99,102,241,0.10)"}, inset 0 1px 0 rgba(255,255,255,0.08)`
            : isListening
              ? `0 0 0 2px rgba(239,68,68,0.10)`
              : `inset 0 1px 0 ${dark?"rgba(255,255,255,0.05)":"rgba(255,255,255,0.8)"}`,
          minHeight:46,
          backdropFilter:"blur(8px)",
          WebkitBackdropFilter:"blur(8px)",
          transition:"border 0.2s,box-shadow 0.2s",
          overflow:"hidden",
          position:"relative",
        }}>
          {/* Listening pulse bar at bottom of pill */}
          {isListening && (
            <div style={{
              position:"absolute",bottom:0,left:0,right:0,height:2,
              background:"linear-gradient(90deg,transparent,#EF4444,transparent)",
              animation:"shimmer 1.4s ease-in-out infinite",
              backgroundSize:"200% 100%",
            }}/>
          )}
          <input
            ref={inputRef}
            value={input}
            onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&send()}
            onFocus={()=>setInputFocused(true)}
            onBlur={()=>setInputFocused(false)}
            placeholder={isListening ? s.micListening : s.chatPlaceholder}
            style={{
              flex:1,background:"transparent",border:"none",
              padding:"12px 18px",
              fontSize:14,fontFamily:"Cairo,sans-serif",
              color: isListening ? "#EF4444" : T.textPrimary,
              outline:"none",
              minWidth:0,
              direction: isRtl ? "rtl" : "ltr",
              transition:"color 0.2s",
            }}
          />
        </div>

        {/* Countdown toast — shown before mic auto-starts via PRO */}
        {micCountdown > 0 && (
          <div style={{
            position:"absolute",
            bottom:82,
            left:"50%",
            transform:"translateX(-50%)",
            background:"linear-gradient(135deg,#6366F1,#8B5CF6)",
            color:"#fff",
            padding:"10px 22px",
            borderRadius:24,
            fontSize:13,
            fontFamily:"Cairo,sans-serif",
            whiteSpace:"nowrap",
            boxShadow:"0 6px 24px rgba(99,102,241,0.5)",
            zIndex:20,
            display:"flex",alignItems:"center",gap:10,
            animation:"scaleIn 0.22s cubic-bezier(0.34,1.2,0.64,1) both",
          }}>
            <span style={{ fontSize:16 }}>🎙️</span>
            <span style={{ fontWeight:700 }}>
              {isRtl
                ? `المايك يبدأ بعد ${micCountdown}...`
                : `Mic starts in ${micCountdown}...`}
            </span>
            <span style={{
              display:"inline-flex",alignItems:"center",justifyContent:"center",
              width:28,height:28,borderRadius:"50%",
              background:"rgba(255,255,255,0.25)",
              fontSize:15,fontWeight:900,
            }}>{micCountdown}</span>
          </div>
        )}

        {/* Mic error toast */}
        {micError && (
          <div style={{
            position:"absolute",
            bottom:82,
            left:"50%",
            transform:"translateX(-50%)",
            background:"#EF4444",
            color:"#fff",
            padding:"8px 18px",
            borderRadius:20,
            fontSize:12,
            fontFamily:"Cairo,sans-serif",
            whiteSpace:"nowrap",
            boxShadow:"0 4px 16px rgba(239,68,68,0.4)",
            zIndex:20,
          }}>{micError}</div>
        )}

        {/* Groq key indicator button */}
        <button
          onClick={()=>{ setTempKey(groqApiKey); setShowKeyModal(true); }}
          title={isRtl ? (groqApiKey ? "مفتاح Groq مُعيَّن ✓" : "أدخل مفتاح Groq") : (groqApiKey ? "Groq key set ✓" : "Set Groq API key")}
          style={{
            width:46,height:46,borderRadius:"50%",flexShrink:0,border:"none",
            cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",
            background: groqApiKey
              ? (dark ? "rgba(16,185,129,0.15)" : "rgba(16,185,129,0.10)")
              : (dark ? "rgba(239,68,68,0.18)" : "rgba(239,68,68,0.10)"),
            boxShadow: groqApiKey
              ? `0 0 0 1.5px rgba(16,185,129,0.45)`
              : `0 0 0 1.5px rgba(239,68,68,0.45)`,
            fontSize:18,
            backdropFilter:"blur(8px)",
            WebkitBackdropFilter:"blur(8px)",
          }}
        >{groqApiKey ? "🔑" : "⚠️"}</button>

        {/* Send button — circular gradient, Telegram style */}
        <button
          onClick={send}
          disabled={loading||!input.trim()}
          className="btn-press"
          style={{
            width:46,height:46,
            borderRadius:"50%",
            flexShrink:0,border:"none",
            cursor: loading||!input.trim() ? "default" : "pointer",
            display:"flex",alignItems:"center",justifyContent:"center",
            fontSize:17,
            background: loading||!input.trim()
              ? (dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)")
              : `linear-gradient(135deg,${T.accent},#8B5CF6)`,
            boxShadow: loading||!input.trim()
              ? "none"
              : `0 4px 18px ${T.accent}60, inset 0 1px 0 rgba(255,255,255,0.25)`,
            color: loading||!input.trim()
              ? (dark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.2)")
              : "#fff",
            transition:"background 0.25s,box-shadow 0.25s,color 0.25s",
          }}
        >
          {loading
            ? <div style={{ width:16,height:16,borderRadius:"50%",border:`2px solid ${dark?"rgba(255,255,255,0.3)":"rgba(0,0,0,0.2)"}`,borderTopColor:T.accent,animation:"spin 0.7s linear infinite" }}/>
            : <span style={{ transform: isRtl ? "scaleX(-1)" : "none", display:"block", lineHeight:1, marginTop:1 }}>➤</span>
          }
        </button>
      </div>

      {/* ── Groq API Key Modal ── */}
      {showKeyModal && (
        <div
          onClick={()=>setShowKeyModal(false)}
          style={{ position:"fixed",top:0,bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,zIndex:500,display:"flex",alignItems:"flex-end",justifyContent:"center",fontFamily:"Cairo,sans-serif" }}
        >
          <div style={{ position:"absolute",inset:0,background:"rgba(0,0,0,0.55)",backdropFilter:"blur(6px)" }}/>
          <div
            onClick={e=>e.stopPropagation()}
            style={{ position:"relative",background:T.bgCard,borderRadius:"28px 28px 0 0",width:"100%",maxWidth:430,padding:"20px 24px 40px",boxShadow:"0 -12px 48px rgba(0,0,0,0.3)",direction:isRtl?"rtl":"ltr",transition:"background 0.3s" }}
          >
            <div style={{ width:40,height:4,borderRadius:99,background:T.border,margin:"0 auto 20px",transition:"background 0.3s" }}/>
            <div style={{ width:56,height:56,borderRadius:18,background:"linear-gradient(135deg,#10B981,#059669)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,margin:"0 auto 14px",boxShadow:"0 8px 24px rgba(16,185,129,0.3)" }}>🔑</div>
            <p style={{ fontSize:17,fontWeight:900,color:T.textPrimary,textAlign:"center",margin:"0 0 6px",transition:"color 0.3s" }}>
              {isRtl ? "مفتاح Groq API" : "Groq API Key"}
            </p>
            <p style={{ fontSize:12,color:T.textSecondary,textAlign:"center",margin:"0 0 20px",lineHeight:1.6,transition:"color 0.3s" }}>
              {isRtl
                ? "احصل على مفتاح مجاني من console.groq.com ثم أدخله هنا."
                : "Get a free key from console.groq.com then paste it here."}
            </p>
            <input
              value={tempKey}
              onChange={e=>setTempKey(e.target.value)}
              placeholder="gsk_..."
              autoFocus
              style={{
                width:"100%",boxSizing:"border-box",
                background:T.bgInput,border:`1.5px solid ${T.border}`,
                borderRadius:14,padding:"13px 16px",
                fontSize:13,fontFamily:"Cairo,sans-serif",color:T.textPrimary,
                outline:"none",marginBottom:14,direction:"ltr",
                transition:"color 0.3s,background 0.3s,border 0.3s",
              }}
            />
            <button
              onClick={saveGroqKey}
              style={{
                width:"100%",padding:"14px 0",
                background:tempKey.trim().startsWith("gsk_")
                  ? "linear-gradient(135deg,#10B981,#059669)"
                  : T.bgMuted,
                border:"none",borderRadius:16,color:tempKey.trim().startsWith("gsk_")?"#fff":T.textSecondary,
                fontSize:15,fontWeight:700,cursor:"pointer",
                fontFamily:"Cairo,sans-serif",
                boxShadow:tempKey.trim().startsWith("gsk_")?"0 4px 20px rgba(16,185,129,0.35)":"none",
                marginBottom:10,
                transition:"all 0.2s",
              }}
            >{isRtl ? "حفظ المفتاح" : "Save Key"}</button>
            {groqApiKey && (
              <button
                onClick={()=>{ setGroqApiKey(""); try{localStorage.removeItem("muwazin_groq_key");}catch{} setShowKeyModal(false); }}
                style={{ width:"100%",padding:"12px 0",background:"transparent",border:`1.5px solid ${T.border}`,borderRadius:16,color:T.danger||"#EF4444",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"Cairo,sans-serif" }}
              >{isRtl ? "حذف المفتاح" : "Remove Key"}</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────
   DAY DETAIL MODAL
───────────────────────────────────────── */
function DayModal({ day, expenses, onClose, onDelete, currencySymbol }){
  const { T } = useTheme();
  const { s } = useLang();
  const dayExp=expenses.filter(e=>sameDay(e.date,day));
  const total=dayExp.reduce((s2,e)=>s2+e.amount,0);
  const label=new Date(day).toLocaleDateString(s.dateLocale,{weekday:"long",day:"numeric",month:"long"});
  const cur = currencySymbol || s.currency;
  return (
    <div style={{ position:"fixed",top:0,bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,zIndex:400,display:"flex",alignItems:"flex-end",justifyContent:"center" }} onClick={onClose}>
      <div style={{ position:"absolute",inset:0,background:"rgba(0,0,0,0.5)",backdropFilter:"blur(4px)" }}/>
      <div onClick={e=>e.stopPropagation()} style={{ position:"relative",background:T.bgCard,borderRadius:"24px 24px 0 0",width:"100%",maxWidth:430,maxHeight:"80vh",display:"flex",flexDirection:"column",fontFamily:"Cairo,sans-serif",direction:"rtl",boxShadow:"0 -8px 40px rgba(0,0,0,0.3)",animation:"slideUp 0.36s cubic-bezier(0.25,0.46,0.45,0.94) both",willChange:"transform,opacity",transition:"background 0.3s" }}>
        <div style={{ width:40,height:4,borderRadius:99,background:T.border,margin:"12px auto 0",transition:"background 0.3s" }}/>
        <div style={{ padding:"16px 20px 12px",borderBottom:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"space-between",transition:"border 0.3s" }}>
          <div>
            <p style={{ fontSize:16,fontWeight:700,color:T.textPrimary,margin:0,transition:"color 0.3s" }}>{label}</p>
            <p style={{ fontSize:13,color:T.textSecondary,margin:0,transition:"color 0.3s" }}>{dayExp.length} {s.transaction} · {s.totalLabel} {total.toLocaleString()} {cur}</p>
          </div>
          <button onClick={onClose} style={{ width:34,height:34,borderRadius:9,background:T.bgMuted,border:`1px solid ${T.border}`,color:T.textPrimary,cursor:"pointer",fontSize:15,display:"flex",alignItems:"center",justifyContent:"center",transition:"background 0.3s" }}>✕</button>
        </div>
        <div style={{ overflowY:"auto",padding:"12px 16px",display:"flex",flexDirection:"column",gap:8 }}>
          {dayExp.length===0 ? (
            <div style={{ padding:"40px 0",textAlign:"center" }}>
              <span style={{ fontSize:40,display:"block",marginBottom:10 }}>🌙</span>
              <p style={{ fontSize:14,color:T.textSecondary,margin:0 }}>{s.noExpensesDay}</p>
            </div>
          ):(
            dayExp.map(exp=><ExpenseRow key={exp.id} exp={exp} onDelete={onDelete}/>)
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   FIREBASE CONFIG
───────────────────────────────────────── */
const FIREBASE_CFG = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId:     import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const firebaseApp = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CFG);
const db = getFirestore(firebaseApp);

async function fbGet(path) {
  try {
    const snap = await getDoc(doc(db, path));
    return snap.exists() ? snap.data() : null;
  } catch { return null; }
}

async function fbSet(path, data) {
  await setDoc(doc(db, path), data);
}

function fbSubscribe(path, onChange) {
  return onSnapshot(doc(db, path), (snap) => {
    if (snap.exists()) onChange(snap.data());
  }, () => {});
}

// ── Deleted IDs tracker — prevents re-adding remotely deleted expenses ──
// Stores a set of expense IDs the user deleted locally, keyed per account.
// Cleared after a successful sync so the list doesn't grow forever.
function getDeletedIds(email) {
  if (!email) return new Set();
  try {
    const raw = localStorage.getItem(`muwazin_deleted_${emailKey(email)}`);
    return new Set(JSON.parse(raw || "[]"));
  } catch { return new Set(); }
}
function recordDeletedId(email, id) {
  if (!email) return;
  try {
    const key = `muwazin_deleted_${emailKey(email)}`;
    const ids = getDeletedIds(email);
    ids.add(id);
    localStorage.setItem(key, JSON.stringify([...ids]));
  } catch {}
}
function clearDeletedIds(email) {
  if (!email) return;
  try { localStorage.removeItem(`muwazin_deleted_${emailKey(email)}`); } catch {}
}

const emailKey = e => e.replace(/[.#$[\]]/g,"_");

/* ─────────────────────────────────────────
   EDIT SALARY MODAL
───────────────────────────────────────── */
function EditSalaryModal({ salary, currency, onSave, onClose, T, s, lang, dark }){
  const [val, setVal] = useState(String(salary||""));
  const [selectedCur, setSelectedCur] = useState(currency||"SAR");
  const [showPicker, setShowPicker] = useState(false);
  const curObj = CURRENCIES.find(c=>c.code===selectedCur)||CURRENCIES[0];

  function handleSave(){
    const v = parseFloat(val);
    if(v > 0) onSave(v, selectedCur);
  }

  return (
    <div style={{ position:"fixed",top:0,bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,zIndex:500,display:"flex",alignItems:"flex-end",justifyContent:"center",fontFamily:"Cairo,sans-serif" }} onClick={onClose}>
      <div style={{ position:"absolute",inset:0,background:"rgba(0,0,0,0.55)",backdropFilter:"blur(6px)" }}/>
      <div onClick={e=>e.stopPropagation()} style={{ position:"relative",background:T.bgCard,borderRadius:"28px 28px 0 0",width:"100%",maxWidth:430,padding:"12px 24px 40px",boxShadow:"0 -12px 48px rgba(0,0,0,0.3)",transition:"background 0.3s",direction:lang==="en"?"ltr":"rtl",animation:"slideUp 0.36s cubic-bezier(0.25,0.46,0.45,0.94) both",willChange:"transform,opacity" }}>
        <div style={{ width:40,height:4,borderRadius:99,background:T.border,margin:"0 auto 20px",transition:"background 0.3s" }}/>

        <p style={{ fontSize:18,fontWeight:900,color:T.textPrimary,margin:"0 0 20px",textAlign:lang==="en"?"left":"right",transition:"color 0.3s" }}>{s.editSalaryTitle}</p>

        {/* Currency picker */}
        <div style={{ marginBottom:14 }}>
          <label style={{ fontSize:13,color:T.textSecondary,fontWeight:600,display:"block",marginBottom:8,textAlign:lang==="en"?"left":"right" }}>{s.currencyLabel}</label>
          <div style={{ position:"relative" }}>
            <button onClick={()=>setShowPicker(p=>!p)} style={{ width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",background:T.bgInput,border:`1.5px solid ${showPicker?T.accent:T.border}`,borderRadius:14,padding:"12px 16px",cursor:"pointer",fontFamily:"Cairo,sans-serif",transition:"border 0.2s,background 0.3s",flexDirection:lang==="en"?"row":"row-reverse" }}>
              <div style={{ display:"flex",alignItems:"center",gap:10,flexDirection:lang==="en"?"row":"row-reverse" }}>
                <span style={{ fontSize:16,fontWeight:700,color:T.accent }}>{lang==="en"?curObj.code:curObj.symbol}</span>
                <span style={{ fontSize:14,fontWeight:600,color:T.textPrimary }}>{lang==="en"?curObj.en:curObj.ar}</span>
                <span style={{ fontSize:11,color:T.textSecondary }}>({curObj.code})</span>
              </div>
              <span style={{ fontSize:12,color:T.textSecondary,display:"inline-block",transform:showPicker?"rotate(180deg)":"rotate(0deg)",transition:"transform 0.2s" }}>▼</span>
            </button>
            {showPicker && (
              <div style={{ position:"absolute",top:"calc(100% + 6px)",left:0,right:0,background:T.bgCard,border:`1.5px solid ${T.border}`,borderRadius:16,zIndex:50,boxShadow:`0 8px 32px ${T.shadow}`,maxHeight:220,overflowY:"auto" }}>
                {CURRENCIES.map((c,i)=>(
                  <button key={c.code} onClick={()=>{ setSelectedCur(c.code); setShowPicker(false); }} style={{ width:"100%",display:"flex",alignItems:"center",padding:"11px 16px",background:selectedCur===c.code?T.accentBg:"transparent",border:"none",cursor:"pointer",fontFamily:"Cairo,sans-serif",borderBottom:i<CURRENCIES.length-1?`1px solid ${T.border}`:"none",transition:"background 0.15s",flexDirection:lang==="en"?"row":"row-reverse",gap:10 }}>
                    <span style={{ fontSize:15,fontWeight:700,color:T.accent,minWidth:28,textAlign:"center" }}>{lang==="en"?c.code:c.symbol}</span>
                    <span style={{ fontSize:13,fontWeight:600,color:T.textPrimary,flex:1,textAlign:lang==="en"?"left":"right" }}>{lang==="en"?c.en:c.ar}</span>
                    <span style={{ fontSize:11,color:T.textSecondary }}>{c.code}</span>
                    {selectedCur===c.code && <span style={{ fontSize:14,color:T.accent }}>✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Salary input */}
        <div style={{ marginBottom:20 }}>
          <label style={{ fontSize:13,color:T.textSecondary,fontWeight:600,display:"block",marginBottom:8,textAlign:lang==="en"?"left":"right" }}>{s.monthlySalary}</label>
          <div style={{ position:"relative" }}>
            <input type="number" value={val} onChange={e=>setVal(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleSave()} placeholder="0" style={{ width:"100%",boxSizing:"border-box",background:T.bgInput,border:`1.5px solid ${T.border}`,borderRadius:14,padding:lang==="en"?"14px 70px 14px 16px":"14px 16px 14px 70px",fontSize:22,fontFamily:"Cairo,sans-serif",color:T.textPrimary,fontWeight:700,outline:"none",textAlign:lang==="en"?"left":"right" }} autoFocus/>
            <div style={{ position:"absolute",top:"50%",transform:"translateY(-50%)",[lang==="en"?"right":"left"]:10,background:"linear-gradient(135deg,#667eea,#764ba2)",borderRadius:8,padding:"4px 10px",pointerEvents:"none" }}>
              <span style={{ color:"#fff",fontSize:13,fontWeight:800,letterSpacing:0.3 }}>{lang==="en"?curObj.code:curObj.symbol}</span>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div style={{ display:"flex",gap:10,flexDirection:lang==="en"?"row":"row-reverse" }}>
          <button onClick={handleSave} disabled={!val||parseFloat(val)<=0} style={{ flex:1,padding:"14px 0",background:!val||parseFloat(val)<=0?T.bgMuted:"linear-gradient(135deg,#667eea,#764ba2)",border:"none",borderRadius:14,color:!val||parseFloat(val)<=0?T.textSecondary:"#fff",fontSize:15,fontWeight:700,cursor:!val||parseFloat(val)<=0?"not-allowed":"pointer",fontFamily:"Cairo,sans-serif",transition:"all 0.2s" }}>{s.save}</button>
          <button onClick={onClose} style={{ flex:1,padding:"14px 0",background:T.bgMuted,border:`1.5px solid ${T.border}`,borderRadius:14,color:T.textPrimary,fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"Cairo,sans-serif",transition:"background 0.3s,border 0.3s,color 0.3s" }}>{s.cancel}</button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   EDIT NAME MODAL
───────────────────────────────────────── */
function ProfilePhotoModal({ currentPhoto, onSave, onClose, T, s, lang }) {
  const [preview, setPreview] = useState(currentPhoto || null);
  const [loading, setLoading] = useState(false);
  const inputId = 'profile-photo-upload-input';

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert(lang === 'ar' ? 'الصورة كبيرة جداً (الحد 5MB)' : 'Image too large (max 5MB)');
      return;
    }
    setLoading(true);
    const reader = new FileReader();
    reader.onload = ev => { setPreview(ev.target.result); setLoading(false); };
    reader.onerror = () => setLoading(false);
    reader.readAsDataURL(file);
  }

  return (
    <div style={{ position:'fixed',top:0,bottom:0,left:'50%',transform:'translateX(-50%)',width:'100%',maxWidth:430,zIndex:500,display:'flex',alignItems:'flex-end',justifyContent:'center',fontFamily:'Cairo,sans-serif' }} onClick={onClose}>
      <div style={{ position:'absolute',inset:0,background:'rgba(0,0,0,0.55)',backdropFilter:'blur(6px)' }}/>
      <div onClick={e=>e.stopPropagation()} style={{ position:'relative',background:T.bgCard,borderRadius:'28px 28px 0 0',width:'100%',maxWidth:430,padding:'12px 24px 40px',boxShadow:'0 -12px 48px rgba(0,0,0,0.3)',transition:'background 0.3s',direction:lang==='en'?'ltr':'rtl',animation:'slideUp 0.36s cubic-bezier(0.25,0.46,0.45,0.94) both',willChange:'transform,opacity' }}>
        <div style={{ width:40,height:4,borderRadius:99,background:T.border,margin:'0 auto 20px',transition:'background 0.3s' }}/>
        <p style={{ fontSize:18,fontWeight:900,color:T.textPrimary,margin:'0 0 24px',textAlign:lang==='en'?'left':'right',transition:'color 0.3s' }}>{s.editPhotoTitle}</p>

        {/* Hidden native file input - using label association avoids programmatic .click() which is blocked on mobile */}
        <input
          id={inputId}
          type="file"
          accept="image/*"
          style={{ display:'none' }}
          onChange={handleFile}
          onClick={e => e.stopPropagation()}
        />

        {/* Photo preview - label wraps it so tapping opens file picker natively */}
        <div style={{ display:'flex',justifyContent:'center',marginBottom:24 }}>
          <label htmlFor={inputId} onClick={e=>e.stopPropagation()} style={{ position:'relative',width:110,height:110,borderRadius:'50%',cursor:'pointer',flexShrink:0,display:'block' }}>
            {preview
              ? <img src={preview} alt="" style={{ width:110,height:110,borderRadius:'50%',objectFit:'cover',border:'3px solid rgba(102,126,234,0.5)',boxShadow:'0 4px 20px rgba(102,126,234,0.3)' }}/>
              : <div style={{ width:110,height:110,borderRadius:'50%',background:'linear-gradient(135deg,#667eea,#764ba2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:44,color:'#fff',fontWeight:900,border:'3px solid rgba(102,126,234,0.5)',boxShadow:'0 4px 20px rgba(102,126,234,0.3)' }}>
                  ✏️
                </div>
            }
            <div style={{ position:'absolute',bottom:4,right:4,width:32,height:32,borderRadius:'50%',background:'linear-gradient(135deg,#667eea,#764ba2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:15,boxShadow:'0 2px 8px rgba(0,0,0,0.3)',border:'2px solid #fff',pointerEvents:'none' }}>
              ✏️
            </div>
          </label>
        </div>

        <p style={{ fontSize:12,color:T.textSecondary,textAlign:'center',margin:'0 0 20px' }}>{s.editPhotoHint}</p>

        <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
          {/* Button also uses label so it triggers file picker natively */}
          <label htmlFor={inputId} onClick={e=>e.stopPropagation()} style={{ width:'100%',padding:'14px 0',background:'linear-gradient(135deg,#667eea,#764ba2)',border:'none',borderRadius:14,color:'#fff',fontSize:15,fontWeight:700,cursor:'pointer',fontFamily:'Cairo,sans-serif',display:'flex',alignItems:'center',justifyContent:'center',gap:8,boxSizing:'border-box' }}>
            <span>✏️</span> {s.editPhotoBtn}
          </label>
          {preview && (
            <button onClick={()=>setPreview(null)} style={{ width:'100%',padding:'14px 0',background:T.bgMuted,border:`1.5px solid ${T.border}`,borderRadius:14,color:'#EF4444',fontSize:15,fontWeight:700,cursor:'pointer',fontFamily:'Cairo,sans-serif',transition:'background 0.3s,border 0.3s' }}>
              {s.editPhotoRemove}
            </button>
          )}
          <div style={{ display:'flex',gap:10,flexDirection:lang==='en'?'row':'row-reverse' }}>
            <button onClick={()=>onSave(preview)} style={{ flex:1,padding:'14px 0',background:loading?T.bgMuted:'linear-gradient(135deg,#10B981,#059669)',border:'none',borderRadius:14,color:loading?T.textSecondary:'#fff',fontSize:15,fontWeight:700,cursor:loading?'not-allowed':'pointer',fontFamily:'Cairo,sans-serif',transition:'all 0.2s' }} disabled={loading}>{s.save}</button>
            <button onClick={onClose} style={{ flex:1,padding:'14px 0',background:T.bgMuted,border:`1.5px solid ${T.border}`,borderRadius:14,color:T.textPrimary,fontSize:15,fontWeight:700,cursor:'pointer',fontFamily:'Cairo,sans-serif',transition:'background 0.3s,border 0.3s,color 0.3s' }}>{s.cancel}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditNameModal({ currentName, onSave, onClose, T, s, lang }){
  const [val, setVal] = useState(currentName||'');
  function handleSave(){ if(val.trim()) onSave(val.trim()); }
  return (
    <div style={{ position:'fixed',top:0,bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,zIndex:500,display:'flex',alignItems:'flex-end',justifyContent:'center',fontFamily:'Cairo,sans-serif' }} onClick={onClose}>
      <div style={{ position:'absolute',inset:0,background:'rgba(0,0,0,0.55)',backdropFilter:'blur(6px)' }}/>
      <div onClick={e=>e.stopPropagation()} style={{ position:'relative',background:T.bgCard,borderRadius:'28px 28px 0 0',width:'100%',maxWidth:430,padding:'12px 24px 40px',boxShadow:'0 -12px 48px rgba(0,0,0,0.3)',transition:'background 0.3s',direction:lang==='en'?'ltr':'rtl',animation:'slideUp 0.36s cubic-bezier(0.25,0.46,0.45,0.94) both',willChange:'transform,opacity' }}>
        <div style={{ width:40,height:4,borderRadius:99,background:T.border,margin:'0 auto 20px',transition:'background 0.3s' }}/>
        <p style={{ fontSize:18,fontWeight:900,color:T.textPrimary,margin:'0 0 20px',textAlign:lang==='en'?'left':'right',transition:'color 0.3s' }}>{s.editNameTitle}</p>
        <div style={{ marginBottom:20 }}>
          <label style={{ fontSize:13,color:T.textSecondary,fontWeight:600,display:'block',marginBottom:8,textAlign:lang==='en'?'left':'right' }}>{s.nameLbl}</label>
          <input value={val} onChange={e=>setVal(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleSave()} placeholder={s.namePlaceholder} style={{ width:'100%',boxSizing:'border-box',background:T.bgInput,border:`1.5px solid ${T.border}`,borderRadius:14,padding:'14px 16px',fontSize:16,fontFamily:'Cairo,sans-serif',color:T.textPrimary,fontWeight:600,outline:'none',textAlign:lang==='en'?'left':'right',transition:'color 0.3s,background 0.3s,border 0.3s' }} autoFocus/>
        </div>
        <div style={{ display:'flex',gap:10,flexDirection:lang==='en'?'row':'row-reverse' }}>
          <button onClick={handleSave} disabled={!val.trim()} style={{ flex:1,padding:'14px 0',background:!val.trim()?T.bgMuted:'linear-gradient(135deg,#667eea,#764ba2)',border:'none',borderRadius:14,color:!val.trim()?T.textSecondary:'#fff',fontSize:15,fontWeight:700,cursor:!val.trim()?'not-allowed':'pointer',fontFamily:'Cairo,sans-serif',transition:'all 0.2s' }}>{s.save}</button>
          <button onClick={onClose} style={{ flex:1,padding:'14px 0',background:T.bgMuted,border:`1.5px solid ${T.border}`,borderRadius:14,color:T.textPrimary,fontSize:15,fontWeight:700,cursor:'pointer',fontFamily:'Cairo,sans-serif',transition:'background 0.3s,border 0.3s,color 0.3s' }}>{s.cancel}</button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   MAIN APP
───────────────────────────────────────── */
export default function BudgetTracker(){

  /* ═══════════════════════════════════════════
     ALL HOOKS — in fixed, unconditional order
     No hook may appear after a conditional return
  ═══════════════════════════════════════════ */

  // Firebase availability — constant, safe to read before hooks
  const firebaseReady = !!FIREBASE_CFG.apiKey && FIREBASE_CFG.apiKey !== "YOUR_API_KEY";

  // 1. useState — all of them, always
  const [user,           setUser]           = useState(null);
  const [salary,         setSalary]         = useState(null);
  const [currency,       setCurrency]       = useState("SAR");
  const [expenses,       setExpenses]       = useState([]);
  const [activeTab,      setActiveTab]      = useState("home");
  const [showChat,       setShowChat]       = useState(false);
  const [showManualAdd,  setShowManualAdd]  = useState(false);
  const [showAddMenu,    setShowAddMenu]    = useState(false);
  const [chatMessages,   setChatMessages]   = useState(null);
  const [selectedDay,    setSelectedDay]    = useState(null);
  const [syncing,        setSyncing]        = useState(false);
  const [syncErr,        setSyncErr]        = useState(false);
  const [showSwitchConfirm, setShowSwitchConfirm] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showEditSalary, setShowEditSalary] = useState(false);
  const [showEditName,   setShowEditName]   = useState(false);
  const [showEditPhoto,  setShowEditPhoto]  = useState(false);
  const [prevTab,        setPrevTab]        = useState("home");
  const [tabAnimating,   setTabAnimating]   = useState(false);
  const [tabDir,         setTabDir]         = useState(1);
  const [dark,  setDark] = useState(() => { try { return localStorage.getItem("muwazin_dark") === "1"; } catch { return false; } });
  const [lang,  setLang] = useState(() => { try { return localStorage.getItem("muwazin_lang") || "ar"; } catch { return "ar"; } });
  const [showForgot, setShowForgot] = useState(false);
  const [isOnline,   setIsOnline]   = useState(() => navigator.onLine);
  const remoteUpdateRef  = useRef(false);   // true while applying a remote change
  const initialSyncDoneRef = useRef(false); // true after first loadUserData merge completes

  // Simple mic functions — no PRO system
  function startChatMic(micLang, callbacks) {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      callbacks.onError?.("not-supported"); return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = micLang; rec.continuous = false; rec.interimResults = false;
    rec.onstart = () => callbacks.onStart?.();
    rec.onresult = (e) => { const t = e.results[0][0].transcript; callbacks.onTranscript?.(t); };
    rec.onend = () => callbacks.onEnd?.();
    rec.onerror = (e) => callbacks.onError?.(e.error);
    window._chatRec = rec;
    rec.start();
  }
  function stopChatMic() { try { window._chatRec?.stop(); } catch {} }

  // useEffect — all of them, all unconditional
  useEffect(() => {
    const saved = localStorage.getItem("muwazin_session");
    if (saved) { try { loadUserData(JSON.parse(saved)); } catch {} }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user) localStorage.setItem("muwazin_session", JSON.stringify(user));
  }, [user]);

  // ── Save to localStorage on every change ──
  useEffect(() => {
    if (!user) return;
    const key = `muwazin_${emailKey(user.email)}`;
    localStorage.setItem(key, JSON.stringify({ salary, currency, expenses }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salary, currency, expenses]);

  // ── Real-time sync: onSnapshot fires instantly on any device change ──
  useEffect(() => {
    if (!firebaseReady || !user) return;
    // Track the last snapshot we received to avoid re-uploading it
    let lastSnapshotJson = null;
    const unsub = fbSubscribe(`users/${emailKey(user.email)}`, (data) => {
      if (!data) return;
      lastSnapshotJson = JSON.stringify({
        expenses: Array.isArray(data.expenses) ? data.expenses.map(e => e.id).sort() : [],
        salary: data.salary,
        currency: data.currency,
      });
      remoteUpdateRef.current = true;
      if (data.salary !== undefined) setSalary(Number(data.salary));
      if (data.currency) setCurrency(data.currency);
      if (Array.isArray(data.expenses)) {
        // Block until initial loadUserData merge is done
        if (!initialSyncDoneRef.current) return;
        // During live real-time sync: Firebase is source of truth.
        // Apply directly — no merge needed here.
        // Merging is only done at initial load and when internet reconnects.
        setExpenses(data.expenses);
      }
    });
    // Upload local changes to Firebase immediately (no delay)
    const uploadLocal = (sal, cur, exps) => {
      const fingerprint = JSON.stringify({
        expenses: exps.map(e => e.id).sort(),
        salary: sal,
        currency: cur,
      });
      // Don't re-upload what we just received from Firebase
      if (fingerprint === lastSnapshotJson) return;
      const _localUsers = (() => { try { return JSON.parse(localStorage.getItem("muwazin_users") || "{}"); } catch { return {}; } })();
      const _pass = _localUsers[user.email]?.pass || "";
      fbSet(`users/${emailKey(user.email)}`, {
        name: user.name, email: user.email, pass: _pass, photo: user.photo || null,
        salary: sal || 0, currency: cur, expenses: exps,
      }).then(() => { setSyncErr(false); clearDeletedIds(user.email); }).catch(() => setSyncErr(true));
    };
    // Expose uploader on ref so expense/salary changes can call it directly
    remoteUpdateRef._upload = uploadLocal;
    return () => { unsub(); remoteUpdateRef._upload = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email, firebaseReady]);

  // ── Track online/offline instantly ──
  useEffect(() => {
    const handleOnlineStatus  = () => setIsOnline(true);
    const handleOfflineStatus = () => { setIsOnline(false); setSyncErr(false); };
    window.addEventListener("online",  handleOnlineStatus);
    window.addEventListener("offline", handleOfflineStatus);
    return () => {
      window.removeEventListener("online",  handleOnlineStatus);
      window.removeEventListener("offline", handleOfflineStatus);
    };
  }, []);

  // ── Auto-sync when internet returns ──
  useEffect(() => {
    if (!firebaseReady) return;
    const handleOnline = () => {
      if (!user || !salary) return;
      setSyncErr(false);
      setSyncing(true);
      const key = `muwazin_${emailKey(user.email)}`;
      const local = (() => { try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch { return {}; } })();
      const _localUsers = (() => { try { return JSON.parse(localStorage.getItem("muwazin_users") || "{}"); } catch { return {}; } })();
      const _pass = _localUsers[user.email]?.pass || "";
      fbGet(`users/${emailKey(user.email)}`).then(data => {
        const fbExpenses = data && Array.isArray(data.expenses) ? data.expenses : [];
        const localExpenses = Array.isArray(local.expenses) ? local.expenses : [];
        const fbIds = new Set(fbExpenses.map(e => e.id));
        const _deletedIds = getDeletedIds(user.email);
        const offlineOnly = localExpenses.filter(e => e.id && !fbIds.has(e.id) && !_deletedIds.has(e.id));
        const merged = offlineOnly.length > 0 ? [...fbExpenses, ...offlineOnly] : fbExpenses;
        // Always update state with merged result
        setExpenses(merged);
        return fbSet(`users/${emailKey(user.email)}`, {
          name: user.name, email: user.email, pass: _pass, photo: user.photo || null,
          salary: salary || 0, currency, expenses: merged,
        });
      }).then(() => { setSyncErr(false); setSyncing(false); clearDeletedIds(user.email); })
        .catch(() => { setSyncErr(true); setSyncing(false); });
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, salary, currency, expenses]);

  // ── Update status bar color when dark mode changes ──
  useEffect(() => {
    const color = dark ? "#0F0F13" : "#F8FAFC";
    // Update <meta name="theme-color"> for Android status bar (Median reads this)
    let meta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
    meta.content = color;
    // Also update body background so no flash on edges
    document.body.style.background = color;
    document.documentElement.style.background = color;
  }, [dark]);



  /* ═══════════════════════════════════════════
     DERIVED VALUES & HELPERS (no hooks below)
  ═══════════════════════════════════════════ */

  const T    = makeTheme(dark);
  const s    = STRINGS[lang];

  function toggleDark() {
    setDark(d => { const n = !d; try { localStorage.setItem("muwazin_dark", n ? "1" : "0"); } catch {} return n; });
  }
  function toggleLang() {
    setLang(l => { const n = l === "ar" ? "en" : "ar"; try { localStorage.setItem("muwazin_lang", n); } catch {} return n; });
  }

  const themeCtx = { dark, T };
  const langCtx  = { lang, s, toggleLang };
  const CATEGORIES = getCategories(s);

  // ── Saved accounts (local only) ──
  function getSavedAccounts() {
    try { return JSON.parse(localStorage.getItem("muwazin_saved_accounts") || "[]"); } catch { return []; }
  }
  function saveAccountToList(u) {
    try {
      const list = getSavedAccounts().filter(a => a.email !== u.email);
      list.unshift({ name: u.name, email: u.email, photo: u.photo || null });
      localStorage.setItem("muwazin_saved_accounts", JSON.stringify(list.slice(0, 5)));
    } catch {}
  }
  function switchToSavedAccount(acct) {
    setShowSwitchConfirm(false);
    loadUserData(acct);
    localStorage.setItem("muwazin_session", JSON.stringify(acct));
  }

  async function loadUserData(u) {
    setUser(u);
    initialSyncDoneRef.current = false; // block onSnapshot overwrites until merge done
    if (!firebaseReady) { loadLocal(u); initialSyncDoneRef.current = true; return; }
    setSyncing(true);
    try {
      // Load local data first
      const localKey = `muwazin_${emailKey(u.email)}`;
      const localRaw = (() => { try { return JSON.parse(localStorage.getItem(localKey) || "{}"); } catch { return {}; } })();
      const localExpenses = Array.isArray(localRaw.expenses) ? localRaw.expenses : [];

      const data = await fbGet(`users/${emailKey(u.email)}`);
      if (data) {
        if (data.salary)   setSalary(Number(data.salary));
        if (data.currency) setCurrency(data.currency);

        // Merge: combine Firebase expenses with any local-only expenses not yet synced
        // Exclude anything the user explicitly deleted (even if it exists locally)
        const fbExpenses = Array.isArray(data.expenses) ? data.expenses : [];
        const fbIds = new Set(fbExpenses.map(e => e.id));
        const deletedIds = getDeletedIds(u.email);
        const offlineOnly = localExpenses.filter(e => e.id && !fbIds.has(e.id) && !deletedIds.has(e.id));
        const merged = offlineOnly.length > 0 ? [...fbExpenses, ...offlineOnly] : fbExpenses;
        setExpenses(merged);

        // If there were offline expenses, push merged data back to Firebase immediately
        if (offlineOnly.length > 0) {
          const _localUsers = (() => { try { return JSON.parse(localStorage.getItem("muwazin_users") || "{}"); } catch { return {}; } })();
          const _pass = _localUsers[u.email]?.pass || "";
          fbSet(`users/${emailKey(u.email)}`, {
            name: u.name, email: u.email, pass: _pass, photo: u.photo || null,
            salary: Number(data.salary) || 0, currency: data.currency || "SAR", expenses: merged,
          }).then(() => { setSyncErr(false); clearDeletedIds(u.email); }).catch(() => setSyncErr(true));
        }

        // Restore photo from Firebase
        if (data.photo) {
          setUser(prev => prev ? { ...prev, photo: data.photo } : { ...u, photo: data.photo });
          try {
            const session = JSON.parse(localStorage.getItem("muwazin_session") || "{}");
            session.photo = data.photo;
            localStorage.setItem("muwazin_session", JSON.stringify(session));
          } catch {}
        }
      } else {
        // No Firebase data yet — use local
        if (localRaw.salary)   setSalary(localRaw.salary);
        if (localRaw.currency) setCurrency(localRaw.currency);
        if (localExpenses.length) setExpenses(localExpenses);
      }
    } catch { setSyncErr(true); loadLocal(u); }
    finally { setSyncing(false); initialSyncDoneRef.current = true; } // allow onSnapshot now
  }

  function loadLocal(u) {
    try {
      const d = JSON.parse(localStorage.getItem(`muwazin_${emailKey(u.email)}`) || "{}");
      if (d.salary)   setSalary(d.salary);
      if (d.currency) setCurrency(d.currency);
      if (d.expenses) setExpenses(d.expenses || []);
    } catch {}
  }

  function logout() { localStorage.removeItem("muwazin_session"); setUser(null); setSalary(null); setCurrency("SAR"); setExpenses([]); }
  function addExpense(exp) {
    setExpenses(p => {
      const next = [...p, exp];
      // Upload immediately — no delay
      if (firebaseReady && user && salary) {
        remoteUpdateRef.current = false;
        if (remoteUpdateRef._upload) remoteUpdateRef._upload(salary, currency, next);
      }
      return next;
    });
  }
  function deleteExpense(id) {
    // Record this deletion so the merge logic never re-adds it from a stale snapshot
    recordDeletedId(user?.email, id);
    setExpenses(p => {
      const next = p.filter(e => e.id !== id);
      // Upload immediately — no delay
      if (firebaseReady && user && salary) {
        remoteUpdateRef.current = false;
        if (remoteUpdateRef._upload) remoteUpdateRef._upload(salary, currency, next);
      }
      return next;
    });
  }

  const TAB_ORDER = ["home","calendar","history","stats","account"];
  function switchTab(newTab) {
    if (newTab === activeTab) return;
    const oldIdx = TAB_ORDER.indexOf(activeTab);
    const newIdx = TAB_ORDER.indexOf(newTab);
    setTabDir(newIdx > oldIdx ? 1 : -1);
    setPrevTab(activeTab);
    setTabAnimating(true);
    requestAnimationFrame(() => { requestAnimationFrame(() => { setActiveTab(newTab); setTabAnimating(false); }); });
  }

  const curExp         = expenses.filter(e => e.month === getMonthKey());
  const totalSpent     = curExp.reduce((sum, e) => sum + e.amount, 0);
  const remaining      = Number(salary || 0) - totalSpent;
  const spentPct       = salary ? Math.min((totalSpent / Number(salary)) * 100, 100) : 0;
  const _curObj        = CURRENCIES.find(c => c.code === currency) || CURRENCIES[0];
  const currencySymbol = lang === "en" ? _curObj.code : _curObj.symbol;
  const catTotals      = {};
  curExp.forEach(e => { catTotals[e.category] = (catTotals[e.category] || 0) + e.amount; });
  const sortedCats     = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  const todayExp       = curExp.filter(e => sameDay(e.date, new Date()));

  // ── Burn rate calculation ──
  const todayDate      = new Date();
  const dayOfMonth     = todayDate.getDate();
  const daysInMonth    = new Date(todayDate.getFullYear(), todayDate.getMonth() + 1, 0).getDate();
  const daysRemaining  = daysInMonth - dayOfMonth;
  const dailyBurnRate  = dayOfMonth > 0 && totalSpent > 0 ? totalSpent / dayOfMonth : 0;
  const burnOutAbsolute = salary && dailyBurnRate > 0 ? Math.floor(Number(salary) / dailyBurnRate) : null;
  const isNextMonth    = burnOutAbsolute !== null && burnOutAbsolute > daysInMonth;
  const burnOutDay     = isNextMonth ? (burnOutAbsolute - daysInMonth) : burnOutAbsolute;
  const allowedDaily   = daysRemaining > 0 && remaining > 0 ? remaining / daysRemaining : (remaining <= 0 ? 0 : remaining);

  const spinnerStyleDyn = { width:40,height:40,borderRadius:"50%",border:`3px solid ${T.bgMuted}`,borderTopColor:"#6366F1",animation:"spin 0.8s linear infinite",margin:"0 auto" };

  // ── Single return — Providers always rendered, ternary chain selects content ──
  return (
    <LangCtx.Provider value={langCtx}>
      <ThemeCtx.Provider value={themeCtx}>

      {!user ? (
        /* ── No user: show login or forgot password ── */
        showForgot
          ? <ForgotPasswordScreen dark={dark} lang={lang} onToggleDark={toggleDark} onToggleLang={toggleLang} onBack={() => setShowForgot(false)}/>
          : <GoogleLoginScreen onLogin={(u) => { saveAccountToList(u); loadUserData(u); }} dark={dark} onToggleDark={toggleDark} lang={lang} onToggleLang={toggleLang} onForgot={() => setShowForgot(true)} getSavedAccounts={getSavedAccounts} onSavedAccountLogin={(acct) => { saveAccountToList(acct); loadUserData(acct); localStorage.setItem("muwazin_session", JSON.stringify(acct)); }} />
      ) : syncing ? (
        /* ── Loading / syncing ── */
        <div style={{ width:"100%",maxWidth:430,height:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:"Cairo,sans-serif",background:T.bg,gap:16,transition:"background 0.3s" }}>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          <div style={spinnerStyleDyn}/>
          <p style={{ color:T.textSecondary,fontSize:14 }}>{s.loadingData}</p>
        </div>
      ) : !salary ? (
        /* ── Salary setup ── */
        <SalarySetup user={user} onDone={(v,cur)=>{ setSalary(v); setCurrency(cur); }}/>
      ) : (
        /* ── Main dashboard ── */
        <>
        <style>{`
          /* ── 120fps GPU-composited animations ── */
          @keyframes spin{to{transform:rotate(360deg)}}

          /* Modal entrances */
          @keyframes slideUp{
            from{transform:translateY(100%) translateZ(0);opacity:0}
            to{transform:translateY(0) translateZ(0);opacity:1}
          }
          @keyframes slideDown{
            from{transform:translateY(-100%) translateZ(0);opacity:0}
            to{transform:translateY(0) translateZ(0);opacity:1}
          }

          /* Tab content transitions — GPU only (transform+opacity) */
          @keyframes tabSlideInFromRight{
            0%{transform:translate3d(38px,0,0);opacity:0}
            60%{opacity:1}
            100%{transform:translate3d(0,0,0);opacity:1}
          }
          @keyframes tabSlideInFromLeft{
            0%{transform:translate3d(-38px,0,0);opacity:0}
            60%{opacity:1}
            100%{transform:translate3d(0,0,0);opacity:1}
          }
          @keyframes tabSlideOutToRight{
            0%{transform:translate3d(0,0,0);opacity:1}
            100%{transform:translate3d(38px,0,0);opacity:0}
          }
          @keyframes tabSlideOutToLeft{
            0%{transform:translate3d(0,0,0);opacity:1}
            100%{transform:translate3d(-38px,0,0);opacity:0}
          }

          /* Stagger fade for list items */
          @keyframes fadeIn{
            from{opacity:0;transform:translate3d(0,14px,0)}
            to{opacity:1;transform:translate3d(0,0,0)}
          }
          @keyframes scaleIn{
            from{transform:scale3d(0.93,0.93,1);opacity:0}
            to{transform:scale3d(1,1,1);opacity:1}
          }

          /* Pulse dot */
          @keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.5;transform:scale(0.88)}}

          /* Nav label fade */
          @keyframes navLabelIn{
            0%{opacity:0;transform:translateY(4px)}
            100%{opacity:1;transform:translateY(0)}
          }

          /* Card micro-pop on appear */
          @keyframes cardPop{
            0%{transform:scale3d(0.96,0.96,1) translateY(8px);opacity:0}
            70%{transform:scale3d(1.01,1.01,1) translateY(-1px);opacity:1}
            100%{transform:scale3d(1,1,1) translateY(0);opacity:1}
          }

          /* Shimmer skeleton */
          @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}

          /* Progress bar shimmer — light sweep */
          @keyframes progressShimmer{
            0%{transform:translateX(100%);opacity:0}
            15%{opacity:0.9}
            85%{opacity:0.9}
            100%{transform:translateX(-100%);opacity:0}
          }

          /* Progress bar danger pulse */
          @keyframes progressPulse{
            0%,100%{opacity:1;filter:brightness(1)}
            50%{opacity:0.82;filter:brightness(1.22)}
          }

          /* Liquid bubbles rising */
          @keyframes bubbleRise1{
            0%{transform:translateY(0) scale(1);opacity:0.7}
            60%{opacity:0.9}
            100%{transform:translateY(-14px) scale(0.6);opacity:0}
          }
          @keyframes bubbleRise2{
            0%{transform:translateY(0) scale(1);opacity:0.5}
            50%{opacity:0.8}
            100%{transform:translateY(-12px) scale(0.5);opacity:0}
          }
          @keyframes bubbleRise3{
            0%{transform:translateY(0) scale(1);opacity:0.6}
            70%{opacity:0.85}
            100%{transform:translateY(-16px) scale(0.4);opacity:0}
          }
          @keyframes liquidWave{
            0%{transform:translateX(0)}
            100%{transform:translateX(-50%)}
          }

          .progress-shimmer{
            animation:progressShimmer 2.6s cubic-bezier(0.4,0,0.2,1) infinite;
            will-change:transform;
          }
          .progress-pulse{
            animation:progressPulse 1.9s ease-in-out infinite;
            will-change:opacity,filter;
          }
          .bubble-1{animation:bubbleRise1 1.8s ease-in infinite;}
          .bubble-2{animation:bubbleRise2 2.3s ease-in 0.6s infinite;}
          .bubble-3{animation:bubbleRise3 1.5s ease-in 1.1s infinite;}
          .bubble-4{animation:bubbleRise1 2.1s ease-in 0.3s infinite;}
          .bubble-5{animation:bubbleRise2 1.7s ease-in 1.5s infinite;}
          .bubble-6{animation:bubbleRise3 2.5s ease-in 0.9s infinite;}

          /* Mic ripple ring */
          @keyframes ping{
            0%{transform:scale(1);opacity:0.7}
            70%{transform:scale(1.55);opacity:0}
            100%{transform:scale(1.55);opacity:0}
          }

          /* Float badge */
          @keyframes floatBadge{
            0%,100%{transform:translateY(0) rotate(-2deg)}
            50%{transform:translateY(-4px) rotate(2deg)}
          }

          /* ── Global ── */
          *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
          html,body{height:100%;overflow:hidden;scroll-behavior:smooth;margin:0;padding:0;}
          body{background:#000;transition:background 0.35s cubic-bezier(0.4,0,0.2,1);}
          #root{height:100%;display:flex;justify-content:center;align-items:flex-start;background:#000;}

          /* Force GPU layer on animated elements */
          .will-animate{will-change:transform,opacity;backface-visibility:hidden;perspective:1000px;}

          /* Scrollbar */
          ::-webkit-scrollbar{width:3px;}
          ::-webkit-scrollbar-track{background:transparent;}
          ::-webkit-scrollbar-thumb{background:${T.border};border-radius:99px;}

          /* Tab transitions */
          .tab-enter-right{
            animation:tabSlideInFromRight 0.38s cubic-bezier(0.25,0.46,0.45,0.94) both;
            will-change:transform,opacity;
          }
          .tab-enter-left{
            animation:tabSlideInFromLeft 0.38s cubic-bezier(0.25,0.46,0.45,0.94) both;
            will-change:transform,opacity;
          }

          /* Staggered list children */
          .stagger-list > *{
            animation:fadeIn 0.32s cubic-bezier(0.34,1.05,0.64,1) both;
          }
          .stagger-list > *:nth-child(1){animation-delay:0.04s}
          .stagger-list > *:nth-child(2){animation-delay:0.09s}
          .stagger-list > *:nth-child(3){animation-delay:0.14s}
          .stagger-list > *:nth-child(4){animation-delay:0.19s}
          .stagger-list > *:nth-child(5){animation-delay:0.23s}
          .stagger-list > *:nth-child(n+6){animation-delay:0.27s}

          /* Card appear */
          .card-appear{
            animation:cardPop 0.4s cubic-bezier(0.34,1.2,0.64,1) both;
            will-change:transform,opacity;
          }

          /* Fade in */
          .fade-in{animation:fadeIn 0.3s cubic-bezier(0.34,1.05,0.64,1) both;}
          .scale-in{animation:scaleIn 0.28s cubic-bezier(0.34,1.2,0.64,1) both;}

          /* Interactive press states — no JS needed */
          .btn-press{
            transition:transform 0.12s cubic-bezier(0.34,1.4,0.64,1),
                       box-shadow 0.15s cubic-bezier(0.4,0,0.2,1);
            will-change:transform;
          }
          .btn-press:active{transform:scale3d(0.93,0.93,1);}

          .card-hover{
            transition:transform 0.18s cubic-bezier(0.34,1.3,0.64,1),
                       box-shadow 0.18s cubic-bezier(0.4,0,0.2,1);
            will-change:transform;
          }
          .card-hover:active{transform:scale3d(0.97,0.97,1);}

          /* Nav label */
          .nav-label-active{
            animation:navLabelIn 0.22s cubic-bezier(0.34,1.2,0.64,1) both;
          }

          /* Float badge animation */
          .float-badge{animation:floatBadge 3s ease-in-out infinite;}

          /* Smooth all color/bg transitions */
          button,input,div,p,span{
            transition-property:color,background-color,border-color,box-shadow,opacity;
            transition-duration:0.28s;
            transition-timing-function:cubic-bezier(0.4,0,0.2,1);
          }
        `}</style>
        {/* Cairo font loaded from local bundle — no network needed */}

        <div style={{ width:"100%",maxWidth:430,height:"100vh",maxHeight:"100vh",background:T.bg,fontFamily:"Cairo,sans-serif",direction:"rtl",display:"flex",flexDirection:"column",position:"relative",transition:"background 0.4s",overflow:"hidden" }}>


          {showChat && <ChatOverlay onClose={()=>{ setShowChat(false); }} salary={salary} totalSpent={totalSpent} remaining={remaining} onExpense={addExpense} user={user} chatMessages={chatMessages} setChatMessages={setChatMessages} startChatMic={startChatMic} stopChatMic={stopChatMic} autoStartMic={false}/>}

          {showManualAdd && <ManualAddModal onClose={()=>setShowManualAdd(false)} onExpense={addExpense} currencySymbol={currencySymbol}/>}

          {/* Add menu picker */}
          {showAddMenu && (
            <div onClick={()=>setShowAddMenu(false)} style={{ position:"fixed",top:0,bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,zIndex:440,display:"flex",alignItems:"flex-end",justifyContent:"center",background:"rgba(0,0,0,0.4)",backdropFilter:"blur(4px)",fontFamily:"Cairo,sans-serif" }}>
              <div onClick={e=>e.stopPropagation()} style={{ width:"100%",background:T.bgCard,borderRadius:"28px 28px 0 0",padding:"8px 20px 32px",boxShadow:"0 -8px 40px rgba(0,0,0,0.18)",animation:"slideUp 0.25s cubic-bezier(0.34,1.56,0.64,1)" }}>
                <div style={{ width:40,height:4,background:T.border,borderRadius:4,margin:"0 auto 16px" }}/>
                <p style={{ fontSize:16,fontWeight:800,color:T.textPrimary,margin:"0 0 16px",textAlign:"center" }}>{s.chooseHow}</p>
                <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
                  <button onClick={()=>{ setShowAddMenu(false); setShowManualAdd(true); }} style={{ display:"flex",alignItems:"center",gap:14,padding:"16px 20px",background:T.bgInput,border:`2px solid ${T.border}`,borderRadius:18,cursor:"pointer",fontFamily:"Cairo,sans-serif",width:"100%",textAlign:lang==="ar"?"right":"left",direction:lang==="ar"?"rtl":"ltr",transition:"all 0.18s" }}
                    onMouseEnter={e=>{e.currentTarget.style.borderColor=T.accent;e.currentTarget.style.background=T.accentBg;}}
                    onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.background=T.bgInput;}}
                  >
                    <span style={{ width:44,height:44,borderRadius:14,background:"linear-gradient(135deg,#6366F1,#8B5CF6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0 }}>✏️</span>
                    <div>
                      <p style={{ fontSize:15,fontWeight:800,color:T.textPrimary,margin:0 }}>{s.addManual}</p>
                      <p style={{ fontSize:12,color:T.textSecondary,margin:"2px 0 0" }}>{lang==="ar"?"أدخل المبلغ والفئة يدوياً":"Enter amount and category manually"}</p>
                    </div>
                  </button>
                  <button onClick={()=>{ setShowAddMenu(false); setShowChat(true); }} style={{ display:"flex",alignItems:"center",gap:14,padding:"16px 20px",background:T.bgInput,border:`2px solid ${T.border}`,borderRadius:18,cursor:"pointer",fontFamily:"Cairo,sans-serif",width:"100%",textAlign:lang==="ar"?"right":"left",direction:lang==="ar"?"rtl":"ltr",transition:"all 0.18s" }}
                    onMouseEnter={e=>{e.currentTarget.style.borderColor="#8B5CF6";e.currentTarget.style.background=T.accentBg;}}
                    onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.background=T.bgInput;}}
                  >
                    <span style={{ width:44,height:44,borderRadius:14,background:"linear-gradient(135deg,#A78BFA,#EC4899)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0 }}>✨</span>
                    <div>
                      <p style={{ fontSize:15,fontWeight:800,color:T.textPrimary,margin:0 }}>{s.addAI}</p>
                      <p style={{ fontSize:12,color:T.textSecondary,margin:"2px 0 0" }}>{lang==="ar"?"أخبر المساعد بمصروفك بالكلام أو الكتابة":"Tell the assistant about your expense"}</p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* DAY MODAL */}
          {selectedDay && <DayModal day={selectedDay} expenses={expenses} onClose={()=>setSelectedDay(null)} onDelete={deleteExpense} currencySymbol={currencySymbol}/>}

          {/* EDIT NAME MODAL */}
          {showEditName && (
            <EditNameModal
              currentName={user.name}
              onSave={(newName)=>{
                const updatedUser = {...user, name: newName};
                setUser(updatedUser);
                try{
                  const users = JSON.parse(localStorage.getItem('muwazin_users')||'{}');
                  if(users[user.email]) users[user.email].name = newName;
                  localStorage.setItem('muwazin_users', JSON.stringify(users));
                  localStorage.setItem('muwazin_session', JSON.stringify(updatedUser));
                }catch{}
                setShowEditName(false);
              }}
              onClose={()=>setShowEditName(false)}
              T={T} s={s} lang={lang}
            />
          )}

          {/* EDIT PHOTO MODAL */}
          {showEditPhoto && (
            <ProfilePhotoModal
              currentPhoto={user.photo}
              onSave={(newPhoto)=>{
                const updatedUser = { ...user, photo: newPhoto };
                setUser(updatedUser);
                try {
                  // Update session
                  localStorage.setItem('muwazin_session', JSON.stringify(updatedUser));
                  // Update users list
                  const users = JSON.parse(localStorage.getItem('muwazin_users') || '{}');
                  if (users[user.email]) users[user.email].photo = newPhoto;
                  localStorage.setItem('muwazin_users', JSON.stringify(users));
                  // Update saved accounts list
                  const accts = JSON.parse(localStorage.getItem('muwazin_saved_accounts') || '[]');
                  const idx = accts.findIndex(a => a.email === user.email);
                  if (idx !== -1) accts[idx].photo = newPhoto;
                  localStorage.setItem('muwazin_saved_accounts', JSON.stringify(accts));
                } catch {}
                // Sync to Firebase immediately
                if (firebaseReady) {
                  const _localUsers = (() => { try { return JSON.parse(localStorage.getItem('muwazin_users') || '{}'); } catch { return {}; } })();
                  const _pass = _localUsers[user.email]?.pass || '';
                  fbSet(`users/${emailKey(user.email)}`, {
                    name: updatedUser.name, email: updatedUser.email, pass: _pass, photo: newPhoto || null,
                    salary: salary || 0, currency, expenses,
                  }).catch(()=>{});
                }
                setShowEditPhoto(false);
              }}
              onClose={()=>setShowEditPhoto(false)}
              T={T} s={s} lang={lang}
            />
          )}

          {/* EDIT SALARY MODAL */}
          {showEditSalary && (
            <EditSalaryModal
              salary={salary}
              currency={currency}
              onSave={(newSalary, newCurrency)=>{ setSalary(newSalary); setCurrency(newCurrency); setShowEditSalary(false); }}
              onClose={()=>setShowEditSalary(false)}
              T={T} s={s} lang={lang} dark={dark}
            />
          )}

          {/* ── HOME ── */}
          {activeTab==="home" && (
            <div className={`will-animate ${tabDir>0?"tab-enter-right":"tab-enter-left"}`} style={{ flex:1,overflowY:"scroll",WebkitOverflowScrolling:"touch",paddingBottom:160,height:0 }}>
              {/* Header */}
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"24px 20px 12px" }}>
                <div>
                  <p style={{ fontSize:22,fontWeight:900,color:T.textPrimary,margin:0,transition:"color 0.3s" }}>{s.greeting} {user.name.split(" ")[0]} {s.wave}</p>
                  <p style={{ fontSize:12,color:!isOnline?"#6B7280":syncErr?"#EF4444":"#10B981",margin:0,transition:"color 0.3s" }}>{!isOnline ? s.syncOffline : firebaseReady ? (syncErr ? s.syncErr : s.syncOk) : s.local} · {getMonthName(new Date(), s.dateLocale)}</p>
                </div>
                <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                  <DarkToggle dark={dark} onToggle={toggleDark}/>
                  <button onClick={()=>setActiveTab("account")} style={{ background:"none",border:"none",cursor:"pointer",padding:0 }}>
                    <Avatar user={user} size={44}/>
                  </button>
                </div>
              </div>

              {/* Budget card */}
              <div className="card-appear" style={{ margin:"0 16px 14px",background:T.bgCard,borderRadius:24,padding:"20px",boxShadow:`0 2px 20px ${T.shadow}`,display:"flex",gap:16,transition:"background 0.3s,box-shadow 0.3s" }}>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:12,color:T.textSecondary,margin:"0 0 4px",fontWeight:600,transition:"color 0.3s" }}>{s.remaining}</p>
                  <div style={{ display:"flex",alignItems:"baseline",gap:6 }}>
                    <p style={{ fontSize:36,fontWeight:900,color:remaining>=0?T.textPrimary:"#EF4444",margin:0,lineHeight:1,transition:"color 0.3s" }}>{remaining.toLocaleString()}</p>
                    <p style={{ fontSize:13,color:T.textSecondary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{currencySymbol}</p>
                  </div>
                  {/* ── Progress bar track ── */}
                  <div style={{ height:8,background:T.bgMuted,borderRadius:99,margin:"14px 0 6px",transition:"background 0.3s",position:"relative",overflow:"visible" }}>

                    {/* Layer 1 — gradient fill, revealed by clip-path for RTL rounded cap */}
                    <div
                      className={spentPct>=66 ? "progress-pulse" : ""}
                      style={{
                        position:"absolute",
                        top:0, right:0,
                        height:"100%",
                        width:`${spentPct}%`,
                        borderRadius:99,
                        background:"linear-gradient(to left, #06D6A0 0%, #FFD166 35%, #EF476F 70%, #7209B7 100%)",
                        backgroundSize:`${spentPct > 0 ? (100 / spentPct) * 100 : 100}% 100%`,
                        backgroundPosition:"right center",
                        transition:"width 0.7s cubic-bezier(0.34,1.1,0.64,1)",
                        overflow:"hidden",
                        boxShadow: spentPct >= 86
                          ? "0 0 8px 1px rgba(114,9,183,0.45)"
                          : spentPct >= 66
                          ? "0 0 8px 1px rgba(239,71,111,0.4)"
                          : "none",
                        zIndex:1,
                      }}
                    >
                      {/* Layer 2 — shimmer sweep overlay */}
                      <div
                        className="progress-shimmer"
                        style={{
                          position:"absolute",
                          top:0, left:0,
                          width:"50%",
                          height:"100%",
                          background:"linear-gradient(to left, transparent 0%, rgba(255,255,255,0.38) 50%, transparent 100%)",
                          pointerEvents:"none",
                          borderRadius:99,
                        }}
                      />
                      {/* Layer 3 — liquid bubbles */}
                      {spentPct > 5 && (<>
                        <div className="bubble-1" style={{position:"absolute",bottom:1,left:"15%",width:3,height:3,borderRadius:"50%",background:"rgba(255,255,255,0.65)",pointerEvents:"none"}}/>
                        <div className="bubble-2" style={{position:"absolute",bottom:1,left:"35%",width:2,height:2,borderRadius:"50%",background:"rgba(255,255,255,0.55)",pointerEvents:"none"}}/>
                        <div className="bubble-3" style={{position:"absolute",bottom:1,left:"55%",width:3,height:3,borderRadius:"50%",background:"rgba(255,255,255,0.6)",pointerEvents:"none"}}/>
                        <div className="bubble-4" style={{position:"absolute",bottom:1,left:"25%",width:2,height:2,borderRadius:"50%",background:"rgba(255,255,255,0.5)",pointerEvents:"none"}}/>
                        <div className="bubble-5" style={{position:"absolute",bottom:1,left:"70%",width:3,height:3,borderRadius:"50%",background:"rgba(255,255,255,0.65)",pointerEvents:"none"}}/>
                        <div className="bubble-6" style={{position:"absolute",bottom:1,left:"45%",width:2,height:2,borderRadius:"50%",background:"rgba(255,255,255,0.5)",pointerEvents:"none"}}/>
                      </>)}
                    </div>
                  </div>
                  <p style={{ fontSize:11,color:T.textSecondary,margin:0,transition:"color 0.3s" }}>{s.spentOf} {Number(salary).toLocaleString()} {currencySymbol} · {spentPct.toFixed(0)}{s.spentPct}</p>
                </div>
                <div style={{ borderRight:`1px solid ${T.border}`,paddingRight:16,display:"flex",flexDirection:"column",justifyContent:"center",gap:12,transition:"border 0.3s" }}>
                  {[{ l:s.spent,v:totalSpent.toLocaleString(),c:"#EF4444" },{ l:s.transactions,v:curExp.length,c:"#6366F1" },{ l:s.today,v:todayExp.reduce((sum,e)=>sum+e.amount,0).toLocaleString(),c:"#10B981" }].map((x,i)=>(
                    <div key={i}>
                      <p style={{ color:T.textSecondary,fontSize:10,margin:"0 0 1px",fontWeight:600,transition:"color 0.3s" }}>{x.l}</p>
                      <p style={{ color:x.c,fontSize:17,fontWeight:800,margin:0 }}>{x.v}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Burn Rate Card — always visible when salary is set */}
              {salary && (
                <div style={{ margin:"0 16px 14px",background:T.bgCard,borderRadius:20,padding:"14px 18px",boxShadow:`0 2px 12px ${T.shadowSoft}`,transition:"background 0.3s",display:"flex",alignItems:"center",gap:14 }}>
                  <span style={{ fontSize:28 }}>{totalSpent === 0 ? "💡" : "🔥"}</span>
                  <div style={{ flex:1 }}>
                    <p style={{ fontSize:11,color:T.textSecondary,margin:"0 0 2px",fontWeight:600,transition:"color 0.3s" }}>{s.burnRate}</p>
                    {dailyBurnRate === 0 ? (
                      <p style={{ fontSize:13,fontWeight:700,color:T.textPrimary,margin:0,lineHeight:1.5 }}>
                        {lang==="ar" ? "لم تُسجَّل مصاريف بعد" : "No expenses recorded yet"}
                      </p>
                    ) : (
                      <p style={{ fontSize:13,fontWeight:700,color:T.textPrimary,margin:0,lineHeight:1.5 }}>
                        {s.burnRateSentence}{" "}
                        <span style={{ color: isNextMonth ? "#10B981" : "#EF4444", fontSize:16 }}>
                          {burnOutDay ?? "—"}
                        </span>
                        {isNextMonth && (
                          <span style={{ color:"#10B981",fontSize:11,display:"block",marginTop:1 }}>({s.burnRateSentenceNext})</span>
                        )}
                      </p>
                    )}
                  </div>
                  <div style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:1 }}>
                    <p style={{ fontSize:9,color:T.textSecondary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{s.burnRateDaily}</p>
                    <div style={{ display:"flex",alignItems:"baseline",gap:3,direction:"ltr" }}>
                      <p style={{ fontSize:18,fontWeight:900,color:"#10B981",margin:0,lineHeight:1 }}>{Math.floor(allowedDaily).toLocaleString()}</p>
                      <p style={{ fontSize:11,fontWeight:700,color:T.textSecondary,margin:0 }}>{currencySymbol}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Today */}
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"4px 20px 10px" }}>
                <span style={{ fontSize:15,fontWeight:700,color:T.textPrimary,transition:"color 0.3s" }}>{s.todayExpenses}</span>
                <button onClick={()=>setActiveTab("calendar")} style={{ fontSize:12,color:T.accent,background:"none",border:"none",cursor:"pointer",fontFamily:"Cairo,sans-serif",fontWeight:600 }}>{s.openCalendar}</button>
              </div>

              {todayExp.length===0 ? (
                <div style={{ margin:"0 16px",background:T.bgCard,borderRadius:20,padding:"38px 20px",textAlign:"center",boxShadow:`0 1px 8px ${T.shadowSoft}`,transition:"background 0.3s" }}>
                  <span style={{ fontSize:42,display:"block",marginBottom:10 }}>☕</span>
                  <p style={{ fontSize:15,fontWeight:700,color:T.textPrimary,margin:"0 0 4px",transition:"color 0.3s" }}>{s.noTodayExpenses}</p>
                  <p style={{ fontSize:12,color:T.textSecondary,margin:0,transition:"color 0.3s" }}>{s.tapToAdd}</p>
                </div>
              ):(
                <div className="stagger-list" style={{ padding:"0 16px",display:"flex",flexDirection:"column",gap:8 }}>
                  {[...todayExp].reverse().map(exp=><ExpenseRow key={exp.id} exp={exp} onDelete={deleteExpense}/>)}
                </div>
              )}

            </div>
          )}
          {activeTab==="home" && (
            <div style={{
              position:"fixed",
              bottom:72,
              left:"50%",
              transform:"translateX(-50%)",
              width:"100%",
              maxWidth:430,
              padding:"12px 20px 14px",
              zIndex:90,
              pointerEvents:"none",
            }}>
              <button
                onClick={()=>setShowAddMenu(true)}
                className="btn-press"
                style={{
                  width:"100%",
                  padding:"15px 24px",
                  background:"linear-gradient(135deg,#6366F1 0%,#8B5CF6 60%,#A78BFA 100%)",
                  border:"none",
                  borderRadius:22,
                  color:"#fff",
                  fontSize:15,
                  fontWeight:800,
                  cursor:"pointer",
                  fontFamily:"Cairo,sans-serif",
                  display:"flex",
                  alignItems:"center",
                  justifyContent:"center",
                  gap:10,
                  boxShadow:"0 8px 28px rgba(99,102,241,0.5), 0 2px 8px rgba(99,102,241,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                  pointerEvents:"all",
                  letterSpacing:"0.02em",
                  position:"relative",
                  overflow:"hidden",
                }}
              >
                <span style={{
                  width:30, height:30,
                  borderRadius:"50%",
                  background:"rgba(255,255,255,0.20)",
                  display:"inline-flex", alignItems:"center", justifyContent:"center",
                  fontSize:20, fontWeight:900, lineHeight:1, flexShrink:0,
                }}>+</span>
                {s.addExpense}
                <span style={{ fontSize:16, opacity:0.85 }}>✨</span>
              </button>
            </div>
          )}

          {/* ── CALENDAR ── */}
          {activeTab==="calendar" && (
            <div className={`will-animate ${tabDir>0?"tab-enter-right":"tab-enter-left"}`} style={{ flex:1,overflowY:"scroll",WebkitOverflowScrolling:"touch",paddingBottom:90,height:0 }}>
              <div style={{ padding:"24px 20px 12px",direction:lang==="en"?"ltr":"rtl" }}>
                <p style={{ fontSize:22,fontWeight:900,color:T.textPrimary,margin:0,transition:"color 0.3s",display:"flex",alignItems:"center",gap:8,flexDirection:"row",justifyContent:"flex-start" }}>
                  {lang==="en" && <span>{s.monthlyCalendarEmoji}</span>}
                  <span>{s.monthlyCalendar}</span>
                  {lang==="ar" && <span>{s.monthlyCalendarEmoji}</span>}
                </p>
                <p style={{ fontSize:12,color:T.textSecondary,margin:0,transition:"color 0.3s",textAlign:lang==="ar"?"right":"left" }}>{s.tapDayHint}</p>
              </div>
              <CalendarView expenses={expenses} onSelectDay={setSelectedDay} selectedDay={selectedDay}/>
              <div style={{ margin:"0 16px 16px",background:dark?"#1E1E30":T.accentBg,borderRadius:16,padding:"14px 16px",display:"flex",alignItems:"center",gap:10,transition:"background 0.3s" }}>
                <span style={{ fontSize:20 }}>💡</span>
                <p style={{ fontSize:12,color:dark?"#818CF8":"#4338CA",margin:0,lineHeight:1.6 }}>{s.calendarTip}</p>
              </div>
            </div>
          )}

          {/* ── HISTORY ── */}
          {activeTab==="history" && (
            <div className={`will-animate ${tabDir>0?"tab-enter-right":"tab-enter-left"}`} style={{ flex:1,overflowY:"scroll",WebkitOverflowScrolling:"touch",paddingBottom:90,height:0 }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"24px 20px 16px",flexDirection:lang==="en"?"row":"row-reverse" }}>
                <p style={{ fontSize:22,fontWeight:900,color:T.textPrimary,margin:0,transition:"color 0.3s" }}>{s.fullHistory}</p>
                <span style={{ fontSize:12,color:T.textSecondary,background:T.bgMuted,padding:"4px 10px",borderRadius:99,transition:"background 0.3s,color 0.3s" }}>{curExp.length} {s.transaction}</span>
              </div>
              {curExp.length===0 ? (
                <div style={{ margin:"0 16px",background:T.bgCard,borderRadius:20,padding:"50px 20px",textAlign:"center",transition:"background 0.3s" }}>
                  <span style={{ fontSize:44,display:"block",marginBottom:10 }}>📭</span>
                  <p style={{ fontSize:14,fontWeight:700,color:T.textPrimary,margin:0,transition:"color 0.3s" }}>{s.noExpensesMonth}</p>
                </div>
              ):(
                <div className="stagger-list" style={{ padding:"0 16px",display:"flex",flexDirection:"column",gap:8 }}>
                  {[...curExp].reverse().map(exp=><ExpenseRow key={exp.id} exp={exp} onDelete={deleteExpense}/>)}
                </div>
              )}
            </div>
          )}

          {/* ── STATS ── */}
          {activeTab==="stats" && (
            <div className={`will-animate ${tabDir>0?"tab-enter-right":"tab-enter-left"}`} style={{ flex:1,overflowY:"scroll",WebkitOverflowScrolling:"touch",paddingBottom:90,height:0 }}>
              <div style={{ padding:"24px 20px 16px",direction:lang==="en"?"ltr":"rtl" }}>
                <p style={{ fontSize:22,fontWeight:900,color:T.textPrimary,margin:0,transition:"color 0.3s",display:"flex",alignItems:"center",gap:8,flexDirection:"row",justifyContent:"flex-start" }}>
                  {lang==="en" && <span>{s.statsTitleEmoji}</span>}
                  <span>{s.statsTitle}</span>
                  {lang==="ar" && <span>{s.statsTitleEmoji}</span>}
                </p>
                <p style={{ fontSize:12,color:!isOnline?"#6B7280":syncErr?"#EF4444":T.textSecondary,margin:0,transition:"color 0.3s",textAlign:lang==="ar"?"right":"left" }}>{!isOnline ? s.syncOffline : firebaseReady ? (syncErr ? s.syncErr : "☁️") : "💾"} · {getMonthName(new Date(), s.dateLocale)}</p>
              </div>
              <div className="stagger-list" style={{ display:"flex",gap:10,padding:"0 16px 16px" }}>
                {[{ icon:"💸",l:s.spent,v:totalSpent.toLocaleString(),c:"#EF4444" },{ icon:"💰",l:s.remaining,v:remaining.toLocaleString(),c:remaining>=0?"#10B981":"#EF4444" },{ icon:"🧾",l:s.transactions,v:curExp.length,c:"#6366F1" }].map((x,i)=>(
                  <div key={i} style={{ flex:1,background:T.bgCard,borderRadius:18,padding:"16px 10px",textAlign:"center",boxShadow:`0 2px 12px ${T.shadow}`,transition:"background 0.3s,box-shadow 0.3s" }}>
                    <span style={{ fontSize:24 }}>{x.icon}</span>
                    <p style={{ color:x.c,fontSize:18,fontWeight:900,margin:"6px 0 2px" }}>{x.v}</p>
                    <p style={{ fontSize:10,color:T.textSecondary,margin:0,transition:"color 0.3s" }}>{x.l}</p>
                  </div>
                ))}
              </div>
              {sortedCats.length===0 ? (
                <div style={{ margin:"0 16px",background:T.bgCard,borderRadius:20,padding:"50px 20px",textAlign:"center",transition:"background 0.3s" }}>
                  <span style={{ fontSize:44,display:"block",marginBottom:10 }}>📊</span>
                  <p style={{ fontSize:14,fontWeight:700,color:T.textPrimary,margin:0,transition:"color 0.3s" }}>{s.noDataYet}</p>
                </div>
              ):(
                <div className="card-appear" style={{ margin:"0 16px",background:T.bgCard,borderRadius:20,padding:"18px",boxShadow:`0 2px 12px ${T.shadow}`,transition:"background 0.3s" }}>
                  <p style={{ fontSize:15,fontWeight:700,color:T.textPrimary,margin:"0 0 16px",transition:"color 0.3s" }}>{s.catDistribution}</p>
                  {sortedCats.map(([key,amt])=>{
                    const cat=CATEGORIES[key]||CATEGORIES.other;
                    const pct=totalSpent>0?(amt/totalSpent)*100:0;
                    return (
                      <div key={key} style={{ marginBottom:16 }}>
                        <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:6 }}>
                          <div style={{ width:30,height:30,borderRadius:9,background:catBg(cat.bg,dark),display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0,transition:"background 0.3s" }}>{cat.icon}</div>
                          <span style={{ fontSize:13,fontWeight:600,color:T.textPrimary,flex:1,transition:"color 0.3s" }}>{cat.label}</span>
                          <span style={{ fontSize:11,color:T.textSecondary,transition:"color 0.3s" }}>{pct.toFixed(0)}%</span>
                          <span style={{ fontSize:13,fontWeight:800,color:cat.color }}>{amt.toLocaleString()}</span>
                        </div>
                        <div style={{ height:6,background:T.bgMuted,borderRadius:99,overflow:"hidden",transition:"background 0.3s" }}>
                          <div style={{ height:"100%",borderRadius:99,width:`${pct}%`,background:cat.color,transition:"width 0.5s" }}/>
                        </div>
                      </div>
                    );
                  })}
                  {sortedCats[0] && (
                    <div style={{ marginTop:8,padding:"12px 14px",background:T.bgSubtle,borderRadius:14,border:`1.5px solid ${CATEGORIES[sortedCats[0][0]]?.color}44`,display:"flex",alignItems:"center",gap:8,transition:"background 0.3s" }}>
                      <span style={{ fontSize:18 }}>🏆</span>
                      <p style={{ fontSize:12,color:T.textSecondary,margin:0,lineHeight:1.6,transition:"color 0.3s" }}>{s.highestSpending} <strong style={{ color:T.textPrimary }}>{CATEGORIES[sortedCats[0][0]]?.label}</strong> {s.byPercent} {totalSpent>0?((sortedCats[0][1]/totalSpent)*100).toFixed(0):0}%</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── ACCOUNT ── */}
          {activeTab==="account" && (
            <div className={`will-animate ${tabDir>0?"tab-enter-right":"tab-enter-left"}`} style={{ flex:1,overflowY:"scroll",WebkitOverflowScrolling:"touch",paddingBottom:90,height:0 }}>
              {/* Header */}
              <div style={{ padding:"24px 20px 0",display:"flex",alignItems:"center",gap:12,flexDirection:lang==="en"?"row":"row-reverse",direction:lang==="en"?"ltr":"rtl" }}>
                <p style={{ fontSize:20,fontWeight:900,color:T.textPrimary,margin:0,flex:1,transition:"color 0.3s",textAlign:lang==="en"?"left":"right" }}>{s.myAccount}</p>
              </div>

              {/* Profile card */}
              <div className="card-appear" style={{ margin:"20px 16px 0",background:"linear-gradient(135deg,#667eea,#764ba2)",borderRadius:24,padding:"28px 20px",textAlign:"center",boxShadow:"0 8px 32px rgba(102,126,234,0.3)" }}>
                <div style={{ display:"flex",justifyContent:"center",marginBottom:14 }}>
                  <div onClick={()=>setShowEditPhoto(true)} style={{ position:"relative",cursor:"pointer" }}>
                    <Avatar user={user} size={72}/>
                    <div style={{ position:"absolute",bottom:0,right:0,width:24,height:24,borderRadius:"50%",background:"rgba(255,255,255,0.25)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,border:"2px solid rgba(255,255,255,0.5)" }}>✏️</div>
                  </div>
                </div>
                <p style={{ fontSize:22,fontWeight:900,color:"#fff",margin:"0 0 4px" }}>{user.name}</p>
                <p style={{ fontSize:13,color:"rgba(255,255,255,0.75)",margin:"0 0 16px" }}>{user.email}</p>
                <div style={{ display:"flex",justifyContent:"center",gap:8 }}>
                  <div style={{ background:"rgba(255,255,255,0.15)",borderRadius:12,padding:"8px 16px",textAlign:"center" }}>
                    <p style={{ fontSize:18,fontWeight:900,color:"#fff",margin:0 }}>{curExp.length}</p>
                    <p style={{ fontSize:10,color:"rgba(255,255,255,0.75)",margin:0 }}>{s.transaction}</p>
                  </div>
                  <div style={{ background:"rgba(255,255,255,0.15)",borderRadius:12,padding:"8px 16px",textAlign:"center" }}>
                    <p style={{ fontSize:18,fontWeight:900,color:"#fff",margin:0 }}>{Number(salary||0).toLocaleString()}</p>
                    <p style={{ fontSize:10,color:"rgba(255,255,255,0.75)",margin:0 }}>{s.salaryLbl} {currencySymbol}</p>
                  </div>
                  <div style={{ background:"rgba(255,255,255,0.15)",borderRadius:12,padding:"8px 16px",textAlign:"center" }}>
                    <p style={{ fontSize:18,fontWeight:900,color:"#fff",margin:0 }}>{totalSpent.toLocaleString()}</p>
                    <p style={{ fontSize:10,color:"rgba(255,255,255,0.75)",margin:0 }}>{s.spent}</p>
                  </div>
                </div>
              </div>

              {/* Settings card */}
              <div style={{ margin:"16px 16px 0",background:T.bgCard,borderRadius:20,overflow:"hidden",boxShadow:`0 2px 12px ${T.shadow}`,transition:"background 0.3s",direction:lang==="en"?"ltr":"rtl" }}>

                {/* Dark mode row */}
                <div style={{ display:"flex",alignItems:"center",gap:14,padding:"16px 18px",borderBottom:`1px solid ${T.border}`,transition:"border 0.3s" }}>
                  <span style={{ fontSize:20,width:28,textAlign:"center" }}>{dark?"🌙":"☀️"}</span>
                  <div style={{ flex:1 }}>
                    <p style={{ fontSize:11,color:T.textSecondary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{s.appearance}</p>
                    <p style={{ fontSize:14,color:T.textPrimary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{dark?s.darkMode:s.lightMode}</p>
                  </div>
                  <DarkToggle dark={dark} onToggle={toggleDark}/>
                </div>

                {/* Info rows: Name, Email */}
                {/* Name row - clickable */}
                <div onClick={()=>setShowEditName(true)} style={{ display:"flex",alignItems:"center",gap:14,padding:"16px 18px",borderBottom:`1px solid ${T.border}`,transition:"border 0.3s",cursor:"pointer" }}>
                  <span style={{ fontSize:20,width:28,textAlign:"center" }}>👤</span>
                  <div style={{ flex:1 }}>
                    <p style={{ fontSize:11,color:T.textSecondary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{s.nameLbl}</p>
                    <p style={{ fontSize:14,color:T.textPrimary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{user.name}</p>
                  </div>
                  <span style={{ fontSize:13,color:T.accent,fontWeight:700 }}>✏️</span>
                </div>
                {/* Email row */}
                <div style={{ display:"flex",alignItems:"center",gap:14,padding:"16px 18px",borderBottom:`1px solid ${T.border}`,transition:"border 0.3s" }}>
                  <span style={{ fontSize:20,width:28,textAlign:"center" }}>📧</span>
                  <div style={{ flex:1 }}>
                    <p style={{ fontSize:11,color:T.textSecondary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{s.emailLbl}</p>
                    <p style={{ fontSize:14,color:T.textPrimary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{user.email}</p>
                  </div>
                </div>

                {/* Language toggle row */}
                <div style={{ display:"flex",alignItems:"center",gap:14,padding:"16px 18px",borderBottom:`1px solid ${T.border}`,transition:"border 0.3s" }}>
                  <span style={{ fontSize:20,width:28,textAlign:"center" }}>🌐</span>
                  <div style={{ flex:1 }}>
                    <p style={{ fontSize:11,color:T.textSecondary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{s.language}</p>
                    <p style={{ fontSize:14,color:T.textPrimary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{s.languageValue}</p>
                  </div>
                  <LangToggle lang={lang} onToggle={toggleLang} T={T}/>
                </div>

                {/* Salary row - clickable */}
                <div onClick={()=>setShowEditSalary(true)} style={{ display:"flex",alignItems:"center",gap:14,padding:"16px 18px",borderBottom:`1px solid ${T.border}`,transition:"border 0.3s",cursor:"pointer",direction:lang==="en"?"ltr":"rtl" }}>
                  <span style={{ fontSize:20,width:28,textAlign:"center" }}>💰</span>
                  <div style={{ flex:1 }}>
                    <p style={{ fontSize:11,color:T.textSecondary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{s.salaryLbl}</p>
                    <p style={{ fontSize:14,color:T.textPrimary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{Number(salary||0).toLocaleString()} {currencySymbol}</p>
                  </div>
                  <span style={{ fontSize:13,color:T.accent,fontWeight:700 }}>✏️</span>
                </div>

                {/* Sync row */}
                {[{ icon: !isOnline?"📵":"☁️", label: s.syncLbl, value: !isOnline ? s.syncOfflineShort : firebaseReady?(syncErr?s.syncFail:s.synced):s.localOnly }].map((row,i)=>(
                  <div key={i} style={{ display:"flex",alignItems:"center",gap:14,padding:"16px 18px",transition:"border 0.3s",direction:lang==="en"?"ltr":"rtl" }}>
                    <span style={{ fontSize:20,width:28,textAlign:"center" }}>{row.icon}</span>
                    <div style={{ flex:1 }}>
                      <p style={{ fontSize:11,color:T.textSecondary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{row.label}</p>
                      <p style={{ fontSize:14,color:T.textPrimary,margin:0,fontWeight:600,transition:"color 0.3s" }}>{row.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="stagger-list" style={{ margin:"16px 16px 0",display:"flex",flexDirection:"column",gap:10 }}>

                <button onClick={()=>setShowSwitchConfirm(true)} className="btn-press" style={{ width:"100%",padding:"15px 20px",background:T.bgCard,border:`1.5px solid ${T.border}`,borderRadius:16,display:"flex",alignItems:"center",flexDirection:"row",gap:12,cursor:"pointer",fontFamily:"Cairo,sans-serif",boxShadow:`0 2px 8px ${T.shadowSoft}`,transition:"background 0.3s,border 0.3s",direction:lang==="en"?"ltr":"rtl" }}>
                  <span style={{ fontSize:20 }}>🔄</span>
                  <div style={{ textAlign:lang==="en"?"left":"right",flex:1 }}>
                    <p style={{ fontSize:14,fontWeight:700,color:T.textPrimary,margin:0,transition:"color 0.3s" }}>{s.switchAccount}</p>
                    <p style={{ fontSize:11,color:T.textSecondary,margin:0,transition:"color 0.3s" }}>{s.switchAccountSub}</p>
                  </div>
                </button>

                <button onClick={()=>setShowLogoutConfirm(true)} className="btn-press" style={{ width:"100%",padding:"15px 20px",background:dark?"#2A1A1A":"#FEF2F2",border:`1.5px solid ${dark?"#5A2020":"#FECACA"}`,borderRadius:16,display:"flex",alignItems:"center",flexDirection:"row",gap:12,cursor:"pointer",fontFamily:"Cairo,sans-serif",transition:"background 0.3s,border 0.3s",direction:lang==="en"?"ltr":"rtl" }}>
                  <span style={{ fontSize:20 }}>🚪</span>
                  <div style={{ textAlign:lang==="en"?"left":"right",flex:1 }}>
                    <p style={{ fontSize:14,fontWeight:700,color:"#EF4444",margin:0 }}>{s.logout}</p>
                    <p style={{ fontSize:11,color:"#F87171",margin:0 }}>{s.logoutSub}</p>
                  </div>
                </button>
              </div>

              <p style={{ textAlign:"center",fontSize:11,color:T.textMuted,margin:"20px 0",transition:"color 0.3s" }}>{s.version}</p>
            </div>
          )}

          {/* ── SWITCH ACCOUNT MODAL ── */}
          {showSwitchConfirm && (
            <div style={{ position:"fixed",top:0,bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,zIndex:500,display:"flex",alignItems:"flex-end",justifyContent:"center",fontFamily:"Cairo,sans-serif",direction:lang==="en"?"ltr":"rtl" }} onClick={()=>setShowSwitchConfirm(false)}>
              <div style={{ position:"absolute",inset:0,background:"rgba(0,0,0,0.55)",backdropFilter:"blur(6px)" }}/>
              <div onClick={e=>e.stopPropagation()} style={{ position:"relative",background:T.bgCard,borderRadius:"28px 28px 0 0",width:"100%",maxWidth:430,padding:"12px 24px 40px",boxShadow:"0 -12px 48px rgba(0,0,0,0.3)",animation:"slideUp 0.36s cubic-bezier(0.25,0.46,0.45,0.94) both",willChange:"transform,opacity",transition:"background 0.3s",maxHeight:"85vh",overflowY:"auto" }}>
                <div style={{ width:40,height:4,borderRadius:99,background:T.border,margin:"0 auto 20px",transition:"background 0.3s" }}/>
                <div style={{ width:56,height:56,borderRadius:18,background:"linear-gradient(135deg,#667eea,#764ba2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,margin:"0 auto 14px",boxShadow:"0 8px 24px rgba(102,126,234,0.3)" }}>🔄</div>
                <p style={{ fontSize:17,fontWeight:900,color:T.textPrimary,textAlign:"center",margin:"0 0 6px",transition:"color 0.3s" }}>{s.switchConfirmTitle}</p>
                <p style={{ fontSize:12,color:T.textSecondary,textAlign:"center",margin:"0 0 20px",lineHeight:1.7,transition:"color 0.3s" }}>{s.switchConfirmDesc}</p>

                {/* Saved accounts list */}
                {(() => { const accts = getSavedAccounts().filter(a => a.email !== user?.email); return accts.length > 0 ? (
                  <div style={{ marginBottom:16 }}>
                    <p style={{ fontSize:11,fontWeight:700,color:T.textSecondary,margin:"0 0 10px",letterSpacing:0.5,textTransform:"uppercase" }}>{s.savedAccountsTitle || (lang==="ar"?"حسابات محفوظة":"Saved Accounts")}</p>
                    <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
                      {accts.map(acct => (
                        <button key={acct.email}
                          onClick={()=>switchToSavedAccount(acct)}
                          style={{ display:"flex",alignItems:"center",gap:12,padding:"11px 14px",background:T.bgMuted,border:`1.5px solid ${T.border}`,borderRadius:14,cursor:"pointer",fontFamily:"Cairo,sans-serif",direction:lang==="en"?"ltr":"rtl",transition:"background 0.2s",width:"100%" }}>
                          <div style={{ width:38,height:38,borderRadius:"50%",background:"linear-gradient(135deg,#667eea,#764ba2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,color:"#fff",fontWeight:700,flexShrink:0 }}>
                            {acct.photo ? <img src={acct.photo} style={{ width:38,height:38,borderRadius:"50%",objectFit:"cover" }} alt=""/> : acct.name.charAt(0).toUpperCase()}
                          </div>
                          <div style={{ textAlign:lang==="en"?"left":"right",flex:1,overflow:"hidden" }}>
                            <p style={{ fontSize:13,fontWeight:700,color:T.textPrimary,margin:0,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",transition:"color 0.3s" }}>{acct.name}</p>
                            <p style={{ fontSize:11,color:T.textSecondary,margin:0,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",transition:"color 0.3s" }}>{acct.email}</p>
                          </div>
                          <span style={{ fontSize:18,color:T.textSecondary,flexShrink:0 }}>{lang==="ar"?"←":"→"}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null; })()}

                <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
                  {/* Go to login screen button */}
                  <button
                    onClick={()=>{ setShowSwitchConfirm(false); localStorage.removeItem("muwazin_session"); setUser(null); setSalary(null); setExpenses([]); }}
                    style={{ width:"100%",padding:"13px 20px",background:"linear-gradient(135deg,#667eea,#764ba2)",border:"none",borderRadius:16,color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"Cairo,sans-serif",boxShadow:"0 4px 20px rgba(102,126,234,0.35)",display:"flex",alignItems:"center",justifyContent:"center",gap:10 }}
                  >
                    <span style={{ fontSize:17 }}>🔄</span> {s.yesSwitch}
                  </button>
                  {/* Stay button */}
                  <button
                    onClick={()=>setShowSwitchConfirm(false)}
                    style={{ width:"100%",padding:"13px 20px",background:T.bgMuted,border:`1.5px solid ${T.border}`,borderRadius:16,color:T.textPrimary,fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"Cairo,sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:10,transition:"background 0.3s,border 0.3s,color 0.3s" }}
                  >
                    <span style={{ width:22,height:22,borderRadius:"50%",background:T.border,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:12,color:T.textSecondary,fontWeight:900,flexShrink:0 }}>✕</span>
                    {s.noStay}
                  </button>
                </div>
              </div>
            </div>
          )}

          {showLogoutConfirm && (
            <div style={{ position:"fixed",top:0,bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,zIndex:500,display:"flex",alignItems:"flex-end",justifyContent:"center",fontFamily:"Cairo,sans-serif",direction:lang==="en"?"ltr":"rtl" }} onClick={()=>setShowLogoutConfirm(false)}>
              <div style={{ position:"absolute",inset:0,background:"rgba(0,0,0,0.55)",backdropFilter:"blur(6px)" }}/>
              <div onClick={e=>e.stopPropagation()} style={{ position:"relative",background:T.bgCard,borderRadius:"28px 28px 0 0",width:"100%",maxWidth:430,padding:"12px 24px 40px",boxShadow:"0 -12px 48px rgba(0,0,0,0.3)",animation:"slideUp 0.36s cubic-bezier(0.25,0.46,0.45,0.94) both",willChange:"transform,opacity",transition:"background 0.3s" }}>
                <div style={{ width:40,height:4,borderRadius:99,background:T.border,margin:"0 auto 22px",transition:"background 0.3s" }}/>
                <div style={{ width:64,height:64,borderRadius:20,background:"linear-gradient(135deg,#6366F1,#8B5CF6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,margin:"0 auto 18px",boxShadow:"0 8px 24px rgba(99,102,241,0.3)" }}>🚪</div>
                <p style={{ fontSize:18,fontWeight:900,color:T.textPrimary,textAlign:"center",margin:"0 0 8px",transition:"color 0.3s" }}>{s.logoutConfirmTitle}</p>
                <p style={{ fontSize:13,color:T.textSecondary,textAlign:"center",margin:"0 0 28px",lineHeight:1.7,transition:"color 0.3s",whiteSpace:"pre-line" }}>{s.logoutConfirmDesc}</p>
                <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
                  <button
                    onClick={()=>{ setShowLogoutConfirm(false); logout(); }}
                    style={{ width:"100%",padding:"15px 20px",background:"linear-gradient(135deg,#6366F1,#8B5CF6)",border:"none",borderRadius:16,color:"#fff",fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"Cairo,sans-serif",boxShadow:"0 4px 20px rgba(99,102,241,0.4)",display:"flex",alignItems:"center",justifyContent:"center",gap:10 }}
                  >
                    <span style={{ fontSize:18 }}>🚪</span> {s.yesLogout}
                  </button>
                  <button
                    onClick={()=>setShowLogoutConfirm(false)}
                    style={{ width:"100%",padding:"14px 20px",background:T.bgMuted,border:`1.5px solid ${T.border}`,borderRadius:16,color:T.textPrimary,fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"Cairo,sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:10,transition:"background 0.3s,border 0.3s,color 0.3s" }}
                  >
                    <span style={{ width:22,height:22,borderRadius:"50%",background:T.border,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:12,color:T.textSecondary,fontWeight:900,flexShrink:0 }}>✕</span>
                    {s.noLogout}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── BOTTOM NAV ── Premium 120fps version */}
          <div style={{
            position:"fixed",bottom:0,left:"50%",
            transform:"translateX(-50%) translateZ(0)",
            width:"100%",maxWidth:430,
            background: dark
              ? "rgba(16,16,22,0.55)"
              : "rgba(255,255,255,0.55)",
            backdropFilter:"blur(28px) saturate(220%) brightness(1.04)",
            WebkitBackdropFilter:"blur(28px) saturate(220%) brightness(1.04)",
            borderTop:`1px solid ${dark?"rgba(255,255,255,0.09)":"rgba(255,255,255,0.7)"}`,
            display:"flex",
            padding:"4px 6px 5px",
            boxShadow: dark
              ? "0 -1px 0 rgba(255,255,255,0.06), 0 -24px 48px rgba(0,0,0,0.6)"
              : "0 -1px 0 rgba(255,255,255,0.9), 0 -24px 48px rgba(0,0,0,0.10)",
            zIndex:100,
            willChange:"transform",
          }}>
            {[
              { id:"home",    icon:"🏠", label: s.home },
              { id:"calendar",icon:"📅", label: s.calendar },
              { id:"history", icon:"🧾", label: s.history },
              { id:"stats",   icon:"📊", label: s.stats },
              { id:"account", icon:"👤", label: s.account },
            ].map(tab=>{
              const isActive = activeTab===tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={()=>switchTab(tab.id)}
                  style={{
                    flex:1,
                    display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
                    background:"none",border:"none",cursor:"pointer",
                    fontFamily:"Cairo,sans-serif",
                    padding:"4px 2px 2px",
                    position:"relative",
                    WebkitTapHighlightColor:"transparent",
                    outline:"none",
                  }}
                >
                  {/* Active pill background — perfectly centered behind icon */}
                  <div style={{
                    position:"absolute",
                    top:"2px",
                    left:"50%",
                    transform:"translateX(-50%)",
                    width:44,
                    height:30,
                    borderRadius:99,
                    background: isActive
                      ? (dark ? "rgba(99,102,241,0.18)" : "rgba(99,102,241,0.10)")
                      : "transparent",
                    transition:"background 0.28s cubic-bezier(0.4,0,0.2,1)",
                    pointerEvents:"none",
                  }}/>

                  {/* Icon — no bounce, no scale animation */}
                  <span
                    style={{
                      fontSize:21,
                      position:"relative",
                      zIndex:1,
                      display:"block",
                      lineHeight:1,
                      marginTop:2,
                    }}
                  >{tab.icon}</span>

                  {/* Label */}
                  <span
                    className={isActive?"nav-label-active":""}
                    style={{
                      fontSize:10,
                      marginTop:4,
                      color: isActive ? T.navActive : T.textSecondary,
                      fontWeight: isActive ? 800 : 400,
                      letterSpacing: isActive ? "0.02em" : 0,
                      transition:"color 0.22s cubic-bezier(0.4,0,0.2,1), font-weight 0.22s, letter-spacing 0.22s",
                      position:"relative", zIndex:1,
                    }}
                  >{tab.label}</span>

                  {/* Bottom indicator bar */}
                  <div style={{
                    marginTop:3,
                    height:3,
                    width: isActive ? 22 : 0,
                    borderRadius:99,
                    background: isActive
                      ? (dark ? "#818CF8" : "#6366F1")
                      : "transparent",
                    transition:"width 0.32s cubic-bezier(0.34,1.3,0.64,1), background 0.22s",
                    overflow:"hidden",
                    position:"relative",
                    willChange:"width",
                  }}>
                    {isActive && (
                      <div style={{
                        position:"absolute",inset:0,
                        background:"linear-gradient(90deg,transparent,rgba(255,255,255,0.5),transparent)",
                        animation:"shimmer 1.4s ease-in-out infinite",
                        backgroundSize:"200% 100%",
                      }}/>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        </>
      )}

      </ThemeCtx.Provider>
    </LangCtx.Provider>
  );
}
