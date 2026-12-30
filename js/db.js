(function (global) {
  'use strict';

  const DB_NAME = 'siyanati_pro_db';
  const DB_VERSION = 2;
  const LS_KEY = 'siyanati_pro_fallback_v1';

  const STATUSES = [
    { id: 'received', label: 'تم الاستلام', color: '#7DD3FC', bg: 'rgba(125, 211, 252, 0.12)', step: 1 },
    { id: 'diagnosing', label: 'جاري الفحص', color: '#C4B5FD', bg: 'rgba(196, 181, 253, 0.12)', step: 2 },
    { id: 'awaiting_approval', label: 'بانتظار موافقة العميل', color: '#E9C46A', bg: 'rgba(233, 196, 106, 0.13)', step: 3 },
    { id: 'awaiting_part', label: 'بانتظار قطعة غيار', color: '#FDBA74', bg: 'rgba(253, 186, 116, 0.12)', step: 4 },
    { id: 'repairing', label: 'جاري الصيانة', color: '#93A8F4', bg: 'rgba(147, 168, 244, 0.14)', step: 5 },
    { id: 'ready', label: 'جاهز للاستلام', color: '#4ADE9B', bg: 'rgba(74, 222, 155, 0.14)', step: 6 },
    { id: 'delivery_pending', label: 'بانتظار تأكيد التسليم (24 س)', color: '#FBBF24', bg: 'rgba(251, 191, 36, 0.15)', step: 6.5 },
    { id: 'delivery_disputed', label: 'اعتراض على التسليم ⚠️', color: '#F07B7B', bg: 'rgba(240, 123, 123, 0.16)', step: 6.5 },
    { id: 'delivered', label: 'تم التسليم (مؤكّد ✅)', color: '#4ADE9B', bg: 'rgba(74, 222, 155, 0.18)', step: 7 },
    { id: 'rejected', label: 'مرفوض / مرتجع', color: '#F07B7B', bg: 'rgba(240, 123, 123, 0.12)', step: 8 }
  ];

  const DEVICE_TYPES = [
    { id: 'mobile', label: 'موبايل' },
    { id: 'laptop', label: 'لابتوب' },
    { id: 'tablet', label: 'تابلت / آيباد' },
    { id: 'watch', label: 'ساعة ذكية' },
    { id: 'other', label: 'جهاز آخر' }
  ];

  const CHECKLIST_ITEMS = [
    'شريحة SIM',
    'كارت ميموري',
    'جراب / كفر',
    'شاحن / كابل',
    'كسر بالشاشة',
    'خدوش بالظهر',
    'قاطع باور (لا يعمل)',
    'آثار سوائل / مياه'
  ];

  const EXPENSE_CATEGORIES = [
    'قطع غيار ومخزون',
    'إيجار ومرافق',
    'خامات ومواد صيانة',
    'يوميات ومرتبات فنيين',
    'مصاريف نثرية'
  ];

  const INVENTORY_CATEGORIES = [
    'إكسسوارات وشواحن',
    'موبايلات وأجهزة',
    'سماعات وساعات',
    'شاشات وبطاريات',
    'قطع غيار صيانة',
    'أخرى'
  ];

  const INVENTORY_CONDITIONS = [
    'جديد',
    'أصلي',
    'مستعمل بحالة ممتازة'
  ];

  const PRE_REPAIR_CHECKS = [
    { id: 'screen', label: 'الشاشة واللمس' },
    { id: 'camera', label: 'الكاميرات (أمامي/خلفي)' },
    { id: 'audio', label: 'السماعة والمايك' },
    { id: 'charging', label: 'منفذ الشحن' },
    { id: 'biometric', label: 'البصمة / Face ID' },
    { id: 'battery', label: 'البطارية' },
    { id: 'network', label: 'الشبكة و Wi-Fi' },
    { id: 'buttons', label: 'الأزرار الجانبية' },
    { id: 'body', label: 'الهيكل والظهر' },
    { id: 'liquid', label: 'سلامة من السوائل' }
  ];

  const POST_REPAIR_CHECKS = [
    { id: 'fault_fixed', label: 'تم تجربة العطل المُصلَح أمام العميل ويعمل بنجاح' },
    { id: 'screen_touch', label: 'تم التأكد من سلامة الشاشة واللمس والشحن والصوت' },
    { id: 'accessories_returned', label: 'تم تسليم كافة المرفقات المسجلة (شريحة / جراب / شاحن...)' },
    { id: 'warranty_explained', label: 'تم مراجعة المبلغ المتبقي وشروط الضمان مع العميل' }
  ];

  function generatePickupPin() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  const COUNTRY_PROFILES = {
    EG: {
      code: 'EG', name: 'مصر', flag: '🇪🇬', dial: '20', currency: 'ج.م',
      prices: { shop: 199, center: 399 },
      paymentDetails: [
        { id: 'vf1', label: 'فودافون كاش (رقم 1)', value: '+201096808278', note: 'محفظة فودافون كاش' },
        { id: 'vf2', label: 'فودافون كاش (رقم 2)', value: '+201118436022', note: 'محفظة فودافون كاش' },
        { id: 'instapay', label: 'إنستا باي (InstaPay)', value: '+201096808278', note: 'تحويل فوري على الرقم' },
        { id: 'bank_eg', label: 'تحويل بنكي (مصر)', value: '0775001805561000013', note: 'رقم الحساب البنكي' }
      ]
    },
    SA: {
      code: 'SA', name: 'السعودية', flag: '🇸🇦', dial: '966', currency: 'ر.س',
      prices: { shop: 39, center: 79 },
      paymentDetails: [
        { id: 'rajhi', label: 'بنك الراجحي', value: '106000010006087224737', note: 'رقم الحساب — مصرف الراجحي' },
        { id: 'riyad', label: 'بنك الرياض', value: '3025476669940', note: 'رقم الحساب — بنك الرياض' }
      ]
    },
    AE: {
      code: 'AE', name: 'الإمارات', flag: '🇦🇪', dial: '971', currency: 'د.إ',
      prices: { shop: 39, center: 79 },
      paymentDetails: [
        { id: 'riyad_iban', label: 'بنك الرياض — تحويل دولي (IBAN)', value: 'SA7620000003025476669940', note: 'تحويل بنكي دولي عبر الآيبان' }
      ]
    },
    KW: {
      code: 'KW', name: 'الكويت', flag: '🇰🇼', dial: '965', currency: 'د.ك',
      prices: { shop: 3.5, center: 6.9 },
      paymentDetails: [
        { id: 'riyad_iban', label: 'بنك الرياض — تحويل دولي (IBAN)', value: 'SA7620000003025476669940', note: 'تحويل بنكي دولي عبر الآيبان' }
      ]
    },
    QA: {
      code: 'QA', name: 'قطر', flag: '🇶🇦', dial: '974', currency: 'ر.ق',
      prices: { shop: 39, center: 79 },
      paymentDetails: [
        { id: 'riyad_iban', label: 'بنك الرياض — تحويل دولي (IBAN)', value: 'SA7620000003025476669940', note: 'تحويل بنكي دولي عبر الآيبان' }
      ]
    },
    BH: {
      code: 'BH', name: 'البحرين', flag: '🇧🇭', dial: '973', currency: 'د.ب',
      prices: { shop: 3.9, center: 7.9 },
      paymentDetails: [
        { id: 'riyad_iban', label: 'بنك الرياض — تحويل دولي (IBAN)', value: 'SA7620000003025476669940', note: 'تحويل بنكي دولي عبر الآيبان' }
      ]
    },
    OM: {
      code: 'OM', name: 'عُمان', flag: '🇴🇲', dial: '968', currency: 'ر.ع',
      prices: { shop: 3.9, center: 7.9 },
      paymentDetails: [
        { id: 'riyad_iban', label: 'بنك الرياض — تحويل دولي (IBAN)', value: 'SA7620000003025476669940', note: 'تحويل بنكي دولي عبر الآيبان' }
      ]
    },
    JO: {
      code: 'JO', name: 'الأردن', flag: '🇯🇴', dial: '962', currency: 'د.أ',
      prices: { shop: 7, center: 14 },
      paymentDetails: [
        { id: 'riyad_iban', label: 'بنك الرياض — تحويل دولي (IBAN)', value: 'SA7620000003025476669940', note: 'تحويل بنكي دولي عبر الآيبان' }
      ]
    },
    INTL: {
      code: 'INTL', name: 'دولي', flag: '🌍', dial: '', currency: '$',
      prices: { shop: 9, center: 19 },
      paymentDetails: [
        { id: 'riyad_iban', label: 'بنك الرياض — تحويل دولي (IBAN)', value: 'SA7620000003025476669940', note: 'تحويل بنكي دولي عبر الآيبان' }
      ]
    }
  };

  const PAYMENT_WHATSAPP = '201096808278';

  function detectCountryOffline() {
    try {
      const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').toLowerCase();
      if (tz.includes('cairo')) return 'EG';
      if (tz.includes('riyadh')) return 'SA';
      if (tz.includes('dubai')) return 'AE';
      if (tz.includes('kuwait')) return 'KW';
      if (tz.includes('qatar')) return 'QA';
      if (tz.includes('bahrain')) return 'BH';
      if (tz.includes('muscat')) return 'OM';
      if (tz.includes('amman')) return 'JO';
    } catch (e) {}

    try {
      const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']).join(',').toUpperCase();
      const map = ['EG', 'SA', 'AE', 'KW', 'QA', 'BH', 'OM', 'JO'];
      for (const code of map) {
        if (langs.includes('-' + code) || langs.includes('_' + code)) return code;
      }
    } catch (e) {}

    return 'EG';
  }

  async function detectCountryOnline() {
    if (!navigator.onLine || location.protocol === 'file:') return null;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2500);
      const res = await fetch('https://ipapi.co/country/', { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) return null;
      const code = (await res.text()).trim().toUpperCase();
      if (COUNTRY_PROFILES[code]) return code;
      if (code.length === 2) return 'INTL';
    } catch (e) {}
    return null;
  }

  function getCountryProfile(code) {
    return COUNTRY_PROFILES[code] || COUNTRY_PROFILES.EG;
  }

  function getPlanPricing(planId, countryCode) {
    const prof = getCountryProfile(countryCode);
    if (planId === 'free') return { monthly: 0, yearly: 0, currency: prof.currency };
    const monthly = (prof.prices && prof.prices[planId]) || (planId === 'center' ? 399 : 199);
    const yearly = Number((monthly * 11).toFixed(2));
    return { monthly, yearly, currency: prof.currency };
  }

  const DEFAULT_SETTINGS = {
    id: 'shop_settings',
    shopCode: 'SH-1001',
    shopName: '',
    phone: '',
    area: '',
    address: '',
    workingHours: 'يومياً من 10 صباحاً حتى 10 مساءً',
    countryIso: detectCountryOffline(),
    countryLockedByUser: false,
    currency: getCountryProfile(detectCountryOffline()).currency,
    countryCode: getCountryProfile(detectCountryOffline()).dial,
    terms: '1. يرجى الاحتفاظ بالإيصال وكود الاستلام لتسليم الجهاز.\n2. المحل غير مسؤول عن الأجهزة بعد 30 يوماً من الإبلاغ بالجاهزية.\n3. الضمان يشمل القطعة المستبدلة فقط ولا يشمل الكسر أو السوائل.',
    logo: '',
    ownerPin: '',
    plan: 'free',
    billingCycle: 'monthly', // monthly | yearly
    subscriptionStatus: 'free', // free | trial | active | expired
    trialUsed: false,
    trialEndsAt: null,
    paidEndsAt: null,
    freeMonthlyLimit: 30,
    proMonthlyLimit: 300,
    proInventoryLimit: 30,
    proCommissionTechLimit: 3,
    freeBranchLimit: 1,
    proBranchLimit: 3,
    techCommissionPct: 15,
    branches: [
      { id: 'br_main', name: 'الفرع الرئيسي', address: '', phone: '' }
    ],
    technicians: [],
    ownerFullName: '',
    ownerEmail: '',
    commercialReg: '',
    taxCard: '',
    businessLicense: '',
    ticketCounter: 1000
  };

  const PLANS_CATALOG = {
    free: {
      id: 'free',
      name: 'الباقة المجانية',
      shortBadge: '',
      monthlyLimit: 30,
      branchLimit: 1,
      monthlyPrice: 0,
      yearlyPrice: 0,
      features: [
        'من 1 حتى 30 جهاز شهرياً (فرع واحد فقط)',
        '🔧 مخزن البضاعة غير المعروضة للبيع (قطع الغيار الداخلية) مجاناً',
        'استلام الأجهزة وإيصال PDF + واتساب + عدّاد العميل',
        'إدارة الفنيين + علامة مائية أسفل الإيصال (المتجر المعروض للبيع بالباقات المدفوعة)'
      ]
    },
    shop: {
      id: 'shop',
      name: 'الباقة البرو (PRO)',
      shortBadge: 'PRO',
      monthlyLimit: 300,
      branchLimit: 3,
      monthlyPrice: 199,
      yearlyPrice: 199 * 11, // 11 months price = 1 month FREE
      popular: true,
      features: [
        'حتى 300 جهاز شهرياً + حتى 3 فروع 🏢',
        '🛍️ فتح مخزن البضاعة المعروضة للبيع + متجر المحل للعملاء',
        'طباعة حرارية (80mm) و A4 بشعارك بدون علامة مائية',
        'تصوير الجهاز عند الاستلام + رسم نقش الشاشة + الضمان',
        'حساب صافي الربح والمصاريف والموردين (يوم/شهر/سنة)',
        '👨‍🔧 تقارير أداء وعمولات الفنيين (حتى 3 فنيين)'
      ]
    },
    center: {
      id: 'center',
      name: 'الباقة الألترا (ULTRA)',
      shortBadge: 'ULTRA',
      monthlyLimit: Infinity,
      branchLimit: Infinity,
      monthlyPrice: 399,
      yearlyPrice: 399 * 11, // 11 months price = 1 month FREE
      features: [
        'عدد غير محدود من الأجهزة شهرياً (∞)',
        '🏢 عدد غير محدود من الفروع (∞) بتقارير منفصلة',
        '🛍️ مخزن البضاعة المعروضة للبيع والداخلية بأصناف غير محدودة (∞)',
        '👨‍🔧 أداء وعمولات الفنيين لعدد غير محدود من الفنيين (∞)',
        '📊 تصدير تقارير الأرباح والأجهزة إلى Excel بضغطة',
        'نسخ احتياطي سحابي + أولوية دعم VIP'
      ]
    }
  };

  // =========================================================
  // SPONSORED ADS SYSTEM (إعلانات صيانتي الممولة — صور وفيديو)
  // =========================================================
  const AD_PACKAGES = [
    {
      id: 'starter_3d',
      name: 'باقة البداية السريعة',
      nameEn: 'Starter Quick Package',
      badge: 'إعلان ممول',
      badgeEn: 'Sponsored',
      durationDays: 3,
      maxDurationSec: 15,
      intervalMinutes: 120,
      intervalLabel: 'يُعرض كل ساعتين',
      intervalLabelEn: 'Shown every 2 hours',
      priority: 1,
      prices: { EG: 150, SA: 29, AE: 29, KW: 2.5, QA: 29, BH: 2.9, OM: 2.9, JO: 5, INTL: 7 },
      features: [
        '🎬 مدة الإعلان (صورة أو فيديو): حتى 15 ثانية كحد أقصى',
        '⏱️ وتيرة العرض: يظهر الإعلان مرة كل ساعتين لمدة 3 أيام',
        'زر تواصل مباشر (واتساب / اتصال / موقع / متجر صيانتي)',
        'عداد مشاهدات ونقرات + مراجعة رسمية خلال ساعة بحد أقصى'
      ],
      featuresEn: [
        '🎬 Ad duration (Image or Video): up to 15 seconds max',
        '⏱️ Frequency: displays once every 2 hours for 3 days',
        'Direct CTA button (WhatsApp / Call / Website / Siyanati Store)',
        'Live views & clicks counter + official review within 1 hour max'
      ]
    },
    {
      id: 'featured_7d',
      name: 'الباقة الأسبوعية الذهبية',
      nameEn: 'Gold Weekly Package',
      badge: 'إعلان مميز ⭐',
      badgeEn: 'Featured ⭐',
      durationDays: 7,
      maxDurationSec: 30,
      intervalMinutes: 90,
      intervalLabel: 'يُعرض كل ساعة ونصف',
      intervalLabelEn: 'Shown every 1.5 hours',
      priority: 2,
      popular: true,
      prices: { EG: 299, SA: 59, AE: 59, KW: 4.9, QA: 59, BH: 5.9, OM: 5.9, JO: 10, INTL: 14 },
      features: [
        '🎬 مدة الإعلان (صورة أو فيديو): حتى 30 ثانية كحد أقصى',
        '⏱️ وتيرة العرض: يظهر الإعلان كل ساعة ونصف لمدة 7 أيام',
        'شارة «إعلان مميز ⭐» + أولوية عرض مضاعفة أمام المستخدمين',
        'استهداف ذكي حسب الدولة والجمهور (عملاء / محلات / الجميع)',
        'متابعة حالة الإعلان وإحصائيات المشاهدات والنقرات بكود خاص'
      ],
      featuresEn: [
        '🎬 Ad duration (Image or Video): up to 30 seconds max',
        '⏱️ Frequency: displays once every 1.5 hours for 7 days',
        'Featured ⭐ badge + boosted display priority',
        'Smart targeting by country & audience (Customers / Shops / All)',
        'Real-time status & performance tracking via unique Ad Code'
      ]
    },
    {
      id: 'vip_30d',
      name: 'الباقة الشهرية VIP',
      nameEn: 'VIP Monthly Package',
      badge: 'راعي رسمي 👑',
      badgeEn: 'Official VIP 👑',
      durationDays: 30,
      maxDurationSec: 60,
      intervalMinutes: 60,
      intervalLabel: 'يُعرض كل ساعة',
      intervalLabelEn: 'Shown every 1 hour',
      priority: 3,
      vip: true,
      prices: { EG: 899, SA: 169, AE: 169, KW: 14.5, QA: 169, BH: 16.9, OM: 16.9, JO: 29, INTL: 39 },
      features: [
        '✨ تشمل كافة مميزات الباقة الثانية + مضاعفة المدة والتكرار:',
        '🎬 مدة الإعلان (فيديو HD أو صورة): دقيقة كاملة (60 ثانية)',
        '⏱️ وتيرة العرض الأعلى: يظهر الإعلان كل ساعة كاملة لمدة 30 يوماً',
        '👑 إطار ذهبي فاخر متحرك + شارة «راعي رسمي 👑» وأولوية ظهور قصوى',
        '🎟️ إمكانية إضافة كود خصم VIP قابل للنسخ المباشر داخل بطاقة الإعلان',
        '⚡ أولوية قصوى في المراجعة + تقرير نسبة التفاعل (CTR%) + توفير 40%'
      ],
      featuresEn: [
        '✨ Includes ALL Gold Weekly features PLUS doubled time & reach:',
        '🎬 Ad duration (HD Video or Image): full 1 minute (60 seconds)',
        '⏱️ Highest frequency: displays every 1 hour for 30 full days',
        '👑 Animated luxury gold border + Official VIP 👑 badge & top priority',
        '🎟️ Exclusive one-click copyable VIP Promo Code inside the ad card',
        '⚡ VIP priority review + CTR% engagement report + 40% savings'
      ]
    }
  ];

  const AD_CTA_TYPES = [
    { id: 'whatsapp', label: 'محادثة واتساب مباشرة', labelEn: 'Direct WhatsApp Chat', placeholder: 'مثال: 201096808278 أو 966551234567', btnText: 'تواصل واتساب 💬', btnTextEn: 'WhatsApp 💬' },
    { id: 'phone', label: 'اتصال هاتفي مباشر', labelEn: 'Direct Phone Call', placeholder: 'مثال: +201096808278', btnText: 'اتصل الآن 📞', btnTextEn: 'Call Now 📞' },
    { id: 'url', label: 'زيارة موقع أو متجر إلكتروني', labelEn: 'Visit Website / Online Store', placeholder: 'https://example.com', btnText: 'زيارة الرابط 🌐', btnTextEn: 'Visit Link 🌐' },
    { id: 'shop', label: 'فتح متجرك داخل صيانتي (كود المحل)', labelEn: 'Open Your Siyanati Store (Shop Code)', placeholder: 'مثال: SH-1001', btnText: 'تصفح المتجر 🏪', btnTextEn: 'Open Store 🏪' }
  ];

  const AD_AUDIENCES = [
    { id: 'all', label: 'الجميع (عملاء + أصحاب محلات + فنيين)', labelEn: 'Everyone (Customers + Shops + Technicians)' },
    { id: 'customers', label: 'العملاء العاديون فقط (باحثون عن الصيانة والشراء)', labelEn: 'Regular Customers Only' },
    { id: 'shops', label: 'أصحاب المحلات والفنيون فقط (موردين وجملة)', labelEn: 'Repair Shops & Technicians Only (B2B)' }
  ];

  const ADS_KEY = 'siyanati_sponsored_ads_v1';
  const AD_COUNTER_KEY = 'siyanati_ad_counter_v1';
  const AD_SCHED_KEY = 'siyanati_ad_schedule_v1';

  function getAdPackage(pkgId) {
    return AD_PACKAGES.find((p) => p.id === pkgId) || AD_PACKAGES[1];
  }

  function getAdPackagePrice(pkgId, countryCode, billingCycle) {
    const pkg = getAdPackage(pkgId);
    const prof = getCountryProfile(countryCode);
    const cycle = billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const monthlyPrice = (pkg.prices && pkg.prices[prof.code]) || pkg.prices.EG;
    const yearlyPrice = Math.round(monthlyPrice * 12 * 0.8); // 20% savings on yearly plan
    const price = cycle === 'yearly' ? yearlyPrice : monthlyPrice;
    const durationDays = cycle === 'yearly' ? 365 : 30;
    return {
      price,
      monthlyPrice,
      yearlyPrice,
      billingCycle: cycle,
      currency: prof.currency,
      durationDays,
      maxDurationSec: pkg.maxDurationSec,
      intervalMinutes: pkg.intervalMinutes,
      pkg
    };
  }

  function getAds() {
    try {
      const raw = localStorage.getItem(ADS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  }

  function saveAdsList(list) {
    try { localStorage.setItem(ADS_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function nextAdCode() {
    let counter = 1000;
    try {
      counter = Number(localStorage.getItem(AD_COUNTER_KEY)) || 1000;
    } catch (e) {}
    getAds().forEach((a) => {
      const m = String(a.adCode || '').match(/(\d+)$/);
      if (m) counter = Math.max(counter, Number(m[1]));
    });
    const next = counter + 1;
    try { localStorage.setItem(AD_COUNTER_KEY, String(next)); } catch (e) {}
    return 'AD-' + next;
  }

  function saveAd(ad) {
    const list = getAds();
    const nowIso = new Date().toISOString();
    const pkg = getAdPackage(ad.packageId);
    const rec = Object.assign({
      id: 'ad_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      adCode: ad.adCode || nextAdCode(),
      status: 'pending', // pending | approved | rejected | paused | expired
      mediaType: 'image', // image | video
      image: '',
      videoMediaId: '',
      videoUrl: '',
      videoDurationSec: 0,
      maxDurationSec: pkg.maxDurationSec,
      intervalMinutes: pkg.intervalMinutes,
      promoCode: '',
      impressions: 0,
      clicks: 0,
      targetCountry: 'ALL',
      targetAudience: 'all',
      ctaType: 'whatsapp',
      ctaValue: '',
      ctaLabel: '',
      reviewNote: '',
      reviewedBy: '',
      reviewedAt: null,
      startsAt: null,
      expiresAt: null,
      createdAt: nowIso,
      updatedAt: nowIso
    }, ad, { updatedAt: nowIso });
    const idx = list.findIndex((x) => x.id === rec.id);
    if (idx >= 0) list[idx] = rec;
    else list.unshift(rec);
    saveAdsList(list);
    return rec;
  }

  function deleteAd(id) {
    const target = getAds().find((x) => x.id === id);
    if (target && target.videoMediaId) {
      deleteAdMedia(target.videoMediaId).catch(() => {});
    }
    saveAdsList(getAds().filter((x) => x.id !== id));
  }

  function recordAdMetric(id, field) {
    if (field !== 'impressions' && field !== 'clicks') return;
    const list = getAds();
    const ad = list.find((x) => x.id === id);
    if (!ad) return;
    ad[field] = (Number(ad[field]) || 0) + 1;
    saveAdsList(list);
  }

  function getAdSchedule() {
    try {
      const raw = localStorage.getItem(AD_SCHED_KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch (e) {}
    return {};
  }

  function markAdDisplayed(adId) {
    if (!adId) return;
    const sched = getAdSchedule();
    sched[adId] = Date.now();
    try { localStorage.setItem(AD_SCHED_KEY, JSON.stringify(sched)); } catch (e) {}
  }

  function isAdDueNow(ad) {
    if (!ad) return false;
    const pkg = getAdPackage(ad.packageId);
    const intervalMs = (Number(ad.intervalMinutes) || pkg.intervalMinutes || 120) * 60000;
    const sched = getAdSchedule();
    const lastShown = Number(sched[ad.id]) || 0;
    if (!lastShown) return true;
    return (Date.now() - lastShown) >= intervalMs;
  }

  function getActiveAdsForDisplay(countryIso, audience) {
    const now = Date.now();
    const country = String(countryIso || '').toUpperCase();
    const aud = String(audience || 'all');
    return getAds()
      .filter((a) => {
        if (a.status !== 'approved') return false;
        if (a.expiresAt && new Date(a.expiresAt).getTime() <= now) return false;
        if (a.targetCountry && a.targetCountry !== 'ALL' && country && a.targetCountry !== country) return false;
        if (a.targetAudience && a.targetAudience !== 'all' && aud !== 'all' && a.targetAudience !== aud) return false;
        return true;
      })
      .sort((a, b) => {
        const pa = getAdPackage(a.packageId).priority || 1;
        const pb = getAdPackage(b.packageId).priority || 1;
        if (pb !== pa) return pb - pa;
        return new Date(b.reviewedAt || b.createdAt) - new Date(a.reviewedAt || a.createdAt);
      });
  }

  function getDueAdsForDisplay(countryIso, audience) {
    return getActiveAdsForDisplay(countryIso, audience).filter((a) => isAdDueNow(a));
  }

  function mergeCloudAds(cloudList) {
    if (!Array.isArray(cloudList) || !cloudList.length) return getAds();
    const list = getAds();
    cloudList.forEach((cad) => {
      if (!cad || !cad.id) return;
      const idx = list.findIndex((x) => x.id === cad.id || (cad.adCode && x.adCode === cad.adCode));
      if (idx >= 0) {
        const localUpdated = new Date(list[idx].updatedAt || 0).getTime();
        const cloudUpdated = new Date(cad.updatedAt || 0).getTime();
        if (cloudUpdated >= localUpdated) {
          list[idx] = Object.assign({}, list[idx], cad);
        }
      } else {
        list.push(cad);
      }
    });
    saveAdsList(list);
    return list;
  }

  const INVENTORY_KEY = 'siyanati_inventory_v1';
  const INV_TX_KEY = 'siyanati_inv_tx_v1';
  const STORE_ORDERS_KEY = 'siyanati_store_orders_v1';

  function normalizeInventoryItem(it) {
    return Object.assign({
      category: 'قطع غيار صيانة',
      condition: 'أصلي',
      forSale: false,
      description: '',
      warranty: '',
      photo: '',
      sku: '',
      qty: 0,
      minQty: 2,
      buyPrice: 0,
      sellPrice: 0
    }, it, {
      forSale: Boolean(it && it.forSale),
      qty: Math.max(0, Number(it && it.qty) || 0),
      minQty: Math.max(0, Number(it && it.minQty) || 0),
      buyPrice: Math.max(0, Number(it && it.buyPrice) || 0),
      sellPrice: Math.max(0, Number(it && it.sellPrice) || 0)
    });
  }

  function getInventory() {
    try {
      const raw = localStorage.getItem(INVENTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map(normalizeInventoryItem);
      }
    } catch (e) {}
    return [];
  }

  function saveInventoryList(list) {
    try { localStorage.setItem(INVENTORY_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function saveInventoryItem(item) {
    const list = getInventory();
    const rec = normalizeInventoryItem(Object.assign({
      id: 'inv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      updatedAt: new Date().toISOString()
    }, item, { updatedAt: new Date().toISOString() }));
    const idx = list.findIndex((x) => x.id === rec.id);
    if (idx >= 0) list[idx] = rec;
    else list.unshift(rec);
    saveInventoryList(list);
    return rec;
  }

  function deleteInventoryItem(id) {
    saveInventoryList(getInventory().filter((x) => x.id !== id));
  }

  function getInventoryTransactions() {
    try {
      const raw = localStorage.getItem(INV_TX_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  }

  function saveInventoryTransactionsList(list) {
    try { localStorage.setItem(INV_TX_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function addInventoryTransaction(tx) {
    const list = getInventoryTransactions();
    const nowIso = new Date().toISOString();
    const rec = Object.assign({
      id: 'itx_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      type: 'sale', // 'sale' | 'purchase'
      qty: 1,
      unitPrice: 0,
      unitCost: 0,
      totalAmount: 0,
      profit: 0,
      counterparty: '',
      paymentMethod: 'كاش',
      note: '',
      date: nowIso.slice(0, 10),
      at: nowIso
    }, tx);
    list.unshift(rec);
    saveInventoryTransactionsList(list);
    return rec;
  }

  function deleteInventoryTransaction(id) {
    saveInventoryTransactionsList(getInventoryTransactions().filter((x) => x.id !== id));
  }

  function getStoreOrders() {
    try {
      const raw = localStorage.getItem(STORE_ORDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  }

  function saveStoreOrdersList(list) {
    try { localStorage.setItem(STORE_ORDERS_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function addStoreOrder(order) {
    const list = getStoreOrders();
    const nowIso = new Date().toISOString();
    const rec = Object.assign({
      id: 'ord_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      status: 'pending', // 'pending' | 'completed' | 'cancelled'
      at: nowIso
    }, order);
    list.unshift(rec);
    saveStoreOrdersList(list);
    return rec;
  }

  function updateStoreOrderStatus(id, status) {
    const list = getStoreOrders();
    const ord = list.find((x) => x.id === id);
    if (!ord) return null;
    ord.status = status;
    ord.updatedAt = new Date().toISOString();
    saveStoreOrdersList(list);
    return ord;
  }

  const SUPPLIERS_KEY = 'siyanati_suppliers_v1';

  function getSuppliers() {
    try {
      const raw = localStorage.getItem(SUPPLIERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  }

  function saveSuppliersList(list) {
    try { localStorage.setItem(SUPPLIERS_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function saveSupplier(sup) {
    const list = getSuppliers();
    const rec = Object.assign({
      id: 'sup_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      transactions: []
    }, sup);
    const idx = list.findIndex((x) => x.id === rec.id);
    if (idx >= 0) list[idx] = rec;
    else list.unshift(rec);
    saveSuppliersList(list);
    return rec;
  }

  function deleteSupplier(id) {
    saveSuppliersList(getSuppliers().filter((x) => x.id !== id));
  }

  function addSupplierTransaction(supplierId, tx) {
    const list = getSuppliers();
    const sup = list.find((x) => x.id === supplierId);
    if (!sup) return null;
    sup.transactions = sup.transactions || [];
    sup.transactions.unshift(Object.assign({
      id: 'st_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      date: new Date().toISOString().slice(0, 10)
    }, tx));
    saveSuppliersList(list);
    return sup;
  }

  function deleteSupplierTransaction(supplierId, txId) {
    const list = getSuppliers();
    const sup = list.find((x) => x.id === supplierId);
    if (!sup) return;
    sup.transactions = (sup.transactions || []).filter((t) => t.id !== txId);
    saveSuppliersList(list);
  }

  function clearSuppliers() {
    saveSuppliersList([]);
  }

  // =========================================================
  // 5-DEVELOPER ACCOUNTS & SMART SECURITY STORE
  // =========================================================
  const ADMIN_STORAGE_KEY = 'siyanati_super_admin_v1';
  const DEV_LOCK_KEY = 'siyanati_dev_lockout_v1';
  const MAX_DEVELOPERS = 5;
  const PRIMARY_DEV_ID = 'dev_primary_1';
  const PRIMARY_DEV_EMAIL = 'mahelm311@gmail.com';
  const PRIMARY_DEV_HASH = 'dab690494643a54fd7f010114d980e377b5a342770e8007d00e0659ee8603594';
  const LOCKOUT_MAX_ATTEMPTS = 5;
  const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

  function createPrimaryDeveloper(existing) {
    return {
      id: PRIMARY_DEV_ID,
      slot: 1,
      name: (existing && existing.name) || 'د. محمود رأفت',
      title: 'المطور الرئيسي ومالك المنصة',
      email: PRIMARY_DEV_EMAIL,
      passwordHash: (existing && existing.passwordHash) || PRIMARY_DEV_HASH,
      isPrimary: true,
      active: true,
      totpSecret: (existing && existing.totpSecret) || '',
      permissions: { shops: true, customers: true, permissions: true, ads: true },
      createdAt: (existing && existing.createdAt) || '2026-01-01T00:00:00.000Z',
      lastLoginAt: (existing && existing.lastLoginAt) || null
    };
  }

  function normalizeAdminStore(raw) {
    const src = (raw && typeof raw === 'object') ? raw : {};
    const rawDevs = Array.isArray(src.developers) ? src.developers : [];
    const existingPrimary = rawDevs.find((d) => d && (d.isPrimary || d.id === PRIMARY_DEV_ID || String(d.email || '').toLowerCase() === PRIMARY_DEV_EMAIL));
    const primary = createPrimaryDeveloper(existingPrimary);

    const others = [];
    rawDevs.forEach((d) => {
      if (!d || d.isPrimary || d.id === PRIMARY_DEV_ID) return;
      const email = String(d.email || '').trim().toLowerCase();
      if (!email || email === PRIMARY_DEV_EMAIL) return;
      if (others.some((o) => o.email === email)) return;
      if (others.length >= MAX_DEVELOPERS - 1) return;
      others.push({
        id: d.id || ('dev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5)),
        slot: others.length + 2,
        name: String(d.name || 'مطور مشارك').trim(),
        title: String(d.title || 'مطور مراقبة وإدارة').trim(),
        email,
        passwordHash: String(d.passwordHash || ''),
        isPrimary: false,
        active: d.active !== false,
        totpSecret: String(d.totpSecret || ''),
        permissions: {
          shops: !d.permissions || d.permissions.shops !== false,
          customers: !d.permissions || d.permissions.customers !== false,
          ads: !d.permissions || d.permissions.ads !== false,
          permissions: false // ONLY primary developer controls developer slots
        },
        createdAt: d.createdAt || new Date().toISOString(),
        lastLoginAt: d.lastLoginAt || null
      });
    });

    const cleanShops = (Array.isArray(src.shops) ? src.shops : [])
      .filter((s) => s && !String(s.id || '').startsWith('shop_demo_'));

    const normalized = {
      schemaVersion: 9,
      shopCodeCounter: Math.max(1000, Number(src.shopCodeCounter) || 1000),
      developers: [primary, ...others],
      auditLog: Array.isArray(src.auditLog) ? src.auditLog.slice(0, 120) : [],
      shops: cleanShops
    };
    return normalized;
  }

  function getAdminStore() {
    try {
      const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const norm = normalizeAdminStore(parsed);
        if (!parsed || parsed.schemaVersion !== 9 || parsed.adminPassword) {
          saveAdminStore(norm);
        }
        return norm;
      }
    } catch (e) {}
    const initial = normalizeAdminStore({});
    saveAdminStore(initial);
    return initial;
  }

  function saveAdminStore(store) {
    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  function isPrimaryDeveloper(devOrEmail) {
    if (!devOrEmail) return false;
    if (typeof devOrEmail === 'object') {
      return Boolean(devOrEmail.isPrimary) && String(devOrEmail.email || '').toLowerCase() === PRIMARY_DEV_EMAIL;
    }
    return String(devOrEmail).trim().toLowerCase() === PRIMARY_DEV_EMAIL;
  }

  function findDeveloperByEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    if (!clean) return null;
    const store = getAdminStore();
    return (store.developers || []).find((d) => String(d.email || '').toLowerCase() === clean) || null;
  }

  function findDeveloperById(id) {
    if (!id) return null;
    const store = getAdminStore();
    return (store.developers || []).find((d) => d.id === id) || null;
  }

  function getDevLockout() {
    try {
      const raw = localStorage.getItem(DEV_LOCK_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        const now = Date.now();
        if (data.lockedUntil && data.lockedUntil > now) {
          return {
            locked: true,
            remainingMs: data.lockedUntil - now,
            attempts: Number(data.attempts) || LOCKOUT_MAX_ATTEMPTS
          };
        }
        if (data.lockedUntil && data.lockedUntil <= now) {
          localStorage.removeItem(DEV_LOCK_KEY);
          return { locked: false, remainingMs: 0, attempts: 0 };
        }
        return { locked: false, remainingMs: 0, attempts: Number(data.attempts) || 0 };
      }
    } catch (e) {}
    return { locked: false, remainingMs: 0, attempts: 0 };
  }

  function recordDevLoginFailure(email) {
    const cur = getDevLockout();
    const attempts = (cur.attempts || 0) + 1;
    const lockedUntil = attempts >= LOCKOUT_MAX_ATTEMPTS ? (Date.now() + LOCKOUT_DURATION_MS) : 0;
    try {
      localStorage.setItem(DEV_LOCK_KEY, JSON.stringify({ attempts, lockedUntil }));
    } catch (e) {}
    addDevAuditLog({
      type: lockedUntil ? 'lockout' : 'login_failed',
      actorEmail: String(email || 'غير معروف').trim().toLowerCase(),
      summary: lockedUntil
        ? `تم قفل بوابة المطورين لمدة 15 دقيقة بعد ${attempts} محاولات فاشلة`
        : `محاولة دخول فاشلة (${attempts}/${LOCKOUT_MAX_ATTEMPTS})`
    });
    return { attempts, locked: Boolean(lockedUntil), remainingMs: lockedUntil ? LOCKOUT_DURATION_MS : 0 };
  }

  function clearDevLoginFailures() {
    try { localStorage.removeItem(DEV_LOCK_KEY); } catch (e) {}
  }

  function addDevAuditLog(entry) {
    const store = getAdminStore();
    store.auditLog = store.auditLog || [];
    store.auditLog.unshift(Object.assign({
      id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      type: 'info',
      actorEmail: '',
      actorName: '',
      summary: '',
      at: new Date().toISOString()
    }, entry));
    if (store.auditLog.length > 120) store.auditLog = store.auditLog.slice(0, 120);
    saveAdminStore(store);
  }

  function verifyDeveloperCredentials(email, password) {
    const lock = getDevLockout();
    if (lock.locked) return { ok: false, reason: 'locked', lockout: lock };
    const cleanEmail = String(email || '').trim().toLowerCase();
    const dev = findDeveloperByEmail(cleanEmail);
    const sec = global.SiyanatiSecurity;
    if (!dev || !sec) {
      return { ok: false, reason: 'invalid', lockout: recordDevLoginFailure(cleanEmail) };
    }
    if (!dev.active) {
      addDevAuditLog({ type: 'blocked', actorEmail: cleanEmail, actorName: dev.name, summary: 'محاولة دخول لحساب مطور موقوف' });
      return { ok: false, reason: 'suspended' };
    }
    const candidateHash = sec.hashDevPassword(password);
    if (candidateHash !== dev.passwordHash) {
      return { ok: false, reason: 'invalid', lockout: recordDevLoginFailure(cleanEmail) };
    }
    return { ok: true, developer: dev };
  }

  function markDeveloperLoggedIn(devId) {
    const store = getAdminStore();
    const dev = (store.developers || []).find((d) => d.id === devId);
    if (!dev) return;
    dev.lastLoginAt = new Date().toISOString();
    saveAdminStore(store);
    clearDevLoginFailures();
    addDevAuditLog({
      type: 'login_success',
      actorEmail: dev.email,
      actorName: dev.name,
      summary: `تسجيل دخول ناجح إلى لوحة المطورين (${dev.isPrimary ? 'المطور الرئيسي' : 'مطور مشارك'})`
    });
  }

  function saveDeveloperSlot(actorEmail, payload) {
    if (!isPrimaryDeveloper(actorEmail)) {
      throw new Error('هذه الصلاحية محصورة فقط في المطور الرئيسي (د. محمود رأفت)');
    }
    const store = getAdminStore();
    const sec = global.SiyanatiSecurity;
    const targetId = payload.id || '';
    const existing = targetId ? store.developers.find((d) => d.id === targetId) : null;

    if (existing && existing.isPrimary) {
      // Only allow primary developer to update own display name or password/2FA (never email or role!)
      if (payload.name && payload.name.trim()) existing.name = payload.name.trim();
      if (payload.newPassword && payload.newPassword.length >= 6) {
        existing.passwordHash = sec.hashDevPassword(payload.newPassword);
      }
      saveAdminStore(store);
      addDevAuditLog({
        type: 'dev_updated',
        actorEmail: PRIMARY_DEV_EMAIL,
        actorName: existing.name,
        summary: 'تحديث بيانات أمان حساب المطور الرئيسي'
      });
      return existing;
    }

    const email = String(payload.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('يرجى إدخال بريد إلكتروني صحيح للمطور');
    }
    if (email === PRIMARY_DEV_EMAIL) {
      throw new Error('لا يمكن استخدام بريد المطور الرئيسي في خانة أخرى');
    }
    const dup = store.developers.find((d) => d.email.toLowerCase() === email && d.id !== targetId);
    if (dup) {
      throw new Error('هذا البريد الإلكتروني مسجل بالفعل لمطور آخر');
    }

    if (existing) {
      existing.name = String(payload.name || existing.name).trim();
      existing.title = String(payload.title || existing.title || 'مطور مراقبة وإدارة').trim();
      existing.email = email;
      existing.active = payload.active !== false;
      existing.permissions = {
        shops: Boolean(payload.permissions && payload.permissions.shops),
        customers: Boolean(payload.permissions && payload.permissions.customers),
        ads: Boolean(payload.permissions && payload.permissions.ads),
        permissions: false
      };
      if (payload.newPassword) {
        if (payload.newPassword.length < 6) throw new Error('كلمة المرور يجب ألا تقل عن 6 أحرف');
        existing.passwordHash = sec.hashDevPassword(payload.newPassword);
      }
      saveAdminStore(store);
      addDevAuditLog({
        type: 'dev_updated',
        actorEmail: PRIMARY_DEV_EMAIL,
        actorName: 'د. محمود رأفت',
        summary: `تعديل حساب المطور: ${existing.name} (${existing.email})`
      });
      return existing;
    }

    if (store.developers.length >= MAX_DEVELOPERS) {
      throw new Error(`تم الوصول للحد الأقصى (${MAX_DEVELOPERS} مطورين)`);
    }
    if (!payload.newPassword || payload.newPassword.length < 6) {
      throw new Error('يرجى تعيين كلمة مرور قوية (6 أحرف على الأقل) للمطور الجديد');
    }
    const usedSlots = new Set(store.developers.map((d) => d.slot));
    let nextSlot = 2;
    while (usedSlots.has(nextSlot) && nextSlot <= MAX_DEVELOPERS) nextSlot++;
    const rec = {
      id: 'dev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      slot: nextSlot,
      name: String(payload.name || 'مطور مشارك').trim(),
      title: String(payload.title || 'مطور مراقبة وإدارة').trim(),
      email,
      passwordHash: sec.hashDevPassword(payload.newPassword),
      isPrimary: false,
      active: payload.active !== false,
      totpSecret: '',
      permissions: {
        shops: !payload.permissions || Boolean(payload.permissions.shops),
        customers: !payload.permissions || Boolean(payload.permissions.customers),
        ads: !payload.permissions || Boolean(payload.permissions.ads),
        permissions: false
      },
      createdAt: new Date().toISOString(),
      lastLoginAt: null
    };
    store.developers.push(rec);
    saveAdminStore(store);
    addDevAuditLog({
      type: 'dev_added',
      actorEmail: PRIMARY_DEV_EMAIL,
      actorName: 'د. محمود رأفت',
      summary: `إضافة مطور جديد في الخانة ${rec.slot}: ${rec.name} (${rec.email})`
    });
    return rec;
  }

  function deleteDeveloperSlot(actorEmail, devId) {
    if (!isPrimaryDeveloper(actorEmail)) {
      throw new Error('هذه الصلاحية محصورة فقط في المطور الرئيسي (د. محمود رأفت)');
    }
    const store = getAdminStore();
    const target = store.developers.find((d) => d.id === devId);
    if (!target) return false;
    if (target.isPrimary || target.id === PRIMARY_DEV_ID || target.email.toLowerCase() === PRIMARY_DEV_EMAIL) {
      throw new Error('لا يمكن حذف حساب المطور الرئيسي إطلاقاً');
    }
    store.developers = store.developers.filter((d) => d.id !== devId);
    saveAdminStore(store);
    addDevAuditLog({
      type: 'dev_deleted',
      actorEmail: PRIMARY_DEV_EMAIL,
      actorName: 'د. محمود رأفت',
      summary: `حذف حساب المطور: ${target.name} (${target.email})`
    });
    return true;
  }

  function updateDeveloperTotp(actorEmail, targetDevId, totpSecret) {
    const store = getAdminStore();
    const actor = findDeveloperByEmail(actorEmail);
    const target = store.developers.find((d) => d.id === targetDevId);
    if (!actor || !target) throw new Error('حساب المطور غير موجود');
    if (target.isPrimary && !isPrimaryDeveloper(actorEmail)) {
      throw new Error('لا يمكن لأي مطور التعديل على حساب د. محمود رأفت');
    }
    if (!isPrimaryDeveloper(actorEmail) && actor.id !== target.id) {
      throw new Error('لا يمكنك تعديل أمان حساب مطور آخر');
    }
    target.totpSecret = String(totpSecret || '').trim().toUpperCase();
    saveAdminStore(store);
    addDevAuditLog({
      type: 'totp_changed',
      actorEmail: actor.email,
      actorName: actor.name,
      summary: target.totpSecret
        ? `تفعيل التحقق الثنائي (Google Authenticator) لحساب ${target.email}`
        : `إيقاف التحقق الثنائي لحساب ${target.email}`
    });
    return target;
  }

  function nextSequentialShopCode() {
    const store = getAdminStore();
    let maxNum = Number(store.shopCodeCounter) || 1000;
    (store.shops || []).forEach((s) => {
      const m = String(s.shopCode || '').match(/(\d+)$/);
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    });
    const next = maxNum + 1;
    store.shopCodeCounter = next;
    saveAdminStore(store);
    return 'SH-' + next;
  }

  function addShopReview(shopCode, review) {
    const store = getAdminStore();
    const code = String(shopCode || '').trim().toUpperCase();
    const shop = (store.shops || []).find((s) => String(s.shopCode || '').toUpperCase() === code);
    if (!shop) return null;
    shop.reviews = shop.reviews || [];
    shop.reviews.unshift(review);
    const prevCount = Number(shop.ratingCount) || 0;
    const prevAvg = Number(shop.ratingAvg) || 0;
    const newCount = prevCount + 1;
    const newAvg = Number((((prevAvg * prevCount) + Number(review.stars || 5)) / newCount).toFixed(1));
    shop.ratingCount = newCount;
    shop.ratingAvg = newAvg;
    saveAdminStore(store);
    return shop;
  }

  function getShopPublicProducts(shopCode, localShopCode, localEffectivePlan) {
    const code = String(shopCode || '').trim().toUpperCase();
    const localCode = String(localShopCode || 'SH-1001').trim().toUpperCase();
    if (code === localCode) {
      if (localEffectivePlan === 'free') return [];
      return getInventory()
        .filter((it) => Boolean(it.forSale))
        .map((it) => ({
          id: it.id,
          name: it.name,
          category: it.category || 'أخرى',
          condition: it.condition || 'جديد',
          sellPrice: Number(it.sellPrice) || 0,
          qty: Math.max(0, Number(it.qty) || 0),
          warranty: it.warranty || '',
          description: it.description || '',
          photo: it.photo || ''
        }));
    }
    const store = getAdminStore();
    const sh = (store.shops || []).find((s) => String(s.shopCode || '').toUpperCase() === code);
    if (sh && sh.plan === 'free') return [];
    if (sh && Array.isArray(sh.forSaleProducts) && sh.forSaleProducts.length) {
      return sh.forSaleProducts.filter((p) => p.forSale !== false);
    }
    return [];
  }

  let dbInstance = null;
  let useLocalStorage = false;

  function loadLS() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { tickets: [], expenses: [], settings: Object.assign({}, DEFAULT_SETTINGS) };
  }

  function saveLS(data) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('LocalStorage write failed:', e);
    }
  }

  function init() {
    return new Promise((resolve) => {
      if (!global.indexedDB) {
        useLocalStorage = true;
        resolve();
        return;
      }
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('tickets')) {
            db.createObjectStore('tickets', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('expenses')) {
            db.createObjectStore('expenses', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('settings')) {
            db.createObjectStore('settings', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('ad_media')) {
            db.createObjectStore('ad_media', { keyPath: 'id' });
          }
        };
        req.onsuccess = (e) => {
          dbInstance = e.target.result;
          resolve();
        };
        req.onerror = () => {
          useLocalStorage = true;
          resolve();
        };
      } catch (err) {
        useLocalStorage = true;
        resolve();
      }
    });
  }

  function txPromise(storeName, mode, fn) {
    return new Promise((resolve, reject) => {
      const tx = dbInstance.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const req = fn(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getSettings() {
    if (useLocalStorage) {
      const data = loadLS();
      return Object.assign({}, DEFAULT_SETTINGS, data.settings || {});
    }
    const res = await txPromise('settings', 'readonly', (s) => s.get('shop_settings'));
    return Object.assign({}, DEFAULT_SETTINGS, res || {});
  }

  async function saveSettings(settings) {
    const merged = Object.assign({}, DEFAULT_SETTINGS, settings, { id: 'shop_settings' });
    if (useLocalStorage) {
      const data = loadLS();
      data.settings = merged;
      saveLS(data);
      return merged;
    }
    await txPromise('settings', 'readwrite', (s) => s.put(merged));
    return merged;
  }

  async function getTickets() {
    let list;
    if (useLocalStorage) {
      list = loadLS().tickets || [];
    } else {
      list = (await txPromise('tickets', 'readonly', (s) => s.getAll())) || [];
    }
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async function getTicket(id) {
    if (useLocalStorage) {
      return (loadLS().tickets || []).find((t) => t.id === id) || null;
    }
    return (await txPromise('tickets', 'readonly', (s) => s.get(id))) || null;
  }

  async function saveTicket(ticket) {
    const now = new Date().toISOString();
    const record = Object.assign({}, ticket, { updatedAt: now });
    if (!record.createdAt) record.createdAt = now;
    if (useLocalStorage) {
      const data = loadLS();
      const idx = data.tickets.findIndex((t) => t.id === record.id);
      if (idx >= 0) data.tickets[idx] = record;
      else data.tickets.push(record);
      saveLS(data);
      return record;
    }
    await txPromise('tickets', 'readwrite', (s) => s.put(record));
    return record;
  }

  async function deleteTicket(id) {
    if (useLocalStorage) {
      const data = loadLS();
      data.tickets = data.tickets.filter((t) => t.id !== id);
      saveLS(data);
      return;
    }
    await txPromise('tickets', 'readwrite', (s) => s.delete(id));
  }

  async function nextTicketNumber() {
    const settings = await getSettings();
    const next = (Number(settings.ticketCounter) || 1000) + 1;
    settings.ticketCounter = next;
    await saveSettings(settings);
    return 'SR-' + next;
  }

  async function getExpenses() {
    let list;
    if (useLocalStorage) {
      list = loadLS().expenses || [];
    } else {
      list = (await txPromise('expenses', 'readonly', (s) => s.getAll())) || [];
    }
    return list.sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  async function saveExpense(expense) {
    const record = Object.assign({ id: 'exp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6) }, expense);
    if (useLocalStorage) {
      const data = loadLS();
      const idx = data.expenses.findIndex((e) => e.id === record.id);
      if (idx >= 0) data.expenses[idx] = record;
      else data.expenses.push(record);
      saveLS(data);
      return record;
    }
    await txPromise('expenses', 'readwrite', (s) => s.put(record));
    return record;
  }

  async function deleteExpense(id) {
    if (useLocalStorage) {
      const data = loadLS();
      data.expenses = data.expenses.filter((e) => e.id !== id);
      saveLS(data);
      return;
    }
    await txPromise('expenses', 'readwrite', (s) => s.delete(id));
  }

  async function clearAllData() {
    if (useLocalStorage) {
      const data = loadLS();
      data.tickets = [];
      data.expenses = [];
      saveLS(data);
      return;
    }
    await txPromise('tickets', 'readwrite', (s) => s.clear());
    await txPromise('expenses', 'readwrite', (s) => s.clear());
  }

  async function exportBackup() {
    const [settings, tickets, expenses] = await Promise.all([
      getSettings(),
      getTickets(),
      getExpenses()
    ]);
    return JSON.stringify({
      app: 'siyanati-pro',
      version: 3,
      exportedAt: new Date().toISOString(),
      settings,
      tickets,
      expenses,
      inventory: getInventory(),
      inventoryTransactions: getInventoryTransactions(),
      storeOrders: getStoreOrders(),
      suppliers: getSuppliers(),
      ads: getAds()
    }, null, 2);
  }

  async function importBackup(payload) {
    if (!payload || !Array.isArray(payload.tickets)) {
      throw new Error('ملف النسخة الاحتياطية غير صالح');
    }
    await clearAllData();
    if (payload.settings) {
      await saveSettings(payload.settings);
    }
    for (const t of payload.tickets) {
      await saveTicket(t);
    }
    for (const e of (payload.expenses || [])) {
      await saveExpense(e);
    }
    if (Array.isArray(payload.inventory)) saveInventoryList(payload.inventory);
    if (Array.isArray(payload.inventoryTransactions)) saveInventoryTransactionsList(payload.inventoryTransactions);
    if (Array.isArray(payload.storeOrders)) saveStoreOrdersList(payload.storeOrders);
    if (Array.isArray(payload.suppliers)) saveSuppliersList(payload.suppliers);
    if (Array.isArray(payload.ads)) saveAdsList(payload.ads);
  }

  // One-time production cleanup for browsers upgrading from older v7/v8 test builds
  const PROD_CLEAN_FLAG = 'siyanati_prod_v9_cleaned';
  async function purgeLegacyDemoDataOnce() {
    try {
      if (localStorage.getItem(PROD_CLEAN_FLAG) === '1') return false;
    } catch (e) {}

    // 1. Remove legacy seeded demo tickets & expenses (preserve any real user tickets)
    const tickets = await getTickets();
    for (const t of tickets) {
      if (t && String(t.id || '').startsWith('t_demo_')) {
        await deleteTicket(t.id);
      }
    }
    const expenses = await getExpenses();
    for (const e of expenses) {
      if (e && String(e.id || '').startsWith('exp_demo_')) {
        await deleteExpense(e.id);
      }
    }

    // 2. Remove legacy seeded demo inventory items
    const demoInvIds = new Set(['inv_sale_1', 'inv_sale_2', 'inv_sale_3', 'inv_sale_4', 'inv_1', 'inv_2', 'inv_3', 'inv_4']);
    const inv = getInventory();
    const cleanedInv = inv.filter((it) => it && !demoInvIds.has(it.id));
    if (cleanedInv.length !== inv.length) saveInventoryList(cleanedInv);

    // 3. Remove legacy seeded demo suppliers
    const demoSupIds = new Set(['sup_1', 'sup_2']);
    const sups = getSuppliers();
    const cleanedSups = sups.filter((s) => s && !demoSupIds.has(s.id));
    if (cleanedSups.length !== sups.length) saveSuppliersList(cleanedSups);

    // 4. Clean legacy default demo shop settings if user never customized them
    const s = await getSettings();
    if (s && s.shopName === 'مركز النور لصيانة الموبايل واللابتوب' && String(s.phone || '') === '201012345678') {
      await saveSettings(Object.assign({}, DEFAULT_SETTINGS, {
        countryIso: s.countryIso || detectCountryOffline(),
        currency: s.currency || getCountryProfile(detectCountryOffline()).currency,
        countryCode: s.countryCode || getCountryProfile(detectCountryOffline()).dial
      }));
    }

    // 5. Normalize admin store to v9 (5 developers + strip demo shops & legacy plaintext password)
    getAdminStore();

    try { localStorage.setItem(PROD_CLEAN_FLAG, '1'); } catch (e) {}
    return true;
  }

  async function seedDemoDataIfEmpty() {
    return false;
  }

  function compressImageFile(file, maxDim, quality) {
    maxDim = maxDim || 900;
    quality = quality || 0.72;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  const adMediaMemoryCache = {};

  async function saveAdMedia(id, dataUrl, mimeType) {
    if (!id || !dataUrl) return;
    adMediaMemoryCache[id] = dataUrl;
    if (useLocalStorage || !dbInstance || !dbInstance.objectStoreNames.contains('ad_media')) {
      return;
    }
    try {
      await txPromise('ad_media', 'readwrite', (s) => s.put({
        id,
        dataUrl,
        mimeType: mimeType || 'video/mp4',
        at: new Date().toISOString()
      }));
    } catch (e) {
      console.warn('saveAdMedia failed:', e);
    }
  }

  async function getAdMedia(id) {
    if (!id) return '';
    if (adMediaMemoryCache[id]) return adMediaMemoryCache[id];
    if (useLocalStorage || !dbInstance || !dbInstance.objectStoreNames.contains('ad_media')) {
      return '';
    }
    try {
      const rec = await txPromise('ad_media', 'readonly', (s) => s.get(id));
      if (rec && rec.dataUrl) {
        adMediaMemoryCache[id] = rec.dataUrl;
        return rec.dataUrl;
      }
    } catch (e) {}
    return '';
  }

  async function deleteAdMedia(id) {
    if (!id) return;
    delete adMediaMemoryCache[id];
    if (useLocalStorage || !dbInstance || !dbInstance.objectStoreNames.contains('ad_media')) return;
    try {
      await txPromise('ad_media', 'readwrite', (s) => s.delete(id));
    } catch (e) {}
  }

  function readVideoFileWithDuration(file, maxSeconds, maxSizeMB) {
    maxSeconds = Number(maxSeconds) || 15;
    maxSizeMB = Number(maxSizeMB) || 8;
    return new Promise((resolve, reject) => {
      if (!file || !String(file.type || '').startsWith('video/')) {
        reject(new Error('يرجى اختيار ملف فيديو صالح (MP4 / WebM / MOV)'));
        return;
      }
      if (file.size > maxSizeMB * 1024 * 1024) {
        reject(new Error(`حجم الفيديو كبير جداً — الحد الأقصى ${maxSizeMB} ميجابايت (أو استخدم رابط فيديو مباشر)`));
        return;
      }
      const objUrl = URL.createObjectURL(file);
      const vid = document.createElement('video');
      vid.preload = 'metadata';
      vid.muted = true;
      vid.onloadedmetadata = () => {
        const dur = Math.ceil(Number(vid.duration) || 0);
        URL.revokeObjectURL(objUrl);
        if (dur > maxSeconds + 0.5) {
          reject(new Error(`مدة الفيديو (${dur} ثانية) تتجاوز الحد الأقصى للباقة المختارة (${maxSeconds} ثانية)`));
          return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => resolve({ dataUrl: ev.target.result, durationSec: dur, mimeType: file.type });
        reader.onerror = () => reject(new Error('تعذر قراءة ملف الفيديو'));
        reader.readAsDataURL(file);
      };
      vid.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error('تعذر قراءة بيانات الفيديو — جرب صيغة MP4 أو WebM'));
      };
      vid.src = objUrl;
    });
  }

  // ==================== USER ACCOUNTS (ALL 4 INTERFACES AUTH GATE) ====================
  const LS_USER_ACCOUNTS_KEY = 'siyanati_user_accounts_v1';

  function getUserAccounts() {
    try {
      const raw = localStorage.getItem(LS_USER_ACCOUNTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveUserAccounts(list) {
    try {
      localStorage.setItem(LS_USER_ACCOUNTS_KEY, JSON.stringify(Array.isArray(list) ? list : []));
    } catch (e) {}
  }

  function normalizeUserIdentifier(val) {
    const s = String(val || '').trim().toLowerCase();
    if (!s) return '';
    if (s.includes('@')) return s;
    const digits = s.replace(/[^\d]/g, '');
    return digits.length >= 7 ? digits : s;
  }

  async function hashUserPassword(password, salt) {
    const Sec = global.SiyanatiSecurity;
    if (Sec && typeof Sec.hashPassword === 'function') {
      return await Sec.hashPassword(password, salt);
    }
    // Fallback SHA-256 via WebCrypto if security module unavailable
    const enc = new TextEncoder().encode(String(salt) + ':' + String(password));
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function makeUserSalt() {
    const Sec = global.SiyanatiSecurity;
    if (Sec && typeof Sec.randomHex === 'function') return Sec.randomHex(16);
    return 'u_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  function findUserAccountByIdentifier(identifier) {
    const norm = normalizeUserIdentifier(identifier);
    if (!norm) return null;
    const list = getUserAccounts();
    return list.find((u) => {
      const em = normalizeUserIdentifier(u.email);
      const ph = normalizeUserIdentifier(u.phone);
      const idf = normalizeUserIdentifier(u.identifier);
      return (em && em === norm) || (ph && ph === norm) || (idf && idf === norm);
    }) || null;
  }

  async function registerUserAccount(payload) {
    const role = String((payload && payload.role) || 'customer').trim();
    const name = String((payload && payload.name) || '').trim();
    const email = String((payload && payload.email) || '').trim().toLowerCase();
    const phone = String((payload && payload.phone) || '').trim();
    const password = String((payload && payload.password) || '');
    const shopCode = String((payload && payload.shopCode) || '').trim().toUpperCase();

    if (!name || name.length < 2) {
      return { ok: false, error: 'يرجى إدخال الاسم الكامل بشكل صحيح' };
    }
    const cleanPhoneDigits = phone.replace(/[^\d]/g, '');
    const hasEmail = email.includes('@') && email.includes('.');
    const hasPhone = cleanPhoneDigits.length >= 7;
    if (!hasEmail && !hasPhone) {
      return { ok: false, error: 'يرجى إدخال بريد إلكتروني صحيح أو رقم موبايل صالح' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'كلمة المرور يجب ألا تقل عن 6 أحرف أو أرقام' };
    }
    if (role === 'tech' && !shopCode) {
      return { ok: false, error: 'يرجى إدخال كود المحل المعتمد للفني' };
    }

    const existing = (hasEmail && findUserAccountByIdentifier(email)) || (hasPhone && findUserAccountByIdentifier(phone));
    if (existing) {
      return { ok: false, error: 'هذا البريد الإلكتروني أو رقم الموبايل مسجّل بالفعل — يرجى اختيار «تسجيل الدخول»' };
    }

    const salt = makeUserSalt();
    const passwordHash = await hashUserPassword(password, salt);
    const nowIso = new Date().toISOString();
    const user = {
      id: 'usr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      role,
      roles: [role],
      name,
      email,
      phone,
      identifier: hasEmail ? email : cleanPhoneDigits,
      shopCode,
      salt,
      passwordHash,
      createdAt: nowIso,
      lastLoginAt: nowIso
    };
    const list = getUserAccounts();
    list.unshift(user);
    saveUserAccounts(list);
    return { ok: true, user };
  }

  async function authenticateUserAccount(payload) {
    const role = String((payload && payload.role) || 'customer').trim();
    const identifier = String((payload && payload.identifier) || '').trim();
    const password = String((payload && payload.password) || '');
    const shopCode = String((payload && payload.shopCode) || '').trim().toUpperCase();

    if (!identifier || !password) {
      return { ok: false, error: 'يرجى إدخال البريد الإلكتروني أو رقم الموبايل وكلمة المرور' };
    }
    if (role === 'tech' && !shopCode) {
      return { ok: false, error: 'يرجى إدخال كود المحل للدخول كورشة فني' };
    }
    const list = getUserAccounts();
    const norm = normalizeUserIdentifier(identifier);
    const idx = list.findIndex((u) => {
      const em = normalizeUserIdentifier(u.email);
      const ph = normalizeUserIdentifier(u.phone);
      const idf = normalizeUserIdentifier(u.identifier);
      return (em && em === norm) || (ph && ph === norm) || (idf && idf === norm);
    });
    if (idx < 0) {
      return { ok: false, error: 'لا يوجد حساب مسجّل بهذه البيانات — يمكنك إنشاء حساب جديد الآن' };
    }
    const user = list[idx];
    const hash = await hashUserPassword(password, user.salt || '');
    const Sec = global.SiyanatiSecurity;
    const matched = (Sec && typeof Sec.safeEqual === 'function')
      ? Sec.safeEqual(hash, user.passwordHash || '')
      : (hash === user.passwordHash);
    if (!matched) {
      return { ok: false, error: 'كلمة المرور غير صحيحة — يرجى المحاولة مرة أخرى' };
    }

    const roles = Array.isArray(user.roles) ? user.roles.slice() : [user.role || role];
    if (!roles.includes(role)) roles.push(role);
    const updated = Object.assign({}, user, {
      roles,
      lastRole: role,
      shopCode: shopCode || user.shopCode || '',
      lastLoginAt: new Date().toISOString()
    });
    list[idx] = updated;
    saveUserAccounts(list);
    return { ok: true, user: updated };
  }

  function deleteUserAccount(userId) {
    const list = getUserAccounts().filter((u) => u.id !== userId);
    saveUserAccounts(list);
    return list;
  }

  function updateUserCustomerPlan(userId, planId, paymentRef, billingCycle) {
    const list = getUserAccounts();
    const idx = list.findIndex((u) => u.id === userId);
    if (idx < 0) return null;
    const plan = getCustomerPlan(planId);
    const cycle = billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const now = Date.now();
    const days = cycle === 'yearly' ? 365 : 30;
    const expiresAt = plan.id === 'cust_free' ? null : new Date(now + days * 86400000).toISOString();
    const updated = Object.assign({}, list[idx], {
      customerPlan: plan.id,
      customerBillingCycle: plan.id === 'cust_free' ? 'monthly' : cycle,
      customerPlanActivatedAt: new Date(now).toISOString(),
      customerPlanExpiresAt: expiresAt,
      customerPlanRef: String(paymentRef || '').trim()
    });
    list[idx] = updated;
    saveUserAccounts(list);
    return updated;
  }

  async function changeUserOwnPassword(userId, currentPassword, newPassword) {
    const cur = String(currentPassword || '');
    const next = String(newPassword || '');
    if (next.length < 6) return { ok: false, error: 'كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف أو أرقام' };
    const list = getUserAccounts();
    const idx = list.findIndex((u) => u.id === userId);
    if (idx < 0) return { ok: false, error: 'لم يتم العثور على الحساب' };
    const user = list[idx];
    const hash = await hashUserPassword(cur, user.salt || '');
    const Sec = global.SiyanatiSecurity;
    const matched = (Sec && typeof Sec.safeEqual === 'function')
      ? Sec.safeEqual(hash, user.passwordHash || '')
      : (hash === user.passwordHash);
    if (!matched) return { ok: false, error: 'كلمة المرور الحالية غير صحيحة' };
    const salt = makeUserSalt();
    list[idx].salt = salt;
    list[idx].passwordHash = await hashUserPassword(next, salt);
    saveUserAccounts(list);
    return { ok: true, user: list[idx] };
  }

  async function resetUserPasswordByIdentity(payload) {
    const email = String((payload && payload.email) || '').trim().toLowerCase();
    const phone = String((payload && payload.phone) || '').trim();
    const next = String((payload && payload.newPassword) || '');
    if (!email || !phone) return { ok: false, error: 'يرجى إدخال البريد الإلكتروني ورقم الموبايل المسجّلين للتحقق من هويتك' };
    if (next.length < 6) return { ok: false, error: 'كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف أو أرقام' };

    const normEmail = normalizeUserIdentifier(email);
    const normPhone = normalizeUserIdentifier(phone);
    const list = getUserAccounts();
    const idx = list.findIndex((u) => {
      const uEmail = normalizeUserIdentifier(u.email);
      const uPhone = normalizeUserIdentifier(u.phone);
      return uEmail && uPhone && uEmail === normEmail && uPhone === normPhone;
    });
    if (idx < 0) {
      return { ok: false, error: 'البيانات غير مطابقة لأي حساب مسجّل — تأكد من البريد الإلكتروني ورقم الموبايل' };
    }
    const salt = makeUserSalt();
    list[idx].salt = salt;
    list[idx].passwordHash = await hashUserPassword(next, salt);
    saveUserAccounts(list);
    return { ok: true, user: list[idx] };
  }

  // ==================== ULTRA-AFFORDABLE CUSTOMER PLANS (باقات العملاء العاديين — شهري وسنوي) ====================
  const CUSTOMER_PLANS_CATALOG = [
    {
      id: 'cust_free',
      name: 'الباقة المجانية للعميل',
      nameEn: 'Customer Free Plan',
      badge: 'مجانية',
      badgeEn: 'Free',
      prices: { EG: 0, SA: 0, AE: 0, KW: 0, QA: 0, BH: 0, OM: 0, JO: 0, INTL: 0 },
      features: [
        'متابعة حالة جهازك بالعدّاد المباشر وكود الاستلام الآمن',
        'تصفح دليل المحلات ومتاجر البضاعة المعروضة للبيع',
        'استخدام مساعد جيمناي المجاني (مساعدة نصية فقط)'
      ],
      featuresEn: [
        'Track your device with live countdown & secure Pickup PIN',
        'Browse repair shops directory & public storefronts',
        'Access Free Gemini Text Assistant'
      ]
    },
    {
      id: 'cust_plus',
      name: 'باقة العميل بلس (اقتصادية)',
      nameEn: 'Customer Plus (Budget)',
      badge: 'الأكثر توفيراً 💡',
      badgeEn: 'Best Value 💡',
      popular: true,
      prices: { EG: 19, SA: 5, AE: 5, KW: 0.4, QA: 5, BH: 0.5, OM: 0.5, JO: 1, INTL: 1.5 },
      features: [
        '💡 اقتراحات ذكية لأفضل المحلات الأعلى تقييماً والأكثر موثوقية',
        '🎯 توصيات مخصصة لأفضل العروض والإكسسوارات المتاحة حالياً',
        '⚖️ مقارنة فورية بين المحلات حسب التقييم والضمان وتوافر المتجر',
        '🔔 تنبيهات ذكية لفحص حالة الضمان وصيانة جهازك الدورية'
      ],
      featuresEn: [
        '💡 Smart suggestions for top-rated & most trusted repair shops',
        '🎯 Personalized deal & accessory recommendations tailored for you',
        '⚖️ Instant side-by-side shop rating & storefront comparison',
        '🔔 Smart warranty check & periodic device health reminders'
      ]
    },
    {
      id: 'cust_vip',
      name: 'باقة العميل VIP الذهبية',
      nameEn: 'Customer VIP Gold',
      badge: 'VIP 👑',
      badgeEn: 'VIP 👑',
      vip: true,
      prices: { EG: 39, SA: 10, AE: 10, KW: 0.9, QA: 10, BH: 1, OM: 1, JO: 2, INTL: 3 },
      features: [
        '✨ كل ميزات باقة العميل بلس + مزايا حصرية فائقة:',
        '⚡ بطاقة أولوية الاستلام والفحص السريع في مراكز الصيانة (VIP Pass)',
        '🤖 توصيات صيانة متقدمة وتقدير ذكي لتكلفة الأعطال قبل الذهاب للمحل',
        '🛡️ خزنة ضمانات وفواتير شاملة لكل أجهزتك ومشترياتك',
        '🎟️ أولوية التنبيه بأكواد خصم VIP الحصرية والعروض الممولة'
      ],
      featuresEn: [
        '✨ Everything in Customer Plus + exclusive VIP perks:',
        '⚡ Fast-track VIP Check-in Pass at partner repair centers',
        '🤖 Smart repair cost guidance & priority maintenance tips',
        '🛡️ Complete Warranty & Receipts Vault for all your devices',
        '🎟️ Early access to exclusive VIP promo codes & offers'
      ]
    }
  ];

  function getCustomerPlan(planId) {
    return CUSTOMER_PLANS_CATALOG.find((p) => p.id === planId) || CUSTOMER_PLANS_CATALOG[0];
  }

  function getCustomerPlanPricing(planId, countryCode, billingCycle) {
    const plan = getCustomerPlan(planId);
    const prof = getCountryProfile(countryCode);
    const cycle = billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const monthlyPrice = (plan.prices && plan.prices[prof.code] !== undefined) ? plan.prices[prof.code] : plan.prices.EG;
    const yearlyPrice = Math.round(monthlyPrice * 10 * 10) / 10; // 10 months price = 2 months FREE!
    const price = cycle === 'yearly' ? yearlyPrice : monthlyPrice;
    return {
      plan,
      price,
      monthlyPrice,
      yearlyPrice,
      billingCycle: cycle,
      durationDays: cycle === 'yearly' ? 365 : 30,
      currency: prof.currency,
      country: prof
    };
  }

  // ==================== SHOP-OWNER-MANAGED TECHNICIAN ACCOUNTS (NO SELF-SIGNUP) ====================
  const LS_TECH_ACCOUNTS_KEY = 'siyanati_tech_accounts_v1';

  function getAllShopTechnicians() {
    try {
      const raw = localStorage.getItem(LS_TECH_ACCOUNTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveAllShopTechnicians(list) {
    try {
      localStorage.setItem(LS_TECH_ACCOUNTS_KEY, JSON.stringify(Array.isArray(list) ? list : []));
    } catch (e) {}
  }

  function getShopTechnicians(shopCode) {
    const code = String(shopCode || '').trim().toUpperCase();
    const all = getAllShopTechnicians();
    if (!code) return all;
    return all.filter((t) => String(t.shopCode || '').toUpperCase() === code);
  }

  async function createShopTechnicianAccount(payload) {
    const shopCode = String((payload && payload.shopCode) || '').trim().toUpperCase();
    const name = String((payload && payload.name) || '').trim();
    const identifierRaw = String((payload && payload.identifier) || '').trim();
    const password = String((payload && payload.password) || '');
    const createdBy = String((payload && payload.createdBy) || 'صاحب المحل').trim();

    if (!shopCode) return { ok: false, error: 'يجب إعداد كود المحل أولاً قبل إضافة فني' };
    if (!name || name.length < 2) return { ok: false, error: 'يرجى إدخال اسم الفني الكامل' };
    if (!identifierRaw || identifierRaw.length < 4) return { ok: false, error: 'يرجى إدخال بريد إلكتروني أو رقم موبايل صالح للفني' };
    if (password.length < 6) return { ok: false, error: 'كلمة مرور الفني يجب ألا تقل عن 6 أحرف أو أرقام' };

    const norm = normalizeUserIdentifier(identifierRaw);
    const list = getAllShopTechnicians();
    const exists = list.some((t) =>
      String(t.shopCode || '').toUpperCase() === shopCode &&
      normalizeUserIdentifier(t.identifier) === norm
    );
    if (exists) {
      return { ok: false, error: 'يوجد حساب فني مسجّل بالفعل بهذا البريد أو الرقم داخل المحل' };
    }

    const salt = makeUserSalt();
    const passwordHash = await hashUserPassword(password, salt);
    const tech = {
      id: 'tech_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      shopCode,
      name,
      identifier: identifierRaw,
      normIdentifier: norm,
      salt,
      passwordHash,
      status: 'active',
      createdBy,
      createdAt: new Date().toISOString(),
      lastLoginAt: null
    };
    list.unshift(tech);
    saveAllShopTechnicians(list);
    return { ok: true, tech };
  }

  function toggleShopTechnicianStatus(techId) {
    const list = getAllShopTechnicians();
    const idx = list.findIndex((t) => t.id === techId);
    if (idx < 0) return null;
    list[idx].status = list[idx].status === 'suspended' ? 'active' : 'suspended';
    saveAllShopTechnicians(list);
    return list[idx];
  }

  async function resetShopTechnicianPassword(techId, newPassword) {
    const pass = String(newPassword || '');
    if (pass.length < 6) return { ok: false, error: 'كلمة المرور يجب ألا تقل عن 6 أحرف أو أرقام' };
    const list = getAllShopTechnicians();
    const idx = list.findIndex((t) => t.id === techId);
    if (idx < 0) return { ok: false, error: 'لم يتم العثور على حساب الفني' };
    const salt = makeUserSalt();
    list[idx].salt = salt;
    list[idx].passwordHash = await hashUserPassword(pass, salt);
    saveAllShopTechnicians(list);
    return { ok: true, tech: list[idx] };
  }

  async function changeTechOwnPassword(techId, currentPassword, newPassword) {
    const cur = String(currentPassword || '');
    const next = String(newPassword || '');
    if (next.length < 6) return { ok: false, error: 'كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف أو أرقام' };
    const list = getAllShopTechnicians();
    const idx = list.findIndex((t) => t.id === techId);
    if (idx < 0) return { ok: false, error: 'لم يتم العثور على حساب الفني' };
    const tech = list[idx];
    const hash = await hashUserPassword(cur, tech.salt || '');
    const Sec = global.SiyanatiSecurity;
    const matched = (Sec && typeof Sec.safeEqual === 'function')
      ? Sec.safeEqual(hash, tech.passwordHash || '')
      : (hash === tech.passwordHash);
    if (!matched) return { ok: false, error: 'كلمة المرور الحالية غير صحيحة' };
    const salt = makeUserSalt();
    list[idx].salt = salt;
    list[idx].passwordHash = await hashUserPassword(next, salt);
    saveAllShopTechnicians(list);
    return { ok: true, tech: list[idx] };
  }

  async function resetTechOwnPasswordByIdentity(payload) {
    const shopCode = String((payload && payload.shopCode) || '').trim().toUpperCase();
    const identifier = String((payload && payload.identifier) || '').trim();
    const name = String((payload && payload.name) || '').trim().toLowerCase();
    const next = String((payload && payload.newPassword) || '');
    if (!shopCode || !identifier || !name) {
      return { ok: false, error: 'يرجى إدخال كود المحل وبريد/موبايل الفني واسم الفني المسجّل للتحقق من هويتك' };
    }
    if (next.length < 6) return { ok: false, error: 'كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف أو أرقام' };
    const norm = normalizeUserIdentifier(identifier);
    const list = getAllShopTechnicians();
    const idx = list.findIndex((t) =>
      String(t.shopCode || '').toUpperCase() === shopCode &&
      (normalizeUserIdentifier(t.identifier) === norm || t.normIdentifier === norm) &&
      String(t.name || '').trim().toLowerCase() === name
    );
    if (idx < 0) {
      return { ok: false, error: 'البيانات غير مطابقة لحساب فني مسجّل — يمكنك أيضاً طلب تغيير كلمة المرور من صاحب المحل' };
    }
    if (list[idx].status === 'suspended') {
      return { ok: false, error: 'هذا الحساب موقوف حالياً من قِبل صاحب المحل' };
    }
    const salt = makeUserSalt();
    list[idx].salt = salt;
    list[idx].passwordHash = await hashUserPassword(next, salt);
    saveAllShopTechnicians(list);
    return { ok: true, tech: list[idx] };
  }

  function deleteShopTechnicianAccount(techId) {
    const list = getAllShopTechnicians().filter((t) => t.id !== techId);
    saveAllShopTechnicians(list);
    return list;
  }

  async function authenticateShopTechnician(payload) {
    const shopCode = String((payload && payload.shopCode) || '').trim().toUpperCase();
    const identifier = String((payload && payload.identifier) || '').trim();
    const password = String((payload && payload.password) || '');

    if (!shopCode || !identifier || !password) {
      return { ok: false, error: 'يرجى إدخال كود المحل وبيانات الدخول وكلمة المرور التي أنشأها لك صاحب المحل' };
    }

    const norm = normalizeUserIdentifier(identifier);
    const list = getAllShopTechnicians();
    const idx = list.findIndex((t) =>
      String(t.shopCode || '').toUpperCase() === shopCode &&
      (normalizeUserIdentifier(t.identifier) === norm || (t.normIdentifier && t.normIdentifier === norm))
    );
    if (idx < 0) {
      return { ok: false, error: 'لا يوجد حساب فني معتمد بهذه البيانات في هذا المحل — اطلب من صاحب المحل إنشاء حساب لك من الإعدادات' };
    }
    const tech = list[idx];
    if (tech.status === 'suspended') {
      return { ok: false, error: 'تم إيقاف حساب هذا الفني مؤقتاً من قِبل صاحب المحل' };
    }
    const hash = await hashUserPassword(password, tech.salt || '');
    const Sec = global.SiyanatiSecurity;
    const matched = (Sec && typeof Sec.safeEqual === 'function')
      ? Sec.safeEqual(hash, tech.passwordHash || '')
      : (hash === tech.passwordHash);
    if (!matched) {
      return { ok: false, error: 'كلمة المرور غير صحيحة — يرجى المحاولة مجدداً أو استعادتها' };
    }
    list[idx].lastLoginAt = new Date().toISOString();
    saveAllShopTechnicians(list);
    return {
      ok: true,
      user: {
        id: tech.id,
        role: 'tech',
        roles: ['tech'],
        name: tech.name,
        identifier: tech.identifier,
        phone: tech.identifier.includes('@') ? '' : tech.identifier,
        email: tech.identifier.includes('@') ? tech.identifier : '',
        shopCode: tech.shopCode
      }
    };
  }

  // ==================== AUTOMATED VERIFIED PAYMENT LEDGER (NO ACTIVATION WITHOUT PAYMENT) ====================
  const LS_PAYMENTS_KEY = 'siyanati_verified_payments_v1';

  function getVerifiedPayments() {
    try {
      const raw = localStorage.getItem(LS_PAYMENTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveVerifiedPayments(list) {
    try {
      localStorage.setItem(LS_PAYMENTS_KEY, JSON.stringify((Array.isArray(list) ? list : []).slice(0, 300)));
    } catch (e) {}
  }

  function validateCardLuhn(rawNumber) {
    const digits = String(rawNumber || '').replace(/[^\d]/g, '');
    if (digits.length < 13 || digits.length > 19) return false;
    if (/^(\d)\1+$/.test(digits)) return false;
    let sum = 0;
    let shouldDouble = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let d = parseInt(digits.charAt(i), 10);
      if (shouldDouble) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
      shouldDouble = !shouldDouble;
    }
    return sum % 10 === 0;
  }

  function validateCardExpiry(mmYy) {
    const m = String(mmYy || '').trim().match(/^(\d{2})\s*\/?\s*(\d{2,4})$/);
    if (!m) return false;
    const month = parseInt(m[1], 10);
    let year = parseInt(m[2], 10);
    if (month < 1 || month > 12) return false;
    if (year < 100) year += 2000;
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    if (year < curYear || (year === curYear && month < curMonth)) return false;
    if (year > curYear + 20) return false;
    return true;
  }

  function verifyAndRecordPayment(payload) {
    const p = payload || {};
    const channel = p.paymentChannel === 'card' ? 'card' : 'transfer';
    const planType = ['shop', 'customer', 'ad'].includes(p.planType) ? p.planType : 'shop';
    const planId = String(p.planId || '').trim();
    const billingCycle = p.billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const amount = Number(p.amount) || 0;
    const currency = String(p.currency || 'ج.م').trim();
    const countryIso = String(p.countryIso || 'EG').trim();
    const payerName = String(p.payerName || '').trim();
    const payerPhone = String(p.payerPhone || '').trim();
    const shopCode = String(p.shopCode || '').trim().toUpperCase();

    if (!planId || amount <= 0) {
      return { ok: false, error: 'بيانات الباقة أو قيمة السداد غير صالحة — لا يمكن التفعيل بدون سداد' };
    }

    const existing = getVerifiedPayments();
    let paymentMethod = '';
    let paymentRef = '';

    if (channel === 'card') {
      const holder = String(p.cardHolder || payerName || '').trim();
      const cardDigits = String(p.cardNumber || '').replace(/[^\d]/g, '');
      const expiry = String(p.cardExpiry || '').trim();
      const cvv = String(p.cardCvv || '').replace(/[^\d]/g, '');
      if (holder.length < 3) {
        return { ok: false, error: 'يرجى إدخال الاسم المكتوب على البطاقة البنكية بشكل صحيح' };
      }
      if (!validateCardLuhn(cardDigits)) {
        return { ok: false, error: 'رقم البطاقة البنكية غير صحيح — يرجى مراجعة الأرقام وإعادة المحاولة' };
      }
      if (!validateCardExpiry(expiry)) {
        return { ok: false, error: 'تاريخ انتهاء البطاقة غير صالح أو منتهي الصلاحية (MM/YY)' };
      }
      if (cvv.length < 3 || cvv.length > 4) {
        return { ok: false, error: 'رمز الأمان CVV يجب أن يتكون من 3 أو 4 أرقام' };
      }
      const brand = cardDigits.startsWith('4') ? 'Visa' : (cardDigits.startsWith('5') ? 'Mastercard' : (cardDigits.startsWith('5078') || cardDigits.startsWith('6') ? 'Meeza/Mada' : 'Card'));
      paymentMethod = `${brand} •••• ${cardDigits.slice(-4)}`;
      paymentRef = 'CARD-' + Date.now().toString(36).toUpperCase() + '-' + cardDigits.slice(-4);
    } else {
      paymentMethod = String(p.paymentMethod || '').trim();
      paymentRef = String(p.paymentRef || '').trim();
      const receiptImage = String(p.receiptImage || '').trim();
      if (!paymentMethod) {
        return { ok: false, error: 'يرجى اختيار وسيلة التحويل المستخدمة' };
      }
      if (paymentRef.length < 6) {
        return { ok: false, error: 'يرجى إدخال رقم مرجع التحويل الصحيح (6 أرقام أو أحرف على الأقل)' };
      }
      if (!payerName || payerName.length < 2) {
        return { ok: false, error: 'يرجى إدخال اسم المحوّل للتأكيد التلقائي' };
      }
      if (p.requireReceiptImage !== false && !receiptImage) {
        return { ok: false, error: 'يرجى إرفاق صورة إيصال التحويل لإتمام التحقق والتفعيل التلقائي' };
      }
      const normRef = paymentRef.toLowerCase();
      if (existing.some((x) => String(x.paymentRef || '').trim().toLowerCase() === normRef)) {
        return { ok: false, error: 'رقم مرجع التحويل هذا تم استخدامه مسبقاً — يرجى إدخال مرجع تحويل جديد' };
      }
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const days = billingCycle === 'yearly' ? 365 : 30;
    const expiresAt = new Date(now.getTime() + days * 86400000).toISOString();
    const randPart = Math.random().toString(36).slice(2, 6).toUpperCase();
    const receiptCode = 'PAY-' + Date.now().toString(36).slice(-4).toUpperCase() + randPart;
    const receipt = {
      id: 'pay_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      receiptCode,
      planType,
      planId,
      billingCycle,
      amount,
      currency,
      countryIso,
      paymentChannel: channel,
      paymentMethod,
      paymentRef,
      payerName: payerName || String(p.cardHolder || 'مستخدم صيانتي').trim(),
      payerPhone,
      shopCode,
      status: 'verified_paid',
      activatedAt: nowIso,
      expiresAt,
      createdAt: nowIso
    };
    existing.unshift(receipt);
    saveVerifiedPayments(existing);
    return { ok: true, receipt };
  }

  // ==================== REQUESTS & COMPLAINTS (الطلبات والشكاوي لجميع المستخدمين) ====================
  const LS_SUPPORT_KEY = 'siyanati_support_requests_v1';

  const SUPPORT_TYPES = [
    { id: 'complaint', label: '⚠️ شكوى', labelEn: '⚠️ Complaint' },
    { id: 'request', label: '📩 طلب جديد / مساعدة', labelEn: '📩 Request / Help' },
    { id: 'suggestion', label: '💡 اقتراح تطوير', labelEn: '💡 Suggestion' }
  ];

  const SUPPORT_STATUSES = {
    open: { label: '⏳ قيد المراجعة', labelEn: '⏳ Open', color: '#E9C46A', bg: 'rgba(233,196,106,0.16)' },
    in_progress: { label: '🔧 جاري المعالجة', labelEn: '🔧 In Progress', color: '#60A5FA', bg: 'rgba(96,165,250,0.16)' },
    resolved: { label: '✅ تم الحل والرد', labelEn: '✅ Resolved', color: '#4ADE9B', bg: 'rgba(74,222,155,0.16)' },
    closed: { label: '🔒 مغلق', labelEn: '🔒 Closed', color: '#94A3B8', bg: 'rgba(148,163,184,0.16)' }
  };

  function getSupportRequests() {
    try {
      const raw = localStorage.getItem(LS_SUPPORT_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveSupportRequests(list) {
    try {
      localStorage.setItem(LS_SUPPORT_KEY, JSON.stringify((Array.isArray(list) ? list : []).slice(0, 400)));
    } catch (e) {}
  }

  function nextSupportCode() {
    const list = getSupportRequests();
    let maxN = 1000;
    list.forEach((r) => {
      const m = String(r.reqCode || '').match(/(\d+)$/);
      if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
    });
    return 'REQ-' + (maxN + 1);
  }

  function createSupportRequest(payload) {
    const p = payload || {};
    const subject = String(p.subject || '').trim();
    const message = String(p.message || '').trim();
    const senderName = String(p.senderName || '').trim();
    if (senderName.length < 2) return { ok: false, error: 'يرجى إدخال اسمك الكامل' };
    if (subject.length < 2) return { ok: false, error: 'يرجى كتابة عنوان واضح للطلب أو الشكوى' };
    if (message.length < 4) return { ok: false, error: 'يرجى كتابة تفاصيل الطلب أو الشكوى' };

    const now = new Date().toISOString();
    const rec = {
      id: 'req_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      reqCode: nextSupportCode(),
      type: ['request', 'complaint', 'suggestion'].includes(p.type) ? p.type : 'complaint',
      senderRole: ['owner', 'tech', 'customer', 'advertiser', 'guest'].includes(p.senderRole) ? p.senderRole : 'guest',
      senderName: senderName.slice(0, 100),
      senderPhone: String(p.senderPhone || '').trim().slice(0, 32),
      senderEmail: String(p.senderEmail || '').trim().slice(0, 120),
      shopOrTicketRef: String(p.shopOrTicketRef || '').trim().slice(0, 60),
      subject: subject.slice(0, 140),
      message: message.slice(0, 2000),
      status: 'open',
      adminReply: '',
      repliedBy: '',
      repliedAt: null,
      createdAt: now,
      updatedAt: now
    };
    const list = getSupportRequests();
    list.unshift(rec);
    saveSupportRequests(list);
    return { ok: true, request: rec };
  }

  function replySupportRequest(id, updates) {
    const list = getSupportRequests();
    const idx = list.findIndex((r) => r.id === id);
    if (idx < 0) return null;
    const now = new Date().toISOString();
    list[idx] = Object.assign({}, list[idx], {
      status: ['open', 'in_progress', 'resolved', 'closed'].includes(updates && updates.status) ? updates.status : list[idx].status,
      adminReply: updates && updates.adminReply !== undefined ? String(updates.adminReply).trim().slice(0, 2000) : list[idx].adminReply,
      repliedBy: updates && updates.repliedBy ? String(updates.repliedBy).trim().slice(0, 100) : list[idx].repliedBy,
      repliedAt: (updates && updates.adminReply) ? now : list[idx].repliedAt,
      updatedAt: now
    });
    saveSupportRequests(list);
    return list[idx];
  }

  function deleteSupportRequest(id) {
    const list = getSupportRequests().filter((r) => r.id !== id);
    saveSupportRequests(list);
    return list;
  }

  function mergeCloudSupportRequests(cloudList) {
    if (!Array.isArray(cloudList) || !cloudList.length) return getSupportRequests();
    const map = new Map();
    getSupportRequests().forEach((r) => map.set(r.id, r));
    cloudList.forEach((cr) => {
      if (!cr || !cr.id) return;
      const prev = map.get(cr.id);
      if (!prev || String(cr.updatedAt || '') >= String(prev.updatedAt || '')) {
        map.set(cr.id, Object.assign({}, prev || {}, cr));
      }
    });
    const merged = Array.from(map.values()).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    saveSupportRequests(merged);
    return merged;
  }

  // ==================== CLOUD CUSTOMERS & PUBLIC SHOPS MERGE CACHE ====================
  const LS_CLOUD_CUSTOMERS_KEY = 'siyanati_cloud_customers_v1';

  function getCloudCustomersCache() {
    try {
      const raw = localStorage.getItem(LS_CLOUD_CUSTOMERS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function mergeCloudCustomers(cloudList) {
    if (!Array.isArray(cloudList)) return getCloudCustomersCache();
    const map = new Map();
    getCloudCustomersCache().forEach((u) => { if (u && u.id) map.set(u.id, u); });
    cloudList.forEach((cu) => {
      if (!cu || !cu.id) return;
      const prev = map.get(cu.id);
      if (!prev || String(cu.updatedAt || cu.createdAt || '') >= String(prev.updatedAt || prev.createdAt || '')) {
        map.set(cu.id, Object.assign({}, prev || {}, cu, { role: 'customer' }));
      }
    });
    const merged = Array.from(map.values()).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    try { localStorage.setItem(LS_CLOUD_CUSTOMERS_KEY, JSON.stringify(merged.slice(0, 500))); } catch (e) {}
    return merged;
  }

  function mergeCloudPublicShops(cloudShops) {
    if (!Array.isArray(cloudShops) || !cloudShops.length) return getAdminStore();
    const store = getAdminStore();
    const byCode = new Map();
    (store.shops || []).forEach((s) => {
      if (s && s.shopCode) byCode.set(String(s.shopCode).toUpperCase(), s);
    });
    let changed = false;
    cloudShops.forEach((cs) => {
      if (!cs || !cs.shopName) return;
      const code = String(cs.shopCode || cs.id || '').trim().toUpperCase();
      if (!code) return;
      const prev = byCode.get(code);
      if (prev && prev.isLocal) return; // Keep local shop authoritative on its own device
      const normalized = {
        id: cs.shopId || cs.id || ('cloud_' + code),
        shopCode: code,
        shopName: cs.shopName,
        ownerName: cs.ownerName || 'صاحب المحل',
        phone: cs.phone || '',
        city: cs.city || cs.address || '',
        specialty: cs.specialty || 'صيانة موبايلات ولابتوب وإلكترونيات',
        currency: cs.currency || 'ج.م',
        countryIso: cs.countryIso || 'EG',
        plan: cs.plan || 'free',
        billingCycle: cs.billingCycle || 'monthly',
        status: cs.status || cs.subscriptionStatus || (cs.plan === 'free' ? 'free' : 'active'),
        ticketsCount: Number(cs.ticketsCount) || 0,
        forSaleCount: Number(cs.forSaleCount) || 0,
        ratingAvg: Number(cs.ratingAvg) || (prev ? Number(prev.ratingAvg) || 0 : 0),
        ratingCount: Number(cs.ratingCount) || (prev ? Number(prev.ratingCount) || 0 : 0),
        reviews: (prev && Array.isArray(prev.reviews)) ? prev.reviews : [],
        verifiedDocs: Boolean(cs.verifiedDocs),
        workingHours: cs.workingHours || '',
        joinedAt: cs.createdAt || cs.joinedAt || new Date().toISOString(),
        isLocal: false
      };
      byCode.set(code, normalized);
      changed = true;
    });
    if (changed) {
      store.shops = Array.from(byCode.values());
      saveAdminStore(store);
    }
    return store;
  }

  global.SiyanatiDB = {
    STATUSES,
    DEVICE_TYPES,
    CHECKLIST_ITEMS,
    EXPENSE_CATEGORIES,
    INVENTORY_CATEGORIES,
    INVENTORY_CONDITIONS,
    PRE_REPAIR_CHECKS,
    POST_REPAIR_CHECKS,
    generatePickupPin,
    DEFAULT_SETTINGS,
    COUNTRY_PROFILES,
    PAYMENT_WHATSAPP,
    detectCountryOffline,
    detectCountryOnline,
    getCountryProfile,
    getPlanPricing,
    PLANS_CATALOG,
    CUSTOMER_PLANS_CATALOG,
    getCustomerPlan,
    getCustomerPlanPricing,
    AD_PACKAGES,
    AD_CTA_TYPES,
    AD_AUDIENCES,
    getAdPackage,
    getAdPackagePrice,
    getAds,
    saveAdsList,
    saveAd,
    deleteAd,
    nextAdCode,
    recordAdMetric,
    getAdSchedule,
    markAdDisplayed,
    isAdDueNow,
    getActiveAdsForDisplay,
    getDueAdsForDisplay,
    mergeCloudAds,
    saveAdMedia,
    getAdMedia,
    deleteAdMedia,
    readVideoFileWithDuration,
    getUserAccounts,
    findUserAccountByIdentifier,
    registerUserAccount,
    authenticateUserAccount,
    deleteUserAccount,
    updateUserCustomerPlan,
    changeUserOwnPassword,
    resetUserPasswordByIdentity,
    getShopTechnicians,
    createShopTechnicianAccount,
    toggleShopTechnicianStatus,
    resetShopTechnicianPassword,
    changeTechOwnPassword,
    resetTechOwnPasswordByIdentity,
    deleteShopTechnicianAccount,
    authenticateShopTechnician,
    getVerifiedPayments,
    validateCardLuhn,
    validateCardExpiry,
    verifyAndRecordPayment,
    SUPPORT_TYPES,
    SUPPORT_STATUSES,
    getSupportRequests,
    saveSupportRequests,
    createSupportRequest,
    replySupportRequest,
    deleteSupportRequest,
    mergeCloudSupportRequests,
    getCloudCustomersCache,
    mergeCloudCustomers,
    mergeCloudPublicShops,
    getInventory,
    saveInventoryItem,
    deleteInventoryItem,
    getInventoryTransactions,
    addInventoryTransaction,
    deleteInventoryTransaction,
    getStoreOrders,
    addStoreOrder,
    updateStoreOrderStatus,
    getShopPublicProducts,
    getSuppliers,
    saveSupplier,
    deleteSupplier,
    addSupplierTransaction,
    deleteSupplierTransaction,
    clearSuppliers,
    MAX_DEVELOPERS,
    PRIMARY_DEV_ID,
    PRIMARY_DEV_EMAIL,
    getAdminStore,
    saveAdminStore,
    isPrimaryDeveloper,
    findDeveloperByEmail,
    findDeveloperById,
    getDevLockout,
    recordDevLoginFailure,
    clearDevLoginFailures,
    addDevAuditLog,
    verifyDeveloperCredentials,
    markDeveloperLoggedIn,
    saveDeveloperSlot,
    deleteDeveloperSlot,
    updateDeveloperTotp,
    nextSequentialShopCode,
    addShopReview,
    init,
    getSettings,
    saveSettings,
    getTickets,
    getTicket,
    saveTicket,
    deleteTicket,
    nextTicketNumber,
    getExpenses,
    saveExpense,
    deleteExpense,
    clearAllData,
    exportBackup,
    importBackup,
    purgeLegacyDemoDataOnce,
    seedDemoDataIfEmpty,
    compressImageFile
  };
})(window);
