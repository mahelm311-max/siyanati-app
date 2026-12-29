(function (global) {
  'use strict';

  const DB_NAME = 'siyanati_pro_db';
  const DB_VERSION = 1;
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
    shopName: 'مركز النور لصيانة الموبايل واللابتوب',
    phone: '201012345678',
    area: 'القاهرة - التحرير',
    address: 'شارع التحرير - الدور الأرضي',
    workingHours: 'يومياً من 11 صباحاً حتى 11 مساءً',
    countryIso: detectCountryOffline(),
    countryLockedByUser: false,
    currency: getCountryProfile(detectCountryOffline()).currency,
    countryCode: getCountryProfile(detectCountryOffline()).dial,
    terms: '1. يرجى الاحتفاظ بالإيصال لتسليم الجهاز.\n2. المحل غير مسؤول عن الأجهزة بعد 30 يوماً من الإبلاغ بالجاهزية.\n3. الضمان يشمل القطعة المستبدلة فقط ولا يشمل الكسر أو السوائل.',
    logo: '',
    ownerPin: '1234',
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
      { id: 'br_main', name: 'الفرع الرئيسي', address: 'شارع التحرير - الدور الأرضي', phone: '201012345678' }
    ],
    technicians: ['أحمد (فني هاردوير)', 'كريم (فني سوفتوير)', 'محمود'],
    ticketCounter: 1005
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
        'استلام الأجهزة وإيصال PDF + واتساب',
        'شاشة عدّاد العميل + موافقة السعر والاستلام (24 ساعة)',
        'فني واحد + علامة مائية أسفل الإيصال'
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
        'طباعة حرارية (80mm) و A4 بشعارك بدون علامة مائية',
        'تصوير الجهاز عند الاستلام + رسم نقش الشاشة + الضمان',
        'حساب صافي الربح والمصاريف والموردين (يوم/شهر/سنة)',
        '📦 مخزن قطع الغيار الذكي (محدود حتى 30 صنف)',
        '👨‍🔧 تقارير أداء وعمولات الفنيين (محدود حتى 3 فنيين)'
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
        '📦 مخزن قطع الغيار الذكي بأصناف غير محدودة (∞)',
        '👨‍🔧 أداء وعمولات الفنيين لعدد غير محدود من الفنيين (∞)',
        '📊 تصدير تقارير الأرباح والأجهزة إلى Excel بضغطة',
        'نسخ احتياطي سحابي + أولوية دعم VIP'
      ]
    }
  };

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
    const nowIso = new Date().toISOString();
    const seed = [
      // البضاعة المعروضة للبيع (تظهر للعملاء في متجر المحل)
      {
        id: 'inv_sale_1',
        name: 'شاحن Anker 30W سريع (Type-C PD أصلي)',
        category: 'إكسسوارات وشواحن',
        condition: 'جديد',
        sku: 'ACC-ANK30',
        qty: 12,
        minQty: 3,
        buyPrice: 480,
        sellPrice: 750,
        forSale: true,
        warranty: 'ضمان 6 شهور',
        description: 'شاحن سريع أصلي متوافق مع آيفون وسامسونج مع حماية من السخونة.',
        photo: '',
        updatedAt: nowIso
      },
      {
        id: 'inv_sale_2',
        name: 'سماعة AirPods Pro (الجيل الثاني - ماستر)',
        category: 'سماعات وساعات',
        condition: 'جديد',
        sku: 'AUD-APP2',
        qty: 6,
        minQty: 2,
        buyPrice: 950,
        sellPrice: 1450,
        forSale: true,
        warranty: 'ضمان 3 شهور',
        description: 'عزل ضوضاء ممتاز + شحن لاسلكي + صوت نقي جداً.',
        photo: '',
        updatedAt: nowIso
      },
      {
        id: 'inv_sale_3',
        name: 'موبايل iPhone 13 (128GB - بطارية 91%)',
        category: 'موبايلات وأجهزة',
        condition: 'مستعمل بحالة ممتازة',
        sku: 'PHN-IP13',
        qty: 2,
        minQty: 1,
        buyPrice: 18500,
        sellPrice: 21500,
        forSale: true,
        warranty: 'ضمان محل 30 يوم',
        description: 'جهاز كسر زيرو لم يُفتح من قبل، مع العلبة وكابل الشحن.',
        photo: '',
        updatedAt: nowIso
      },
      {
        id: 'inv_sale_4',
        name: 'اسكرينة حماية زجاج 9D + جراب سيليكون أصلي',
        category: 'إكسسوارات وشواحن',
        condition: 'جديد',
        sku: 'ACC-SCR9D',
        qty: 18,
        minQty: 5,
        buyPrice: 90,
        sellPrice: 220,
        forSale: true,
        warranty: 'تركيب فوري بالمحل',
        description: 'متوفر لأغلب موديلات آيفون وسامسونج وشاومي.',
        photo: '',
        updatedAt: nowIso
      },
      // البضاعة غير المعروضة للبيع (مخزن قطع الغيار الداخلي للصيانة — مخفية عن العميل)
      {
        id: 'inv_1',
        name: 'شاشة iPhone 13 Pro (OLED أصلية)',
        category: 'شاشات وبطاريات',
        condition: 'أصلي',
        sku: 'SCR-IP13P',
        qty: 4,
        minQty: 2,
        buyPrice: 3400,
        sellPrice: 4800,
        forSale: false,
        warranty: '30 يوم صيانة',
        description: 'قطعة غيار داخلية للصيانة فقط',
        photo: '',
        updatedAt: nowIso
      },
      {
        id: 'inv_2',
        name: 'بطارية Xiaomi Redmi Note 12',
        category: 'شاشات وبطاريات',
        condition: 'أصلي',
        sku: 'BAT-RN12',
        qty: 1,
        minQty: 3,
        buyPrice: 420,
        sellPrice: 850,
        forSale: false,
        warranty: '30 يوم صيانة',
        description: 'قطعة غيار داخلية',
        photo: '',
        updatedAt: nowIso
      },
      {
        id: 'inv_3',
        name: 'سوكيت شحن Samsung A54 أصلي',
        category: 'قطع غيار صيانة',
        condition: 'أصلي',
        sku: 'CHG-A54',
        qty: 9,
        minQty: 3,
        buyPrice: 140,
        sellPrice: 450,
        forSale: false,
        warranty: '',
        description: 'قطعة غيار داخلية للصيانة',
        photo: '',
        updatedAt: nowIso
      },
      {
        id: 'inv_4',
        name: 'هارد SSD 512GB NVMe للابتوب',
        category: 'قطع غيار صيانة',
        condition: 'جديد',
        sku: 'SSD-512',
        qty: 2,
        minQty: 2,
        buyPrice: 1350,
        sellPrice: 2100,
        forSale: false,
        warranty: 'ضمان سنة',
        description: 'للتركيب الداخلي وتطوير أجهزة اللابتوب',
        photo: '',
        updatedAt: nowIso
      }
    ];
    saveInventoryList(seed);
    return seed;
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
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    const now = Date.now();
    const day = 86400000;
    const seed = [
      {
        id: 'sup_1',
        name: 'شركة العطار لجملة قطع الغيار',
        phone: '01066554433',
        specialty: 'شاشات وبطاريات آيفون وسامسونج',
        transactions: [
          { id: 'st_1', type: 'purchase', amount: 6800, note: '2 شاشة iPhone 13 Pro أصلية', date: new Date(now - day * 3).toISOString().slice(0, 10) },
          { id: 'st_2', type: 'payment', amount: 4000, note: 'دفعة نقدي تحت الحساب', date: new Date(now - day * 1).toISOString().slice(0, 10) }
        ]
      },
      {
        id: 'sup_2',
        name: 'مؤسسة التوحيد لإكسسوارات اللابتوب',
        phone: '01199882211',
        specialty: 'هاردات SSD وشواحن وبطاريات لابتوب',
        transactions: [
          { id: 'st_3', type: 'purchase', amount: 2700, note: '2 هارد SSD 512GB NVMe', date: new Date(now - day * 2).toISOString().slice(0, 10) },
          { id: 'st_4', type: 'payment', amount: 2700, note: 'سداد كامل الفاتورة', date: new Date(now - day * 2).toISOString().slice(0, 10) }
        ]
      }
    ];
    saveSuppliersList(seed);
    return seed;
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

  const ADMIN_STORAGE_KEY = 'siyanati_super_admin_v1';

  function getAdminStore() {
    try {
      const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    const now = Date.now();
    const day = 86400000;
    const initial = {
      adminName: 'م. محمود',
      adminEmail: 'mahmoud@siyanati.app',
      adminPassword: 'Mahmoud@2026',
      shopCodeCounter: 1006,
      shops: [
        {
          id: 'shop_demo_1',
          shopCode: 'SH-1002',
          shopName: 'موبايل تك للمحمول واللابتوب',
          ownerName: 'أحمد سامي',
          phone: '01022446688',
          city: 'القاهرة - مدينة نصر',
          specialty: 'آيفون وماك بوك وهاردوير متقدم',
          currency: 'ج.م',
          plan: 'center',
          billingCycle: 'yearly',
          status: 'active',
          ticketsCount: 184,
          ratingAvg: 4.9,
          ratingCount: 38,
          reviews: [
            { customer: 'طارق علي', stars: 5, pct: 100, note: 'تسليم في نفس الساعة وشاشة أصلية ممتازة', at: new Date(now - day * 2).toISOString() },
            { customer: 'ندى سمير', stars: 5, pct: 100, note: 'احترافية عالية جداً وشفافية في السعر', at: new Date(now - day * 6).toISOString() }
          ],
          joinedAt: new Date(now - day * 42).toISOString(),
          expiresAt: new Date(now + day * 323).toISOString()
        },
        {
          id: 'shop_demo_2',
          shopCode: 'SH-1003',
          shopName: 'سنترال الفارس لصيانة الآيفون',
          ownerName: 'وليد طارق',
          phone: '01155778899',
          city: 'الجيزة - المهندسين',
          specialty: 'صيانة آيفون وآيباد وتغيير باغات',
          currency: 'ج.م',
          plan: 'shop',
          billingCycle: 'monthly',
          status: 'active',
          ticketsCount: 92,
          ratingAvg: 4.6,
          ratingCount: 24,
          reviews: [
            { customer: 'كريم أشرف', stars: 5, pct: 100, note: 'تغيير باغة ممتاز بدون أي أثر', at: new Date(now - day * 4).toISOString() },
            { customer: 'سلمى هاني', stars: 4, pct: 80, note: 'شغل نظيف بس اتأخروا نص ساعة عن الميعاد', at: new Date(now - day * 8).toISOString() }
          ],
          joinedAt: new Date(now - day * 19).toISOString(),
          expiresAt: new Date(now + day * 11).toISOString()
        },
        {
          id: 'shop_demo_3',
          shopCode: 'SH-1004',
          shopName: 'البركة لصيانة الموبايل',
          ownerName: 'إسلام مجدي',
          phone: '01233445566',
          city: 'الإسكندرية - سموحة',
          specialty: 'سامسونج وشاومي وسوفتوير',
          currency: 'ج.م',
          plan: 'shop',
          billingCycle: 'yearly',
          status: 'trial',
          ticketsCount: 14,
          ratingAvg: 4.4,
          ratingCount: 11,
          reviews: [
            { customer: 'أدهم فتحي', stars: 4, pct: 80, note: 'أسعار مناسبة وتعامل محترم', at: new Date(now - day * 3).toISOString() }
          ],
          joinedAt: new Date(now - day * 1).toISOString(),
          expiresAt: new Date(now + day * 2).toISOString()
        },
        {
          id: 'shop_demo_4',
          shopCode: 'SH-1005',
          shopName: 'توب فيكس - الرياض',
          ownerName: 'فهد العتيبي',
          phone: '0551234987',
          city: 'الرياض - العليا',
          specialty: 'صيانة فورية آيفون ولابتوب',
          currency: 'ر.س',
          plan: 'center',
          billingCycle: 'yearly',
          status: 'active',
          ticketsCount: 245,
          ratingAvg: 4.8,
          ratingCount: 52,
          reviews: [
            { customer: 'سعود الدوسري', stars: 5, pct: 100, note: 'أفضل مركز صيانة في العليا وضمان حقيقي', at: new Date(now - day * 1).toISOString() }
          ],
          joinedAt: new Date(now - day * 60).toISOString(),
          expiresAt: new Date(now + day * 305).toISOString()
        },
        {
          id: 'shop_demo_5',
          shopCode: 'SH-1006',
          shopName: 'ورشة الشروق للصيانة السريعة',
          ownerName: 'مصطفى حسن',
          phone: '01544332211',
          city: 'المنصورة - شارع الجمهورية',
          specialty: 'بطاريات وسوكيت شحن وصيانة سريعة',
          currency: 'ج.م',
          plan: 'free',
          billingCycle: 'monthly',
          status: 'free',
          ticketsCount: 21,
          ratingAvg: 4.2,
          ratingCount: 9,
          reviews: [
            { customer: 'رامي نبيل', stars: 4, pct: 80, note: 'سريع في تغيير البطارية', at: new Date(now - day * 5).toISOString() }
          ],
          joinedAt: new Date(now - day * 9).toISOString(),
          expiresAt: null
        }
      ]
    };
    saveAdminStore(initial);
    return initial;
  }

  function nextSequentialShopCode() {
    const store = getAdminStore();
    let maxNum = Number(store.shopCodeCounter) || 1006;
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

  function saveAdminStore(store) {
    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  const DEMO_SHOP_STOREFRONTS = {
    'SH-1002': [
      { id: 'd_1002_1', name: 'شاحن Apple 20W USB-C أصلي بالضمان', category: 'إكسسوارات وشواحن', condition: 'أصلي', sellPrice: 1250, qty: 14, warranty: 'ضمان سنة', description: 'شاحن أبل الأصلي سريع وآمن لبطارية الآيفون.', photo: '' },
      { id: 'd_1002_2', name: 'موبايل iPhone 14 Pro 256GB (بنفسجي)', category: 'موبايلات وأجهزة', condition: 'مستعمل بحالة ممتازة', sellPrice: 36500, qty: 2, warranty: 'ضمان محل 30 يوم', description: 'بطارية 93% — حالة كسر زيرو بدون أي صيانة سابقة.', photo: '' },
      { id: 'd_1002_3', name: 'باور بانك Anker 20000mAh شحن سريع', category: 'إكسسوارات وشواحن', condition: 'جديد', sellPrice: 1850, qty: 8, warranty: 'ضمان 6 شهور', description: 'يدعم الشحن السريع PD لمنفذين في نفس الوقت.', photo: '' },
      { id: 'd_1002_4', name: 'لابتوب MacBook Air M1 (256GB / 8GB)', category: 'موبايلات وأجهزة', condition: 'مستعمل بحالة ممتازة', sellPrice: 29900, qty: 1, warranty: 'ضمان 60 يوم', description: 'دورات شحن قليلة مع الشاحن الأصلي.', photo: '' }
    ],
    'SH-1003': [
      { id: 'd_1003_1', name: 'جراب MagSafe شفاف ضد الاصفرار (آيفون 13/14/15)', category: 'إكسسوارات وشواحن', condition: 'جديد', sellPrice: 350, qty: 22, warranty: 'استبدال فوري', description: 'مغناطيس قوي وحماية كاملة للعدسات.', photo: '' },
      { id: 'd_1003_2', name: 'كابل Lightning to Type-C أصلي مضفر', category: 'إكسسوارات وشواحن', condition: 'أصلي', sellPrice: 480, qty: 15, warranty: 'ضمان 3 شهور', description: 'يدعم الشحن السريع ونقل البيانات.', photo: '' },
      { id: 'd_1003_3', name: 'ساعة Apple Watch SE 44mm', category: 'سماعات وساعات', condition: 'مستعمل بحالة ممتازة', sellPrice: 9200, qty: 2, warranty: 'ضمان 30 يوم', description: 'بالشاحن الأصلي و 2 استيك إضافي.', photo: '' }
    ],
    'SH-1004': [
      { id: 'd_1004_1', name: 'شاحن Samsung 45W Super Fast الأصلي', category: 'إكسسوارات وشواحن', condition: 'أصلي', sellPrice: 980, qty: 9, warranty: 'ضمان 6 شهور', description: 'متوافق مع سلسلة S و A من سامسونج.', photo: '' },
      { id: 'd_1004_2', name: 'سماعة Redmi Buds 5 Pro أصلية', category: 'سماعات وساعات', condition: 'جديد', sellPrice: 1950, qty: 5, warranty: 'ضمان 6 شهور', description: 'عزل ضوضاء نشط ANC وبطارية تدوم 38 ساعة.', photo: '' }
    ],
    'SH-1005': [
      { id: 'd_1005_1', name: 'شاحن Anker 65W GaN ثلاثي المنافذ', category: 'إكسسوارات وشواحن', condition: 'جديد', sellPrice: 149, qty: 11, warranty: 'ضمان سنتين', description: 'يشحن اللابتوب والموبايل معاً بكفاءة عالية.', photo: '' },
      { id: 'd_1005_2', name: 'آيفون 15 برو ماكس 256GB تيتانيوم طبيعي', category: 'موبايلات وأجهزة', condition: 'مستعمل بحالة ممتازة', sellPrice: 3850, qty: 2, warranty: 'ضمان 30 يوم', description: 'نظيف جداً بطارية 96% شامل الكرتون.', photo: '' },
      { id: 'd_1005_3', name: 'سماعة AirPods 3 أصلية', category: 'سماعات وساعات', condition: 'جديد', sellPrice: 540, qty: 6, warranty: 'ضمان سنة', description: 'أصلية بضمان حاسبات العرب.', photo: '' }
    ]
  };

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
    return DEMO_SHOP_STOREFRONTS[code] || [];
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
      version: 2,
      exportedAt: new Date().toISOString(),
      settings,
      tickets,
      expenses,
      inventory: getInventory(),
      inventoryTransactions: getInventoryTransactions(),
      storeOrders: getStoreOrders(),
      suppliers: getSuppliers()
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
  }

  async function seedDemoDataIfEmpty() {
    const existing = await getTickets();
    if (existing.length > 0) return false;

    const now = Date.now();
    const day = 86400000;
    const fmtDate = (ms) => new Date(ms).toISOString().slice(0, 10);

    const demoTickets = [
      {
        id: 't_demo_1',
        ticketNo: 'SR-1001',
        customerName: 'محمد حسن عبد الله',
        customerPhone: '01012345671',
        deviceType: 'mobile',
        brandModel: 'iPhone 13 Pro',
        color: 'أزرق سماوي',
        serial: '356842119044210',
        lockType: 'pin',
        lockPin: '4820',
        lockPattern: [],
        checklist: ['شريحة SIM', 'كسر بالشاشة'],
        issue: 'تغيير شاشة أصلية + فحص سماعة المكالمات',
        notes: 'العميل مستعجل عليه النهاردة مساءً',
        estimatedCost: 4800,
        partsCost: 3400,
        deposit: 1500,
        warrantyDays: 30,
        technician: 'أحمد (فني هاردوير)',
        status: 'ready',
        durationMinutes: 120,
        readyAt: new Date(now - 3600000).toISOString(),
        dueDate: fmtDate(now),
        deliveredAt: null,
        photos: [],
        createdAt: new Date(now - day * 1).toISOString(),
        updatedAt: new Date(now - 3600000).toISOString(),
        history: [
          { status: 'received', at: new Date(now - day * 1).toISOString(), note: 'تم استلام الجهاز' },
          { status: 'repairing', at: new Date(now - 14400000).toISOString(), note: 'تم تركيب الشاشة الجديدة' },
          { status: 'ready', at: new Date(now - 3600000).toISOString(), note: 'تم اختبار اللمس والفيس آي دي بنجاح' }
        ]
      },
      {
        id: 't_demo_2',
        ticketNo: 'SR-1002',
        customerName: 'سارة محمود إبراهيم',
        customerPhone: '01122334455',
        deviceType: 'laptop',
        brandModel: 'Dell Latitude 5420',
        color: 'فضي',
        serial: 'DL-5420-9981A',
        lockType: 'none',
        lockPin: '',
        lockPattern: [],
        checklist: ['شاحن / كابل', 'خدوش بالظهر'],
        issue: 'تنظيف مروحة + تغيير معجون حراري + تركيب SSD 512GB',
        notes: 'تنزيل ويندوز 11 بدون مسح بارتيشن D',
        estimatedCost: 2300,
        partsCost: 1450,
        deposit: 500,
        warrantyDays: 90,
        technician: 'كريم (فني سوفتوير)',
        status: 'repairing',
        durationMinutes: 90,
        readyAt: new Date(now + 47 * 60000).toISOString(),
        dueDate: fmtDate(now),
        deliveredAt: null,
        photos: [],
        createdAt: new Date(now - day * 1.5).toISOString(),
        updatedAt: new Date(now - 7200000).toISOString(),
        history: [
          { status: 'received', at: new Date(now - day * 1.5).toISOString(), note: 'تم الاستلام مع الشاحن الأصلي' },
          { status: 'repairing', at: new Date(now - 7200000).toISOString(), note: 'جاري تنزيل النسخة والتعريفات' }
        ]
      },
      {
        id: 't_demo_3',
        ticketNo: 'SR-1003',
        customerName: 'خالد عادل',
        customerPhone: '01298765432',
        deviceType: 'mobile',
        brandModel: 'Samsung Galaxy A54',
        color: 'أسود',
        serial: '358910045221901',
        lockType: 'pattern',
        lockPin: '',
        lockPattern: [1, 2, 3, 5, 7, 8, 9],
        checklist: ['جراب / كفر', 'قاطع باور (لا يعمل)'],
        issue: 'عطل شحن (سوكيت شحن + آي سي شحن)',
        notes: 'الجهاز فصل فجأة على الشاحن',
        estimatedCost: 950,
        partsCost: 350,
        deposit: 0,
        warrantyDays: 14,
        technician: 'أحمد (فني هاردوير)',
        status: 'awaiting_approval',
        durationMinutes: 180,
        readyAt: new Date(now + 135 * 60000).toISOString(),
        dueDate: fmtDate(now),
        deliveredAt: null,
        photos: [],
        createdAt: new Date(now - day * 2).toISOString(),
        updatedAt: new Date(now - day * 1).toISOString(),
        history: [
          { status: 'received', at: new Date(now - day * 2).toISOString(), note: 'استلام قاطع باور' },
          { status: 'awaiting_approval', at: new Date(now - day * 1).toISOString(), note: 'بانتظار موافقة العميل على السعر' }
        ]
      },
      {
        id: 't_demo_4',
        ticketNo: 'SR-1004',
        customerName: 'يوسف طارق',
        customerPhone: '01555112233',
        deviceType: 'mobile',
        brandModel: 'Xiaomi Redmi Note 12',
        color: 'أخضر',
        serial: '864219051238844',
        lockType: 'pin',
        lockPin: '112233',
        lockPattern: [],
        checklist: ['جراب / كفر'],
        issue: 'تغيير بطارية أصلية',
        notes: '',
        estimatedCost: 850,
        partsCost: 420,
        deposit: 850,
        warrantyDays: 30,
        technician: 'محمود',
        status: 'delivered',
        durationMinutes: 60,
        readyAt: new Date(now - day * 3).toISOString(),
        dueDate: fmtDate(now - day * 3),
        deliveredAt: new Date(now - day * 3).toISOString(),
        photos: [],
        createdAt: new Date(now - day * 4).toISOString(),
        updatedAt: new Date(now - day * 3).toISOString(),
        history: [
          { status: 'received', at: new Date(now - day * 4).toISOString(), note: 'تم الاستلام' },
          { status: 'ready', at: new Date(now - day * 3.2).toISOString(), note: 'البطارية تعمل بكفاءة' },
          { status: 'delivered', at: new Date(now - day * 3).toISOString(), note: 'تم التسليم وتحصيل كامل المبلغ' }
        ]
      },
      {
        id: 't_demo_5',
        ticketNo: 'SR-1005',
        customerName: 'منى سعيد',
        customerPhone: '01099887766',
        deviceType: 'tablet',
        brandModel: 'iPad Air 4',
        color: 'رمادي',
        serial: 'DMQ99412Q16M',
        lockType: 'none',
        lockPin: '',
        lockPattern: [],
        checklist: ['كسر بالشاشة'],
        issue: 'تغيير باغة (زجاج خارجي فقط)',
        notes: 'التاتش شغال سليم',
        estimatedCost: 1800,
        partsCost: 650,
        deposit: 500,
        warrantyDays: 14,
        technician: 'أحمد (فني هاردوير)',
        status: 'awaiting_part',
        durationMinutes: 2880,
        readyAt: new Date(now + 26 * 3600000).toISOString(),
        dueDate: fmtDate(now + day * 2),
        deliveredAt: null,
        photos: [],
        createdAt: new Date(now - day * 0.5).toISOString(),
        updatedAt: new Date(now - day * 0.3).toISOString(),
        history: [
          { status: 'received', at: new Date(now - day * 0.5).toISOString(), note: 'تم الاستلام' },
          { status: 'awaiting_part', at: new Date(now - day * 0.3).toISOString(), note: 'تم طلب الباغة من المورد' }
        ]
      }
    ];

    const demoExpenses = [
      {
        id: 'exp_demo_1',
        title: 'قصدير وفلكس ولوازم لحام',
        category: 'خامات ومواد صيانة',
        amount: 320,
        date: fmtDate(now - day * 2),
        notes: 'مشتريات من شارع العطار'
      },
      {
        id: 'exp_demo_2',
        title: 'فاتورة كهرباء المحل',
        category: 'إيجار ومرافق',
        amount: 450,
        date: fmtDate(now - day * 1),
        notes: ''
      }
    ];

    for (const t of demoTickets) await saveTicket(t);
    for (const e of demoExpenses) await saveExpense(e);
    return true;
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
    getAdminStore,
    saveAdminStore,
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
    seedDemoDataIfEmpty,
    compressImageFile
  };
})(window);
