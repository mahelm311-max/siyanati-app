(function (global) {
  'use strict';

  const DB = global.SiyanatiDB;
  const Gemini = global.SiyanatiGemini;
  const Cloud = global.SiyanatiCloud;
  const Security = global.SiyanatiSecurity;
  const I18n = global.SiyanatiI18n;
  const Receipt = global.SiyanatiReceipt;
  const Pattern = global.SiyanatiPattern;
  const Signature = global.SiyanatiSignature;
  const esc = Receipt.esc;

  let logoTapCount = 0;
  let logoTapTimer = null;
  const DEV_IDLE_TIMEOUT_MS = 30 * 60 * 1000;

  function syncCloudTicketSafe(ticket) {
    if (Cloud && Cloud.isConnected() && ticket) {
      Cloud.syncTicket(ticket, state.settings).catch(() => {});
      Cloud.syncShop(state.settings, state.tickets.length).catch(() => {});
    }
  }

  function syncCloudStorefrontSafe() {
    if (Cloud && Cloud.isConnected() && typeof Cloud.syncPublicStorefront === 'function') {
      const eff = getEffectivePlan();
      const publicItems = eff === 'free' ? [] : DB.getInventory().filter((it) => Boolean(it.forSale));
      Cloud.syncPublicStorefront(state.settings, publicItems).catch(() => {});
    }
  }

  const state = {
    tab: 'home', // home | new | finance | customers | settings | portal | ads
    tickets: [],
    expenses: [],
    settings: null,
    role: 'owner', // owner | tech
    searchQuery: '',
    statusFilter: 'all',
    activeBranchId: 'all', // 'all' or branch.id
    financePeriod: 'month', // day | month | year | all
    financeSubTab: 'overview', // overview | suppliers | inventory | commissions
    invView: 'split', // split | for_sale | internal | log | orders
    invSearch: '',
    invEditingId: null,
    invDraftPhoto: '',
    activeSupplierId: null,
    financeDate: new Date().toISOString().slice(0, 10), // YYYY-MM-DD
    financeMonth: new Date().toISOString().slice(0, 7), // YYYY-MM
    financeYear: String(new Date().getFullYear()), // YYYY
    customerQuery: '',
    portalQuery: '',
    portalTab: 'shops', // 'shops' (الشاشة الأولى: دليل المحلات ومتاجرها) | 'track' (الشاشة الثانية: متابعة الجهاز)
    portalAreaFilter: 'all',
    portalSortBy: 'rating', // 'rating' | 'reviews'
    portalShopSearch: '',
    portalSelectedShopCode: '', // المحل المختار من الصفحة الرئيسية للعميل (لعرض قائمة المخزن/الصيانة)
    portalShopSubView: 'menu', // menu | store | reviews
    portalStoreCategory: 'all',
    portalStoreSearch: '',
    portalCloudStorefront: {},
    portalShopCode: '',
    portalTrackMode: 'phone', // 'phone' | 'receipt'
    portalPhoneLocal: '',
    portalCloudTicket: null,
    portalCloudLoading: false,
    draftRatingStars: 5,
    qrScannerStream: null,
    editingTicketId: null,
    draftPhotos: [],
    draftPattern: [],
    draftDurationMins: 60,
    draftPreCheck: { powerOffUntestable: false, items: {} },
    draftIntakeSignature: '',
    draftDataBackupAck: true,
    activeIntakeSigCtrl: null,
    draftDeliveryPhotos: [],
    draftDeliverySignature: '',
    activeDeliverySigCtrl: null,
    revealPickupPin: {},
    activePatternCtrl: null,
    activeDetailId: null,
    receiptFormat: 'thermal',
    authUser: null,
    onboarding: {
      active: true,
      step: 'welcome', // welcome | role_auth | shop_phone | shop_setup | shop_plan | tech_login
      authRole: '', // owner | tech | customer | advertiser
      authMode: 'login', // login | register
      authShowPass: false,
      authError: '',
      phone: '',
      shopName: '',
      address: '',
      countryIso: DB.detectCountryOffline(),
      currency: DB.getCountryProfile(DB.detectCountryOffline()).currency,
      countryCode: DB.getCountryProfile(DB.detectCountryOffline()).dial,
      ownerPin: '',
      plan: 'shop',
      billingCycle: 'yearly'
    },
    billingCycleView: 'yearly', // monthly | yearly
    checkoutPlanId: null,
    checkout: {
      kind: 'shop', // shop | customer
      planId: null,
      billingCycle: 'monthly',
      channel: 'card', // card | transfer
      receiptImage: '',
      fromOnboarding: false,
      error: '',
      lastReceipt: null
    },
    support: {
      open: false,
      tab: 'new', // new | track
      type: 'complaint', // complaint | request | suggestion
      trackQuery: '',
      lastCreated: null
    },
    adPortal: {
      fromOnboarding: false,
      subTab: 'create', // create | track
      selectedPkg: 'featured_7d',
      billingCycle: 'monthly', // monthly | yearly
      countryIso: DB.detectCountryOffline(),
      mediaType: 'image', // image | video
      ctaType: 'whatsapp',
      targetCountry: 'ALL',
      targetAudience: 'all',
      draftTitle: '',
      draftText: '',
      draftAdvertiser: '',
      draftPhone: '',
      draftEmail: '',
      draftCtaValue: '',
      draftCtaLabel: '',
      draftPromoCode: '',
      draftPaymentMethod: '',
      draftPaymentRef: '',
      draftImage: '',
      draftVideoData: '',
      draftVideoMime: '',
      draftVideoDur: 0,
      draftVideoUrl: '',
      draftReceiptImage: '',
      lastSubmittedAd: null,
      trackQuery: ''
    },
    adWidget: {
      currentAdId: '',
      remainingSec: 0,
      totalSec: 0,
      muted: true
    },
    gemini: {
      open: false,
      loading: false,
      draftInput: '',
      messages: []
    },
    custPlanSelectedId: '',
    custBillingCycle: 'monthly', // monthly | yearly
    admin: {
      view: 'closed', // closed | login | verify | dashboard
      activeDevId: '',
      pendingDevId: '',
      pendingEmail: '',
      challengeA: 0,
      challengeB: 0,
      showPassword: false,
      lastActivityAt: 0,
      filter: 'all', // all | active | trial | free | suspended
      search: '',
      subTab: 'shops', // shops | customers | permissions | ads | support
      custSearch: '',
      adFilter: 'pending', // pending | approved | rejected | paused | all
      supportFilter: 'open', // open | in_progress | resolved | all
      supportSearch: '',
      editingDevId: '', // '' | 'new' | dev.id
      totpSetupSecret: '',
      totpSetupDevId: ''
    }
  };

  function getCountdownParts(readyAtIso) {
    if (!readyAtIso) return null;
    const diff = new Date(readyAtIso).getTime() - Date.now();
    const expired = diff <= 0;
    const abs = Math.max(0, diff);
    const totalSec = Math.floor(abs / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return { expired, diff, days, hours, mins, secs, pad };
  }

  function formatCompactCountdown(readyAtIso) {
    const p = getCountdownParts(readyAtIso);
    if (!p) return '';
    if (p.expired) return 'حان موعد التسليم';
    if (p.days > 0) return `باقي ${p.days} يوم و ${p.hours} س ${p.pad(p.mins)} د`;
    return `باقي ${p.pad(p.hours)}:${p.pad(p.mins)}:${p.pad(p.secs)}`;
  }

  function tickAllCountdowns() {
    document.querySelectorAll('[data-cd-compact]').forEach((el) => {
      const iso = el.getAttribute('data-cd-compact');
      const p = getCountdownParts(iso);
      if (!p) return;
      el.textContent = '⏱️ ' + formatCompactCountdown(iso);
      el.classList.toggle('danger', p.expired);
    });

    document.querySelectorAll('[data-cd-box]').forEach((box) => {
      const iso = box.getAttribute('data-cd-box');
      const createdIso = box.getAttribute('data-cd-created');
      const p = getCountdownParts(iso);
      if (!p) return;
      const dEl = box.querySelector('[data-unit="d"]');
      const hEl = box.querySelector('[data-unit="h"]');
      const mEl = box.querySelector('[data-unit="m"]');
      const sEl = box.querySelector('[data-unit="s"]');
      const msgEl = box.querySelector('[data-cd-msg]');
      const barEl = box.querySelector('[data-cd-bar]');

      if (dEl) dEl.textContent = p.pad(p.days);
      if (hEl) hEl.textContent = p.pad(p.hours);
      if (mEl) mEl.textContent = p.pad(p.mins);
      if (sEl) sEl.textContent = p.pad(p.secs);

      if (msgEl) {
        msgEl.textContent = p.expired
          ? 'انتهى الوقت المحدد — جاري التجهيز النهائي للاستلام'
          : `موعد التسليم المتوقع: ${Receipt.formatDateTimeAr(iso)}`;
      }
      box.classList.toggle('cd-expired', p.expired);

      if (barEl && createdIso) {
        const start = new Date(createdIso).getTime();
        const end = new Date(iso).getTime();
        const pct = end > start ? Math.min(100, Math.max(4, Math.round(((Date.now() - start) / (end - start)) * 100))) : 100;
        barEl.style.width = pct + '%';
      }
    });
  }

  function statusInfo(id) {
    return DB.STATUSES.find((s) => s.id === id) || DB.STATUSES[0];
  }

  function isOverdue(ticket) {
    if (ticket.status === 'delivered' || ticket.status === 'rejected' || ticket.status === 'ready' || ticket.status === 'delivery_pending' || ticket.status === 'delivery_disputed') return false;
    if (ticket.readyAt) return new Date(ticket.readyAt).getTime() < Date.now();
    if (!ticket.dueDate) return false;
    const today = new Date().toISOString().slice(0, 10);
    return ticket.dueDate < today;
  }

  function getBranches() {
    const list = (state.settings && Array.isArray(state.settings.branches) && state.settings.branches.length)
      ? state.settings.branches
      : [{ id: 'br_main', name: 'الفرع الرئيسي', address: (state.settings && state.settings.address) || '', phone: (state.settings && state.settings.phone) || '' }];
    return list;
  }

  function getBranchLimitForCurrentPlan() {
    const eff = getEffectivePlan();
    if (eff === 'center') return Infinity;
    if (eff === 'shop') return (state.settings && state.settings.proBranchLimit) || 3;
    return (state.settings && state.settings.freeBranchLimit) || 1;
  }

  function getBranchNameById(branchId) {
    const br = getBranches().find((b) => b.id === branchId);
    return br ? br.name : getBranches()[0].name;
  }

  function filterTicketsByBranch(list) {
    if (!state.activeBranchId || state.activeBranchId === 'all') return list;
    const mainId = getBranches()[0].id;
    return list.filter((t) => (t.branchId || mainId) === state.activeBranchId);
  }

  function renderBranchBar() {
    const branches = getBranches();
    const limit = getBranchLimitForCurrentPlan();
    const eff = getEffectivePlan();
    const limitText = Number.isFinite(limit) ? `${branches.length}/${limit}` : `${branches.length}/∞`;
    return `
      <div class="branch-bar">
        <div class="branch-pills">
          <button type="button" class="branch-pill ${state.activeBranchId === 'all' ? 'active' : ''}" onclick="SiyanatiApp.selectBranch('all')">🏢 كل الفروع (${branches.length})</button>
          ${branches.map((b) => `
            <button type="button" class="branch-pill ${state.activeBranchId === b.id ? 'active' : ''}" onclick="SiyanatiApp.selectBranch('${esc(b.id)}')">${esc(b.name)}</button>
          `).join('')}
        </div>
        ${state.role === 'owner' ? `
          <button type="button" class="branch-add-btn" onclick="SiyanatiApp.openAddBranchModal()" title="إضافة فرع جديد (${eff === 'center' ? 'غير محدود' : 'الحد: ' + limit})">
            + فرع (${limitText})
          </button>
        ` : ''}
      </div>
    `;
  }

  async function autoConfirmExpiredDeliveries() {
    const nowMs = Date.now();
    let changed = false;
    for (const t of state.tickets) {
      if (t.status === 'delivery_pending' && t.deliveryAutoConfirmAt) {
        if (new Date(t.deliveryAutoConfirmAt).getTime() <= nowMs) {
          const nowIso = new Date().toISOString();
          t.status = 'delivered';
          t.deliveredAt = nowIso;
          t.deliveryConfirmation = {
            status: 'auto_confirmed_24h',
            at: nowIso,
            note: 'تم تأكيد التسليم تلقائياً بعد مرور 24 ساعة بدون اعتراض'
          };
          t.history = t.history || [];
          t.history.push({ status: 'delivered', at: nowIso, note: 'تأكيد تلقائي للتسليم بعد مرور 24 ساعة بدون اعتراض — تم احتساب الربح' });
          await DB.saveTicket(t);
          syncCloudTicketSafe(t);
          changed = true;
        }
      }
    }
    if (changed) {
      await refreshData();
      render();
      if (state.activeDetailId) renderDetailModal();
    }
  }

  function getWarrantyStatus(ticket) {
    const days = Number(ticket.warrantyDays) || 0;
    if (!days) return { state: 'none', label: 'بدون ضمان' };
    if (ticket.status !== 'delivered' || !ticket.deliveredAt) {
      return { state: 'pending', label: `ضمان ${days} يوم بعد التسليم` };
    }
    const start = new Date(ticket.deliveredAt).getTime();
    const end = start + days * 86400000;
    const left = Math.ceil((end - Date.now()) / 86400000);
    if (left >= 0) {
      return { state: 'active', label: `الضمان ساري (متبقي ${left} يوم)`, daysLeft: left };
    }
    return { state: 'expired', label: `انتهى الضمان منذ ${Math.abs(left)} يوم` };
  }

  function showToast(msg, type) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = (I18n && typeof I18n.t === 'function') ? I18n.t(msg) : msg;
    el.className = 'toast show ' + (type || 'info');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.className = 'toast';
    }, 2800);
  }

  function getEffectivePlan() {
    const s = state.settings;
    if (!s) return 'free';
    if (s.plan === 'free') return 'free';
    if (s.subscriptionStatus === 'trial' && s.trialEndsAt) {
      if (new Date(s.trialEndsAt).getTime() <= Date.now()) return 'free';
    }
    if (s.subscriptionStatus === 'expired' || s.subscriptionStatus === 'suspended') return 'free';
    return s.plan; // 'shop' (PRO) | 'center' (ULTRA)
  }

  function getMonthlyLimitForCurrentPlan() {
    const eff = getEffectivePlan();
    if (eff === 'center') return Infinity;
    if (eff === 'shop') return (state.settings && state.settings.proMonthlyLimit) || 300;
    return (state.settings && state.settings.freeMonthlyLimit) || 30;
  }

  function countThisMonthTickets() {
    const ym = new Date().toISOString().slice(0, 7);
    return state.tickets.filter((t) => String(t.createdAt || '').startsWith(ym)).length;
  }

  async function refreshData() {
    const [settings, tickets, expenses] = await Promise.all([
      DB.getSettings(),
      DB.getTickets(),
      DB.getExpenses()
    ]);
    state.settings = settings;
    state.tickets = tickets;
    state.expenses = expenses;
  }

  function updateHeaderAndNav() {
    const header = document.querySelector('.app-header');
    const nav = document.querySelector('.bottom-nav');
    const shopEl = document.getElementById('header-shop-name');
    const brandTitleEl = document.getElementById('header-brand-title');
    const roleBadge = document.getElementById('header-role-badge');
    const logoutBtn = document.getElementById('btn-logout-user');
    const passBtn = document.getElementById('btn-change-pass');
    const langBtn = document.getElementById('btn-lang-toggle');
    const isEn = Boolean(I18n && I18n.isEn());

    if (langBtn) {
      langBtn.textContent = isEn ? 'عربي' : 'EN';
    }

    if (state.onboarding.active || state.admin.view !== 'closed') {
      if (header) header.style.display = 'none';
      if (nav) nav.style.display = 'none';
      return;
    }
    if (header) header.style.display = 'flex';

    const brandWord = isEn ? 'Siyanati' : 'صيانتي';
    if (brandTitleEl && state.settings) {
      const effPlan = getEffectivePlan();
      if (state.tab === 'portal' || state.tab === 'ads') {
        brandTitleEl.textContent = brandWord;
      } else if (effPlan === 'center') {
        brandTitleEl.innerHTML = `${brandWord} <span class="brand-ultra">ULTRA</span>`;
      } else if (effPlan === 'shop') {
        brandTitleEl.innerHTML = `${brandWord} <span class="brand-pro">PRO</span>`;
      } else {
        brandTitleEl.textContent = brandWord;
      }
    }

    if (shopEl && state.settings) {
      if (state.tab === 'portal') {
        shopEl.textContent = (state.authUser && state.authUser.name) || (isEn ? 'Customer Portal' : 'بوابة العميل');
      } else if (state.tab === 'ads') {
        shopEl.textContent = (state.authUser && state.authUser.name) || (isEn ? 'Advertiser Portal' : 'بوابة الإعلانات');
      } else {
        shopEl.textContent = state.settings.shopName || brandWord;
      }
    }

    if (roleBadge) {
      if (state.tab === 'portal' || state.role === 'customer') {
        roleBadge.innerHTML = `<span class="dot owner"></span> ${isEn ? 'Customer' : 'العميل'}`;
        roleBadge.className = 'role-pill owner role-readonly';
      } else if (state.tab === 'ads') {
        roleBadge.innerHTML = `<span class="dot owner"></span> ${isEn ? 'Advertiser' : 'معلن'}`;
        roleBadge.className = 'role-pill owner role-readonly';
      } else if (state.role === 'tech') {
        roleBadge.innerHTML = `<span class="dot tech"></span> ${isEn ? 'Tech' : 'الفني'}`;
        roleBadge.className = 'role-pill tech role-readonly';
      } else {
        roleBadge.innerHTML = `<span class="dot owner"></span> ${isEn ? 'Owner' : 'المدير'}`;
        roleBadge.className = 'role-pill owner role-readonly';
      }
    }

    if (passBtn) {
      passBtn.style.display = state.authUser ? 'inline-flex' : 'none';
    }
    if (logoutBtn) {
      logoutBtn.textContent = isEn ? '🚪 Sign Out' : '🚪 خروج';
    }

    if (nav) nav.style.display = (state.tab === 'portal' || state.tab === 'ads') ? 'none' : 'flex';

    const navLabels = {
      home: isEn ? 'Devices' : 'الأجهزة',
      customers: isEn ? 'Warranty' : 'الضمان',
      new: isEn ? 'Intake' : 'استلام',
      finance: isEn ? 'Finance' : 'الأرباح',
      settings: isEn ? 'Settings' : 'الإعدادات'
    };

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      const t = btn.getAttribute('data-tab');
      btn.classList.toggle('active', t === state.tab);
      const sp = btn.querySelector('span');
      if (sp && navLabels[t]) sp.textContent = navLabels[t];
      if (t === 'finance') {
        btn.style.display = state.role === 'tech' ? 'none' : 'flex';
      }
    });
  }

  function setTab(tab, opts) {
    opts = opts || {};
    if (tab === 'portal' && state.role !== 'customer') {
      showToast('🔒 لا يمكن الانتقال لشاشة العميل أثناء تسجيل الدخول — سجّل الخروج أولاً ثم ادخل كعميل', 'warn');
      return;
    }
    if (tab === 'ads' && state.role !== 'advertiser') {
      showToast('🔒 لا يمكن الانتقال لبوابة الإعلانات أثناء تسجيل الدخول — سجّل الخروج أولاً ثم ادخل كمعلن', 'warn');
      return;
    }
    if (['home', 'new', 'inventory', 'customers', 'finance', 'settings'].includes(tab) && state.role !== 'owner' && state.role !== 'tech') {
      showToast('🔒 للوصول لواجهة المحل أو الفني يرجى تسجيل الخروج أولاً والدخول بالحساب المخصص', 'warn');
      return;
    }
    if (tab === 'finance' && state.role === 'tech') {
      showToast('شاشة الأرباح والحسابات متاحة لصاحب المحل فقط', 'warn');
      return;
    }
    if (state.activePatternCtrl) {
      state.activePatternCtrl.destroy();
      state.activePatternCtrl = null;
    }
    if (state.activeIntakeSigCtrl) {
      state.activeIntakeSigCtrl.destroy();
      state.activeIntakeSigCtrl = null;
    }
    if (tab === 'new' && !opts.keepEditing) {
      state.editingTicketId = null;
      state.draftPhotos = [];
      state.draftPattern = [];
      state.draftDurationMins = 60;
      state.draftPreCheck = { powerOffUntestable: false, items: {} };
      state.draftIntakeSignature = '';
      state.draftDataBackupAck = true;
    }
    state.tab = tab;
    updateHeaderAndNav();
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ==================== RENDER HOME / DASHBOARD ====================
  function renderHome() {
    const cur = state.settings.currency || 'ج.م';
    const scopedTickets = filterTicketsByBranch(state.tickets);
    const activeStatuses = ['received', 'diagnosing', 'awaiting_approval', 'awaiting_part', 'repairing'];
    const inProgressCount = scopedTickets.filter((t) => activeStatuses.includes(t.status)).length;
    const readyCount = scopedTickets.filter((t) => t.status === 'ready').length;
    const pendingDeliveryCount = scopedTickets.filter((t) => t.status === 'delivery_pending').length;
    const disputedCount = scopedTickets.filter((t) => t.status === 'delivery_disputed').length;
    const overdueCount = scopedTickets.filter(isOverdue).length;

    const todayStr = toLocalYMD(new Date().toISOString());
    let todayProfit = 0;
    // Profit is ONLY counted on confirmed delivered tickets (status === 'delivered')
    scopedTickets.forEach((t) => {
      if (t.status === 'delivered' && toLocalYMD(t.deliveredAt || t.updatedAt) === todayStr) {
        todayProfit += (Number(t.estimatedCost) || 0) - (Number(t.partsCost) || 0);
      }
    });
    state.expenses.forEach((e) => {
      if (toLocalYMD(e.date) === todayStr) todayProfit -= Number(e.amount) || 0;
    });

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = scopedTickets.filter((t) => {
      if (state.statusFilter === 'active' && !activeStatuses.includes(t.status)) return false;
      if (state.statusFilter === 'overdue' && !isOverdue(t)) return false;
      if (state.statusFilter !== 'all' && state.statusFilter !== 'active' && state.statusFilter !== 'overdue' && t.status !== state.statusFilter) return false;
      if (q) {
        const hay = `${t.ticketNo} ${t.customerName} ${t.customerPhone} ${t.brandModel} ${t.issue} ${t.serial || ''} ${t.branchName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const monthlyCount = countThisMonthTickets();
    const effPlan = getEffectivePlan();
    const limit = getMonthlyLimitForCurrentPlan();
    const pct = Number.isFinite(limit) ? Math.min(100, Math.round((monthlyCount / limit) * 100)) : 0;

    let planBar = '';
    if (state.settings.subscriptionStatus === 'trial' && state.settings.trialEndsAt) {
      const pTrial = getCountdownParts(state.settings.trialEndsAt);
      const planInfo = DB.PLANS_CATALOG[state.settings.plan] || DB.PLANS_CATALOG.shop;
      if (pTrial && !pTrial.expired) {
        planBar = `
          <div class="plan-banner trial-active-banner" onclick="SiyanatiApp.setTab('settings')">
            <div class="plan-banner-top">
              <span>✨ تجربة مجانية (3 أيام): <strong>${esc(planInfo.name)}</strong></span>
              <span class="plan-upgrade-link">باقي ${pTrial.days} يوم و ${pTrial.hours} س ⬅️</span>
            </div>
            <div class="exp-meta">الحد الشهري: ${Number.isFinite(limit) ? `${monthlyCount} / ${limit} جهاز` : 'أجهزة غير محدودة (∞)'} • يمكنك بعدها الاشتراك أو الرجوع للمجانية.</div>
          </div>
        `;
      } else {
        planBar = `
          <div class="plan-banner trial-expired-banner">
            <div class="plan-banner-top">
              <span>⏰ انتهت الـ 3 أيام التجريبية لـ <strong>${esc(planInfo.name)}</strong></span>
            </div>
            <div class="btn-row mt-10">
              <button type="button" class="btn btn-primary btn-sm" onclick="SiyanatiApp.openCheckout('${esc(state.settings.plan)}')">اشترك الآن (شهري / سنوي)</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.downgradeToFree()">الرجوع للباقة المجانية</button>
            </div>
          </div>
        `;
      }
    } else if (effPlan === 'free') {
      planBar = `
        <div class="plan-banner" onclick="SiyanatiApp.setTab('settings')">
          <div class="plan-banner-top">
            <span>الباقة المجانية: <strong>${monthlyCount} / ${limit}</strong> جهاز هذا الشهر</span>
            <span class="plan-upgrade-link">${state.settings.trialUsed ? 'ترقية لـ PRO / ULTRA ⬅️' : 'جرّب PRO أو ULTRA 3 أيام مجاناً ⬅️'}</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    } else if (effPlan === 'shop') {
      planBar = `
        <div class="plan-banner" onclick="SiyanatiApp.setTab('settings')">
          <div class="plan-banner-top">
            <span>الباقة البرو (PRO): <strong>${monthlyCount} / ${limit}</strong> جهاز هذا الشهر</span>
            <span class="plan-upgrade-link">ترقية لـ ULTRA (غير محدود ∞) ⬅️</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    }

    const kpiHtml = `
      <div class="kpi-grid">
        <div class="kpi-card kpi-teal" onclick="SiyanatiApp.setFilter('active')">
          <div class="kpi-num">${inProgressCount}</div>
          <div class="kpi-label">تحت الصيانة</div>
        </div>
        <div class="kpi-card kpi-green" onclick="SiyanatiApp.setFilter('ready')">
          <div class="kpi-num">${readyCount}</div>
          <div class="kpi-label">جاهز للاستلام</div>
        </div>
        <div class="kpi-card kpi-red" onclick="SiyanatiApp.setFilter('overdue')">
          <div class="kpi-num">${overdueCount}</div>
          <div class="kpi-label">متأخر عن الميعاد</div>
        </div>
        ${state.role === 'owner' ? `
        <div class="kpi-card kpi-amber" onclick="SiyanatiApp.setTab('finance')">
          <div class="kpi-num">${todayProfit.toLocaleString('ar-EG')}</div>
          <div class="kpi-label">صافي ربح اليوم (${esc(cur)})</div>
        </div>` : `
        <div class="kpi-card kpi-slate">
          <div class="kpi-num">${state.tickets.length}</div>
          <div class="kpi-label">إجمالي الأجهزة</div>
        </div>`}
      </div>
    `;

    const filters = [
      { id: 'all', label: `الكل (${scopedTickets.length})` },
      { id: 'active', label: `قيد العمل (${inProgressCount})` },
      { id: 'ready', label: `جاهز (${readyCount})` },
      { id: 'delivery_pending', label: `بانتظار تأكيد التسليم (${pendingDeliveryCount})` },
      ...(disputedCount > 0 ? [{ id: 'delivery_disputed', label: `⚠️ اعتراض (${disputedCount})` }] : []),
      { id: 'awaiting_approval', label: 'بانتظار موافقة' },
      { id: 'overdue', label: `متأخر (${overdueCount})` },
      { id: 'delivered', label: 'تم التسليم ✅' }
    ];

    const listHtml = filtered.length === 0 ? `
      <div class="empty-state">
        <div class="empty-icon">📱</div>
        <h3>لا توجد تذاكر مطابقة</h3>
        <p>اضغط على زر "استلام جهاز" بالأسفل لتسجيل أول جهاز في 20 ثانية</p>
        <button class="btn btn-primary" onclick="SiyanatiApp.setTab('new')">+ استلام جهاز جديد</button>
      </div>
    ` : filtered.map((t) => {
      const st = statusInfo(t.status);
      const rem = Math.max(0, (Number(t.estimatedCost) || 0) - (Number(t.deposit) || 0));
      const overdue = isOverdue(t);
      const waType = t.status === 'ready' ? 'ready' : (t.status === 'awaiting_approval' ? 'quote' : 'received');
      const devIcon = t.deviceType === 'laptop' ? '💻' : (t.deviceType === 'tablet' ? '📟' : (t.deviceType === 'watch' ? '⌚' : '📱'));
      return `
        <article class="ticket-card ${overdue ? 'is-overdue' : ''}" onclick="SiyanatiApp.openDetail('${esc(t.id)}')">
          <div class="ticket-card-head">
            <div class="ticket-title-wrap">
              <span class="device-emoji">${devIcon}</span>
              <div>
                <div class="ticket-model">${esc(t.brandModel)}</div>
                <div class="ticket-sub">${esc(t.customerName)} • <span dir="ltr">${esc(t.ticketNo)}</span></div>
              </div>
            </div>
            <span class="status-badge" style="color:${st.color};background:${st.bg}">${esc(st.label)}</span>
          </div>
          <div class="ticket-issue">${esc(t.issue)}</div>
          <div class="ticket-card-foot">
            <div class="ticket-meta-pills">
              ${(t.readyAt && t.status !== 'delivered' && t.status !== 'rejected' && t.status !== 'ready')
                ? `<span class="mini-pill cd-pill ${overdue ? 'danger' : ''}" data-cd-compact="${esc(t.readyAt)}">⏱️ ${esc(formatCompactCountdown(t.readyAt))}</span>`
                : (overdue ? `<span class="mini-pill danger">⏰ متأخر</span>` : (t.dueDate ? `<span class="mini-pill">📅 ${esc(Receipt.formatDateAr(t.dueDate))}</span>` : ''))}
              ${t.branchName && getBranches().length > 1 ? `<span class="mini-pill">🏢 ${esc(t.branchName)}</span>` : ''}
              ${t.photos && t.photos.length ? `<span class="mini-pill">📷 ${t.photos.length}</span>` : ''}
              ${t.customerApproval && t.customerApproval.decision === 'approved' ? `<span class="mini-pill ok">✅ وافق العميل</span>` : ''}
              ${t.customerApproval && t.customerApproval.decision === 'rejected' ? `<span class="mini-pill danger">❌ رفض العميل</span>` : ''}
              ${t.lockType === 'pattern' && t.lockPattern && t.lockPattern.length ? `<span class="mini-pill">🔒 نقش</span>` : ''}
              ${t.status !== 'delivered' && rem > 0 ? `<span class="mini-pill warn">متبقي ${esc(Receipt.formatMoney(rem, cur))}</span>` : `<span class="mini-pill ok">خالص</span>`}
            </div>
            <a class="wa-quick-btn" href="${Receipt.buildWhatsAppUrl(t, state.settings, waType)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="إرسال واتساب سريع">واتساب</a>
          </div>
        </article>
      `;
    }).join('');

    return `
      ${renderBranchBar()}
      ${planBar}
      ${disputedCount > 0 ? `
        <div class="plan-banner trial-expired-banner" onclick="SiyanatiApp.setFilter('delivery_disputed')">
          <div class="plan-banner-top">
            <span>⚠️ تنبيه عاجل: يوجد <strong>${disputedCount} اعتراض عميل</strong> على عدم الاستلام!</span>
            <span class="plan-upgrade-link">مراجعة الآن ⬅️</span>
          </div>
        </div>
      ` : ''}
      ${kpiHtml}
      <div class="search-bar-wrap">
        <input type="search" id="home-search" class="search-input" placeholder="ابحث باسم العميل، الموبايل، رقم الإيصال SR-..." value="${esc(state.searchQuery)}" oninput="SiyanatiApp.onSearch(this.value)">
      </div>
      <div class="filter-strip">
        ${filters.map((f) => `<button class="filter-pill ${state.statusFilter === f.id ? 'active' : ''}" onclick="SiyanatiApp.setFilter('${f.id}')">${esc(f.label)}</button>`).join('')}
      </div>
      <div class="ticket-list">${listHtml}</div>
    `;
  }

  // ==================== RENDER NEW / EDIT TICKET FORM ====================
  function renderTicketForm() {
    const editing = state.editingTicketId ? state.tickets.find((t) => t.id === state.editingTicketId) : null;
    const cur = state.settings.currency || 'ج.م';

    // Existing customer suggestions
    const uniqueCustomers = [];
    const seenPhones = new Set();
    state.tickets.forEach((t) => {
      if (t.customerPhone && !seenPhones.has(t.customerPhone)) {
        seenPhones.add(t.customerPhone);
        uniqueCustomers.push({ name: t.customerName, phone: t.customerPhone });
      }
    });

    const lockType = editing ? (editing.lockType || 'none') : 'none';
    const checkedItems = editing ? (editing.checklist || []) : [];
    const defaultDue = editing ? (editing.dueDate || '') : new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const techs = state.settings.technicians || ['أحمد'];
    const branches = getBranches();
    const selectedBranchId = editing ? (editing.branchId || branches[0].id) : (state.activeBranchId !== 'all' ? state.activeBranchId : branches[0].id);

    const est = editing ? (editing.estimatedCost || 0) : '';
    const dep = editing ? (editing.deposit || 0) : '';
    const remInit = Math.max(0, (Number(est) || 0) - (Number(dep) || 0));

    return `
      <div class="page-head">
        <h2>${editing ? `تعديل تذكرة ${esc(editing.ticketNo)}` : 'استلام جهاز جديد'}</h2>
        ${editing ? `<button class="btn btn-ghost btn-sm" onclick="SiyanatiApp.openDetail('${esc(editing.id)}')">إلغاء</button>` : ''}
      </div>

      <form id="ticket-form" class="card-form" onsubmit="SiyanatiApp.submitTicket(event)">
        <div class="form-section">
          <div class="section-title">1. بيانات العميل</div>
          <div class="form-grid">
            <div class="field">
              <label>اسم العميل *</label>
              <input type="text" name="customerName" list="customers-datalist" required placeholder="مثال: أحمد محمد" value="${esc(editing ? editing.customerName : '')}" oninput="SiyanatiApp.autoFillCustomer(this.value)">
              <datalist id="customers-datalist">
                ${uniqueCustomers.map((c) => `<option value="${esc(c.name)}">${esc(c.phone)}</option>`).join('')}
              </datalist>
            </div>
            <div class="field">
              <label>رقم الموبايل (واتساب) *</label>
              <input type="tel" name="customerPhone" id="inp-cust-phone" required dir="ltr" placeholder="01012345678" value="${esc(editing ? editing.customerPhone : '')}">
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="section-title">2. بيانات الجهاز والعطل</div>
          <div class="chip-group" id="device-type-chips">
            ${DB.DEVICE_TYPES.map((dt) => {
              const sel = (editing ? editing.deviceType : 'mobile') === dt.id;
              return `<label class="chip-radio ${sel ? 'selected' : ''}"><input type="radio" name="deviceType" value="${dt.id}" ${sel ? 'checked' : ''} onchange="SiyanatiApp.syncChipGroup('device-type-chips')"><span>${esc(dt.label)}</span></label>`;
            }).join('')}
          </div>

          <div class="form-grid">
            <div class="field">
              <label>الماركة والموديل *</label>
              <input type="text" name="brandModel" required placeholder="مثال: iPhone 13 Pro / Dell 5420" value="${esc(editing ? editing.brandModel : '')}">
            </div>
            <div class="field">
              <label>اللون</label>
              <input type="text" name="color" placeholder="أسود / فضي" value="${esc(editing ? editing.color : '')}">
            </div>
          </div>

          <div class="field">
            <label>الرقم التسلسلي / IMEI (اختياري)</label>
            <input type="text" name="serial" dir="ltr" placeholder="356842..." value="${esc(editing ? editing.serial : '')}">
          </div>

          <div class="field">
            <label>وصف العطل والمطلوب *</label>
            <textarea name="issue" rows="2" required placeholder="مثال: تغيير شاشة + فحص بطارية">${esc(editing ? editing.issue : '')}</textarea>
          </div>
        </div>

        <div class="form-section">
          <div class="section-title">3. قفل الشاشة (لاختبار الجهاز بعد الصيانة)</div>
          <div class="chip-group" id="lock-type-chips">
            <label class="chip-radio ${lockType === 'none' ? 'selected' : ''}"><input type="radio" name="lockType" value="none" ${lockType === 'none' ? 'checked' : ''} onchange="SiyanatiApp.onLockTypeChange('none')"><span>بدون قفل</span></label>
            <label class="chip-radio ${lockType === 'pin' ? 'selected' : ''}"><input type="radio" name="lockType" value="pin" ${lockType === 'pin' ? 'checked' : ''} onchange="SiyanatiApp.onLockTypeChange('pin')"><span>رقم سري / باسورد</span></label>
            <label class="chip-radio ${lockType === 'pattern' ? 'selected' : ''}"><input type="radio" name="lockType" value="pattern" ${lockType === 'pattern' ? 'checked' : ''} onchange="SiyanatiApp.onLockTypeChange('pattern')"><span>رسم النقش (Pattern)</span></label>
          </div>

          <div id="lock-pin-wrap" class="field" style="display:${lockType === 'pin' ? 'block' : 'none'}">
            <label>الرمز السري أو كلمة المرور</label>
            <input type="text" name="lockPin" dir="ltr" placeholder="مثال: 123456" value="${esc(editing ? editing.lockPin : '')}">
          </div>

          <div id="lock-pattern-wrap" class="pattern-box" style="display:${lockType === 'pattern' ? 'flex' : 'none'}">
            <div class="pattern-hint">ارسم النقش بإصبعك أو الماوس (نقطة البداية خضراء):</div>
            <canvas id="pattern-canvas"></canvas>
            <div class="pattern-actions">
              <span id="pattern-seq-label" class="pattern-seq">${state.draftPattern.length ? 'النقش: ' + state.draftPattern.join(' → ') : 'لم يتم رسم نقش بعد'}</span>
              <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.clearPattern()">مسح النقش</button>
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="section-title">4. حالة الاستلام والمرفقات + صور الجهاز</div>
          <div class="checklist-grid">
            ${DB.CHECKLIST_ITEMS.map((item) => {
              const checked = checkedItems.includes(item);
              return `<label class="check-chip"><input type="checkbox" name="checklist" value="${esc(item)}" ${checked ? 'checked' : ''}><span>${esc(item)}</span></label>`;
            }).join('')}
          </div>

          <div class="photo-uploader">
            <label class="btn btn-outline photo-btn">
              📷 تصوير / إضافة صور للجهاز (حماية من الخلافات)
              <input type="file" accept="image/*" capture="environment" multiple hidden onchange="SiyanatiApp.onPhotoFiles(this.files)">
            </label>
            <div id="photo-preview-grid" class="photo-grid">${renderDraftPhotosHtml()}</div>
          </div>

          <div class="security-box mt-10">
            <div class="security-box-head">
              <strong>🛡️ فحص الأمان الشامل قبل الصيانة (حماية للعميل والمحل)</strong>
              <button type="button" class="mini-chip-btn" onclick="SiyanatiApp.markAllPreChecksOk()">تعيين الكل سليم ✅</button>
            </div>
            <label class="check-chip poweroff-chip" style="margin:8px 0">
              <input type="checkbox" id="chk-poweroff-untestable" ${state.draftPreCheck.powerOffUntestable ? 'checked' : ''} onchange="SiyanatiApp.togglePreCheckPowerOff(this.checked)">
              <span>⚡ الجهاز مستلم فاصل باور — لا يمكن فحص الوظائف قبل التشغيل</span>
            </label>
            <div class="precheck-grid ${state.draftPreCheck.powerOffUntestable ? 'is-disabled' : ''}" id="precheck-grid">
              ${DB.PRE_REPAIR_CHECKS.map((chk) => {
                const stVal = (state.draftPreCheck.items && state.draftPreCheck.items[chk.id]) || 'untested';
                const badge = stVal === 'ok' ? '✅ سليم' : (stVal === 'fault' ? '❌ عطل' : '⚪ لم يُفحص');
                return `
                  <button type="button" class="precheck-btn state-${stVal}" onclick="SiyanatiApp.cyclePreCheck('${chk.id}')">
                    <span class="precheck-lbl">${esc(chk.label)}</span>
                    <span class="precheck-st">${badge}</span>
                  </button>
                `;
              }).join('')}
            </div>
            <div class="exp-meta" style="margin-top:6px">اضغط على أي بند للتبديل السريع بين: <strong>سليم ✅</strong> / <strong>به عطل ❌</strong> / <strong>لم يُفحص ⚪</strong></div>
          </div>
        </div>

        <div class="form-section">
          <div class="section-title">5. التسعير، الضمان وموعد التسليم</div>
          <div class="form-grid">
            <div class="field">
              <label>السعر للعميل (${esc(cur)}) *</label>
              <input type="number" min="0" step="any" name="estimatedCost" id="inp-est-cost" required placeholder="0" value="${esc(est)}" oninput="SiyanatiApp.updateRemainingCalc()">
            </div>
            <div class="field">
              <label>العربون المدفوع (${esc(cur)})</label>
              <input type="number" min="0" step="any" name="deposit" id="inp-deposit" placeholder="0" value="${esc(dep)}" oninput="SiyanatiApp.updateRemainingCalc()">
            </div>
          </div>

          <div class="remaining-preview">
            <span>المتبقي على العميل:</span>
            <strong id="calc-remaining">${esc(Receipt.formatMoney(remInit, cur))}</strong>
          </div>

          ${state.role === 'owner' ? `
          <div class="field">
            <label>تكلفة قطعة الغيار عليك (${esc(cur)}) — سري لحساب صافي الربح</label>
            <input type="number" min="0" step="any" name="partsCost" placeholder="0" value="${esc(editing ? (editing.partsCost || 0) : '')}">
          </div>` : ''}

          <div class="duration-picker-box">
            <label class="dur-title">⏱️ مدة التسليم المتفق عليها مع العميل (تظهر له كعدّاد تنازلي)</label>
            <div class="dur-chips" id="duration-preset-chips">
              ${[
                { mins: 30, label: '30 دقيقة' },
                { mins: 60, label: 'ساعة' },
                { mins: 120, label: 'ساعتين' },
                { mins: 240, label: '4 ساعات' },
                { mins: 1440, label: 'يوم (24 س)' },
                { mins: 2880, label: 'يومين (48 س)' }
              ].map((d) => `<button type="button" class="dur-chip ${state.draftDurationMins === d.mins ? 'active' : ''}" onclick="SiyanatiApp.selectDurationPreset(${d.mins})">${d.label}</button>`).join('')}
            </div>
            <div class="form-grid">
              <div class="field">
                <label>أو اكتب عدد الأيام</label>
                <input type="number" min="0" max="60" id="inp-dur-days" value="${Math.floor((state.draftDurationMins || 0) / 1440)}" oninput="SiyanatiApp.onCustomDurationInput()">
              </div>
              <div class="field">
                <label>وعدد الساعات</label>
                <input type="number" min="0" max="720" step="0.5" id="inp-dur-hours" value="${Number((((state.draftDurationMins || 0) % 1440) / 60).toFixed(1))}" oninput="SiyanatiApp.onCustomDurationInput()">
              </div>
            </div>
            <div class="dur-preview" id="dur-preview-text">
              موعد التسليم المحسوب: <strong>${esc(Receipt.formatDateTimeAr(new Date(Date.now() + (state.draftDurationMins || 60) * 60000).toISOString()))}</strong>
            </div>
            <input type="hidden" name="durationMinutes" id="inp-dur-mins" value="${state.draftDurationMins || 60}">
          </div>

          <div class="form-grid">
            <div class="field">
              <label>تاريخ التسليم (تلقائي)</label>
              <input type="date" name="dueDate" id="inp-due-date" value="${esc(defaultDue)}">
            </div>
            <div class="field">
              <label>مدة الضمان (بالأيام)</label>
              <select name="warrantyDays">
                ${[0, 7, 14, 30, 60, 90, 180].map((d) => {
                  const curW = editing ? Number(editing.warrantyDays || 0) : 14;
                  return `<option value="${d}" ${curW === d ? 'selected' : ''}>${d === 0 ? 'بدون ضمان' : d + ' يوم'}</option>`;
                }).join('')}
              </select>
            </div>
          </div>

          <div class="form-grid">
            <div class="field">
              <label>الفرع المستلم للجهاز 🏢</label>
              <select name="branchId">
                ${branches.map((b) => `<option value="${esc(b.id)}" ${selectedBranchId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>الفني المسؤول</label>
              <select name="technician">
                ${techs.map((tech) => `<option value="${esc(tech)}" ${(editing && editing.technician === tech) ? 'selected' : ''}>${esc(tech)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label>ملاحظات داخلية</label>
            <input type="text" name="notes" placeholder="ملاحظة للفني فقط" value="${esc(editing ? editing.notes : '')}">
          </div>
        </div>

        <div class="form-section">
          <div class="section-title">6. ✍️ توثيق الاستلام وتوقيع العميل الإلكتروني</div>
          <div class="security-pin-hint">
            🔑 سيتم توليد <strong>كود استلام سري (4 أرقام)</strong> تلقائياً لهذه التذكرة ويظهر للعميل على الإيصال ورسالة الواتساب — لضمان عدم تسليم الجهاز لأي شخص غير صاحبه!
          </div>
          <label class="check-chip" style="margin:8px 0;width:100%">
            <input type="checkbox" name="dataBackupAck" ${state.draftDataBackupAck ? 'checked' : ''} onchange="SiyanatiApp.toggleDataBackupAck(this.checked)">
            <span>إقرار العميل بمراجعة حالة الجهاز والمرفقات ومسؤوليته عن النسخ الاحتياطي للبيانات</span>
          </label>
          <div class="sig-pad-wrap">
            <div class="sig-pad-head">
              <span>توقيع العميل بإصبعه وقت الاستلام (اختياري وموصى به):</span>
              <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.clearIntakeSignature()">مسح التوقيع</button>
            </div>
            <canvas id="intake-signature-canvas" class="sig-canvas"></canvas>
            <div id="intake-sig-status" class="exp-meta">${state.draftIntakeSignature ? '✅ تم تسجيل توقيع العميل' : 'وقّع داخل المربع بالأعلى ليُحفظ ويُطبع على الإيصال'}</div>
          </div>
        </div>

        <button type="submit" class="btn btn-primary btn-lg btn-block">
          ${editing ? '💾 حفظ التعديلات' : '✅ حفظ التذكرة وإصدار الإيصال الموثّق'}
        </button>
      </form>
    `;
  }

  function renderDraftPhotosHtml() {
    if (!state.draftPhotos.length) {
      return '<div class="photo-empty">لم يتم إضافة صور بعد (يتم ضغط الصور تلقائياً لتوفير المساحة)</div>';
    }
    return state.draftPhotos.map((src, i) => `
      <div class="photo-thumb">
        <img src="${src}" alt="صورة ${i + 1}">
        <button type="button" class="photo-del" onclick="SiyanatiApp.removeDraftPhoto(${i})">×</button>
      </div>
    `).join('');
  }

  function initPatternInForm() {
    const canvas = document.getElementById('pattern-canvas');
    if (canvas) {
      if (state.activePatternCtrl) state.activePatternCtrl.destroy();
      state.activePatternCtrl = Pattern.attachInteractive(canvas, state.draftPattern, (seq) => {
        state.draftPattern = seq;
        const lbl = document.getElementById('pattern-seq-label');
        if (lbl) lbl.textContent = seq.length ? 'النقش: ' + seq.join(' → ') : 'لم يتم رسم نقش بعد';
      });
    }
    initIntakeSignatureInForm();
  }

  function initIntakeSignatureInForm() {
    const canvas = document.getElementById('intake-signature-canvas');
    if (!canvas || !Signature) return;
    if (state.activeIntakeSigCtrl) state.activeIntakeSigCtrl.destroy();
    state.activeIntakeSigCtrl = Signature.attach(canvas, state.draftIntakeSignature, (dataUrl) => {
      state.draftIntakeSignature = dataUrl;
      const st = document.getElementById('intake-sig-status');
      if (st) st.textContent = dataUrl ? '✅ تم تسجيل توقيع العميل' : 'وقّع داخل المربع بالأعلى ليُحفظ ويُطبع على الإيصال';
    });
  }

  // ==================== RENDER FINANCE & PROFIT ====================
  const AR_MONTHS = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  function toLocalYMD(dateStr) {
    if (!dateStr) return '';
    const s = String(dateStr);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const d = new Date(s);
    if (isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function filterByPeriod(dateStr, period) {
    if (period === 'all') return true;
    const ymd = toLocalYMD(dateStr);
    if (!ymd) return false;
    if (period === 'day') return ymd === state.financeDate;
    if (period === 'month') return ymd.slice(0, 7) === state.financeMonth;
    if (period === 'year') return ymd.slice(0, 4) === String(state.financeYear);
    return true;
  }

  function getFinancePeriodLabel() {
    const p = state.financePeriod;
    if (p === 'all') return 'كل الفترات';
    if (p === 'day') {
      const d = new Date(state.financeDate + 'T12:00:00');
      return isNaN(d.getTime())
        ? state.financeDate
        : d.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }
    if (p === 'month') {
      const parts = String(state.financeMonth || '').split('-');
      const yr = parts[0] || new Date().getFullYear();
      const moIdx = Math.max(0, Math.min(11, (Number(parts[1]) || 1) - 1));
      return `${AR_MONTHS[moIdx]} ${yr}`;
    }
    if (p === 'year') return `سنة ${state.financeYear}`;
    return '';
  }

  function getAvailableYears() {
    const curY = new Date().getFullYear();
    const set = new Set([curY - 2, curY - 1, curY, curY + 1]);
    state.tickets.forEach((t) => {
      const y = Number(toLocalYMD(t.deliveredAt || t.createdAt).slice(0, 4));
      if (y >= 2020) set.add(y);
    });
    state.expenses.forEach((e) => {
      const y = Number(toLocalYMD(e.date).slice(0, 4));
      if (y >= 2020) set.add(y);
    });
    return Array.from(set).sort((a, b) => b - a);
  }

  function renderFinancePicker() {
    const p = state.financePeriod;
    if (p === 'all') return '';

    const years = getAvailableYears();
    if (p === 'day') {
      return `
        <div class="fin-picker-bar">
          <button type="button" class="fin-step-btn" onclick="SiyanatiApp.stepFinancePeriod(-1)" title="اليوم السابق">‹</button>
          <input type="date" class="fin-date-input" value="${esc(state.financeDate)}" onchange="SiyanatiApp.setFinanceDate(this.value)">
          <button type="button" class="fin-step-btn" onclick="SiyanatiApp.stepFinancePeriod(1)" title="اليوم التالي">›</button>
          <button type="button" class="fin-today-btn" onclick="SiyanatiApp.resetFinanceToday()">اليوم</button>
        </div>
      `;
    }
    if (p === 'month') {
      const parts = String(state.financeMonth || '').split('-');
      const selY = Number(parts[0]) || new Date().getFullYear();
      const selM = Number(parts[1]) || (new Date().getMonth() + 1);
      return `
        <div class="fin-picker-bar">
          <button type="button" class="fin-step-btn" onclick="SiyanatiApp.stepFinancePeriod(-1)" title="الشهر السابق">‹</button>
          <select class="fin-select" onchange="SiyanatiApp.setFinanceMonthPart('month', this.value)">
            ${AR_MONTHS.map((name, idx) => `<option value="${String(idx + 1).padStart(2, '0')}" ${selM === idx + 1 ? 'selected' : ''}>${name}</option>`).join('')}
          </select>
          <select class="fin-select fin-select-year" onchange="SiyanatiApp.setFinanceMonthPart('year', this.value)">
            ${years.map((y) => `<option value="${y}" ${selY === y ? 'selected' : ''}>${y}</option>`).join('')}
          </select>
          <button type="button" class="fin-step-btn" onclick="SiyanatiApp.stepFinancePeriod(1)" title="الشهر التالي">›</button>
        </div>
      `;
    }
    if (p === 'year') {
      const selY = Number(state.financeYear) || new Date().getFullYear();
      return `
        <div class="fin-picker-bar">
          <button type="button" class="fin-step-btn" onclick="SiyanatiApp.stepFinancePeriod(-1)" title="السنة السابقة">‹</button>
          <select class="fin-select" onchange="SiyanatiApp.setFinanceYear(this.value)">
            ${years.map((y) => `<option value="${y}" ${selY === y ? 'selected' : ''}>سنة ${y}</option>`).join('')}
          </select>
          <button type="button" class="fin-step-btn" onclick="SiyanatiApp.stepFinancePeriod(1)" title="السنة التالية">›</button>
        </div>
      `;
    }
    return '';
  }

  function renderProUltraLockCard(featureTitle, featureDesc) {
    const canTrial = !state.settings.trialUsed;
    return `
      <div class="ultra-lock-card">
        <div class="btn-row" style="justify-content:center;margin-bottom:6px">
          <span class="brand-pro">PRO (محدود)</span>
          <span class="brand-ultra">ULTRA (غير محدود ∞)</span>
        </div>
        <h3>🔒 ${esc(featureTitle)}</h3>
        <p>${esc(featureDesc)}</p>
        <div class="btn-row">
          <button type="button" class="btn btn-outline" onclick="SiyanatiApp.chooseProPlan('shop')">
            ${canTrial ? '✨ جرّب PRO (3 أيام مجاناً)' : 'ترقية إلى PRO'}
          </button>
          <button type="button" class="btn btn-primary" onclick="SiyanatiApp.chooseProPlan('center')">
            ${canTrial ? '🚀 جرّب ULTRA (3 أيام مجاناً)' : 'ترقية إلى ULTRA (∞)'}
          </button>
        </div>
      </div>
    `;
  }

  function renderInventoryCardItem(it, cur) {
    const isLow = Number(it.qty) <= Number(it.minQty || 0);
    const outOfStock = Number(it.qty) <= 0;
    const unitMargin = (Number(it.sellPrice) || 0) - (Number(it.buyPrice) || 0);
    return `
      <div class="inv-card-full ${isLow ? 'is-low' : ''} ${it.forSale ? 'is-for-sale' : 'is-internal'}">
        <div class="inv-card-top">
          ${it.photo ? `<img src="${it.photo}" alt="${esc(it.name)}" class="inv-thumb">` : `<div class="inv-thumb-placeholder">${it.forSale ? '🛍️' : '🔧'}</div>`}
          <div class="inv-card-info">
            <div class="exp-title">
              ${esc(it.name)}
              ${outOfStock ? '<span class="mini-pill danger">نفذت الكمية</span>' : (isLow ? '<span class="mini-pill danger">نقص!</span>' : '')}
            </div>
            <div class="inv-badges-row">
              <span class="mini-pill ${it.forSale ? 'sale-pill' : 'internal-pill'}">${it.forSale ? '👁️ معروض للبيع للعميل' : '🔒 غير معروض (داخلي)'}</span>
              ${it.category ? `<span class="mini-pill">${esc(it.category)}</span>` : ''}
              ${it.condition ? `<span class="mini-pill">${esc(it.condition)}</span>` : ''}
              ${it.warranty ? `<span class="mini-pill">${esc(it.warranty)}</span>` : ''}
            </div>
            <div class="exp-meta">
              شراء: <strong>${esc(Receipt.formatMoney(it.buyPrice, cur))}</strong> •
              بيع: <strong style="color:var(--gold-light)">${esc(Receipt.formatMoney(it.sellPrice, cur))}</strong> •
              ربح القطعة: <strong style="color:#4ADE9B">+${esc(Receipt.formatMoney(unitMargin, cur))}</strong>
              ${it.sku ? ' • ' + esc(it.sku) : ''}
            </div>
            ${it.description ? `<div class="exp-meta" style="margin-top:2px">${esc(it.description)}</div>` : ''}
          </div>
        </div>

        <div class="inv-card-actions">
          <div class="inv-trade-btns">
            <button type="button" class="btn btn-success btn-sm" onclick="SiyanatiApp.openInventoryTradeModal('${esc(it.id)}', 'sale')" ${outOfStock ? 'disabled' : ''}>💵 بيع</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.openInventoryTradeModal('${esc(it.id)}', 'purchase')">📥 شراء / توريد</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.toggleInventoryForSale('${esc(it.id)}')" title="نقل بين المعروض للبيع وغير المعروض">
              ${it.forSale ? '🔒 نقل لغير المعروض' : '🛍️ عرض للبيع للعميل'}
            </button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.editInventoryItem('${esc(it.id)}')" title="تعديل">✏️</button>
          </div>
          <div class="inv-qty-ctrl">
            <button type="button" class="inv-btn" onclick="SiyanatiApp.adjustInventoryQty('${esc(it.id)}', -1)">−</button>
            <strong class="inv-qty-val">${it.qty}</strong>
            <button type="button" class="inv-btn" onclick="SiyanatiApp.adjustInventoryQty('${esc(it.id)}', 1)">+</button>
            <button type="button" class="icon-del-btn" onclick="SiyanatiApp.removeInventoryItem('${esc(it.id)}')" title="حذف">🗑️</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderInventorySubTab(cur) {
    const effPlan = getEffectivePlan();
    const isFree = effPlan === 'free';
    const isUltra = effPlan === 'center';
    const invLimit = isUltra ? Infinity : (isFree ? 100 : ((state.settings && state.settings.proInventoryLimit) || 30));
    const allItems = DB.getInventory();
    const txs = DB.getInventoryTransactions();
    const orders = DB.getStoreOrders();
    const pendingOrders = orders.filter((o) => o.status === 'pending');

    const q = String(state.invSearch || '').trim().toLowerCase();
    const filteredItems = q
      ? allItems.filter((i) => `${i.name} ${i.sku || ''} ${i.category || ''} ${i.description || ''}`.toLowerCase().includes(q))
      : allItems;

    const forSaleItems = filteredItems.filter((i) => Boolean(i.forSale));
    const internalItems = filteredItems.filter((i) => !i.forSale);
    const totalForSaleCount = allItems.filter((i) => Boolean(i.forSale)).length;
    const totalInternalCount = allItems.filter((i) => !i.forSale).length;

    const lowStock = allItems.filter((i) => Number(i.qty) <= Number(i.minQty || 0));
    const totalBuyVal = allItems.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.buyPrice) || 0), 0);
    const totalSalesRev = txs.filter((x) => x.type === 'sale').reduce((s, x) => s + (Number(x.totalAmount) || 0), 0);
    const totalSalesProf = txs.filter((x) => x.type === 'sale').reduce((s, x) => s + (Number(x.profit) || 0), 0);
    const pct = Number.isFinite(invLimit) ? Math.min(100, Math.round((allItems.length / invLimit) * 100)) : 0;

    const editingItem = state.invEditingId ? allItems.find((x) => x.id === state.invEditingId) : null;
    const view = state.invView || (isFree ? 'internal' : 'split');
    const defaultForSale = !isFree && (!editingItem || Boolean(editingItem.forSale));

    return `
      ${isFree ? `
        <div class="plan-banner" onclick="SiyanatiApp.openCheckout('shop')">
          <div class="plan-banner-top">
            <span>🔧 الباقة المجانية: <strong>المخزن الداخلي (غير المعروض للبيع) مفتوح مجاناً</strong></span>
            <span class="plan-upgrade-link">👑 رقّي لفتح المعروض للبيع للعملاء ⬅️</span>
          </div>
          <div class="exp-meta">قائمة البضاعة المعروضة للبيع ومتجر العملاء متاحة حصرياً في الباقات المدفوعة (PRO / ULTRA).</div>
        </div>
      ` : (!isUltra ? `
        <div class="plan-banner" onclick="SiyanatiApp.setTab('settings')">
          <div class="plan-banner-top">
            <span>مخزن باقة PRO: <strong>${allItems.length} / ${invLimit}</strong> صنف</span>
            <span class="plan-upgrade-link">ترقية لـ ULTRA لعدد غير محدود (∞) ⬅️</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      ` : '')}

      ${!isFree && pendingOrders.length ? `
        <div class="plan-banner" style="border-color:rgba(74,222,155,0.45);background:rgba(74,222,155,0.09)" onclick="SiyanatiApp.setInvView('orders')">
          <div class="plan-banner-top">
            <span>🛒 لديك <strong>${pendingOrders.length} طلب شراء جديد</strong> من عملاء المتجر!</span>
            <span class="plan-upgrade-link">عرض الطلبات ⬅️</span>
          </div>
        </div>
      ` : ''}

      ${lowStock.length ? `
        <div class="plan-banner trial-expired-banner">
          <div class="plan-banner-top">
            <span>⚠️ تنبيه نواقص المخزن: <strong>${lowStock.length} أصناف</strong> وصلت للحد الأدنى!</span>
          </div>
          <div class="exp-meta">${lowStock.map((x) => esc(x.name) + ' (متبقي ' + x.qty + ')').join(' • ')}</div>
        </div>
      ` : ''}

      <div class="kpi-grid">
        <div class="kpi-card kpi-green">
          <div class="kpi-num">${isFree ? '🔒' : totalForSaleCount}</div>
          <div class="kpi-label">🛍️ معروض للبيع ${isFree ? '(مدفوعة)' : 'للعميل'}</div>
        </div>
        <div class="kpi-card kpi-amber">
          <div class="kpi-num">${totalInternalCount}</div>
          <div class="kpi-label">🔧 غير معروض (مجاني)</div>
        </div>
        <div class="kpi-card kpi-teal">
          <div class="kpi-num">${totalBuyVal.toLocaleString('ar-EG')}</div>
          <div class="kpi-label">قيمة المخزون (${esc(cur)})</div>
        </div>
        <div class="kpi-card kpi-blue">
          <div class="kpi-num">${totalSalesRev.toLocaleString('ar-EG')}</div>
          <div class="kpi-label">مبيعات البضاعة (ربح ${totalSalesProf.toLocaleString('ar-EG')})</div>
        </div>
      </div>

      <div class="inv-mode-tabs">
        <button type="button" class="inv-mode-tab ${view === 'split' ? 'active' : ''}" onclick="SiyanatiApp.setInvView('split')">📦 القسمين معاً</button>
        <button type="button" class="inv-mode-tab ${view === 'internal' ? 'active' : ''}" onclick="SiyanatiApp.setInvView('internal')">🔧 غير معروض — مجاني (${totalInternalCount})</button>
        <button type="button" class="inv-mode-tab ${view === 'for_sale' ? 'active' : ''}" onclick="SiyanatiApp.setInvView('for_sale')">🛍️ معروض للبيع ${isFree ? '👑' : `(${totalForSaleCount})`}</button>
        <button type="button" class="inv-mode-tab ${view === 'orders' ? 'active' : ''}" onclick="SiyanatiApp.setInvView('orders')">🛒 طلبات ${isFree ? '👑' : `(${pendingOrders.length})`}</button>
        <button type="button" class="inv-mode-tab ${view === 'log' ? 'active' : ''}" onclick="SiyanatiApp.setInvView('log')">📜 بيع وشراء (${txs.length})</button>
      </div>

      ${view !== 'log' && view !== 'orders' ? `
        <div class="card-block">
          <div class="section-title" style="justify-content:space-between">
            <span>${editingItem ? '✏️ تعديل صنف في المخزن' : '+ إضافة بضاعة / منتج جديد للمخزن'}</span>
            ${editingItem ? `<button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.cancelEditInventory()">إلغاء التعديل</button>` : ''}
          </div>
          <form onsubmit="SiyanatiApp.addInventoryItem(event)">
            <div class="inv-split-choice">
              <label class="inv-radio-card ${defaultForSale ? 'selected' : ''} ${isFree ? 'is-locked-plan' : ''}">
                <input type="radio" name="forSale" value="1" ${defaultForSale ? 'checked' : ''} ${isFree ? 'disabled' : ''} onchange="SiyanatiApp.syncInvRadio(this)">
                <strong>🛍️ بضاعة معروضة للبيع ${isFree ? '<span class="mini-pill warn">👑 باقة مدفوعة</span>' : ''}</strong>
                <span>${isFree ? 'متاح عند الترقية لباقة PRO أو ULTRA لعرض منتجاتك للعملاء' : 'تظهر للعملاء في متجر محلك فور اختيار المحل'}</span>
              </label>
              <label class="inv-radio-card ${!defaultForSale ? 'selected' : ''}">
                <input type="radio" name="forSale" value="0" ${!defaultForSale ? 'checked' : ''} onchange="SiyanatiApp.syncInvRadio(this)">
                <strong>🔧 غير معروضة للبيع (مجانية ✓)</strong>
                <span>قطع غيار ومخزون داخلي للصيانة (متاح مجاناً — مخفي عن العميل)</span>
              </label>
            </div>

            <div class="form-grid">
              <div class="field"><label>اسم المنتج / البضاعة *</label><input type="text" name="name" required placeholder="مثال: شاحن Anker 30W / شاشة iPhone 14" value="${esc(editingItem ? editingItem.name : '')}"></div>
              <div class="field">
                <label>التصنيف</label>
                <select name="category">
                  ${DB.INVENTORY_CATEGORIES.map((c) => `<option value="${esc(c)}" ${(editingItem && editingItem.category === c) ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-grid">
              <div class="field">
                <label>الحالة</label>
                <select name="condition">
                  ${DB.INVENTORY_CONDITIONS.map((c) => `<option value="${esc(c)}" ${(editingItem && editingItem.condition === c) ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                </select>
              </div>
              <div class="field"><label>الضمان (يظهر للعميل)</label><input type="text" name="warranty" placeholder="مثال: ضمان 6 شهور" value="${esc(editingItem ? editingItem.warranty : '')}"></div>
            </div>

            <div class="form-grid">
              <div class="field"><label>الكمية المتوفرة *</label><input type="number" min="0" name="qty" required value="${editingItem ? editingItem.qty : 5}"></div>
              <div class="field"><label>حد التنبيه (أقل كمية)</label><input type="number" min="0" name="minQty" value="${editingItem ? editingItem.minQty : 2}"></div>
            </div>

            <div class="form-grid">
              <div class="field"><label>سعر الشراء عليك (${esc(cur)}) — سري</label><input type="number" min="0" step="any" name="buyPrice" placeholder="0" value="${editingItem ? editingItem.buyPrice : ''}"></div>
              <div class="field"><label>سعر البيع / التركيب (${esc(cur)}) *</label><input type="number" min="0" step="any" name="sellPrice" required placeholder="0" value="${editingItem ? editingItem.sellPrice : ''}"></div>
            </div>

            <div class="form-grid">
              <div class="field"><label>الكود / SKU (اختياري)</label><input type="text" name="sku" dir="ltr" placeholder="ACC-01" value="${esc(editingItem ? editingItem.sku : '')}"></div>
              <div class="field">
                <label>صورة المنتج (اختياري للعملاء)</label>
                <label class="btn btn-outline btn-sm btn-block" style="cursor:pointer;text-align:center">
                  📷 ${state.invDraftPhoto || (editingItem && editingItem.photo) ? 'تغيير الصورة ✓' : 'رفع صورة المنتج'}
                  <input type="file" accept="image/*" hidden onchange="SiyanatiApp.onInvPhotoFile(this.files)">
                </label>
              </div>
            </div>

            <div class="field">
              <label>وصف مختصر للمنتج (يظهر للعميل إذا كان معروضاً للبيع)</label>
              <input type="text" name="description" placeholder="مواصفات، ألوان متوفرة، ملاحظات..." value="${esc(editingItem ? editingItem.description : '')}">
            </div>

            <button type="submit" class="btn btn-primary btn-block">${editingItem ? '💾 حفظ تعديلات المنتج' : (isFree ? '+ إضافة للمخزن الداخلي (غير المعروض)' : '+ إضافة للمخزن')}</button>
          </form>
        </div>

        <div class="search-wrap" style="margin-bottom:10px">
          <input type="search" id="inv-search-inp" class="search-input" placeholder="🔍 ابحث في كامل المخزن بالاسم أو التصنيف أو الكود..." value="${esc(state.invSearch)}" oninput="SiyanatiApp.onInvSearch(this.value)">
        </div>
      ` : ''}

      ${(view === 'split' || view === 'for_sale') ? `
        <div class="card-block inv-half-card inv-half-sale">
          <div class="inv-half-head">
            <div>
              <div class="section-title" style="margin:0">🛍️ النصف الأول: البضاعة المعروضة للبيع (${forSaleItems.length})</div>
              <div class="exp-meta">تظهر هذه المنتجات للعملاء فوراً عند اختيار محلك من الصفحة الرئيسية للعميل (بسعر البيع فقط بدون سعر الشراء)</div>
            </div>
            ${!isFree ? `<span class="mini-pill ok">🛍️ متاح في متجر العملاء</span>` : `<span class="mini-pill warn">👑 باقة مدفوعة</span>`}
          </div>
          ${isFree ? `
            <div class="pro-lock-inline">
              <strong>🔒 قائمة البضاعة المعروضة للبيع متاحة في الباقات المدفوعة فقط (PRO / ULTRA)</strong>
              <p class="muted-note">يمكنك إدارة مخزنك الداخلي غير المعروض للبيع مجاناً بالكامل، وعند الترقية لباقة PRO أو ULTRA ينفتح متجرك للعملاء فوراً مع 3 أيام تجربة مجانية!</p>
              <button type="button" class="btn btn-primary btn-sm" onclick="SiyanatiApp.openCheckout('shop')">👑 ترقية الباقة وفتح متجر البيع</button>
            </div>
          ` : (forSaleItems.length === 0 ? '<div class="muted-note">لا توجد بضاعة معروضة للبيع حالياً — أضف منتجاتك أو انقل أصنافاً من المخزن الداخلي.</div>' : forSaleItems.map((it) => renderInventoryCardItem(it, cur)).join(''))}
        </div>
      ` : ''}

      ${(view === 'split' || view === 'internal') ? `
        <div class="card-block inv-half-card inv-half-internal">
          <div class="inv-half-head">
            <div>
              <div class="section-title" style="margin:0">🔧 النصف الثاني: البضاعة غير المعروضة للبيع (${internalItems.length})</div>
              <div class="exp-meta">مخزون خاص بالمحل وقطع غيار الصيانة — متاح مجاناً في جميع الباقات ومخفي تماماً عن العملاء</div>
            </div>
          </div>
          ${internalItems.length === 0 ? '<div class="muted-note">لا توجد أصناف في المخزن الداخلي غير المعروض حالياً.</div>' : internalItems.map((it) => renderInventoryCardItem(it, cur)).join('')}
        </div>
      ` : ''}

      ${view === 'orders' ? `
        <div class="card-block">
          <div class="section-title">🛒 طلبات شراء العملاء من متجر المحل (${orders.length})</div>
          ${orders.length === 0 ? '<div class="muted-note">لا توجد طلبات شراء من العملاء حتى الآن. عندما يطلب عميل شراء منتج من مخزنك المعروض للبيع سيظهر هنا فوراً.</div>' : orders.map((ord) => {
            const waNum = Receipt.normalizePhone(ord.customerPhone, state.settings.countryCode);
            return `
              <div class="inv-card-full ${ord.status === 'pending' ? 'is-for-sale' : ''}">
                <div class="ticket-card-head">
                  <div>
                    <div class="exp-title">🛍️ ${esc(ord.productName)} × ${ord.qty}</div>
                    <div class="exp-meta">العميل: <strong>${esc(ord.customerName)}</strong> • <span dir="ltr">${esc(ord.customerPhone)}</span></div>
                    <div class="exp-meta">الإجمالي: <strong style="color:var(--gold-light)">${esc(Receipt.formatMoney(ord.totalAmount, cur))}</strong> • ${esc(ord.deliveryMethod || 'استلام من المحل')}</div>
                    ${ord.note ? `<div class="exp-meta">ملاحظة: "${esc(ord.note)}"</div>` : ''}
                    <div class="exp-meta">${new Date(ord.at).toLocaleString('ar-EG')}</div>
                  </div>
                  <span class="mini-pill ${ord.status === 'completed' ? 'sale-pill' : (ord.status === 'cancelled' ? 'danger' : '')}">
                    ${ord.status === 'completed' ? 'تم البيع ✅' : (ord.status === 'cancelled' ? 'ملغي' : 'طلب جديد ⏳')}
                  </span>
                </div>
                <div class="btn-row mt-10">
                  ${ord.status === 'pending' ? `<button type="button" class="btn btn-success btn-sm" onclick="SiyanatiApp.completeStoreOrder('${esc(ord.id)}')">✅ تأكيد البيع وخصم المخزن</button>` : ''}
                  ${ord.status === 'pending' ? `<button type="button" class="btn btn-danger-outline btn-sm" onclick="SiyanatiApp.cancelStoreOrder('${esc(ord.id)}')">❌ إلغاء</button>` : ''}
                  ${waNum ? `<a class="btn btn-wa btn-sm" href="https://wa.me/${waNum}?text=${encodeURIComponent('مرحباً أ/ ' + ord.customerName + '، بخصوص طلبك لمنتج ' + ord.productName + ' من ' + state.settings.shopName)}" target="_blank" rel="noopener">💬 واتساب العميل</a>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${view === 'log' ? `
        <div class="card-block">
          <div class="section-title">📜 سجل حركات البيع والشراء بالمخزن (${txs.length})</div>
          ${txs.length === 0 ? '<div class="muted-note">لم يتم تسجيل حركات بيع أو شراء بعد — اضغط "💵 بيع" أو "📥 شراء" على أي صنف.</div>' : txs.map((tx) => `
            <div class="expense-item">
              <div>
                <div class="exp-title">
                  <span class="mini-pill ${tx.type === 'sale' ? 'sale-pill' : 'internal-pill'}">${tx.type === 'sale' ? '💵 بيع' : '📥 شراء/توريد'}</span>
                  ${esc(tx.itemName)} (×${tx.qty})
                </div>
                <div class="exp-meta">
                  ${esc(Receipt.formatDateAr(tx.date))}
                  ${tx.counterparty ? ' • ' + esc(tx.counterparty) : ''}
                  ${tx.paymentMethod ? ' • ' + esc(tx.paymentMethod) : ''}
                  ${tx.note ? ' • ' + esc(tx.note) : ''}
                </div>
              </div>
              <div class="exp-right">
                <div style="text-align:left">
                  <strong style="color:${tx.type === 'sale' ? '#4ADE9B' : '#FDBA74'}">${tx.type === 'sale' ? '+' : '-'}${esc(Receipt.formatMoney(tx.totalAmount, cur))}</strong>
                  ${tx.type === 'sale' ? `<div class="exp-meta" style="color:#4ADE9B">ربح: +${esc(Receipt.formatMoney(tx.profit, cur))}</div>` : ''}
                </div>
                <button type="button" class="icon-del-btn" onclick="SiyanatiApp.deleteInvTransaction('${esc(tx.id)}')" title="حذف من السجل">🗑️</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    `;
  }

  function renderCommissionsSubTab(deliveredTickets, cur, periodLabel) {
    const effPlan = getEffectivePlan();
    if (effPlan === 'free') {
      return renderProUltraLockCard(
        'تقرير أداء وعمولات الفنيين التلقائي',
        'الميزة دي حصرية لباقة PRO (حتى 3 فنيين) وباقة ULTRA (عدد فنيين غير محدود ∞). اعرف كل فني خلّص كام جهاز وحقق كام ربح واحسب عمولته أوتوماتيك!'
      );
    }
    const isUltra = effPlan === 'center';
    const techLimit = isUltra ? Infinity : ((state.settings && state.settings.proCommissionTechLimit) || 3);
    const pct = Number(state.settings.techCommissionPct) || 15;
    const byTech = {};
    deliveredTickets.forEach((t) => {
      const name = t.technician || 'غير محدد';
      if (!byTech[name]) byTech[name] = { name, count: 0, revenue: 0, profit: 0 };
      const rev = Number(t.estimatedCost) || 0;
      const prof = rev - (Number(t.partsCost) || 0);
      byTech[name].count += 1;
      byTech[name].revenue += rev;
      byTech[name].profit += prof;
    });
    const allRows = Object.values(byTech).sort((a, b) => b.profit - a.profit);
    const hiddenCount = Number.isFinite(techLimit) ? Math.max(0, allRows.length - techLimit) : 0;
    const rows = Number.isFinite(techLimit) ? allRows.slice(0, techLimit) : allRows;
    const totalComm = rows.reduce((s, r) => s + Math.round((Math.max(0, r.profit) * pct) / 100), 0);

    return `
      ${!isUltra ? `
        <div class="plan-banner" onclick="SiyanatiApp.setTab('settings')">
          <div class="plan-banner-top">
            <span>عمولات باقة PRO: <strong>حتى ${techLimit} فنيين</strong></span>
            <span class="plan-upgrade-link">ترقية لـ ULTRA لفنيين غير محدودين (∞) ⬅️</span>
          </div>
          ${hiddenCount > 0 ? `<div class="exp-meta">يوجد ${hiddenCount} فني إضافي مخفي في باقة PRO — رقّي إلى ULTRA لعرض جميع الفنيين.</div>` : ''}
        </div>
      ` : ''}

      <div class="card-block">
        <div class="section-title">نسبة عمولة الفني من صافي ربح التذكرة (${esc(periodLabel)})</div>
        <div class="comm-pct-row">
          <input type="number" min="0" max="100" step="1" id="inp-comm-pct" class="fin-date-input" value="${pct}">
          <span>%</span>
          <button type="button" class="btn btn-primary btn-sm" onclick="SiyanatiApp.updateCommissionPct()">تحديث النسبة</button>
        </div>
        <div class="remaining-preview mt-10">
          <span>إجمالي العمولات المستحقة للفنيين:</span>
          <strong>${esc(Receipt.formatMoney(totalComm, cur))}</strong>
        </div>
      </div>

      <div class="card-block">
        <div class="section-title">تفصيل أداء كل فني</div>
        ${rows.length === 0 ? '<div class="muted-note">لا توجد أجهزة مُسلّمة في هذه الفترة لحساب عمولاتها</div>' : rows.map((r) => {
          const comm = Math.round((Math.max(0, r.profit) * pct) / 100);
          return `
            <div class="expense-item">
              <div>
                <div class="exp-title">👨‍🔧 ${esc(r.name)}</div>
                <div class="exp-meta">${r.count} جهاز مُسلّم • إيراد: ${esc(Receipt.formatMoney(r.revenue, cur))} • صافي ربح: ${esc(Receipt.formatMoney(r.profit, cur))}</div>
              </div>
              <div style="text-align:left">
                <strong class="profit-tag">${esc(Receipt.formatMoney(comm, cur))}</strong>
                <div class="exp-meta">عمولة (${pct}%)</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderSuppliersSubTab(cur) {
    const suppliers = DB.getSuppliers();
    let totalDue = 0;
    let totalPurchasesAll = 0;
    let totalPaidAll = 0;

    const computed = suppliers.map((sup) => {
      const txs = sup.transactions || [];
      let purchases = 0;
      let paid = 0;
      txs.forEach((tx) => {
        if (tx.type === 'purchase') purchases += Number(tx.amount) || 0;
        else if (tx.type === 'payment') paid += Number(tx.amount) || 0;
      });
      const balance = purchases - paid;
      totalPurchasesAll += purchases;
      totalPaidAll += paid;
      if (balance > 0) totalDue += balance;
      return Object.assign({}, sup, { purchases, paid, balance });
    });

    const activeSup = state.activeSupplierId ? computed.find((s) => s.id === state.activeSupplierId) : null;

    if (activeSup) {
      const waNum = Receipt.normalizePhone(activeSup.phone, state.settings.countryCode);
      const waStmt = [
        `مرحباً ${activeSup.name} 👋`,
        `كشف حساب من *${state.settings.shopName}*:`,
        `• إجمالي المسحوبات: ${Receipt.formatMoney(activeSup.purchases, cur)}`,
        `• إجمالي المدفوع: ${Receipt.formatMoney(activeSup.paid, cur)}`,
        `• الرصيد المتبقي: *${Receipt.formatMoney(activeSup.balance, cur)}*`
      ].join('\n');

      return `
        <div class="card-block">
          <div class="page-head">
            <div>
              <div class="ticket-model">🏪 ${esc(activeSup.name)}</div>
              <div class="ticket-sub">${esc(activeSup.specialty || 'مورد قطع غيار')} • <span dir="ltr">${esc(activeSup.phone || '—')}</span></div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.closeSupplierDetail()">→ كل الموردين</button>
          </div>

          <div class="kpi-grid">
            <div class="kpi-card kpi-amber">
              <div class="kpi-num">${activeSup.purchases.toLocaleString('ar-EG')}</div>
              <div class="kpi-label">إجمالي المسحوبات (${esc(cur)})</div>
            </div>
            <div class="kpi-card kpi-green">
              <div class="kpi-num">${activeSup.paid.toLocaleString('ar-EG')}</div>
              <div class="kpi-label">إجمالي المدفوع (${esc(cur)})</div>
            </div>
          </div>

          <div class="remaining-preview">
            <span>الرصيد المتبقي عليك للمورد:</span>
            <strong style="color:${activeSup.balance > 0 ? 'var(--red)' : 'var(--green)'}">${esc(Receipt.formatMoney(activeSup.balance, cur))}</strong>
          </div>

          <div class="btn-row">
            ${waNum ? `<a class="btn btn-wa btn-sm" href="https://wa.me/${waNum}?text=${encodeURIComponent(waStmt)}" target="_blank" rel="noopener">💬 إرسال كشف الحساب واتساب</a>` : ''}
            <button type="button" class="btn btn-danger-outline btn-sm" onclick="SiyanatiApp.deleteSupplier('${esc(activeSup.id)}')">🗑️ حذف المورد</button>
          </div>
        </div>

        <div class="card-block">
          <div class="section-title">تسجيل حركة جديدة (مسحوبات قطع أو سداد دفعة)</div>
          <form onsubmit="SiyanatiApp.addSupplierTx(event, '${esc(activeSup.id)}')">
            <div class="chip-group" id="sup-tx-type-chips">
              <label class="chip-radio selected"><input type="radio" name="type" value="purchase" checked onchange="SiyanatiApp.syncChipGroup('sup-tx-type-chips')"><span>➕ مسحوبات قطع (آجل)</span></label>
              <label class="chip-radio"><input type="radio" name="type" value="payment" onchange="SiyanatiApp.syncChipGroup('sup-tx-type-chips')"><span>💵 سداد دفعة للمورد</span></label>
            </div>
            <div class="form-grid">
              <div class="field"><label>المبلغ (${esc(cur)}) *</label><input type="number" min="1" step="any" name="amount" required placeholder="0"></div>
              <div class="field"><label>التاريخ</label><input type="date" name="date" value="${new Date().toISOString().slice(0, 10)}"></div>
            </div>
            <div class="field"><label>البيان / القطع المسحوبة *</label><input type="text" name="note" required placeholder="مثال: 3 شاشات سامسونج A54 / دفعة كاش"></div>
            <button type="submit" class="btn btn-primary btn-block">💾 تسجيل الحركة في حساب المورد</button>
          </form>
        </div>

        <div class="card-block">
          <div class="section-title">كشف حساب المورد (${(activeSup.transactions || []).length} حركة)</div>
          ${(activeSup.transactions || []).length === 0 ? '<div class="muted-note">لا توجد حركات مسجلة بعد</div>' : activeSup.transactions.map((tx) => `
            <div class="expense-item">
              <div>
                <div class="exp-title">${tx.type === 'purchase' ? '📦 مسحوبات قطع' : '💵 دفعة سداد'} — ${esc(tx.note)}</div>
                <div class="exp-meta">${esc(Receipt.formatDateAr(tx.date))}</div>
              </div>
              <div class="exp-right">
                <strong class="${tx.type === 'purchase' ? 'exp-amount' : 'profit-tag'}">${tx.type === 'purchase' ? '+ ' : '− '}${esc(Receipt.formatMoney(tx.amount, cur))}</strong>
                <button type="button" class="icon-del-btn" onclick="SiyanatiApp.deleteSupplierTx('${esc(activeSup.id)}', '${esc(tx.id)}')" title="حذف">🗑️</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    return `
      <div class="profit-hero ${totalDue > 0 ? 'negative' : ''}">
        <div class="profit-hero-label">إجمالي المتبقي عليك لموردي قطع الغيار</div>
        <div class="profit-hero-val">${esc(Receipt.formatMoney(totalDue, cur))}</div>
        <div class="profit-hero-sub">إجمالي مسحوبات: ${esc(Receipt.formatMoney(totalPurchasesAll, cur))} • تم سداد: ${esc(Receipt.formatMoney(totalPaidAll, cur))}</div>
      </div>

      <div class="card-block">
        <div class="section-title">إضافة مورد / تاجر قطع غيار جديد</div>
        <form onsubmit="SiyanatiApp.addSupplier(event)">
          <div class="form-grid">
            <div class="field"><label>اسم المورد أو الشركة *</label><input type="text" name="name" required placeholder="مثال: شركة العطار للجملة"></div>
            <div class="field"><label>رقم الموبايل / واتساب</label><input type="tel" name="phone" dir="ltr" placeholder="01012345678"></div>
          </div>
          <div class="form-grid">
            <div class="field"><label>التخصص</label><input type="text" name="specialty" placeholder="شاشات / بطاريات / بورد"></div>
            <div class="field"><label>رصيد سابق عليك (${esc(cur)}) — اختياري</label><input type="number" min="0" step="any" name="openingBalance" placeholder="0"></div>
          </div>
          <button type="submit" class="btn btn-primary btn-block">+ إضافة مورد جديد</button>
        </form>
      </div>

      <div class="card-block">
        <div class="section-title">قائمة الموردين (${computed.length})</div>
        ${computed.length === 0 ? '<div class="muted-note">لم يتم إضافة موردين بعد</div>' : computed.map((sup) => `
          <div class="profit-row-item" onclick="SiyanatiApp.openSupplierDetail('${esc(sup.id)}')">
            <div>
              <div class="exp-title">🏪 ${esc(sup.name)}</div>
              <div class="exp-meta">${esc(sup.specialty || 'قطع غيار')} • مسحوبات: ${esc(Receipt.formatMoney(sup.purchases, cur))} • مدفوع: ${esc(Receipt.formatMoney(sup.paid, cur))}</div>
            </div>
            <div style="text-align:left">
              <strong class="${sup.balance > 0 ? 'exp-amount' : 'profit-tag'}">${sup.balance > 0 ? 'عليك ' + esc(Receipt.formatMoney(sup.balance, cur)) : 'خالص ✅'}</strong>
              <div class="exp-meta">كشف الحساب ⬅️</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderFinance() {
    // Hard security guard: Technicians can NEVER view Finance/Profits/Suppliers on ANY plan (Free, PRO, or ULTRA)
    if (state.role === 'tech') {
      return renderHome();
    }
    const cur = state.settings.currency || 'ج.م';
    const p = state.financePeriod;
    const sub = state.financeSubTab || 'overview';
    const effPlan = getEffectivePlan();
    const isUltra = effPlan === 'center';
    const isPaidTier = effPlan === 'shop' || effPlan === 'center';
    const periodLabel = getFinancePeriodLabel();

    const scopedTickets = filterTicketsByBranch(state.tickets);
    // Strict profit rule: ONLY tickets whose delivery is confirmed ('delivered') count toward profit!
    const deliveredTickets = scopedTickets.filter((t) => t.status === 'delivered' && filterByPeriod(t.deliveredAt || t.updatedAt, p));
    const pendingDeliveryCount = scopedTickets.filter((t) => t.status === 'delivery_pending').length;
    const periodExpenses = state.expenses.filter((e) => filterByPeriod(e.date, p));

    let revenue = 0;
    let partsCost = 0;
    deliveredTickets.forEach((t) => {
      revenue += Number(t.estimatedCost) || 0;
      partsCost += Number(t.partsCost) || 0;
    });

    // Direct retail sales from Inventory (filtered by period)
    const periodInvSales = DB.getInventoryTransactions().filter((tx) => tx.type === 'sale' && filterByPeriod(tx.date || tx.at, p));
    let storeSalesRev = 0;
    let storeSalesCost = 0;
    let storeSalesProfit = 0;
    periodInvSales.forEach((tx) => {
      storeSalesRev += Number(tx.totalAmount) || 0;
      storeSalesCost += (Number(tx.unitCost) || 0) * (Number(tx.qty) || 1);
      storeSalesProfit += Number(tx.profit) || 0;
    });

    // Collected deposits on active tickets
    let activeDeposits = 0;
    let pendingReceivables = 0;
    scopedTickets.forEach((t) => {
      if (t.status !== 'delivered' && t.status !== 'rejected') {
        const tot = Number(t.estimatedCost) || 0;
        const dep = Number(t.deposit) || 0;
        activeDeposits += dep;
        pendingReceivables += Math.max(0, tot - dep);
      }
    });

    const totalExpenses = periodExpenses.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
    const totalRevenue = revenue + storeSalesRev;
    const totalCostOfGoods = partsCost + storeSalesCost;
    const grossProfit = (revenue - partsCost) + storeSalesProfit;
    const netProfit = grossProfit - totalExpenses;
    const maxBar = Math.max(totalRevenue, totalCostOfGoods, totalExpenses, Math.abs(netProfit), 1);

    const subTabsHtml = `
      <div class="fin-subtabs fin-subtabs-4">
        <button type="button" class="fin-subtab ${sub === 'overview' ? 'active' : ''}" onclick="SiyanatiApp.setFinanceSubTab('overview')">💰 الأرباح</button>
        <button type="button" class="fin-subtab ${sub === 'suppliers' ? 'active' : ''}" onclick="SiyanatiApp.setFinanceSubTab('suppliers')">🏪 الموردين</button>
        <button type="button" class="fin-subtab ${sub === 'inventory' ? 'active' : ''}" onclick="SiyanatiApp.setFinanceSubTab('inventory')">📦 المخزن ${isPaidTier ? '' : '🔒'}</button>
        <button type="button" class="fin-subtab ${sub === 'commissions' ? 'active' : ''}" onclick="SiyanatiApp.setFinanceSubTab('commissions')">👨‍🔧 العمولات ${isPaidTier ? '' : '🔒'}</button>
      </div>
    `;

    if (sub === 'suppliers') {
      return `
        <div class="page-head"><h2>حسابات الموردين (تجار قطع الغيار)</h2></div>
        ${subTabsHtml}
        ${renderSuppliersSubTab(cur)}
      `;
    }

    if (sub === 'inventory') {
      return `
        <div class="page-head"><h2>المخزن الكامل (معروض للبيع + داخلي)</h2>${isUltra ? '<span class="brand-ultra">ULTRA ∞</span>' : (effPlan === 'shop' ? '<span class="brand-pro">PRO (30)</span>' : '<span class="brand-pro">PRO / ULTRA</span>')}</div>
        ${subTabsHtml}
        ${renderInventorySubTab(cur)}
      `;
    }

    if (sub === 'commissions') {
      return `
        <div class="page-head">
          <h2>أداء وعمولات الفنيين</h2>
          <div class="period-tabs">
            ${[
              { id: 'day', label: 'يوم' },
              { id: 'month', label: 'شهر' },
              { id: 'year', label: 'سنة' },
              { id: 'all', label: 'الكل' }
            ].map((x) => `<button class="period-btn ${p === x.id ? 'active' : ''}" onclick="SiyanatiApp.setFinancePeriod('${x.id}')">${x.label}</button>`).join('')}
          </div>
        </div>
        ${subTabsHtml}
        ${renderFinancePicker()}
        ${renderCommissionsSubTab(deliveredTickets, cur, periodLabel)}
      `;
    }

    return `
      <div class="page-head">
        <h2>الحسابات وصافي الربح</h2>
        <div class="period-tabs">
          ${[
            { id: 'day', label: 'يوم' },
            { id: 'month', label: 'شهر' },
            { id: 'year', label: 'سنة' },
            { id: 'all', label: 'الكل' }
          ].map((x) => `<button class="period-btn ${p === x.id ? 'active' : ''}" onclick="SiyanatiApp.setFinancePeriod('${x.id}')">${x.label}</button>`).join('')}
        </div>
      </div>

      ${subTabsHtml}
      ${renderBranchBar()}
      ${renderFinancePicker()}

      <div class="profit-hero ${netProfit < 0 ? 'negative' : ''}">
        <div class="profit-hero-label">صافي الربح الفعلي المؤكّد — ${esc(periodLabel)}</div>
        <div class="profit-hero-val">${esc(Receipt.formatMoney(netProfit, cur))}</div>
        <div class="profit-hero-sub">من ${deliveredTickets.length} جهاز مُسلّم فعلياً${periodInvSales.length ? ` + ${periodInvSales.length} عملية بيع من المخزن` : ''} • متبقي بالخارج ${esc(Receipt.formatMoney(pendingReceivables, cur))}</div>
        ${pendingDeliveryCount > 0 ? `<div class="profit-hero-sub" style="color:#FDE68A;margin-top:4px">⏳ ${pendingDeliveryCount} جهاز بانتظار تأكيد الاستلام (24 ساعة) — سيُضاف مكسبها فور التأكيد</div>` : ''}
        <div class="mt-10">
          <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.exportFinanceExcel()">
            📊 تصدير تقرير Excel ${isUltra ? '(ULTRA)' : '🔒 ULTRA'}
          </button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card kpi-teal">
          <div class="kpi-num">${revenue.toLocaleString('ar-EG')}</div>
          <div class="kpi-label">إيراد الصيانة المسلمة</div>
        </div>
        <div class="kpi-card kpi-blue">
          <div class="kpi-num">${storeSalesRev.toLocaleString('ar-EG')}</div>
          <div class="kpi-label">🛍️ مبيعات المخزن (ربح ${storeSalesProfit.toLocaleString('ar-EG')})</div>
        </div>
        <div class="kpi-card kpi-amber">
          <div class="kpi-num">${partsCost.toLocaleString('ar-EG')}</div>
          <div class="kpi-label">تكلفة قطع الغيار</div>
        </div>
        <div class="kpi-card kpi-red">
          <div class="kpi-num">${totalExpenses.toLocaleString('ar-EG')}</div>
          <div class="kpi-label">مصاريف المحل</div>
        </div>
      </div>

      <div class="card-block">
        <div class="section-title">التحليل المالي المرئي</div>
        <div class="bar-chart">
          <div class="bar-row"><span>إجمالي الإيراد</span><div class="bar-track"><div class="bar-fill teal" style="width:${Math.round((totalRevenue / maxBar) * 100)}%"></div></div><strong>${totalRevenue.toLocaleString('ar-EG')}</strong></div>
          <div class="bar-row"><span>التكلفة والقطع</span><div class="bar-track"><div class="bar-fill amber" style="width:${Math.round((totalCostOfGoods / maxBar) * 100)}%"></div></div><strong>${totalCostOfGoods.toLocaleString('ar-EG')}</strong></div>
          <div class="bar-row"><span>المصاريف</span><div class="bar-track"><div class="bar-fill red" style="width:${Math.round((totalExpenses / maxBar) * 100)}%"></div></div><strong>${totalExpenses.toLocaleString('ar-EG')}</strong></div>
          <div class="bar-row"><span>صافي الربح</span><div class="bar-track"><div class="bar-fill green" style="width:${Math.round((Math.max(0, netProfit) / maxBar) * 100)}%"></div></div><strong>${netProfit.toLocaleString('ar-EG')}</strong></div>
        </div>
      </div>

      <div class="card-block">
        <div class="section-title">تسجيل مصروف جديد للمحل</div>
        <form class="expense-form" onsubmit="SiyanatiApp.addExpense(event)">
          <div class="form-grid">
            <div class="field"><label>البيان *</label><input type="text" name="title" required placeholder="مثال: كهرباء / قصدير / يومية فني"></div>
            <div class="field"><label>المبلغ (${esc(cur)}) *</label><input type="number" min="1" step="any" name="amount" required placeholder="0"></div>
          </div>
          <div class="form-grid">
            <div class="field">
              <label>التصنيف</label>
              <select name="category">
                ${DB.EXPENSE_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="field"><label>التاريخ</label><input type="date" name="date" value="${new Date().toISOString().slice(0, 10)}"></div>
          </div>
          <button type="submit" class="btn btn-outline btn-block">+ إضافة مصروف</button>
        </form>

        <div class="expense-list">
          ${periodExpenses.length === 0 ? '<div class="muted-note">لا توجد مصاريف مسجلة في هذه الفترة</div>' : periodExpenses.map((e) => `
            <div class="expense-item">
              <div>
                <div class="exp-title">${esc(e.title)}</div>
                <div class="exp-meta">${esc(e.category)} • ${esc(Receipt.formatDateAr(e.date))}</div>
              </div>
              <div class="exp-right">
                <strong class="exp-amount">- ${esc(Receipt.formatMoney(e.amount, cur))}</strong>
                <button class="icon-del-btn" onclick="SiyanatiApp.deleteExpense('${esc(e.id)}')" title="حذف">🗑️</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card-block">
        <div class="section-title">أرباح التذاكر المُسلّمة</div>
        ${deliveredTickets.length === 0 ? '<div class="muted-note">لم يتم تسليم أجهزة في هذه الفترة بعد</div>' : deliveredTickets.map((t) => {
          const prof = (Number(t.estimatedCost) || 0) - (Number(t.partsCost) || 0);
          return `
            <div class="profit-row-item" onclick="SiyanatiApp.openDetail('${esc(t.id)}')">
              <div>
                <div class="exp-title">${esc(t.brandModel)} <span class="muted">(${esc(t.ticketNo)})</span></div>
                <div class="exp-meta">سعر: ${esc(Receipt.formatMoney(t.estimatedCost, cur))} • قطعة: ${esc(Receipt.formatMoney(t.partsCost || 0, cur))}</div>
              </div>
              <strong class="profit-tag">+ ${esc(Receipt.formatMoney(prof, cur))}</strong>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // ==================== RENDER CUSTOMERS & WARRANTY ====================
  function renderCustomers() {
    const cur = state.settings.currency || 'ج.م';
    const q = state.customerQuery.trim().toLowerCase();

    // Quick warranty lookup if query looks like ticket or serial or phone
    let warrantyMatch = null;
    if (q.length >= 3) {
      warrantyMatch = state.tickets.find((t) =>
        String(t.ticketNo || '').toLowerCase() === q ||
        String(t.serial || '').toLowerCase() === q
      );
    }

    const map = {};
    state.tickets.forEach((t) => {
      const key = (t.customerPhone || t.customerName || 'unknown').trim();
      if (!map[key]) {
        map[key] = { name: t.customerName, phone: t.customerPhone, tickets: [], totalSpent: 0 };
      }
      map[key].tickets.push(t);
      if (t.status === 'delivered') map[key].totalSpent += Number(t.estimatedCost) || 0;
    });

    const list = Object.values(map).filter((c) => {
      if (!q) return true;
      const hay = `${c.name} ${c.phone} ${c.tickets.map((t) => t.ticketNo + ' ' + t.brandModel + ' ' + (t.serial || '')).join(' ')}`.toLowerCase();
      return hay.includes(q);
    }).sort((a, b) => b.tickets.length - a.tickets.length);

    let warrantyCard = '';
    if (warrantyMatch) {
      const w = getWarrantyStatus(warrantyMatch);
      warrantyCard = `
        <div class="warranty-banner ${w.state}" onclick="SiyanatiApp.openDetail('${esc(warrantyMatch.id)}')">
          <div>
            <strong>نتيجة فحص الضمان (${esc(warrantyMatch.ticketNo)}): ${esc(w.label)}</strong>
            <div class="exp-meta">${esc(warrantyMatch.brandModel)} — ${esc(warrantyMatch.customerName)} — الفني: ${esc(warrantyMatch.technician || '—')}</div>
          </div>
          <span>عرض ⬅️</span>
        </div>
      `;
    }

    return `
      <div class="page-head">
        <h2>العملاء وفحص الضمان</h2>
        <span class="badge-count">${list.length} عميل</span>
      </div>

      <div class="search-bar-wrap">
        <input type="search" class="search-input" placeholder="فحص الضمان: اكتب رقم التذكرة SR-1004 أو الموبايل أو IMEI..." value="${esc(state.customerQuery)}" oninput="SiyanatiApp.onCustomerSearch(this.value)">
      </div>

      ${warrantyCard}

      <div class="customer-list">
        ${list.length === 0 ? '<div class="muted-note">لا توجد نتائج مطابقة</div>' : list.map((c) => `
          <div class="card-block customer-card">
            <div class="customer-head">
              <div>
                <div class="ticket-model">${esc(c.name)}</div>
                <div class="ticket-sub" dir="ltr">${esc(c.phone)}</div>
              </div>
              <div class="customer-stats">
                <span>${c.tickets.length} جهاز</span>
                ${state.role === 'owner' ? `<strong>${esc(Receipt.formatMoney(c.totalSpent, cur))}</strong>` : ''}
              </div>
            </div>
            <div class="customer-devices">
              ${c.tickets.map((t) => {
                const w = getWarrantyStatus(t);
                const st = statusInfo(t.status);
                return `
                  <div class="cust-dev-row" onclick="SiyanatiApp.openDetail('${esc(t.id)}')">
                    <div>
                      <strong>${esc(t.brandModel)}</strong> <span class="muted">(${esc(t.ticketNo)})</span>
                      <div class="exp-meta">${esc(t.issue)}</div>
                    </div>
                    <div class="cust-dev-badges">
                      <span class="status-badge sm" style="color:${st.color};background:${st.bg}">${esc(st.label)}</span>
                      <span class="warranty-pill ${w.state}">${esc(w.label)}</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  // ==================== RENDER SETTINGS & PLANS ====================
  function renderSettings() {
    const s = state.settings;
    const isOwner = state.role === 'owner';

    return `
      <div class="page-head">
        <h2>إعدادات المحل والباقة</h2>
      </div>

      <div class="card-block">
        <div class="section-title">🔐 الجلسة الحالية والأمان</div>
        <p class="muted-note">
          مسجّل الدخول حالياً بصفة: <strong>${state.role === 'owner' ? '👑 صاحب المحل (المدير)' : '🔧 فني صيانة معتمد'}</strong>
          ${state.authUser && state.authUser.name ? ` — ${esc(state.authUser.name)}` : ''}.
          للانتقال بين واجهة المدير والفني والعميل والمعلن يجب <strong>تسجيل الخروج أولاً</strong> ثم تسجيل الدخول في الواجهة المطلوبة.
        </p>
        <div class="btn-row">
          <button type="button" class="btn btn-outline" onclick="SiyanatiApp.openChangePasswordModal()">🔑 تغيير كلمة مروري</button>
          <button type="button" class="btn btn-danger-outline" onclick="SiyanatiApp.logoutUser()">🚪 تسجيل الخروج</button>
        </div>
      </div>

      ${isOwner ? `
      <div class="card-block">
        <div class="page-head" style="margin-bottom:8px">
          <div class="section-title" style="margin:0">🏢 إدارة الفروع (${getBranches().length} / ${Number.isFinite(getBranchLimitForCurrentPlan()) ? getBranchLimitForCurrentPlan() : '∞'})</div>
          <button type="button" class="btn btn-primary btn-sm" onclick="SiyanatiApp.openAddBranchModal()">+ إضافة فرع جديد</button>
        </div>
        <p class="muted-note">المجانية: فرع واحد • باقة PRO: حتى 3 فروع • باقة ULTRA: فروع غير محدودة (∞).</p>
        <div class="expense-list">
          ${getBranches().map((b, idx) => `
            <div class="expense-item">
              <div>
                <div class="exp-title">🏢 ${esc(b.name)} ${idx === 0 ? '<span class="mini-pill ok">الرئيسي</span>' : ''}</div>
                <div class="exp-meta">${esc(b.address || 'بدون عنوان')} ${b.phone ? '• ' + esc(b.phone) : ''}</div>
              </div>
              ${idx > 0 ? `<button type="button" class="icon-del-btn" onclick="SiyanatiApp.deleteBranch('${esc(b.id)}')" title="حذف الفرع">🗑️</button>` : ''}
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card-block">
        <div class="section-title">بيانات المحل (تظهر على الإيصال والواتساب)</div>
        <form onsubmit="SiyanatiApp.saveShopSettings(event)">
          <div class="field">
            <label>كود المحل التسلسلي الخاص بك (يُستخدم للعملاء والفنيين)</label>
            <div class="pay-acc-card">
              <div class="pay-acc-info">
                <div class="pay-acc-label">كود المحل الفريد</div>
                <div class="pay-acc-val" dir="ltr">${esc(s.shopCode || 'SH-1001')}</div>
              </div>
              <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.copyPaymentValue('${esc(s.shopCode || 'SH-1001')}')">📋 نسخ الكود</button>
            </div>
          </div>
          <div class="field">
            <label>اسم المحل أو المركز *</label>
            <input type="text" name="shopName" required value="${esc(s.shopName)}">
          </div>
          <div class="field">
            <label>المنطقة / المدينة (تظهر للعملاء في دليل المحلات)</label>
            <input type="text" name="area" placeholder="مثال: القاهرة - مدينة نصر" value="${esc(s.area || s.address || '')}">
          </div>
          <div class="form-grid">
            <div class="field">
              <label>الدولة (تضبط العملة وأسعار الباقات تلقائياً)</label>
              <select name="countryIso" onchange="SiyanatiApp.changeShopCountry(this.value)">
                ${Object.values(DB.COUNTRY_PROFILES).map((cp) => `<option value="${cp.code}" ${(s.countryIso || 'EG') === cp.code ? 'selected' : ''}>${cp.flag} ${cp.name} (${cp.currency})</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>رقم هاتف/واتساب المحل</label>
              <input type="tel" name="phone" dir="ltr" value="${esc(s.phone)}">
            </div>
          </div>
          <div class="form-grid">
            <div class="field">
              <label>العملة</label>
              <select name="currency">
                ${['ج.م', 'ر.س', 'د.إ', 'د.ك', 'ر.ق', 'د.ب', 'ر.ع', 'د.أ', '$'].map((c) => `<option value="${c}" ${s.currency === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>كود الدولة (للواتساب)</label>
              <input type="text" name="countryCode" dir="ltr" placeholder="20 / 966 / 971" value="${esc(s.countryCode)}">
            </div>
          </div>
          <div class="field">
            <label>الرقم السري للمدير (PIN)</label>
            <input type="text" name="ownerPin" dir="ltr" maxlength="8" value="${esc(s.ownerPin || '1234')}">
          </div>
          <div class="field">
            <label>العنوان</label>
            <input type="text" name="address" value="${esc(s.address)}">
          </div>
          <div class="field">
            <label>مواعيد العمل</label>
            <input type="text" name="workingHours" value="${esc(s.workingHours)}">
          </div>
          <div class="field">
            <label>أسماء الفنيين (لإسناد التذاكر — افصل بينهم بفاصلة ,)</label>
            <input type="text" name="technicians" value="${esc((s.technicians || []).join(', '))}">
          </div>
          <div class="optional-docs-box">
            <div class="optional-docs-head">
              <strong>📄 بيانات المحل الرسمية (اختيارية)</strong>
              <span class="mini-pill">اختياري — تمنح محلك شارة «محل موثّق رسمياً»</span>
            </div>
            <div class="form-grid">
              <div class="field">
                <label>رقم السجل التجاري (اختياري)</label>
                <input type="text" name="commercialReg" dir="ltr" placeholder="اختياري" value="${esc(s.commercialReg || '')}">
              </div>
              <div class="field">
                <label>رقم البطاقة الضريبية (اختياري)</label>
                <input type="text" name="taxCard" dir="ltr" placeholder="اختياري" value="${esc(s.taxCard || '')}">
              </div>
            </div>
            <div class="field" style="margin-bottom:0">
              <label>رقم الترخيص البلدي / النشاط (اختياري)</label>
              <input type="text" name="businessLicense" dir="ltr" placeholder="اختياري" value="${esc(s.businessLicense || '')}">
            </div>
          </div>
          <div class="field mt-10">
            <label>شروط الصيانة (تظهر أسفل الإيصال)</label>
            <textarea name="terms" rows="3">${esc(s.terms)}</textarea>
          </div>
          <div class="field">
            <label>شعار / لوجو المحل (اختياري)</label>
            <div class="logo-row">
              ${s.logo ? `<img src="${s.logo}" class="settings-logo-preview">` : '<div class="settings-logo-empty">لا يوجد لوجو</div>'}
              <label class="btn btn-outline btn-sm">رفع لوجو<input type="file" accept="image/*" hidden onchange="SiyanatiApp.onLogoUpload(this.files)"></label>
              ${s.logo ? `<button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.clearLogo()">حذف</button>` : ''}
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-block">💾 حفظ إعدادات المحل</button>
        </form>
      </div>

      <div class="card-block">
        <div class="section-title">👨‍🔧 إدارة حسابات الفنيين (دخول الفنيين للورشة)</div>
        <p class="muted-note">لا يمكن لأي فني إنشاء حساب لنفسه — يجب أن تنشئ له حساباً من هنا ليدخل به بكود المحل <strong dir="ltr">${esc(s.shopCode || 'SH-1001')}</strong> وبياناته.</p>
        <form onsubmit="SiyanatiApp.ownerCreateTechAccount(event)" class="tech-create-form">
          <div class="form-grid">
            <div class="field">
              <label>اسم الفني *</label>
              <input type="text" name="techName" required minlength="2" placeholder="مثال: م. كريم أحمد">
            </div>
            <div class="field">
              <label>البريد الإلكتروني أو رقم الموبايل للفني *</label>
              <input type="text" name="techIdentifier" required dir="ltr" placeholder="tech@shop.com / 010xxxxxxxx">
            </div>
          </div>
          <div class="field">
            <label>كلمة مرور دخول الفني (6 أحرف أو أرقام على الأقل) *</label>
            <input type="password" name="techPassword" required minlength="6" dir="ltr" autocomplete="new-password" placeholder="أدخل كلمة مرور قوية للفني">
          </div>
          <button type="submit" class="btn btn-primary btn-block">+ إنشاء حساب فني معتمد</button>
        </form>
        ${(() => {
          const shopTechs = DB.getShopTechnicians(s.shopCode || 'SH-1001');
          if (!shopTechs.length) {
            return '<div class="muted-note mt-10">لم يتم إنشاء حسابات فنيين لهذا المحل بعد.</div>';
          }
          return `
            <div class="expense-list mt-10">
              ${shopTechs.map((tk) => `
                <div class="expense-item">
                  <div>
                    <div class="exp-title">🔧 ${esc(tk.name)} <span class="mini-pill ${tk.status === 'suspended' ? 'danger' : 'ok'}">${tk.status === 'suspended' ? 'موقوف' : 'نشط'}</span></div>
                    <div class="exp-meta" dir="ltr">${esc(tk.identifier)} • كود المحل: ${esc(tk.shopCode)}</div>
                  </div>
                  <div class="btn-row" style="gap:5px;flex-shrink:0">
                    <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.ownerToggleTechAccount('${esc(tk.id)}')">${tk.status === 'suspended' ? 'تفعيل' : 'إيقاف'}</button>
                    <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.ownerResetTechPassword('${esc(tk.id)}')" title="تغيير كلمة المرور">🔑</button>
                    <button type="button" class="icon-del-btn" onclick="SiyanatiApp.ownerDeleteTechAccount('${esc(tk.id)}')" title="حذف الحساب">🗑️</button>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        })()}
      </div>

      <div class="card-block">
        <div class="section-title">الباقات والاشتراك</div>
        ${renderSubscriptionBannerInsideSettings(s)}
        <div class="billing-toggle-wrap" style="margin:10px 0 12px">
          <button type="button" class="billing-opt ${state.billingCycleView !== 'yearly' ? 'active' : ''}" onclick="SiyanatiApp.setBillingCycleView('monthly')">شهري</button>
          <button type="button" class="billing-opt ${state.billingCycleView === 'yearly' ? 'active' : ''}" onclick="SiyanatiApp.setBillingCycleView('yearly')">سنوي <span class="billing-badge">شهر مجاناً 🎁</span></button>
        </div>
        <div class="plans-grid">
          ${renderPlansCardsHtml(s)}
        </div>
        ${s.subscriptionStatus === 'trial' ? `
          <div class="btn-row mt-10">
            <button type="button" class="btn btn-primary btn-sm" onclick="SiyanatiApp.openCheckout('${esc(s.plan)}')">💳 اشترك الآن (شهري أو سنوي)</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.downgradeToFree()">الرجوع للمجانية</button>
          </div>
        ` : ''}
      </div>

      <div class="card-block">
        <div class="section-title">📢 الإعلانات الممولة والترويج</div>
        <p class="muted-note">روّج لمحلك أو منتجاتك داخل منصة صيانتي بباقات مرنة وبمراجعة رسمية خلال ساعة واحدة بحد أقصى.</p>
        <div class="btn-grid-2">
          <button class="btn btn-primary" onclick="SiyanatiApp.openAdPortal(false)">📢 إنشاء / متابعة إعلان ممول</button>
          <button class="btn btn-outline" onclick="SiyanatiApp.replayOnboarding()">🔄 شاشة اختيار الحساب</button>
        </div>
      </div>

      <div class="card-block">
        <div class="section-title">النسخ الاحتياطي وإدارة البيانات</div>
        <div class="btn-grid-2">
          <button class="btn btn-outline" onclick="SiyanatiApp.exportData()">⬇️ تصدير نسخة احتياطية (JSON)</button>
          <label class="btn btn-outline">⬆️ استعادة نسخة احتياطية<input type="file" accept=".json,application/json" hidden onchange="SiyanatiApp.importData(this.files)"></label>
          <button class="btn btn-danger-outline" onclick="SiyanatiApp.wipeData()">🗑️ مسح كل البيانات والبدء من الصفر</button>
        </div>
      </div>
      ` : '<div class="card-block"><p class="muted-note">انتقل لوضع صاحب المحل باستخدام الرقم السري الخاص بك لتعديل الإعدادات والنسخ الاحتياطي.</p></div>'}
    `;
  }

  function renderTicketSecurityPanel(t, isCustomerView) {
    const key = t.id || t.ticketNo;
    const revealed = Boolean(state.revealPickupPin && state.revealPickupPin[key]);
    const pre = t.preCheck || null;
    const ho = t.handover || null;
    const checks = DB.PRE_REPAIR_CHECKS || [];
    const postChecks = DB.POST_REPAIR_CHECKS || [];
    const okItems = pre && pre.items ? checks.filter((c) => pre.items[c.id] === 'ok') : [];
    const faultItems = pre && pre.items ? checks.filter((c) => pre.items[c.id] === 'fault') : [];

    const hasAnything = Boolean(t.pickupPin || pre || t.intakeSignature || ho || t.dataBackupAck);
    if (!hasAnything) return '';

    return `
      <div class="detail-box security-summary-box">
        <div class="section-title">🛡️ لوحة الأمان والتوثيق (حماية العميل والمحل)</div>

        ${t.pickupPin ? `
          <div class="pickup-pin-banner">
            <div>
              <div style="font-size:12px;font-weight:700">🔑 كود الاستلام السري (مطلوب عند التسليم)</div>
              <div class="exp-meta">${isCustomerView ? 'احتفظ بهذا الكود ولا تشاركه إلا مع المحل عند استلام جهازك' : 'يُطلب من العميل عند التسليم للتحقق من هويته'}</div>
            </div>
            <div class="pickup-pin-right">
              <strong class="pickup-pin-digits" dir="ltr">${revealed ? esc(t.pickupPin) : '••••'}</strong>
              <button type="button" class="mini-chip-btn" onclick="SiyanatiApp.toggleRevealPickupPin('${esc(key)}')">${revealed ? 'إخفاء' : 'إظهار'}</button>
            </div>
          </div>
        ` : ''}

        ${pre ? `
          <div class="sec-sub-block">
            <div class="exp-title" style="font-size:12px;margin-bottom:4px">📋 فحص ما قبل الصيانة (موثّق وقت الاستلام):</div>
            ${pre.powerOffUntestable ? `
              <div class="mini-pill danger" style="display:inline-block">⚡ الجهاز استُلم فاصل باور — تعذر فحص الوظائف قبل التشغيل</div>
            ` : `
              <div class="inv-badges-row">
                ${okItems.map((c) => `<span class="mini-pill sale-pill">✅ ${esc(c.label)}</span>`).join('')}
                ${faultItems.map((c) => `<span class="mini-pill danger">❌ ${esc(c.label)}</span>`).join('')}
                ${(!okItems.length && !faultItems.length) ? '<span class="exp-meta">لم يتم تحديد بنود فحص تفصيلية</span>' : ''}
              </div>
            `}
          </div>
        ` : ''}

        ${t.dataBackupAck ? `<div class="exp-meta" style="margin-top:6px">✅ تم إقرار العميل بمراجعة حالة الجهاز ومسؤولية النسخ الاحتياطي للبيانات</div>` : ''}

        ${ho ? `
          <div class="sec-sub-block mt-10">
            <div class="exp-title" style="font-size:12px;margin-bottom:4px">🔐 توثيق بوابة التسليم الآمن:</div>
            <div class="inv-badges-row">
              <span class="mini-pill ${ho.pinVerified ? 'sale-pill' : ''}">${ho.pinVerified ? '🔑 تم التحقق بكود الاستلام السري ✅' : '🪪 تسليم بتحقق بديل / مفوّض'}</span>
              ${ho.deliveredBy ? `<span class="mini-pill">بواسطة: ${esc(ho.deliveredBy)}</span>` : ''}
            </div>
            ${ho.receiverName ? `<div class="exp-meta" style="margin-top:4px">المستلم المفوّض: <strong>${esc(ho.receiverName)}</strong>${ho.receiverId ? ' • هوية/هاتف: ' + esc(ho.receiverId) : ''}</div>` : ''}
            ${(ho.postChecks && ho.postChecks.length) ? `
              <div class="exp-meta" style="margin-top:5px">
                ${ho.postChecks.map((cid) => {
                  const found = postChecks.find((x) => x.id === cid);
                  return found ? '✅ ' + esc(found.label) : '';
                }).filter(Boolean).join('<br>')}
              </div>
            ` : ''}
          </div>
        ` : ''}

        ${(t.intakeSignature || (ho && ho.signature)) ? `
          <div class="sig-proof-grid mt-10">
            ${t.intakeSignature ? `
              <div class="sig-proof-card">
                <span>✍️ توقيع الاستلام</span>
                <img src="${t.intakeSignature}" alt="توقيع الاستلام">
                ${t.intakeSignedAt ? `<div class="exp-meta">${esc(Receipt.formatDateTimeAr(t.intakeSignedAt))}</div>` : ''}
              </div>
            ` : ''}
            ${(ho && ho.signature) ? `
              <div class="sig-proof-card">
                <span>✍️ توقيع التسليم</span>
                <img src="${ho.signature}" alt="توقيع التسليم">
                ${ho.at ? `<div class="exp-meta">${esc(Receipt.formatDateTimeAr(ho.at))}</div>` : ''}
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  // ==================== TICKET DETAIL MODAL ====================
  function renderDetailModal() {
    const modal = document.getElementById('detail-modal');
    if (!modal) return;
    if (!state.activeDetailId) {
      modal.classList.remove('open');
      modal.innerHTML = '';
      return;
    }
    const t = state.tickets.find((x) => x.id === state.activeDetailId);
    if (!t) {
      state.activeDetailId = null;
      modal.classList.remove('open');
      return;
    }

    const cur = state.settings.currency || 'ج.م';
    const st = statusInfo(t.status);
    const total = Number(t.estimatedCost) || 0;
    const deposit = Number(t.deposit) || 0;
    const remaining = Math.max(0, total - deposit);
    const parts = Number(t.partsCost) || 0;
    const profit = total - parts;
    const warranty = getWarrantyStatus(t);

    modal.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-ticket-no" dir="ltr">${esc(t.ticketNo)}</div>
            <h3>${esc(t.brandModel)}</h3>
          </div>
          <button class="modal-close" onclick="SiyanatiApp.closeDetail()">✕</button>
        </div>

        <div class="modal-body">
          <div class="detail-top-badges">
            <span class="status-badge" style="color:${st.color};background:${st.bg}">${esc(st.label)}</span>
            <span class="warranty-pill ${warranty.state}">${esc(warranty.label)}</span>
          </div>

          ${t.customerApproval ? `
            <div class="approval-proof ${t.customerApproval.decision}">
              <strong>${t.customerApproval.decision === 'approved' ? '✅ تمت موافقة العميل إلكترونياً على السعر' : '❌ رفض العميل الصيانة إلكترونياً'}</strong>
              <div class="exp-meta">التوقيت: ${new Date(t.customerApproval.at).toLocaleString('ar-EG')} • المبلغ: ${esc(Receipt.formatMoney(t.customerApproval.amount, cur))}</div>
              ${t.customerApproval.note ? `<div class="exp-meta">ملاحظة العميل: "${esc(t.customerApproval.note)}"</div>` : ''}
            </div>
          ` : ''}

          ${t.deliveryConfirmation ? `
            <div class="approval-proof ${t.deliveryConfirmation.status === 'disputed' ? 'rejected' : 'approved'}">
              <strong>${t.deliveryConfirmation.status === 'disputed'
                ? '⚠️ اعتراض من العميل: لم يستلم الجهاز بعد!'
                : (t.deliveryConfirmation.status === 'auto_confirmed_24h'
                  ? '✅ تم تأكيد التسليم تلقائياً بعد مرور 24 ساعة بدون اعتراض'
                  : '✅ وافق العميل وأكّد استلام الجهاز بنجاح')}</strong>
              <div class="exp-meta">التوقيت: ${new Date(t.deliveryConfirmation.at).toLocaleString('ar-EG')}</div>
              ${t.deliveryConfirmation.note ? `<div class="exp-meta">الملاحظة: "${esc(t.deliveryConfirmation.note)}"</div>` : ''}
            </div>
          ` : ''}

          ${t.status === 'delivery_pending' && t.deliveryAutoConfirmAt ? `
            <div class="cd-card" data-cd-box="${esc(t.deliveryAutoConfirmAt)}" data-cd-created="${esc(t.deliveryMarkedAt || t.updatedAt)}">
              <div class="cd-label">⏳ بانتظار موافقة العميل على الاستلام (مهلة 24 ساعة للاعتراض)</div>
              <div class="cd-grid" dir="ltr">
                <div class="cd-unit"><span class="cd-val" data-unit="d">00</span><span class="cd-cap">يوم</span></div>
                <div class="cd-sep">:</div>
                <div class="cd-unit"><span class="cd-val" data-unit="h">23</span><span class="cd-cap">ساعة</span></div>
                <div class="cd-sep">:</div>
                <div class="cd-unit"><span class="cd-val" data-unit="m">59</span><span class="cd-cap">دقيقة</span></div>
                <div class="cd-sep">:</div>
                <div class="cd-unit"><span class="cd-val" data-unit="s">59</span><span class="cd-cap">ثانية</span></div>
              </div>
              <div class="cd-sub">المكسب لا يُضاف للأرباح إلا بعد موافقة العميل أو مرور 24 ساعة بدون اعتراض</div>
              <div class="cd-extend-row">
                <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.copyText('${esc(t.ticketNo)}')">📋 نسخ رقم الإيصال للعميل (${esc(t.ticketNo)})</button>
              </div>
            </div>
          ` : ''}

          ${(t.readyAt && t.status !== 'delivered' && t.status !== 'rejected' && t.status !== 'awaiting_approval' && t.status !== 'delivery_pending' && t.status !== 'delivery_disputed') ? renderLiveCountdownWidget(t, true) : ''}

          <div class="detail-box">
            <div class="detail-row"><span>العميل:</span><strong>${esc(t.customerName)}</strong></div>
            <div class="detail-row"><span>الموبايل:</span><a href="tel:${esc(t.customerPhone)}" class="phone-link" dir="ltr">${esc(t.customerPhone)} 📞</a></div>
            ${t.serial ? `<div class="detail-row"><span>IMEI / Serial:</span><strong dir="ltr">${esc(t.serial)}</strong></div>` : ''}
            <div class="detail-row"><span>العطل:</span><strong>${esc(t.issue)}</strong></div>
            <div class="detail-row"><span>الفني المسؤول:</span><strong>${esc(t.technician || '—')}</strong></div>
            <div class="detail-row"><span>التسليم المتوقع:</span><strong>${esc(Receipt.formatDateAr(t.dueDate))}</strong></div>
            ${t.checklist && t.checklist.length ? `<div class="detail-row"><span>الحالة والمرفقات:</span><span>${esc(t.checklist.join(' • '))}</span></div>` : ''}
            ${t.notes ? `<div class="detail-row"><span>ملاحظات داخلية:</span><span>${esc(t.notes)}</span></div>` : ''}
          </div>

          ${(t.lockType === 'pin' && t.lockPin) ? `
            <div class="detail-box lock-display">
              <span>🔒 الرمز السري للجهاز:</span>
              <strong dir="ltr">${esc(t.lockPin)}</strong>
            </div>
          ` : ''}

          ${(t.lockType === 'pattern' && t.lockPattern && t.lockPattern.length) ? `
            <div class="detail-box pattern-display-box">
              <div class="section-title">🔒 نقش قفل الشاشة (${t.lockPattern.join(' → ')})</div>
              <canvas id="detail-pattern-canvas"></canvas>
            </div>
          ` : ''}

          ${renderTicketSecurityPanel(t, false)}

          ${(t.photos && t.photos.length) ? `
            <div class="detail-box">
              <div class="section-title">📷 صور الجهاز وقت الاستلام (قبل الصيانة)</div>
              <div class="photo-grid">
                ${t.photos.map((src) => `<a href="${src}" target="_blank" class="photo-thumb"><img src="${src}" alt="صورة الجهاز"></a>`).join('')}
              </div>
            </div>
          ` : ''}

          ${(t.handover && t.handover.photos && t.handover.photos.length) ? `
            <div class="detail-box">
              <div class="section-title">📸 صور الجهاز وقت التسليم (بعد الصيانة)</div>
              <div class="photo-grid">
                ${t.handover.photos.map((src) => `<a href="${src}" target="_blank" class="photo-thumb"><img src="${src}" alt="صورة بعد الصيانة"></a>`).join('')}
              </div>
            </div>
          ` : ''}

          <div class="detail-box">
            <div class="section-title">💰 الحسابات</div>
            <div class="detail-row"><span>الإجمالي للعميل:</span><strong>${esc(Receipt.formatMoney(total, cur))}</strong></div>
            <div class="detail-row"><span>المدفوع (العربون):</span><strong>${esc(Receipt.formatMoney(deposit, cur))}</strong></div>
            <div class="detail-row highlight-rem"><span>المتبقي للدفع:</span><strong>${esc(Receipt.formatMoney(remaining, cur))}</strong></div>
            ${state.role === 'owner' ? `
              <div class="detail-divider"></div>
              <div class="detail-row"><span>تكلفة قطعة الغيار:</span><span>${esc(Receipt.formatMoney(parts, cur))}</span></div>
              <div class="detail-row"><span style="color:#34D399">صافي ربح التذكرة:</span><strong style="color:#34D399">${esc(Receipt.formatMoney(profit, cur))}</strong></div>
            ` : ''}
          </div>

          <div class="detail-box">
            <div class="section-title">🔄 تغيير حالة الصيانة بضغطة</div>
            <div class="status-grid">
              ${DB.STATUSES.filter((s) => s.id !== 'delivery_disputed' && s.id !== 'delivered').map((s) => `
                <button class="status-choice ${t.status === s.id ? 'active' : ''}" style="--st-color:${s.color}" onclick="SiyanatiApp.changeStatus('${esc(t.id)}', '${s.id}')">${esc(s.label)}</button>
              `).join('')}
            </div>
            ${t.status !== 'delivered' && t.status !== 'delivery_pending' ? `
              <button class="btn btn-success btn-block mt-10" onclick="SiyanatiApp.openSecureDeliveryModal('${esc(t.id)}')">
                🛡️ بوابة التسليم الآمن (كود الاستلام + فحص + توقيع + 24 ساعة)
              </button>
            ` : ''}
          </div>

          <div class="detail-box">
            <div class="section-title">💬 رسائل واتساب جاهزة للعميل</div>
            <div class="wa-grid">
              <a class="btn btn-wa" href="${Receipt.buildWhatsAppUrl(t, state.settings, 'received')}" target="_blank" rel="noopener">📄 إيصال استلام</a>
              <a class="btn btn-wa" href="${Receipt.buildWhatsAppUrl(t, state.settings, 'quote')}" target="_blank" rel="noopener">💰 طلب موافقة سعر</a>
              <a class="btn btn-wa" href="${Receipt.buildWhatsAppUrl(t, state.settings, 'ready')}" target="_blank" rel="noopener">🎉 جهازك جاهز</a>
              <a class="btn btn-wa" href="${Receipt.buildWhatsAppUrl(t, state.settings, 'reminder')}" target="_blank" rel="noopener">⏰ تذكير استلام</a>
            </div>
          </div>

          <div class="detail-box">
            <div class="section-title">🖨️ الإيصال والطباعة ومتابعة العميل</div>
            <div class="btn-row">
              <button class="btn btn-primary" onclick="SiyanatiApp.openReceiptPreview('${esc(t.id)}', 'thermal')">🧾 إيصال حراري (80mm)</button>
              <button class="btn btn-outline" onclick="SiyanatiApp.openReceiptPreview('${esc(t.id)}', 'a4')">📄 فاتورة A4 / PDF</button>
            </div>
            <button class="btn btn-ghost btn-block mt-10" onclick="SiyanatiApp.copyText('${esc(t.ticketNo)}')">📋 نسخ رقم المتابعة للعميل (${esc(t.ticketNo)})</button>
          </div>

          ${(t.history && t.history.length) ? `
            <div class="detail-box">
              <div class="section-title">🕒 سجل التحديثات</div>
              <div class="timeline">
                ${t.history.slice().reverse().map((h) => {
                  const hs = statusInfo(h.status);
                  return `<div class="tl-item"><span class="tl-dot" style="background:${hs.color}"></span><div><strong>${esc(hs.label)}</strong> ${h.note ? '— ' + esc(h.note) : ''}<div class="exp-meta">${new Date(h.at).toLocaleString('ar-EG')}</div></div></div>`;
                }).join('')}
              </div>
            </div>
          ` : ''}

          <div class="btn-row mt-10">
            <button class="btn btn-outline" onclick="SiyanatiApp.editTicket('${esc(t.id)}')">✏️ تعديل البيانات</button>
            ${state.role === 'owner' ? `<button class="btn btn-danger-outline" onclick="SiyanatiApp.deleteTicket('${esc(t.id)}')">🗑️ حذف التذكرة</button>` : ''}
          </div>
        </div>
      </div>
    `;

    modal.classList.add('open');
    if (I18n) I18n.applyToDom(modal);

    if (t.lockType === 'pattern' && t.lockPattern && t.lockPattern.length) {
      const c = document.getElementById('detail-pattern-canvas');
      if (c) Pattern.renderStatic(c, t.lockPattern, 160);
    }
  }

  function openReceiptPreview(ticketId, format) {
    const t = state.tickets.find((x) => x.id === ticketId);
    if (!t) return;
    state.receiptFormat = format || 'thermal';
    const modal = document.getElementById('receipt-modal');
    if (!modal) return;
    modal.innerHTML = `
      <div class="modal-sheet receipt-modal-sheet">
        <div class="modal-header">
          <h3>معاينة الإيصال (${state.receiptFormat === 'thermal' ? 'طابعة حرارية' : 'A4 / PDF'})</h3>
          <button class="modal-close" onclick="SiyanatiApp.closeReceiptModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="btn-row mb-10">
            <button class="btn btn-sm ${state.receiptFormat === 'thermal' ? 'btn-primary' : 'btn-outline'}" onclick="SiyanatiApp.openReceiptPreview('${esc(t.id)}', 'thermal')">حراري 80mm</button>
            <button class="btn btn-sm ${state.receiptFormat === 'a4' ? 'btn-primary' : 'btn-outline'}" onclick="SiyanatiApp.openReceiptPreview('${esc(t.id)}', 'a4')">فاتورة A4</button>
          </div>
          <div class="receipt-preview-stage">
            ${Receipt.renderReceiptHTML(t, state.settings, state.receiptFormat)}
          </div>
          <div class="btn-row mt-10">
            <button class="btn btn-primary" onclick="SiyanatiApp.doPrint('${esc(t.id)}')">🖨️ طباعة / حفظ PDF</button>
            <a class="btn btn-wa" href="${Receipt.buildWhatsAppUrl(t, state.settings, 'received')}" target="_blank" rel="noopener">💬 إرسال واتساب</a>
          </div>
        </div>
      </div>
    `;
    modal.classList.add('open');
  }

  function closeReceiptModal() {
    const modal = document.getElementById('receipt-modal');
    if (modal) {
      modal.classList.remove('open');
      modal.innerHTML = '';
    }
  }

  // ==================== LIVE COUNTDOWN WIDGET & CUSTOMER PORTAL ====================
  function renderLiveCountdownWidget(t, isStaffView) {
    if (t.status === 'ready') {
      return `
        <div class="cd-card cd-ready">
          <div class="cd-ready-title">🎉 جهازك جاهز للاستلام الآن!</div>
          <div class="cd-sub">يمكنك التوجه للمحل لاستلام جهازك في أي وقت خلال مواعيد العمل</div>
        </div>
      `;
    }
    if (t.status === 'delivered') {
      return `
        <div class="cd-card cd-delivered">
          <div class="cd-ready-title">✅ تم تسليم الجهاز بنجاح</div>
          <div class="cd-sub">بتاريخ ${esc(Receipt.formatDateTimeAr(t.deliveredAt || t.updatedAt))}</div>
        </div>
      `;
    }
    if (t.status === 'rejected') {
      return `
        <div class="cd-card cd-expired">
          <div class="cd-ready-title">❌ تم إلغاء الصيانة</div>
          <div class="cd-sub">الجهاز جاهز للاستلام بدون إصلاح في أي وقت خلال مواعيد العمل</div>
        </div>
      `;
    }
    const p = getCountdownParts(t.readyAt) || { days: 0, hours: 0, mins: 0, secs: 0, expired: true, pad: (n) => String(n).padStart(2, '0') };
    return `
      <div class="cd-card ${p.expired ? 'cd-expired' : ''}" data-cd-box="${esc(t.readyAt)}" data-cd-created="${esc(t.createdAt)}">
        <div class="cd-label">⏱️ الوقت المتبقي المتوقع للاستلام</div>
        <div class="cd-grid" dir="ltr">
          <div class="cd-unit"><span class="cd-val" data-unit="d">${p.pad(p.days)}</span><span class="cd-cap">يوم</span></div>
          <div class="cd-sep">:</div>
          <div class="cd-unit"><span class="cd-val" data-unit="h">${p.pad(p.hours)}</span><span class="cd-cap">ساعة</span></div>
          <div class="cd-sep">:</div>
          <div class="cd-unit"><span class="cd-val" data-unit="m">${p.pad(p.mins)}</span><span class="cd-cap">دقيقة</span></div>
          <div class="cd-sep">:</div>
          <div class="cd-unit"><span class="cd-val" data-unit="s">${p.pad(p.secs)}</span><span class="cd-cap">ثانية</span></div>
        </div>
        <div class="cd-progress"><div class="cd-progress-bar" data-cd-bar style="width:50%"></div></div>
        <div class="cd-sub" data-cd-msg>${p.expired ? 'انتهى الوقت المحدد — جاري التجهيز النهائي للاستلام' : 'موعد التسليم المتوقع: ' + esc(Receipt.formatDateTimeAr(t.readyAt))}</div>
        ${isStaffView ? `
          <div class="cd-extend-row">
            <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.extendTicketTime('${esc(t.id)}', 15)">+15 دقيقة</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.extendTicketTime('${esc(t.id)}', 60)">+ساعة</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.extendTicketTime('${esc(t.id)}', 1440)">+يوم</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderCustomerDeliveryCard(t, cur) {
    const autoAt = t.deliveryAutoConfirmAt || new Date(Date.now() + 86400000).toISOString();
    const p = getCountdownParts(autoAt) || { days: 0, hours: 23, mins: 59, secs: 59, pad: (n) => String(n).padStart(2, '0') };
    return `
      <div class="approval-action-card">
        <div class="approval-head">📦 تأكيد استلام جهازك (مهلة 24 ساعة للاعتراض)</div>
        <p class="approval-desc">سجّل المحل أنه تم تسليم جهازك <strong>${esc(t.brandModel)}</strong>. برجاء تأكيد الاستلام الآن أو تسجيل اعتراض خلال 24 ساعة:</p>
        <div class="cd-card" style="margin-bottom:10px" data-cd-box="${esc(autoAt)}" data-cd-created="${esc(t.deliveryMarkedAt || t.updatedAt)}">
          <div class="cd-label">الوقت المتبقي للاعتراض قبل التأكيد التلقائي</div>
          <div class="cd-grid" dir="ltr">
            <div class="cd-unit"><span class="cd-val" data-unit="h">${p.pad(p.hours)}</span><span class="cd-cap">ساعة</span></div>
            <div class="cd-sep">:</div>
            <div class="cd-unit"><span class="cd-val" data-unit="m">${p.pad(p.mins)}</span><span class="cd-cap">دقيقة</span></div>
            <div class="cd-sep">:</div>
            <div class="cd-unit"><span class="cd-val" data-unit="s">${p.pad(p.secs)}</span><span class="cd-cap">ثانية</span></div>
          </div>
        </div>
        <div class="field">
          <input type="text" id="cust-delivery-note-${esc(t.id || t.ticketNo)}" placeholder="ملاحظة عند الاستلام أو سبب الاعتراض (اختياري)">
        </div>
        <div class="approval-btns">
          <button type="button" class="btn btn-success btn-block" onclick="SiyanatiApp.customerDeliveryRespond('${esc(t.id || t.ticketNo)}', 'confirm')">
            ✅ أوافق — تم استلام الجهاز بالفعل
          </button>
          <button type="button" class="btn btn-danger-outline btn-block" onclick="SiyanatiApp.customerDeliveryRespond('${esc(t.id || t.ticketNo)}', 'dispute')">
            ⚠️ اعتراض — لم أستلم الجهاز بعد
          </button>
        </div>
      </div>
    `;
  }

  function renderCustomerApprovalCard(t, cur) {
    const durText = Receipt.formatDurationAr(t.durationMinutes) || 'حسب الاتفاق';
    return `
      <div class="approval-action-card">
        <div class="approval-head">🔔 بانتظار موافقتك لبدء الصيانة</div>
        <p class="approval-desc">تم فحص جهازك بواسطة الفني، يرجى مراجعة التفاصيل والموافقة للبدء فوراً:</p>
        <div class="approval-summary">
          <div class="detail-row"><span>العطل المكتشف:</span><strong>${esc(t.issue)}</strong></div>
          <div class="detail-row"><span>التكلفة الإجمالية:</span><strong class="approval-price">${esc(Receipt.formatMoney(t.estimatedCost, cur))}</strong></div>
          <div class="detail-row"><span>مدة الصيانة بعد موافقتك:</span><strong>${esc(durText)}</strong></div>
          ${t.warrantyDays ? `<div class="detail-row"><span>الضمان بعد الإصلاح:</span><strong>${esc(t.warrantyDays)} يوم</strong></div>` : ''}
        </div>
        <div class="field">
          <input type="text" id="cust-approval-note-${esc(t.id)}" placeholder="ملاحظة للمحل (اختياري) مثال: برجاء الحفاظ على البيانات">
        </div>
        <div class="approval-btns">
          <button type="button" class="btn btn-success btn-block" onclick="SiyanatiApp.customerRespond('${esc(t.id)}', 'approve')">
            ✅ موافق على السعر (${esc(Receipt.formatMoney(t.estimatedCost, cur))}) — ابدأ الصيانة
          </button>
          <button type="button" class="btn btn-danger-outline btn-block" onclick="SiyanatiApp.customerRespond('${esc(t.id)}', 'reject')">
            ❌ رفض الصيانة — استلام الجهاز بدون إصلاح
          </button>
        </div>
      </div>
    `;
  }

  function renderStarsVisual(avg) {
    const rounded = Math.round(Number(avg) || 0);
    let out = '';
    for (let i = 1; i <= 5; i++) {
      out += `<span class="star-char ${i <= rounded ? 'filled' : ''}">★</span>`;
    }
    return out;
  }

  function renderCustomerRatingCard(t) {
    if (t.customerRating) {
      return `
        <div class="rating-done-card">
          <div class="rating-done-head">
            <span>⭐ تقييمك للمحل</span>
            <strong>${renderStarsVisual(t.customerRating.stars)} ${t.customerRating.pct}%</strong>
          </div>
          ${t.customerRating.note ? `<div class="exp-meta">"${esc(t.customerRating.note)}"</div>` : ''}
        </div>
      `;
    }
    const sel = state.draftRatingStars || 5;
    const pct = sel * 20;
    const labels = { 1: 'سيئ', 2: 'مقبول', 3: 'جيد', 4: 'جيد جداً', 5: 'ممتاز' };
    return `
      <div class="rating-card">
        <div class="section-title" style="justify-content:center">⭐ قيّم تجربتك مع المحل بعد انتهاء الخدمة</div>
        <p class="approval-desc">تقييمك بيساعد باقي العملاء يختاروا أفضل مركز صيانة!</p>
        <div class="star-picker" dir="ltr">
          ${[1, 2, 3, 4, 5].map((n) => `
            <button type="button" class="star-pick-btn ${n <= sel ? 'active' : ''}" onclick="SiyanatiApp.selectRatingStars(${n})">★</button>
          `).join('')}
        </div>
        <div class="rating-pct-badge">${sel} من 5 نجوم • <strong>${pct}%</strong> (${labels[sel] || ''})</div>
        <div class="field">
          <textarea id="cust-rating-note-${esc(t.id || t.ticketNo)}" rows="2" placeholder="اكتب ملاحظاتك عن جودة الصيانة والالتزام بالميعاد..."></textarea>
        </div>
        <button type="button" class="btn btn-primary btn-block" onclick="SiyanatiApp.submitCustomerRating('${esc(t.id || t.ticketNo)}')">⭐ إرسال التقييم (${pct}%)</button>
      </div>
    `;
  }

  function getShopStoreProductsForPortal(shopCode) {
    const code = String(shopCode || '').trim().toUpperCase();
    const localCode = String((state.settings && state.settings.shopCode) || 'SH-1001').trim().toUpperCase();
    const effPlan = getEffectivePlan();
    if (code === localCode) {
      return DB.getShopPublicProducts(code, localCode, effPlan);
    }
    if (state.portalCloudStorefront && Array.isArray(state.portalCloudStorefront[code]) && state.portalCloudStorefront[code].length) {
      return state.portalCloudStorefront[code].filter((p) => p.forSale !== false);
    }
    return DB.getShopPublicProducts(code, localCode, effPlan);
  }

  function renderSelectedShopHub(sh) {
    const code = String(sh.shopCode || 'SH-1001').toUpperCase();
    const cur = sh.currency || state.settings.currency || 'ج.م';
    const avg = Number(sh.ratingAvg) || 0;
    const pct = Math.round((avg / 5) * 100);
    const waNum = Receipt.normalizePhone(sh.phone, state.settings.countryCode);
    const products = getShopStoreProductsForPortal(code);
    const availableCount = products.filter((p) => Number(p.qty) > 0).length;
    const subView = state.portalShopSubView || 'menu';

    const headerHtml = `
      <div class="portal-hero" style="padding:14px">
        <div class="selected-shop-pill" style="margin-bottom:10px">
          <button type="button" class="mini-chip-btn" onclick="SiyanatiApp.closePortalSelectedShop()">→ كل المحلات</button>
          <span dir="ltr" style="font-weight:700;color:var(--gold-light)">${esc(code)}</span>
        </div>
        <div class="ticket-card-head">
          <div>
            <h2 style="font-size:17px;margin:0 0 3px">🏪 ${esc(sh.shopName)}</h2>
            <div class="ticket-sub">📍 ${esc(sh.city || '—')}</div>
            ${sh.specialty ? `<div class="exp-meta">${esc(sh.specialty)}</div>` : ''}
          </div>
          <div class="shop-rating-pill">
            <div class="shop-rating-pct">${pct}%</div>
            <div class="shop-rating-stars" dir="ltr">${renderStarsVisual(avg)}</div>
            <div class="exp-meta">${avg.toFixed(1)} (${sh.ratingCount || 0})</div>
          </div>
        </div>

        <div class="shop-hub-tabs mt-10">
          <button type="button" class="inv-mode-tab ${subView === 'menu' ? 'active' : ''}" onclick="SiyanatiApp.setPortalShopSubView('menu')">📋 قائمة المحل</button>
          <button type="button" class="inv-mode-tab ${subView === 'store' ? 'active' : ''}" onclick="SiyanatiApp.setPortalShopSubView('store')">🛍️ البضاعة للبيع (${products.length})</button>
          <button type="button" class="inv-mode-tab ${subView === 'reviews' ? 'active' : ''}" onclick="SiyanatiApp.setPortalShopSubView('reviews')">⭐ التقييمات (${(sh.reviews || []).length})</button>
        </div>
      </div>
    `;

    // 1. القائمة الرئيسية للمحل المختار (اختيار شراء من المخزن أو عمل/متابعة صيانة)
    if (subView === 'menu') {
      return `
        ${headerHtml}
        <div class="shop-action-menu">
          <button type="button" class="shop-menu-tile tile-store" onclick="SiyanatiApp.setPortalShopSubView('store')">
            <div class="shop-menu-icon">🛍️</div>
            <div class="shop-menu-body">
              <strong>تصفح مخزن المحل (البضاعة المعروضة للبيع)</strong>
              <span>${products.length > 0 ? `عرض ${products.length} منتج متاح للشراء (${availableCount} متوفر حالياً بالمخزن)` : 'عرض المنتجات المتوفرة للبيع لدى المحل'}</span>
            </div>
            <span class="shop-menu-arrow">⬅️</span>
          </button>

          <button type="button" class="shop-menu-tile tile-repair" onclick="SiyanatiApp.trackInShop('${esc(code)}')">
            <div class="shop-menu-icon">🔧</div>
            <div class="shop-menu-body">
              <strong>متابعة صيانة جهازي في هذا المحل</strong>
              <span>تابع الوقت المتبقي بالعدّاد التنازلي، وافق على السعر، أو أكّد استلام جهازك</span>
            </div>
            <span class="shop-menu-arrow">⬅️</span>
          </button>

          ${waNum ? `
            <a class="shop-menu-tile tile-wa" href="https://wa.me/${waNum}?text=${encodeURIComponent('مرحباً ' + sh.shopName + ' (' + code + ')، وجدت محلكم على تطبيق صيانتي وأرغب في حجز صيانة لجهازي')}" target="_blank" rel="noopener">
              <div class="shop-menu-icon">💬</div>
              <div class="shop-menu-body">
                <strong>طلب صيانة جديدة أو استفسار مباشر (واتساب)</strong>
                <span>تواصل مباشرة مع المحل لمعرفة السعر أو حجز موعد صيانة</span>
              </div>
              <span class="shop-menu-arrow">⬅️</span>
            </a>
          ` : ''}

          <button type="button" class="shop-menu-tile" onclick="SiyanatiApp.setPortalShopSubView('reviews')">
            <div class="shop-menu-icon">⭐</div>
            <div class="shop-menu-body">
              <strong>تقييمات وآراء عملاء المحل</strong>
              <span>تقييم ${avg.toFixed(1)} من 5 (${pct}%) بناءً على ${sh.ratingCount || 0} تقييم عميل</span>
            </div>
            <span class="shop-menu-arrow">⬅️</span>
          </button>
        </div>
      `;
    }

    // 2. واجهة مخزن المحل للعميل (تظهر البضاعة المعروضة للبيع فقط — وليست غير المعروضة!)
    if (subView === 'store') {
      const cats = Array.from(new Set(products.map((p) => p.category || 'أخرى')));
      const q = String(state.portalStoreSearch || '').trim().toLowerCase();
      const filtered = products.filter((p) => {
        if (state.portalStoreCategory !== 'all' && (p.category || 'أخرى') !== state.portalStoreCategory) return false;
        if (q && !`${p.name} ${p.category || ''} ${p.description || ''} ${p.condition || ''}`.toLowerCase().includes(q)) return false;
        return true;
      });

      return `
        ${headerHtml}
        <div class="card-block" style="margin-bottom:10px">
          <div class="section-title" style="margin-bottom:8px">🛍️ مخزن ${esc(sh.shopName)} — البضاعة المعروضة للبيع فقط</div>
          <input type="search" id="portal-store-search" class="search-input" placeholder="🔍 ابحث عن منتج (شاحن، سماعة، موبايل، جراب...)" value="${esc(state.portalStoreSearch)}" oninput="SiyanatiApp.onPortalStoreSearch(this.value)">
          ${cats.length > 1 ? `
            <div class="filter-bar mt-10" style="margin-bottom:0">
              <button type="button" class="filter-chip ${state.portalStoreCategory === 'all' ? 'active' : ''}" onclick="SiyanatiApp.setPortalStoreCategory('all')">الكل (${products.length})</button>
              ${cats.map((c) => `<button type="button" class="filter-chip ${state.portalStoreCategory === c ? 'active' : ''}" onclick="SiyanatiApp.setPortalStoreCategory('${esc(c)}')">${esc(c)}</button>`).join('')}
            </div>
          ` : ''}
        </div>

        ${products.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">🛍️</div>
            <h3>لا توجد منتجات معروضة للبيع حالياً في هذا المحل</h3>
            <p>${sh.plan === 'free' ? 'هذا المحل يستخدم باقة الصيانة الأساسية حالياً. يمكنك حجز صيانة أو متابعة جهازك معه.' : 'لم يقم المحل بعرض بضاعة للبيع حتى الآن — يمكنك التواصل معه مباشرة أو متابعة صيانتك.'}</p>
            <button type="button" class="btn btn-primary btn-sm mt-10" onclick="SiyanatiApp.trackInShop('${esc(code)}')">⏱️ متابعة صيانة جهاز هنا</button>
          </div>
        ` : (filtered.length === 0 ? `
          <div class="empty-state">
            <h3>لا توجد منتجات مطابقة لبحثك</h3>
          </div>
        ` : `
          <div class="storefront-grid">
            ${filtered.map((p) => {
              const outOfStock = Number(p.qty) <= 0;
              return `
                <div class="store-product-card ${outOfStock ? 'out-of-stock' : ''}">
                  <div class="store-prod-top">
                    ${p.photo ? `<img src="${p.photo}" alt="${esc(p.name)}" class="store-prod-img">` : `<div class="store-prod-placeholder">🛍️</div>`}
                    <div class="store-prod-info">
                      <div class="store-prod-title">${esc(p.name)}</div>
                      <div class="inv-badges-row">
                        ${p.condition ? `<span class="mini-pill">${esc(p.condition)}</span>` : ''}
                        ${p.category ? `<span class="mini-pill">${esc(p.category)}</span>` : ''}
                        ${p.warranty ? `<span class="mini-pill sale-pill">🛡️ ${esc(p.warranty)}</span>` : ''}
                      </div>
                      ${p.description ? `<div class="exp-meta" style="margin-top:4px">${esc(p.description)}</div>` : ''}
                    </div>
                  </div>
                  <div class="store-prod-foot">
                    <div>
                      <div class="store-prod-price">${esc(Receipt.formatMoney(p.sellPrice, cur))}</div>
                      <div class="exp-meta">${outOfStock ? '<span style="color:#F07B7B">نفذت الكمية مؤقتاً</span>' : `✅ متوفر بالمخزن (${p.qty} قطعة)`}</div>
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" ${outOfStock ? 'disabled' : ''} onclick="SiyanatiApp.openCustomerBuyModal('${esc(code)}', '${esc(p.id)}')">
                      ${outOfStock ? 'غير متوفر' : '🛒 شراء / طلب'}
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `)}
      `;
    }

    // 3. تقييمات المحل
    const reviews = sh.reviews || [];
    return `
      ${headerHtml}
      <div class="card-block">
        <div class="section-title">⭐ آراء وتقييمات العملاء (${reviews.length})</div>
        ${reviews.length === 0 ? '<div class="muted-note">لا توجد تقييمات مكتوبة بعد</div>' : reviews.map((rev) => `
          <div class="shop-review-snippet" style="margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <strong>${esc(rev.customer)}</strong>
              <span>${renderStarsVisual(rev.stars)} <strong>${rev.pct || (rev.stars * 20)}%</strong></span>
            </div>
            <div>"${esc(rev.note)}"</div>
            ${rev.at ? `<div class="exp-meta" style="margin-top:4px">${esc(Receipt.formatDateAr(rev.at))}</div>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderCustomerShopsDirectory() {
    const store = syncCurrentShopToAdminRegistry();
    const allShops = store.shops || [];

    // If customer selected a specific shop -> show that shop's action menu / storefront!
    if (state.portalSelectedShopCode) {
      const target = allShops.find((s) => String(s.shopCode || '').toUpperCase() === state.portalSelectedShopCode);
      if (target) return renderSelectedShopHub(target);
      state.portalSelectedShopCode = '';
    }

    const areas = Array.from(new Set(allShops.map((s) => (s.city || '').trim()).filter(Boolean)));
    const q = state.portalShopSearch.trim().toLowerCase();

    let list = allShops.filter((s) => {
      if (state.portalAreaFilter !== 'all' && (s.city || '').trim() !== state.portalAreaFilter) return false;
      if (q) {
        const hay = `${s.shopName} ${s.shopCode || ''} ${s.city || ''} ${s.specialty || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.portalSortBy === 'rating') {
      list.sort((a, b) => (Number(b.ratingAvg) || 0) - (Number(a.ratingAvg) || 0));
    } else if (state.portalSortBy === 'reviews') {
      list.sort((a, b) => (Number(b.ratingCount) || 0) - (Number(a.ratingCount) || 0));
    }

    return `
      <div class="portal-hero" style="padding:14px">
        <div class="portal-badge">الشاشة الأولى — اختر المحل للشراء أو الصيانة</div>
        <h2 style="font-size:17px">اختر المحل المناسب وتصفّح بضاعته أو صيانته ⭐</h2>
        <div class="form-grid" style="margin-top:10px">
          <div class="field" style="margin:0">
            <select onchange="SiyanatiApp.setPortalAreaFilter(this.value)">
              <option value="all" ${state.portalAreaFilter === 'all' ? 'selected' : ''}>📍 كل المناطق (${allShops.length} محل)</option>
              ${areas.map((a) => `<option value="${esc(a)}" ${state.portalAreaFilter === a ? 'selected' : ''}>📍 ${esc(a)}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="margin:0">
            <select onchange="SiyanatiApp.setPortalSortBy(this.value)">
              <option value="rating" ${state.portalSortBy === 'rating' ? 'selected' : ''}>⭐ الأعلى تقييماً</option>
              <option value="reviews" ${state.portalSortBy === 'reviews' ? 'selected' : ''}>💬 الأكثر تقييمات</option>
            </select>
          </div>
        </div>
        <div class="mt-10">
          <input type="search" id="portal-shop-search" class="search-input" placeholder="ابحث باسم المحل أو المنطقة أو كود المحل SH-..." value="${esc(state.portalShopSearch)}" oninput="SiyanatiApp.onPortalShopSearch(this.value)">
        </div>
      </div>

      <div class="ticket-list">
        ${list.length === 0 ? '<div class="empty-state"><h3>لا توجد محلات في هذه المنطقة حالياً</h3></div>' : list.map((sh) => {
          const code = String(sh.shopCode || 'SH-1001').toUpperCase();
          const avg = Number(sh.ratingAvg) || 0;
          const pct = Math.round((avg / 5) * 100);
          const waNum = Receipt.normalizePhone(sh.phone, state.settings.countryCode);
          const latestRev = (sh.reviews && sh.reviews.length) ? sh.reviews[0] : null;
          const pubProducts = getShopStoreProductsForPortal(code);
          return `
            <div class="portal-ticket-card shop-dir-card" onclick="SiyanatiApp.selectPortalShop('${esc(code)}', 'menu')" style="cursor:pointer">
              <div class="ticket-card-head">
                <div>
                  <div class="ticket-model">🏪 ${esc(sh.shopName)}</div>
                  <div class="ticket-sub">📍 ${esc(sh.city || '—')} • كود المحل: <strong dir="ltr">${esc(code)}</strong></div>
                  ${sh.specialty ? `<div class="exp-meta">${esc(sh.specialty)}</div>` : ''}
                  <div class="inv-badges-row" style="margin-top:5px">
                    ${pubProducts.length > 0
                      ? `<span class="mini-pill sale-pill">🛍️ متجر المحل: ${pubProducts.length} منتج معروض للبيع</span>`
                      : `<span class="mini-pill">🔧 صيانة أجهزة</span>`}
                  </div>
                </div>
                <div class="shop-rating-pill">
                  <div class="shop-rating-pct">${pct}%</div>
                  <div class="shop-rating-stars" dir="ltr">${renderStarsVisual(avg)}</div>
                  <div class="exp-meta">${avg.toFixed(1)} (${sh.ratingCount || 0} تقييم)</div>
                </div>
              </div>

              <div class="progress-track mt-10"><div class="progress-fill" style="width:${pct}%"></div></div>

              ${latestRev ? `
                <div class="shop-review-snippet">
                  <strong>آخر تقييم (${esc(latestRev.customer)} — ${latestRev.pct || (latestRev.stars * 20)}%):</strong>
                  "${esc(latestRev.note)}"
                </div>
              ` : ''}

              <div class="btn-row mt-10" onclick="event.stopPropagation()">
                <button type="button" class="btn btn-primary btn-sm" onclick="SiyanatiApp.selectPortalShop('${esc(code)}', 'menu')">📋 فتح قائمة المحل (شراء / صيانة)</button>
                ${pubProducts.length > 0 ? `<button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.selectPortalShop('${esc(code)}', 'store')">🛍️ البضاعة (${pubProducts.length})</button>` : ''}
                ${waNum ? `<a class="btn btn-wa btn-sm" href="https://wa.me/${waNum}?text=${encodeURIComponent('مرحباً ' + sh.shopName + '، وجدت محلكم على تطبيق صيانتي')}" target="_blank" rel="noopener">💬</a>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function getActiveCustomerPlanId() {
    if (state.authUser && state.authUser.customerPlan) return state.authUser.customerPlan;
    try {
      return localStorage.getItem('siyanati_guest_cust_plan') || 'cust_free';
    } catch (e) {
      return 'cust_free';
    }
  }

  function renderCustomerPlansAndRecommendations(allShops, countryIso, cur) {
    const isEn = Boolean(I18n && I18n.isEn());
    const activePlanId = getActiveCustomerPlanId();
    const activePlan = DB.getCustomerPlan(activePlanId);
    const hasPlus = activePlanId === 'cust_plus' || activePlanId === 'cust_vip';
    const isVip = activePlanId === 'cust_vip';

    // Smart recommended shops (ranked by rating + active storefront products + verified docs)
    const rankedShops = (allShops || []).slice().map((sh) => {
      const code = String(sh.shopCode || 'SH-1001').toUpperCase();
      const prods = getShopStoreProductsForPortal(code);
      const isVerified = Boolean(sh.isLocal && state.settings && (state.settings.commercialReg || state.settings.taxCard || state.settings.businessLicense));
      const score = (Number(sh.ratingAvg) || 4.0) * 20 + Math.min(20, prods.length * 3) + (isVerified ? 10 : 0);
      return Object.assign({}, sh, { _code: code, _prods: prods, _verified: isVerified, _score: score });
    }).sort((a, b) => b._score - a._score);

    const recommendedProducts = [];
    rankedShops.forEach((sh) => {
      (sh._prods || []).filter((p) => Number(p.qty) > 0).slice(0, 4).forEach((p) => {
        recommendedProducts.push(Object.assign({}, p, { _shopName: sh.shopName, _shopCode: sh._code, _cur: sh.currency || cur }));
      });
    });

    const activeVipPromoAds = DB.getAds().filter((a) => a.status === 'approved' && a.promoCode);
    const vipPassCode = 'VIP-' + String((state.authUser && state.authUser.id) || 'PASS').slice(-4).toUpperCase();

    return `
      <div class="portal-hero cust-plan-hero">
        <div class="portal-badge">${isEn ? 'Ultra-Affordable Customer Plans 💎' : 'باقات العملاء الاقتصادية 💎'}</div>
        <h2 style="font-size:17px">${isEn ? 'Smart Suggestions, Deals & Extra Features' : 'اقتراحات ذكية، توصيات، وميزات إضافية للعملاء'}</h2>
        <p>${isEn
          ? `Your current plan: <strong>${esc(activePlan.nameEn)}</strong>. Upgrade for a tiny monthly fee to unlock smart shop suggestions, deal recommendations, and VIP perks!`
          : `باقتك الحالية: <strong>${esc(activePlan.name)}</strong>. اختر باقة اقتصادية رخيصة جداً لفتح التوصيات الذكية والاقتراحات والميزات الإضافية!`}</p>
      </div>

      ${hasPlus ? `
        <div class="card-block cust-recs-hub">
          <div class="section-title" style="justify-content:space-between">
            <span>✨ ${isEn ? 'Your Smart Recommendations & Extra Features' : 'مركز التوصيات والاقتراحات الذكية الخاص بك'}</span>
            <span class="mini-pill ${isVip ? 'sale-pill' : 'ok'}">${esc(isEn ? activePlan.badgeEn : activePlan.badge)}</span>
          </div>

          ${isVip ? `
            <div class="cust-vip-pass-box">
              <div>
                <div class="exp-meta">⚡ ${isEn ? 'Fast-Track VIP Check-in Pass' : 'بطاقة أولوية الفحص والاستلام (VIP Pass)'}</div>
                <strong dir="ltr" style="font-size:17px;color:var(--gold-light)">${esc(vipPassCode)}</strong>
                <div class="exp-meta">${isEn ? 'Show this pass at any partner repair center for priority inspection.' : 'أظهر هذه البطاقة لأي مركز صيانة للحصول على أولوية الفحص والاستلام.'}</div>
              </div>
              <button type="button" class="btn btn-primary btn-sm" onclick="SiyanatiApp.openGemini('${isEn ? 'Estimate repair cost and best maintenance tips for my device' : 'قدّر لي تكلفة الصيانة وقدم لي توصيات للحفاظ على جهازي'}')">✨ ${isEn ? 'Gemini VIP Advisor' : 'مستشار Gemini VIP'}</button>
            </div>
          ` : ''}

          <div class="cust-rec-subhead">🏆 ${isEn ? 'Top Recommended Repair Shops For You' : 'أفضل المحلات المقترحة لك (الأعلى تقييماً وموثوقية)'}</div>
          ${rankedShops.length === 0 ? `<div class="muted-note">${isEn ? 'No registered shops yet.' : 'لا توجد محلات مسجلة بعد — ستظهر الاقتراحات تلقائياً فور تسجيل المحلات.'}</div>` : `
            <div class="cust-rec-list">
              ${rankedShops.slice(0, 3).map((sh, i) => `
                <div class="cust-rec-row">
                  <div>
                    <div class="exp-title">#${i + 1} 🏪 ${esc(sh.shopName)} ${sh._verified ? '<span class="mini-pill ok">✓ موثّق رسمياً</span>' : ''}</div>
                    <div class="exp-meta">📍 ${esc(sh.city || '—')} • ⭐ ${Math.round(((Number(sh.ratingAvg) || 0) / 5) * 100)}% • 🛍️ ${sh._prods.length} ${isEn ? 'items' : 'منتج'}</div>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.selectPortalShop('${esc(sh._code)}', 'menu')">${isEn ? 'Open' : 'فتح المحل'}</button>
                </div>
              `).join('')}
            </div>
          `}

          <div class="cust-rec-subhead mt-10">🎯 ${isEn ? 'Recommended Storefront Deals & Accessories' : 'توصيات أفضل المنتجات والعروض المتاحة لك الآن'}</div>
          ${recommendedProducts.length === 0 ? `<div class="muted-note">${isEn ? 'No storefront products listed yet.' : 'لا توجد منتجات معروضة للبيع حالياً — ستظهر أفضل العروض المقترحة لك هنا تلقائياً.'}</div>` : `
            <div class="cust-rec-list">
              ${recommendedProducts.slice(0, 4).map((p) => `
                <div class="cust-rec-row">
                  <div>
                    <div class="exp-title">🛍️ ${esc(p.name)}</div>
                    <div class="exp-meta">🏪 ${esc(p._shopName)} • <strong style="color:var(--gold-light)">${Number(p.sellPrice || 0).toLocaleString('ar-EG')} ${esc(p._cur)}</strong> ${p.warranty ? '• 🛡️ ' + esc(p.warranty) : ''}</div>
                  </div>
                  <button type="button" class="btn btn-primary btn-sm" onclick="SiyanatiApp.selectPortalShop('${esc(p._shopCode)}', 'store')">${isEn ? 'View' : 'تصفح'}</button>
                </div>
              `).join('')}
            </div>
          `}

          ${isVip && activeVipPromoAds.length ? `
            <div class="cust-rec-subhead mt-10">🎟️ ${isEn ? 'Exclusive VIP Discount Codes' : 'أكواد الخصم الحصرية النشطة لعملاء VIP'}</div>
            <div class="cust-rec-list">
              ${activeVipPromoAds.slice(0, 3).map((ad) => `
                <div class="cust-rec-row">
                  <div>
                    <div class="exp-title">${esc(ad.title)}</div>
                    <div class="exp-meta">${esc(ad.advertiserName)}</div>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.copyText('${esc(ad.promoCode)}')" dir="ltr">🎟️ ${esc(ad.promoCode)} 📋</button>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div class="cust-rec-subhead mt-10">🔔 ${isEn ? 'Smart Device Care & Warranty Tips' : 'تنبيهات وتوصيات ذكية للحفاظ على جهازك وضمانك'}</div>
          <div class="cust-tips-grid">
            <div class="cust-tip-pill">🔋 ${isEn ? 'Keep battery charge between 20%–85% for 2x lifespan.' : 'اشحن البطارية بين 20% و 85% لإطالة عمرها للضعف.'}</div>
            <div class="cust-tip-pill">🛡️ ${isEn ? 'Always verify your 4-digit Pickup PIN before device handover.' : 'تأكد دائماً من اختبار جهازك قبل تسليم كود الاستلام السري.'}</div>
            <div class="cust-tip-pill">✨ ${isEn ? 'Need instant fault advice? Ask Gemini AI anytime!' : 'تحتاج تشخيصاً سريعاً لأي عطل؟ اسأل مساعد Gemini مجاناً في أي وقت!'}</div>
          </div>
        </div>
      ` : `
        <div class="card-block pro-lock-inline" style="margin-bottom:12px">
          <strong>💡 ${isEn ? 'Unlock Smart Suggestions & Recommendations for a Tiny Fee!' : 'افتح الاقتراحات والتوصيات الذكية بسعر رمزي جداً!'}</strong>
          <p class="muted-note">${isEn ? 'Choose Customer Plus or VIP below to immediately unlock top-rated shop suggestions, best product deals, shop comparison, and VIP Priority Pass.' : 'اختر باقة العميل بلس أو VIP بالأسفل لتفعيل اقتراحات أفضل المحلات، توصيات العروض، مقارنة المحلات، وبطاقة أولوية الاستلام VIP فوراً!'}</p>
        </div>
      `}

      <div class="card-block">
        <div class="section-head-row">
          <div class="section-title" style="margin:0">💎 ${isEn ? 'Choose Your Customer Plan (Monthly / Yearly)' : 'اختر باقة العميل المناسبة لك (شهري أو سنوي)'}</div>
          <div class="billing-toggle">
            <button type="button" class="billing-opt ${state.custBillingCycle !== 'yearly' ? 'active' : ''}" onclick="SiyanatiApp.setCustBillingCycle('monthly')">${isEn ? 'Monthly' : 'شهري'}</button>
            <button type="button" class="billing-opt ${state.custBillingCycle === 'yearly' ? 'active' : ''}" onclick="SiyanatiApp.setCustBillingCycle('yearly')">${isEn ? 'Yearly (2 mo FREE 🎁)' : 'سنوي (شهرين مجاناً 🎁)'}</button>
          </div>
        </div>
        <div class="ad-packages-grid">
          ${DB.CUSTOMER_PLANS_CATALOG.map((pl) => {
            const cycle = state.custBillingCycle === 'yearly' ? 'yearly' : 'monthly';
            const pr = DB.getCustomerPlanPricing(pl.id, countryIso, cycle);
            const isActive = activePlanId === pl.id;
            const feats = isEn ? pl.featuresEn : pl.features;
            return `
              <div class="ad-pkg-card ${isActive ? 'selected' : ''} ${pl.vip ? 'vip-pkg' : ''}">
                <div class="ad-pkg-head">
                  <strong>${esc(isEn ? pl.nameEn : pl.name)}</strong>
                  <span class="mini-pill ${isActive ? 'sale-pill' : (pl.vip ? 'warn' : 'ok')}">${isActive ? (isEn ? 'Active ✓' : 'باقتك الحالية ✓') : esc(isEn ? pl.badgeEn : pl.badge)}</span>
                </div>
                <div class="ad-pkg-price">
                  ${pr.price === 0 ? (isEn ? 'Free' : 'مجاناً') : `${pr.price} ${esc(pr.currency)}`}
                  <span>${pr.price === 0 ? '' : (cycle === 'yearly' ? (isEn ? '/ year' : '/ سنوياً') : (isEn ? '/ month' : '/ شهرياً'))}</span>
                </div>
                <ul class="ad-pkg-feats">
                  ${feats.map((f) => `<li>${esc(f)}</li>`).join('')}
                </ul>
                <button type="button" class="btn ${isActive ? 'btn-outline' : 'btn-primary'} btn-sm btn-block mt-10" onclick="SiyanatiApp.activateCustomerPlan('${pl.id}')">
                  ${isActive
                    ? (isEn ? '✓ Current Plan' : '✓ مفعّلة حالياً')
                    : (pr.price === 0 ? (isEn ? 'Switch to Free' : 'التبديل للمجانية') : (isEn ? '✨ Activate Plan Now' : '✨ تفعيل الباقة وفتح التوصيات الآن'))}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderCustomerPortal() {
    const cur = state.settings.currency || 'ج.م';
    const countryIso = state.settings.countryIso || DB.detectCountryOffline();
    const prof = DB.getCountryProfile(countryIso);
    const dialPrefix = prof.dial ? '+' + prof.dial : '+';
    const store = syncCurrentShopToAdminRegistry();
    const allShops = store.shops || [];
    const activeCustPlan = DB.getCustomerPlan(getActiveCustomerPlanId());

    const switcherHtml = `
      <div class="portal-dual-tabs portal-triple-tabs">
        <button type="button" class="portal-dual-tab ${state.portalTab === 'shops' ? 'active' : ''}" onclick="SiyanatiApp.setPortalTab('shops')">
          🏪 دليل المحلات
        </button>
        <button type="button" class="portal-dual-tab ${state.portalTab === 'track' ? 'active' : ''}" onclick="SiyanatiApp.setPortalTab('track')">
          ⏱️ متابعة جهازي
        </button>
        <button type="button" class="portal-dual-tab ${state.portalTab === 'plans' ? 'active' : ''}" onclick="SiyanatiApp.setPortalTab('plans')">
          💎 باقاتي والتوصيات ${activeCustPlan.id !== 'cust_free' ? '✨' : ''}
        </button>
      </div>
    `;

    if (state.portalTab === 'plans') {
      return `${switcherHtml}${renderCustomerPlansAndRecommendations(allShops, countryIso, cur)}`;
    }

    if (state.portalTab === 'shops') {
      return `${switcherHtml}${renderCustomerShopsDirectory()}`;
    }

    // Screen 2: Track My Device (Step 1: QR Scan or Shop Code -> Step 2: Receipt Code or Phone with auto country code)
    const selectedCode = String(state.portalShopCode || '').trim().toUpperCase();
    const selectedShop = selectedCode ? allShops.find((s) => String(s.shopCode || '').toUpperCase() === selectedCode) : null;
    const isLocalShopSelected = selectedShop ? Boolean(selectedShop.isLocal) : (selectedCode === String(state.settings.shopCode || 'SH-1001').toUpperCase());

    if (!selectedCode) {
      return `
        ${switcherHtml}
        <div class="portal-hero">
          <div class="portal-badge">الخطوة 1 من 2 — تحديد المحل</div>
          <h2>امسح الـ QR Code أو أدخل كود المحل 📷</h2>
          <p>لكل محل كود تسلسلي خاص به مطبوع على الإيصال (مثل SH-1001)</p>

          <button type="button" class="btn btn-primary btn-lg btn-block" onclick="SiyanatiApp.openQrScanner()">
            📷 مسح الـ QR Code بالكاميرا
          </button>

          <div class="ob-or-divider"><span>أو اكتب كود المحل</span></div>

          <form class="comm-pct-row" onsubmit="SiyanatiApp.submitPortalShopCode(event)">
            <input type="text" name="shopCode" class="search-input" dir="ltr" required placeholder="SH-1001" value="">
            <button type="submit" class="btn btn-outline">متابعة ←</button>
          </form>

          ${allShops.length ? `
            <div class="portal-quick-chips">
              <span class="muted">المحلات المسجلة حالياً:</span>
              ${allShops.slice(0, 4).map((sh) => `<button type="button" class="mini-chip-btn" onclick="SiyanatiApp.trackInShop('${esc(sh.shopCode || 'SH-1001')}')">${esc(sh.shopCode || 'SH-1001')} (${esc(sh.shopName)})</button>`).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }

    // Step 2: Shop is selected -> Search by Receipt Code OR Phone (with automatic country code prefix!)
    const mode = state.portalTrackMode || 'phone';
    const qReceipt = state.portalQuery.trim().toLowerCase();
    const qPhoneDigits = String(state.portalPhoneLocal || '').replace(/[^\d]/g, '').replace(/^0+/, '');

    let matches = [];
    if (isLocalShopSelected) {
      if (mode === 'receipt' && qReceipt) {
        matches = state.tickets.filter((t) => String(t.ticketNo || '').toLowerCase() === qReceipt);
      } else if (mode === 'phone' && qPhoneDigits.length >= 6) {
        matches = state.tickets.filter((t) => {
          const pClean = String(t.customerPhone || '').replace(/[^\d]/g, '').replace(/^0+/, '');
          return pClean.endsWith(qPhoneDigits) || (prof.dial + pClean).endsWith(qPhoneDigits);
        });
      }
    }
    if (matches.length === 0 && state.portalCloudTicket && qReceipt && String(state.portalCloudTicket.ticketNo || '').toLowerCase() === qReceipt) {
      matches.push(state.portalCloudTicket);
    }

    const stepList = [
      { key: 1, label: 'تم الاستلام' },
      { key: 2, label: 'جاري الفحص' },
      { key: 5, label: 'جاري الصيانة' },
      { key: 6, label: 'جاهز للاستلام' }
    ];

    return `
      ${switcherHtml}
      <div class="portal-hero">
        <div class="selected-shop-pill">
          <span>🏪 ${esc(selectedShop ? selectedShop.shopName : (state.settings.shopName || selectedCode))} <strong dir="ltr">(${esc(selectedCode)})</strong></span>
          <button type="button" class="mini-chip-btn" onclick="SiyanatiApp.clearPortalShopCode()">تغيير المحل</button>
        </div>

        <div class="billing-toggle-wrap mt-10">
          <button type="button" class="billing-opt ${mode === 'phone' ? 'active' : ''}" onclick="SiyanatiApp.setPortalTrackMode('phone')">📱 برقم الموبايل</button>
          <button type="button" class="billing-opt ${mode === 'receipt' ? 'active' : ''}" onclick="SiyanatiApp.setPortalTrackMode('receipt')">🧾 بكود الإيصال</button>
        </div>

        ${mode === 'phone' ? `
          <div class="phone-prefix-group" dir="ltr">
            <span class="phone-cc-box">${prof.flag} ${esc(dialPrefix)}</span>
            <input type="tel" id="portal-phone-inp" class="search-input" placeholder="اكتب رقم موبايلك" value="${esc(state.portalPhoneLocal)}" oninput="SiyanatiApp.onPortalPhoneInput(this.value)">
          </div>
          <div class="exp-meta" style="margin-top:6px">كود الدولة (${esc(dialPrefix)}) مكتوب تلقائياً — اكتب باقي رقم موبايلك فقط</div>
        ` : `
          <div class="portal-search-row">
            <input type="text" id="portal-search-inp" class="search-input" dir="ltr" placeholder="SR-1001" value="${esc(state.portalQuery)}" oninput="SiyanatiApp.onPortalInput(this.value)">
          </div>
        `}
      </div>

      ${(mode === 'phone' ? qPhoneDigits.length < 6 : !qReceipt) ? `
        <div class="empty-state">
          <div class="empty-icon">🔍</div>
          <h3>${mode === 'phone' ? 'أدخل رقم موبايلك بعد كود الدولة' : 'أدخل رقم الإيصال (مثل SR-1002)'}</h3>
          <p>سيظهر لك فوراً العدّاد التنازلي للوقت المتبقي، الموافقة على السعر أو الاستلام، وتقييم المحل.</p>
        </div>
      ` : (matches.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">😕</div>
          <h3>لم يتم العثور على جهاز مطابق في ${esc(selectedShop ? selectedShop.shopName : selectedCode)}</h3>
          <p>تأكد من كود المحل ورقم الإيصال أو رقم الموبايل المسجل وقت الاستلام.</p>
        </div>
      ` : matches.map((t) => {
        const st = statusInfo(t.status);
        const rem = Math.max(0, (Number(t.estimatedCost) || 0) - (Number(t.deposit) || 0));
        const warranty = getWarrantyStatus(t);
        const curStep = st.step || 1;
        const shopWa = Receipt.normalizePhone((selectedShop && selectedShop.phone) || state.settings.phone, state.settings.countryCode);

        return `
          <div class="portal-ticket-card">
            <div class="portal-ticket-head">
              <div>
                <div class="modal-ticket-no" dir="ltr">${esc(selectedCode)} • ${esc(t.ticketNo)}</div>
                <h3>${esc(t.brandModel)}</h3>
                <div class="ticket-sub">أ/ ${esc(t.customerName)}</div>
              </div>
              <span class="status-badge" style="color:${st.color};background:${st.bg}">${esc(st.label)}</span>
            </div>

            ${t.status === 'awaiting_approval'
              ? renderCustomerApprovalCard(t, cur)
              : (t.status === 'delivery_pending'
                ? renderCustomerDeliveryCard(t, cur)
                : (t.status === 'delivery_disputed'
                  ? `<div class="approval-proof rejected"><strong>⚠️ تم تسجيل اعتراضك على عدم استلام الجهاز</strong><div class="exp-meta">تم إبلاغ إدارة المحل ولن يتم إغلاق التذكرة إلا بعد الحل والتسليم الفعلي.</div></div>`
                  : renderLiveCountdownWidget(t, false)))}

            ${t.deliveryConfirmation && t.status === 'delivered' ? `
              <div class="approval-proof approved">
                <strong>${t.deliveryConfirmation.status === 'auto_confirmed_24h' ? '✅ تم تأكيد الاستلام تلقائياً بعد 24 ساعة — شهادة الضمان مفعّلة' : '✅ تم تأكيد استلامك للجهاز بنجاح — شهادة الضمان مفعّلة'}</strong>
                <div class="exp-meta">بتاريخ ${new Date(t.deliveryConfirmation.at).toLocaleString('ar-EG')} • ${esc(warranty.label)}</div>
              </div>
            ` : ''}

            ${t.status === 'delivered' ? renderCustomerRatingCard(t) : ''}

            ${t.customerApproval && t.status !== 'awaiting_approval' ? `
              <div class="approval-proof ${t.customerApproval.decision}">
                <strong>${t.customerApproval.decision === 'approved' ? '✅ تم تسجيل موافقتك على السعر وبدء الصيانة' : '❌ تم تسجيل رفضك للصيانة'}</strong>
                <div class="exp-meta">بتاريخ ${new Date(t.customerApproval.at).toLocaleString('ar-EG')}</div>
              </div>
            ` : ''}

            <div class="portal-stepper">
              ${stepList.map((sp) => {
                const done = t.status !== 'rejected' && curStep >= sp.key;
                return `<div class="p-step ${done ? 'done' : ''}"><div class="p-dot">${done ? '✓' : ''}</div><span>${sp.label}</span></div>`;
              }).join('')}
            </div>

            ${renderTicketSecurityPanel(t, true)}

            ${(t.handover && t.handover.photos && t.handover.photos.length) ? `
              <div class="detail-box">
                <div class="section-title">📸 صور جهازك بعد الصيانة</div>
                <div class="photo-grid">
                  ${t.handover.photos.map((src) => `<a href="${src}" target="_blank" class="photo-thumb"><img src="${src}" alt="صورة بعد الصيانة"></a>`).join('')}
                </div>
              </div>
            ` : ''}

            <div class="detail-box">
              <div class="detail-row"><span>العطل المسجل:</span><strong>${esc(t.issue)}</strong></div>
              <div class="detail-row"><span>المدة المتفق عليها:</span><strong>${esc(Receipt.formatDurationAr(t.durationMinutes) || 'غير محدد')}</strong></div>
              <div class="detail-row"><span>الإجمالي:</span><strong>${esc(Receipt.formatMoney(t.estimatedCost, cur))}</strong></div>
              <div class="detail-row"><span>العربون المدفوع:</span><strong>${esc(Receipt.formatMoney(t.deposit, cur))}</strong></div>
              <div class="detail-row highlight-rem"><span>المتبقي عند الاستلام:</span><strong>${esc(Receipt.formatMoney(rem, cur))}</strong></div>
              <div class="detail-row"><span>الضمان:</span><span class="warranty-pill ${warranty.state}">${esc(warranty.label)}</span></div>
            </div>

            <div class="portal-shop-foot">
              <div><strong>${esc(selectedShop ? selectedShop.shopName : state.settings.shopName)}</strong></div>
              ${state.settings.address ? `<div class="exp-meta">📍 ${esc(state.settings.address)}</div>` : ''}
              ${state.settings.workingHours ? `<div class="exp-meta">🕒 ${esc(state.settings.workingHours)}</div>` : ''}
              <div class="btn-row mt-10">
                ${state.settings.phone ? `<a class="btn btn-outline" href="tel:${esc(state.settings.phone)}">📞 اتصال بالمحل</a>` : ''}
                ${shopWa ? `<a class="btn btn-wa" href="https://wa.me/${shopWa}?text=${encodeURIComponent('مرحباً، أستفسر عن جهاز رقم ' + t.ticketNo)}" target="_blank" rel="noopener">💬 واتساب المحل</a>` : ''}
              </div>
            </div>
          </div>
        `;
      }).join(''))}
    `;
  }

  function renderSubscriptionBannerInsideSettings(s) {
    const planInfo = DB.PLANS_CATALOG[s.plan] || DB.PLANS_CATALOG.free;
    if (s.subscriptionStatus === 'trial' && s.trialEndsAt) {
      const p = getCountdownParts(s.trialEndsAt);
      if (p && !p.expired) {
        return `<div class="sub-status-pill trial">✨ فترة تجريبية مجانية (3 أيام) على <strong>${esc(planInfo.name)}</strong> — متبقي ${p.days} يوم و ${p.hours} ساعة</div>`;
      }
      return `<div class="sub-status-pill expired">⏰ انتهت الـ 3 أيام التجريبية — اختر الاشتراك المدفوع أو الرجوع للباقة المجانية</div>`;
    }
    if (s.subscriptionStatus === 'active' && s.plan !== 'free') {
      return `<div class="sub-status-pill active">✅ اشتراكك نشط على <strong>${esc(planInfo.name)}</strong> (${s.billingCycle === 'yearly' ? 'سنوي شامل شهر مجاناً' : 'شهري'})</div>`;
    }
    return `<div class="sub-status-pill free">${s.trialUsed ? 'أنت على الباقة المجانية (تم استخدام الـ 3 أيام التجريبية سابقاً)' : '🎁 يمكنك تجربة أي باقة برو لمدة 3 أيام مجاناً لأول مرة!'}</div>`;
  }

  function renderPlansCardsHtml(s) {
    const countryIso = s.countryIso || DB.detectCountryOffline();
    const prof = DB.getCountryProfile(countryIso);
    const cur = s.currency || prof.currency;
    const isYearly = state.billingCycleView === 'yearly';
    return ['free', 'shop', 'center'].map((pid) => {
      const pl = DB.PLANS_CATALOG[pid];
      const pricing = DB.getPlanPricing(pid, countryIso);
      const isCurrent = s.plan === pid && s.subscriptionStatus !== 'expired';
      const priceText = pid === 'free'
        ? `0 ${cur} / للأبد`
        : (isYearly
          ? `${pricing.yearly.toLocaleString('ar-EG')} ${cur} / سنة`
          : `${pricing.monthly.toLocaleString('ar-EG')} ${cur} / شهر`);
      const savingHtml = pid !== 'free'
        ? (isYearly
          ? `<div class="plan-save-tag">🎁 تشمل شهر مجاناً (بدلاً من ${(pricing.monthly * 12).toLocaleString('ar-EG')} ${cur})</div>`
          : `<div class="plan-save-tag">أو سنوياً بـ ${pricing.yearly.toLocaleString('ar-EG')} ${cur} (شهر مجاناً 🎁)</div>`)
        : '';

      let btnLabel = 'الباقة الحالية';
      let onClick = '';
      if (pid === 'free') {
        btnLabel = isCurrent ? 'الباقة الحالية' : 'الرجوع للمجانية';
        onClick = isCurrent ? '' : `SiyanatiApp.downgradeToFree()`;
      } else if (isCurrent && s.subscriptionStatus === 'active') {
        btnLabel = 'مشترك ومفعّل تلقائياً ✅';
      } else {
        btnLabel = '💳 سداد وتفعيل تلقائي الآن';
        onClick = `SiyanatiApp.openCheckout('${pid}', 'shop')`;
      }

      return `
        <div class="plan-card ${isCurrent ? 'current' : ''}">
          ${pl.popular ? '<div class="plan-tag">الأكثر طلباً</div>' : ''}
          <div class="plan-name">${esc(pl.name)}</div>
          <div class="plan-price">${esc(priceText)}</div>
          ${savingHtml}
          <ul>${pl.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
          <button type="button" class="btn btn-sm ${isCurrent && pid !== 'free' && s.subscriptionStatus === 'active' ? 'btn-outline' : 'btn-primary'} btn-block" ${onClick ? `onclick="${onClick}"` : 'disabled'}>${esc(btnLabel)}</button>
        </div>
      `;
    }).join('');
  }

  function renderCheckoutModal() {
    const modal = document.getElementById('receipt-modal');
    const ck = state.checkout;
    const planId = (ck && ck.planId) || state.checkoutPlanId;
    if (!modal || !planId) return;

    const isEn = Boolean(I18n && I18n.isEn());
    const kind = ck.kind === 'customer' ? 'customer' : 'shop';
    const countryIso = (state.settings && state.settings.countryIso) || DB.detectCountryOffline();
    const prof = DB.getCountryProfile(countryIso);
    const cur = (state.settings && state.settings.currency) || prof.currency;
    const cycle = ck.billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const isYearly = cycle === 'yearly';

    let planName = '';
    let monthlyAmt = 0;
    let yearlyAmt = 0;
    let amount = 0;
    let savingLabel = '';
    if (kind === 'customer') {
      const mPr = DB.getCustomerPlanPricing(planId, countryIso, 'monthly');
      const yPr = DB.getCustomerPlanPricing(planId, countryIso, 'yearly');
      planName = isEn ? mPr.plan.nameEn : mPr.plan.name;
      monthlyAmt = mPr.price;
      yearlyAmt = yPr.price;
      amount = isYearly ? yearlyAmt : monthlyAmt;
      savingLabel = isEn ? '2 months FREE 🎁' : 'شهرين مجاناً 🎁';
    } else {
      const pl = DB.PLANS_CATALOG[planId];
      if (!pl) return;
      const pricing = DB.getPlanPricing(pl.id, countryIso);
      planName = pl.name;
      monthlyAmt = pricing.monthly;
      yearlyAmt = pricing.yearly;
      amount = isYearly ? yearlyAmt : monthlyAmt;
      savingLabel = isEn ? '1 month FREE 🎁' : 'شهر مجاناً 🎁';
    }

    // Success receipt screen after automatic verified payment activation
    if (ck.lastReceipt) {
      const r = ck.lastReceipt;
      modal.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-ticket-no" dir="ltr">${esc(r.receiptCode)}</div>
              <h3>✅ تم السداد وتفعيل الباقة تلقائياً</h3>
            </div>
            <button type="button" class="modal-close" onclick="SiyanatiApp.closeCheckout()">✕</button>
          </div>
          <div class="modal-body">
            <div class="approval-proof approved" style="margin-bottom:12px">
              <strong>🎉 مبروك! تم التحقق من السداد وتفعيل «${esc(planName)}» تلقائياً بدون أي تدخل يدوي</strong>
              <div class="exp-meta">تم تسجيل إيصال الدفع ورفع التحديث سحابياً فوراً.</div>
            </div>
            <div class="detail-box">
              <div class="detail-row"><span>رقم إيصال السداد:</span><strong dir="ltr">${esc(r.receiptCode)}</strong></div>
              <div class="detail-row"><span>الباقة المفعّلة:</span><strong>${esc(planName)} (${r.billingCycle === 'yearly' ? 'سنوي — 365 يوماً' : 'شهري — 30 يوماً'})</strong></div>
              <div class="detail-row"><span>المبلغ المسدّد:</span><strong style="color:var(--green)">${esc(Receipt.formatMoney(r.amount, r.currency))}</strong></div>
              <div class="detail-row"><span>وسيلة السداد:</span><strong dir="ltr">${esc(r.paymentMethod)}</strong></div>
              <div class="detail-row"><span>مرجع العملية:</span><strong dir="ltr">${esc(r.paymentRef)}</strong></div>
              <div class="detail-row"><span>ساري حتى تاريخ:</span><strong>${esc(Receipt.formatDateAr(r.expiresAt))}</strong></div>
            </div>
            <button type="button" class="btn btn-primary btn-lg btn-block mt-10" onclick="SiyanatiApp.closeCheckout()">🚀 البدء باستخدام الباقة الآن</button>
          </div>
        </div>
      `;
      modal.classList.add('open');
      if (I18n) I18n.applyToDom(modal);
      return;
    }

    const methods = prof.paymentDetails || DB.COUNTRY_PROFILES.INTL.paymentDetails;
    const isCard = ck.channel !== 'transfer';
    const defName = (state.authUser && state.authUser.name) || (state.settings && state.settings.ownerFullName) || '';
    const defPhone = (state.authUser && state.authUser.phone) || (state.settings && state.settings.phone) || '';

    modal.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-ticket-no">${prof.flag} بوابة السداد الآلي — ${esc(prof.name)} (${esc(cur)})</div>
            <h3>💳 سداد وتفعيل تلقائي: ${esc(planName)}</h3>
          </div>
          <button type="button" class="modal-close" onclick="SiyanatiApp.closeCheckout()">✕</button>
        </div>
        <div class="modal-body">
          <div class="ad-sla-confirm-note" style="margin-bottom:12px">
            🔒 <strong>سياسة التفعيل التلقائي:</strong> لا يمكن تفعيل أي باقة مدفوعة إلا بعد إتمام السداد الفعلي. فور تأكيد السداد يتم <strong>تفعيل باقتك تلقائياً في نفس اللحظة</strong> بدون أي تدخل يدوي.
          </div>

          <div class="billing-toggle-wrap">
            <button type="button" class="billing-opt ${!isYearly ? 'active' : ''}" onclick="SiyanatiApp.switchCheckoutCycle('monthly')">شهري (${monthlyAmt.toLocaleString('ar-EG')} ${esc(cur)})</button>
            <button type="button" class="billing-opt ${isYearly ? 'active' : ''}" onclick="SiyanatiApp.switchCheckoutCycle('yearly')">سنوي (${yearlyAmt.toLocaleString('ar-EG')} ${esc(cur)}) <span class="free-month-pill">${savingLabel}</span></button>
          </div>

          <div class="detail-box">
            <div class="detail-row"><span>الباقة المطلوبة:</span><strong>${esc(planName)}</strong></div>
            <div class="detail-row"><span>المدة:</span><strong>${isYearly ? 'سنة كاملة (365 يوماً)' : 'شهر واحد (30 يوماً)'}</strong></div>
            <div class="detail-divider"></div>
            <div class="detail-row highlight-rem"><span>إجمالي السداد المطلوب:</span><strong>${esc(Receipt.formatMoney(amount, cur))}</strong></div>
          </div>

          <div class="auth-mode-tabs" style="margin:12px 0">
            <button type="button" class="auth-mode-tab ${isCard ? 'active' : ''}" onclick="SiyanatiApp.setCheckoutChannel('card')">💳 بطاقة بنكية (تفعيل فوري)</button>
            <button type="button" class="auth-mode-tab ${!isCard ? 'active' : ''}" onclick="SiyanatiApp.setCheckoutChannel('transfer')">📲 تحويل فوري موثّق (إيصال)</button>
          </div>

          ${ck.error ? `<div class="auth-error-box">⚠️ ${esc(ck.error)}</div>` : ''}

          <form onsubmit="SiyanatiApp.submitVerifiedPayment(event)" autocomplete="off">
            ${isCard ? `
              <div class="detail-box">
                <div class="section-title">💳 الدفع الإلكتروني الفوري (Visa / Mastercard / مدى / ميزة)</div>
                <div class="field">
                  <label>الاسم على البطاقة *</label>
                  <input type="text" name="cardHolder" required minlength="3" placeholder="الاسم كما يظهر على البطاقة" value="${esc(defName)}">
                </div>
                <div class="field">
                  <label>رقم البطاقة (16 رقماً) *</label>
                  <input type="text" name="cardNumber" required dir="ltr" inputmode="numeric" maxlength="23" placeholder="4532 1488 0343 6467">
                </div>
                <div class="form-grid">
                  <div class="field">
                    <label>تاريخ الانتهاء (MM/YY) *</label>
                    <input type="text" name="cardExpiry" required dir="ltr" maxlength="7" placeholder="08/29">
                  </div>
                  <div class="field">
                    <label>رمز الأمان (CVV) *</label>
                    <input type="password" name="cardCvv" required dir="ltr" inputmode="numeric" minlength="3" maxlength="4" placeholder="123">
                  </div>
                </div>
                <div class="exp-meta">🛡️ يتم التحقق من البطاقة لحظياً ولا يتم حفظ رقم البطاقة أو CVV مطلقاً.</div>
              </div>
            ` : `
              <div class="detail-box">
                <div class="section-title">📲 التحويل الفوري الموثّق — ${prof.flag} ${esc(prof.name)}</div>
                <p class="muted-note">حوّل مبلغ <strong>${esc(Receipt.formatMoney(amount, cur))}</strong> لأحد الحسابات الرسمية التالية ثم أدخل مرجع العملية وأرفق صورة الإيصال للتفعيل التلقائي:</p>
                <div class="pay-accounts-list">
                  ${methods.map((m) => `
                    <div class="pay-acc-card">
                      <div class="pay-acc-info">
                        <div class="pay-acc-label">${esc(m.label)}</div>
                        <div class="pay-acc-val" dir="ltr">${esc(m.value)}</div>
                        <div class="exp-meta">${esc(m.note)}</div>
                      </div>
                      <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.copyPaymentValue('${esc(m.value)}')">📋 نسخ</button>
                    </div>
                  `).join('')}
                </div>
                <div class="form-grid mt-10">
                  <div class="field">
                    <label>وسيلة التحويل *</label>
                    <select name="paymentMethod" required>
                      ${methods.map((m) => `<option value="${esc(m.label)}">${esc(m.label)}</option>`).join('')}
                      <option value="تحويل بنكي / محفظة إلكترونية">تحويل بنكي / محفظة إلكترونية</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>رقم مرجع العملية (6 أحرف/أرقام فأكثر) *</label>
                    <input type="text" name="paymentRef" required minlength="6" dir="ltr" placeholder="مثال: IPN-8492014">
                  </div>
                </div>
                <div class="form-grid">
                  <div class="field">
                    <label>اسم المحوّل *</label>
                    <input type="text" name="payerName" required minlength="2" value="${esc(defName)}" placeholder="الاسم الكامل">
                  </div>
                  <div class="field">
                    <label>رقم الهاتف / واتساب *</label>
                    <input type="tel" name="payerPhone" required dir="ltr" value="${esc(defPhone)}" placeholder="010xxxxxxxx">
                  </div>
                </div>
                <div class="field" style="margin-bottom:0">
                  <label>صورة إيصال التحويل (مطلوبة للتحقق التلقائي) *</label>
                  <div class="logo-row">
                    <label class="btn btn-outline btn-sm">🧾 رفع صورة إيصال التحويل<input type="file" accept="image/*" hidden onchange="SiyanatiApp.onCheckoutReceiptUpload(this.files)"></label>
                    ${ck.receiptImage ? `<span class="mini-pill ok">✓ تم إرفاق الإيصال</span><button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.clearCheckoutReceipt()">حذف</button>` : '<span class="exp-meta" style="color:#E9C46A">مطلوب للتفعيل التلقائي</span>'}
                  </div>
                </div>
              </div>
            `}

            <button type="submit" class="btn btn-primary btn-lg btn-block mt-10">
              ✅ تأكيد السداد (${esc(Receipt.formatMoney(amount, cur))}) والتفعيل التلقائي فوراً
            </button>
            <button type="button" class="btn btn-ghost btn-block mt-10" onclick="SiyanatiApp.closeCheckout()">إلغاء والبقاء على الباقة المجانية</button>
          </form>
        </div>
      </div>
    `;
    modal.classList.add('open');
    if (I18n) I18n.applyToDom(modal);
  }

  function getActiveRoleForGemini() {
    if (state.admin.view !== 'closed') return 'owner';
    if (state.tab === 'ads') return 'advertiser';
    if (state.tab === 'portal') return 'customer';
    if (state.onboarding.active) return state.onboarding.authRole || 'customer';
    return state.role || 'customer';
  }

  function formatGeminiText(text) {
    return esc(String(text || ''))
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }

  function renderGeminiModal() {
    const modal = document.getElementById('gemini-modal');
    if (!modal) return;
    if (!state.gemini.open) {
      modal.classList.remove('open');
      modal.innerHTML = '';
      return;
    }
    const isEn = Boolean(I18n && I18n.isEn());
    const lang = isEn ? 'en' : 'ar';
    const role = getActiveRoleForGemini();
    const quickPrompts = Gemini ? Gemini.getQuickPrompts(role, lang) : [];
    const msgs = state.gemini.messages || [];

    modal.innerHTML = `
      <div class="modal-sheet gemini-modal-sheet">
        <div class="modal-header gemini-header">
          <div>
            <div class="gemini-title-row">
              <span class="gemini-spark">✨</span>
              <h3>${isEn ? 'Gemini Assistant (Free for Everyone)' : 'مساعد جيمناي (مجاني للجميع)'}</h3>
              <span class="mini-pill sale-pill">${isEn ? 'Free • Step-by-Step Guide' : 'مجاني • إرشاد بالخطوات'}</span>
            </div>
            <div class="exp-meta">${isEn ? 'Ask any question — Gemini gives you clear numbered steps so you can do it yourself!' : 'اسأل عن أي شيء وسيشرح لك جيمناي الخطوات المرقّمة لتنفذ طلبك بنفسك بسهولة'}</div>
          </div>
          <button type="button" class="modal-close" onclick="SiyanatiApp.closeGemini()">✕</button>
        </div>

        <div class="modal-body gemini-body">
          <div class="gemini-quick-chips">
            ${quickPrompts.map((qp) => `
              <button type="button" class="gemini-chip" onclick="SiyanatiApp.askGeminiQuick('${esc(qp.replace(/'/g, ''))}')">✨ ${esc(qp)}</button>
            `).join('')}
          </div>

          <div class="gemini-chat-log" id="gemini-chat-log">
            ${msgs.length === 0 ? `
              <div class="gemini-welcome-msg">
                <div style="font-size:28px;margin-bottom:4px">✨</div>
                <strong>${isEn ? 'Welcome to Free Gemini Guide!' : 'أهلاً بك في مساعد جيمناي المجاني!'}</strong>
                <p class="muted-note">${isEn ? 'Tap any question above or type what you want to do, and I will give you exact step-by-step instructions.' : 'اختر سؤالاً سريعاً بالأعلى أو اكتب ما تريد فعله، وسأعطيك خطوات التنفيذ الواضحة لتقوم بها بنفسك فوراً.'}</p>
              </div>
            ` : msgs.map((m) => `
              <div class="gemini-msg ${m.sender === 'user' ? 'msg-user' : 'msg-ai'}">
                <div class="gemini-msg-bubble">
                  ${m.sender === 'user' ? esc(m.text) : formatGeminiText(m.text)}
                </div>
              </div>
            `).join('')}
            ${state.gemini.loading ? `
              <div class="gemini-msg msg-ai">
                <div class="gemini-msg-bubble">✨ ${isEn ? 'Writing steps...' : 'جاري كتابة الخطوات...'}</div>
              </div>
            ` : ''}
          </div>

          <form class="gemini-input-bar" onsubmit="SiyanatiApp.sendGeminiMessage(event)">
            <input type="text" id="gemini-prompt-input" name="prompt" required placeholder="${isEn ? 'Ask how to do anything step-by-step...' : 'اكتب سؤالك وسأعطيك خطوات التنفيذ فوراً...'}" value="${esc(state.gemini.draftInput || '')}" autocomplete="off">
            <button type="submit" class="btn btn-primary btn-sm" ${state.gemini.loading ? 'disabled' : ''}>${isEn ? 'Send' : 'إرسال'}</button>
            ${msgs.length ? `<button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.clearGeminiChat()" title="${isEn ? 'Clear chat' : 'مسح المحادثة'}">🗑️</button>` : ''}
          </form>
        </div>
      </div>
    `;
    modal.classList.add('open');
    const log = document.getElementById('gemini-chat-log');
    if (log) log.scrollTop = log.scrollHeight;
  }

  // ==================== GLOBAL REQUESTS & COMPLAINTS MODAL (الطلبات والشكاوي للجميع) ====================
  function renderSupportModal() {
    const modal = document.getElementById('support-modal');
    if (!modal) return;
    if (!state.support.open) {
      modal.classList.remove('open');
      modal.innerHTML = '';
      return;
    }
    const isEn = Boolean(I18n && I18n.isEn());
    const sp = state.support;
    const allReqs = DB.getSupportRequests();
    const myPhone = (state.authUser && state.authUser.phone) || (state.settings && state.settings.phone) || '';
    const myEmail = (state.authUser && state.authUser.email) || '';
    const myName = (state.authUser && state.authUser.name) || (state.settings && state.settings.ownerFullName) || '';
    const q = String(sp.trackQuery || '').trim().toLowerCase();

    const visibleReqs = q
      ? allReqs.filter((r) =>
          String(r.reqCode || '').toLowerCase().includes(q) ||
          String(r.senderPhone || '').toLowerCase().includes(q) ||
          String(r.subject || '').toLowerCase().includes(q)
        )
      : allReqs.filter((r) => {
          if (myEmail && r.senderEmail && r.senderEmail.toLowerCase() === myEmail.toLowerCase()) return true;
          if (myPhone && r.senderPhone && r.senderPhone.replace(/[^\d]/g, '').slice(-8) === myPhone.replace(/[^\d]/g, '').slice(-8)) return true;
          return !myPhone && !myEmail ? true : allReqs.length <= 15;
        });

    modal.innerHTML = `
      <div class="modal-sheet gemini-modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-ticket-no">📩 ${isEn ? 'Open to All Users • Live Cloud Sync' : 'متاح لجميع المستخدمين • مزامنة سحابية فورية'}</div>
            <h3>${isEn ? 'Requests & Complaints Center' : 'مركز الطلبات والشكاوي — صيانتي'}</h3>
          </div>
          <button type="button" class="modal-close" onclick="SiyanatiApp.closeSupportModal()">✕</button>
        </div>

        <div class="modal-body">
          <div class="auth-mode-tabs" style="margin-bottom:12px">
            <button type="button" class="auth-mode-tab ${sp.tab === 'new' ? 'active' : ''}" onclick="SiyanatiApp.setSupportTab('new')">📝 ${isEn ? 'New Request / Complaint' : 'تقديم طلب أو شكوى'}</button>
            <button type="button" class="auth-mode-tab ${sp.tab === 'track' ? 'active' : ''}" onclick="SiyanatiApp.setSupportTab('track')">🔍 ${isEn ? 'Track Replies' : 'متابعة طلباتي والردود'} (${allReqs.length})</button>
          </div>

          ${sp.tab === 'new' ? (sp.lastCreated ? `
            <div class="approval-proof approved" style="margin-bottom:12px">
              <strong>✅ ${isEn ? 'Your submission has been received!' : 'تم تسجيل طلبك / شكواك بنجاح ورفعه سحابياً للإدارة!'}</strong>
              <div class="exp-meta">${isEn ? 'Tracking Code:' : 'كود المتابعة المرجعي:'} <strong dir="ltr">${esc(sp.lastCreated.reqCode)}</strong> — ${esc(sp.lastCreated.subject)}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" onclick="SiyanatiApp.setSupportTab('track')">🔍 متابعة الرد</button>
              <button type="button" class="btn btn-outline" onclick="SiyanatiApp.openSupportModal('new')">+ إرسال طلب آخر</button>
            </div>
          ` : `
            <form onsubmit="SiyanatiApp.submitSupportRequest(event)">
              <div class="field">
                <label>${isEn ? 'Type *' : 'نوع الرسالة *'}</label>
                <div class="support-type-row">
                  ${DB.SUPPORT_TYPES.map((tp) => `
                    <button type="button" class="filter-pill ${sp.type === tp.id ? 'active' : ''}" onclick="SiyanatiApp.setSupportType('${tp.id}')">${esc(isEn ? tp.labelEn : tp.label)}</button>
                  `).join('')}
                </div>
              </div>
              <div class="form-grid">
                <div class="field">
                  <label>${isEn ? 'Your Name *' : 'الاسم الكامل *'}</label>
                  <input type="text" name="senderName" required minlength="2" value="${esc(myName)}" placeholder="${isEn ? 'Full name' : 'اكتب اسمك الكامل'}">
                </div>
                <div class="field">
                  <label>${isEn ? 'Phone / WhatsApp *' : 'رقم الموبايل / واتساب *'}</label>
                  <input type="tel" name="senderPhone" required dir="ltr" value="${esc(myPhone)}" placeholder="010xxxxxxxx">
                </div>
              </div>
              <div class="form-grid">
                <div class="field">
                  <label>${isEn ? 'Email (Optional)' : 'البريد الإلكتروني (اختياري)'}</label>
                  <input type="email" name="senderEmail" dir="ltr" value="${esc(myEmail)}" placeholder="name@example.com">
                </div>
                <div class="field">
                  <label>${isEn ? 'Shop Code or Receipt # (Optional)' : 'كود المحل أو رقم الإيصال (اختياري)'}</label>
                  <input type="text" name="shopOrTicketRef" dir="ltr" placeholder="SH-1001 / SR-1001">
                </div>
              </div>
              <div class="field">
                <label>${isEn ? 'Subject *' : 'عنوان الطلب أو الشكوى *'}</label>
                <input type="text" name="subject" required minlength="2" maxlength="140" placeholder="${isEn ? 'Short clear summary' : 'مثال: استفسار عن باقة / شكوى بخصوص تسليم جهاز'}">
              </div>
              <div class="field">
                <label>${isEn ? 'Details *' : 'التفاصيل الكاملة *'}</label>
                <textarea name="message" required minlength="4" rows="3" maxlength="2000" placeholder="${isEn ? 'Describe your request or complaint clearly...' : 'اشرح طلبك أو شكواك بالتفصيل ليتم حلها في أسرع وقت...'}"></textarea>
              </div>
              <button type="submit" class="btn btn-primary btn-lg btn-block">📩 ${isEn ? 'Submit Request / Complaint' : 'إرسال الطلب / الشكوى لإدارة صيانتي'}</button>
            </form>
          `) : `
            <div class="search-bar-wrap" style="margin-bottom:10px">
              <input type="search" id="support-track-inp" class="search-input" placeholder="${isEn ? 'Search by REQ-1001, phone, or subject...' : 'ابحث بكود المتابعة REQ-1001 أو الموبايل أو العنوان...'}" value="${esc(sp.trackQuery)}" oninput="SiyanatiApp.setSupportTrackQuery(this.value)">
            </div>
            ${visibleReqs.length === 0 ? `
              <div class="empty-state">
                <div class="empty-icon">📩</div>
                <h3>${isEn ? 'No requests or complaints yet' : 'لا توجد طلبات أو شكاوى مسجلة حتى الآن'}</h3>
                <p>${isEn ? 'Submit a new request or complaint anytime and track official replies here.' : 'يمكنك تقديم أي طلب أو شكوى في أي وقت ومتابعة الرد الرسمي من الإدارة هنا.'}</p>
              </div>
            ` : visibleReqs.map((r) => {
              const st = DB.SUPPORT_STATUSES[r.status] || DB.SUPPORT_STATUSES.open;
              const tp = DB.SUPPORT_TYPES.find((x) => x.id === r.type) || DB.SUPPORT_TYPES[0];
              return `
                <div class="card-block" style="margin-bottom:10px">
                  <div class="ticket-card-head">
                    <div>
                      <div class="ticket-model">${esc(r.subject)} <span class="brand-pro" dir="ltr">${esc(r.reqCode)}</span></div>
                      <div class="ticket-sub">${esc(isEn ? tp.labelEn : tp.label)} • ${esc(r.senderName)} • ${esc(Receipt.formatDateTimeAr(r.createdAt))}</div>
                    </div>
                    <span class="status-badge" style="color:${st.color};background:${st.bg}">${esc(isEn ? st.labelEn : st.label)}</span>
                  </div>
                  <p class="muted-note" style="margin:8px 0 0">${esc(r.message)}</p>
                  ${r.adminReply ? `
                    <div class="approval-proof approved mt-10">
                      <strong>🛡️ رد إدارة صيانتي ${r.repliedBy ? '(' + esc(r.repliedBy) + ')' : ''}:</strong>
                      <div class="exp-meta">${esc(r.adminReply)}</div>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          `}
        </div>
      </div>
    `;
    modal.classList.add('open');
    if (I18n) I18n.applyToDom(modal);
  }

  // ==================== PERMANENT SPONSORED ADS DISPLAY (BOTTOM-LEFT) ====================
  function getCurrentAudienceForAds() {
    if (state.onboarding.active) return 'all';
    if (state.tab === 'portal') return 'customers';
    return 'shops';
  }

  function formatSlaElapsedAr(createdAtIso) {
    const mins = Math.max(0, Math.floor((Date.now() - new Date(createdAtIso).getTime()) / 60000));
    const rem = Math.max(0, 60 - mins);
    if (rem === 0) return { overdue: true, text: `تجاوز مهلة الساعة (${mins} د منذ التقديم)` };
    return { overdue: false, text: `مضى ${mins} د — متبقي ${rem} د من مهلة الساعة` };
  }

  function formatSecTimer(sec) {
    const s = Math.max(0, Math.ceil(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function hydrateAdVideos(root) {
    const container = root || document;
    container.querySelectorAll('video[data-ad-media-id]').forEach((vid) => {
      if (vid.getAttribute('data-loaded') === '1') return;
      const mediaId = vid.getAttribute('data-ad-media-id');
      if (!mediaId) return;
      vid.setAttribute('data-loaded', '1');
      DB.getAdMedia(mediaId).then((dataUrl) => {
        if (dataUrl && vid.isConnected) {
          vid.src = dataUrl;
          vid.play().catch(() => {});
        }
      }).catch(() => {});
    });
  }

  function pickNextDueAd() {
    const countryIso = (state.settings && state.settings.countryIso) || DB.detectCountryOffline();
    const audience = getCurrentAudienceForAds();
    const dueAds = DB.getDueAdsForDisplay(countryIso, audience);
    if (!dueAds.length) {
      state.adWidget.currentAdId = '';
      state.adWidget.remainingSec = 0;
      state.adWidget.totalSec = 0;
      return null;
    }
    const nextAd = dueAds[0];
    const pkg = DB.getAdPackage(nextAd.packageId);
    const slotSec = Number(nextAd.maxDurationSec) || pkg.maxDurationSec || 15;
    state.adWidget.currentAdId = nextAd.id;
    state.adWidget.totalSec = slotSec;
    state.adWidget.remainingSec = slotSec;
    DB.recordAdMetric(nextAd.id, 'impressions');
    return nextAd;
  }

  function tickSponsoredAdPlayback() {
    if (!state.settings || state.admin.view !== 'closed' || state.tab === 'ads') return;
    const aw = state.adWidget;
    if (aw.currentAdId && aw.remainingSec > 0) {
      aw.remainingSec = Math.max(0, aw.remainingSec - 1);
      const tEl = document.getElementById('ad-slot-timer');
      const bEl = document.getElementById('ad-slot-progress');
      if (tEl) tEl.textContent = formatSecTimer(aw.remainingSec);
      if (bEl && aw.totalSec > 0) {
        bEl.style.width = Math.max(0, Math.min(100, (aw.remainingSec / aw.totalSec) * 100)) + '%';
      }
      if (aw.remainingSec <= 0) {
        // Finished this ad's exact duration (15s / 30s / 60s) -> start its repeat cooldown (2h / 1.5h / 1h)
        DB.markAdDisplayed(aw.currentAdId);
        aw.currentAdId = '';
        aw.totalSec = 0;
        renderSponsoredAdWidget();
      }
    } else {
      // Check if an approved ad has just become due
      const countryIso = (state.settings && state.settings.countryIso) || DB.detectCountryOffline();
      const due = DB.getDueAdsForDisplay(countryIso, getCurrentAudienceForAds());
      if (due.length) {
        renderSponsoredAdWidget();
      }
    }
  }

  const LS_AD_POS_KEY = 'siyanati_ad_pos_v1';

  function getSavedAdWidgetPosition() {
    try {
      const raw = localStorage.getItem(LS_AD_POS_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw);
      if (p && Number.isFinite(p.left) && Number.isFinite(p.top)) return p;
    } catch (e) {}
    return null;
  }

  function saveAdWidgetPosition(left, top) {
    try {
      localStorage.setItem(LS_AD_POS_KEY, JSON.stringify({ left: Math.round(left), top: Math.round(top) }));
    } catch (e) {}
  }

  function clampAdWidgetPosition(slot, left, top) {
    const w = slot.offsetWidth || 225;
    const h = slot.offsetHeight || 110;
    const maxL = Math.max(8, window.innerWidth - w - 8);
    const maxT = Math.max(8, window.innerHeight - h - 8);
    return {
      left: Math.max(8, Math.min(maxL, left)),
      top: Math.max(8, Math.min(maxT, top))
    };
  }

  function applySavedAdWidgetPosition(slot) {
    if (!slot || slot.classList.contains('hidden')) return;
    const saved = getSavedAdWidgetPosition();
    if (!saved) {
      slot.style.left = '';
      slot.style.top = '';
      slot.style.right = '';
      slot.style.bottom = '';
      slot.classList.remove('has-custom-pos');
      return;
    }
    const clamped = clampAdWidgetPosition(slot, saved.left, saved.top);
    slot.style.left = clamped.left + 'px';
    slot.style.top = clamped.top + 'px';
    slot.style.right = 'auto';
    slot.style.bottom = 'auto';
    slot.classList.add('has-custom-pos');
  }

  function initAdWidgetDragging(slot) {
    if (!slot || slot._dragBound) return;
    slot._dragBound = true;
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;
    let pointerId = null;

    slot.addEventListener('pointerdown', (ev) => {
      const handle = ev.target && ev.target.closest ? ev.target.closest('.ad-drag-handle') : null;
      if (!handle) return;
      if (ev.target.closest && ev.target.closest('.ad-pos-reset')) return;
      ev.preventDefault();
      const rect = slot.getBoundingClientRect();
      dragging = true;
      pointerId = ev.pointerId;
      offsetX = ev.clientX - rect.left;
      offsetY = ev.clientY - rect.top;
      slot.classList.add('is-dragging');
      slot.style.left = rect.left + 'px';
      slot.style.top = rect.top + 'px';
      slot.style.right = 'auto';
      slot.style.bottom = 'auto';
      try { slot.setPointerCapture(pointerId); } catch (e) {}
    });

    slot.addEventListener('pointermove', (ev) => {
      if (!dragging || (pointerId !== null && ev.pointerId !== pointerId)) return;
      ev.preventDefault();
      const clamped = clampAdWidgetPosition(slot, ev.clientX - offsetX, ev.clientY - offsetY);
      slot.style.left = clamped.left + 'px';
      slot.style.top = clamped.top + 'px';
      slot.classList.add('has-custom-pos');
    });

    const endDrag = (ev) => {
      if (!dragging) return;
      dragging = false;
      slot.classList.remove('is-dragging');
      const rect = slot.getBoundingClientRect();
      const clamped = clampAdWidgetPosition(slot, rect.left, rect.top);
      slot.style.left = clamped.left + 'px';
      slot.style.top = clamped.top + 'px';
      saveAdWidgetPosition(clamped.left, clamped.top);
      if (pointerId !== null) {
        try { slot.releasePointerCapture(pointerId); } catch (e) {}
        pointerId = null;
      }
    };

    slot.addEventListener('pointerup', endDrag);
    slot.addEventListener('pointercancel', endDrag);
  }

  function renderSponsoredAdWidget() {
    const slot = document.getElementById('sponsored-ad-slot');
    if (!slot) return;
    initAdWidgetDragging(slot);

    // Hide ONLY inside Developer Console or Ad Creation Portal (always visible on all other screens!)
    if (!state.settings || state.admin.view !== 'closed' || state.tab === 'ads') {
      slot.innerHTML = '';
      slot.className = 'sponsored-ad-slot hidden';
      return;
    }

    const isEn = Boolean(I18n && I18n.isEn());
    const navHidden = state.onboarding.active || state.tab === 'portal';
    slot.className = 'sponsored-ad-slot' + (navHidden ? ' no-bottom-nav' : '');

    const dragHandleHtml = `
      <div class="ad-drag-handle" title="${isEn ? 'Drag to move anywhere on screen' : 'اسحب لتحريك شاشة الإعلانات في أي مكان بالشاشة'}">
        <span class="ad-drag-grip">⠿</span>
        <span class="ad-drag-hint">${isEn ? 'Drag to move' : 'اسحب للتحريك'}</span>
        <button type="button" class="ad-pos-reset" onclick="event.stopPropagation(); SiyanatiApp.resetAdWidgetPosition()" title="${isEn ? 'Reset to default position' : 'إرجاع للمكان الافتراضي'}">↺</button>
      </div>
    `;

    const countryIso = (state.settings && state.settings.countryIso) || DB.detectCountryOffline();
    const audience = getCurrentAudienceForAds();
    const activeAds = DB.getActiveAdsForDisplay(countryIso, audience);

    let ad = null;
    if (state.adWidget.currentAdId && state.adWidget.remainingSec > 0) {
      ad = activeAds.find((a) => a.id === state.adWidget.currentAdId) || null;
      if (!ad) {
        state.adWidget.currentAdId = '';
        state.adWidget.remainingSec = 0;
      }
    }
    if (!ad) {
      ad = pickNextDueAd();
    }

    // ALWAYS VISIBLE: When no approved ad is currently playing/due -> clearly display "No Ads" in English!
    if (!ad) {
      slot.setAttribute('data-rendered-ad', 'none');
      slot.innerHTML = `
        <div class="sponsored-ad-card ad-no-ads-card">
          ${dragHandleHtml}
          <div class="ad-no-ads-badge">AD SPACE</div>
          <div class="ad-no-ads-text" dir="ltr">No Ads</div>
          <button type="button" class="ad-advertise-link" onclick="SiyanatiApp.openAdPortal(${state.onboarding.active ? 'true' : 'false'})">${isEn ? '📢 Advertise Here' : '📢 أعلن معنا هنا'}</button>
        </div>
      `;
      applySavedAdWidgetPosition(slot);
      return;
    }

    // Avoid recreating video DOM if the same ad is already rendered
    if (slot.getAttribute('data-rendered-ad') === ad.id && slot.querySelector('.sponsored-ad-card')) {
      applySavedAdWidgetPosition(slot);
      return;
    }
    slot.setAttribute('data-rendered-ad', ad.id);

    const pkg = DB.getAdPackage(ad.packageId);
    const ctaDef = DB.AD_CTA_TYPES.find((c) => c.id === ad.ctaType) || DB.AD_CTA_TYPES[0];
    const btnText = ad.ctaLabel || (isEn ? ctaDef.btnTextEn : ctaDef.btnText);
    const badgeText = isEn ? (pkg.badgeEn || 'Sponsored') : (pkg.badge || 'إعلان ممول');
    const tierClass = ad.packageId === 'vip_30d' ? 'tier-vip' : (ad.packageId === 'featured_7d' ? 'tier-featured' : 'tier-starter');
    const pct = state.adWidget.totalSec > 0 ? Math.round((state.adWidget.remainingSec / state.adWidget.totalSec) * 100) : 100;
    const isVideo = ad.mediaType === 'video' && (ad.videoMediaId || ad.videoUrl);

    let mediaHtml = '';
    if (isVideo) {
      mediaHtml = `
        <div class="ad-thumb-wrap ad-video-wrap">
          <video class="ad-video-el" ${ad.videoUrl ? `src="${esc(ad.videoUrl)}"` : ''} ${ad.videoMediaId ? `data-ad-media-id="${esc(ad.videoMediaId)}"` : ''} autoplay loop playsinline ${state.adWidget.muted ? 'muted' : ''}></video>
          <button type="button" class="ad-mute-btn" onclick="SiyanatiApp.toggleAdMute()" title="Sound">${state.adWidget.muted ? '🔇' : '🔊'}</button>
        </div>
      `;
    } else if (ad.image) {
      mediaHtml = `<div class="ad-thumb-wrap"><img src="${ad.image}" alt="${esc(ad.title)}"></div>`;
    }

    slot.innerHTML = `
      <div class="sponsored-ad-card ${tierClass}">
        ${dragHandleHtml}
        <div class="ad-card-top">
          <span class="ad-badge-pill">${esc(badgeText)}</span>
          <span class="ad-timer-pill" id="ad-slot-timer" dir="ltr">${formatSecTimer(state.adWidget.remainingSec)}</span>
        </div>
        <div class="ad-slot-bar"><div class="ad-slot-bar-fill" id="ad-slot-progress" style="width:${pct}%"></div></div>
        ${mediaHtml}
        <div class="ad-card-title">${esc(ad.title)}</div>
        <div class="ad-card-desc">${esc(ad.description)}</div>
        ${ad.packageId === 'vip_30d' && ad.promoCode ? `
          <button type="button" class="ad-vip-promo-pill" onclick="SiyanatiApp.copyText('${esc(ad.promoCode)}')" title="نسخ كود الخصم">
            🎟️ ${isEn ? 'Code:' : 'كود الخصم:'} <strong dir="ltr">${esc(ad.promoCode)}</strong> 📋
          </button>
        ` : ''}
        <div class="ad-card-sponsor">${isEn ? 'By:' : 'بواسطة:'} ${esc(ad.advertiserName)}</div>
        <button type="button" class="ad-cta-btn" onclick="SiyanatiApp.onSponsoredAdClick('${esc(ad.id)}')">${esc(btnText)}</button>
        <button type="button" class="ad-advertise-link" onclick="SiyanatiApp.openAdPortal(${state.onboarding.active ? 'true' : 'false'})">${isEn ? '📢 Advertise Here' : '📢 أعلن معنا هنا'}</button>
      </div>
    `;
    hydrateAdVideos(slot);
    applySavedAdWidgetPosition(slot);
  }

  // ==================== SELF-SERVICE ADVERTISING PORTAL (IMAGE + VIDEO + INTERVALS) ====================
  function renderAdPortal() {
    const ap = state.adPortal;
    const isEn = Boolean(I18n && I18n.isEn());
    const countryIso = ap.countryIso || (state.settings && state.settings.countryIso) || DB.detectCountryOffline();
    const prof = DB.getCountryProfile(countryIso);
    const adCycle = ap.billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const selectedPricing = DB.getAdPackagePrice(ap.selectedPkg, countryIso, adCycle);
    const selPkg = selectedPricing.pkg;
    const ctaDef = DB.AD_CTA_TYPES.find((c) => c.id === ap.ctaType) || DB.AD_CTA_TYPES[0];
    const payMethods = prof.paymentDetails || [];

    const previewTitle = ap.draftTitle.trim() || (isEn ? 'Your Catchy Ad Headline Here' : 'عنوان إعلانك الجذاب يظهر هنا');
    const previewDesc = ap.draftText.trim() || (isEn ? 'Write a short offer description to appear in the permanent bottom-left ad box.' : 'اكتب وصفاً مختصراً لعرضك أو خدمتك ليظهر بوضوح في شاشة الإعلانات الدائمة أسفل يسار الشاشة.');
    const previewSponsor = ap.draftAdvertiser.trim() || (isEn ? 'Your Shop or Company' : 'اسم محلك أو شركتك');
    const previewBtn = ap.draftCtaLabel.trim() || (isEn ? ctaDef.btnTextEn : ctaDef.btnText);
    const previewTier = ap.selectedPkg === 'vip_30d' ? 'tier-vip' : (ap.selectedPkg === 'featured_7d' ? 'tier-featured' : 'tier-starter');
    const isVip = ap.selectedPkg === 'vip_30d';
    const isVideoMode = ap.mediaType === 'video';
    const previewVideoSrc = ap.draftVideoData || ap.draftVideoUrl || '';

    const tq = String(ap.trackQuery || '').trim().toLowerCase();
    const allAds = DB.getAds();
    const trackedAds = tq
      ? allAds.filter((a) =>
          String(a.adCode || '').toLowerCase() === tq ||
          (String(a.advertiserPhone || '').replace(/[^\d]/g, '').endsWith(tq.replace(/[^\d]/g, '')) && tq.replace(/[^\d]/g, '').length >= 6)
        )
      : [];

    const adStatusBadge = {
      pending: { label: '⏳ قيد المراجعة الرسمية', color: '#E9C46A', bg: 'rgba(233,196,106,0.16)' },
      approved: { label: '✅ مقبول ومنشور الآن', color: '#4ADE9B', bg: 'rgba(74,222,155,0.16)' },
      rejected: { label: '❌ مرفوض', color: '#F07B7B', bg: 'rgba(240,123,123,0.16)' },
      paused: { label: '⏸️ متوقف مؤقتاً', color: '#94A3B8', bg: 'rgba(148,163,184,0.16)' },
      expired: { label: '⌛ منتهي الصلاحية', color: '#94A3B8', bg: 'rgba(148,163,184,0.14)' }
    };

    return `
      <div class="ad-portal-wrap">
        <div class="ad-portal-hero">
          <div class="ad-hero-badge">📢 منصة صيانتي للإعلانات الممولة</div>
          <h2>أطلق إعلانك الممول داخل تطبيق صيانتي في دقائق</h2>
          <p>اعرض متجرك، منتجاتك، قطع الغيار، أو خدماتك (بصورة أو فيديو) أمام آلاف العملاء وأصحاب مراكز الصيانة في نافذة الإعلانات الدائمة أسفل يسار الشاشة.</p>
          <div class="ad-sla-formal-banner">
            <div class="ad-sla-icon">⚖️</div>
            <div>
              <strong>تنويه رسمي بشأن سياسة المراجعة والاعتماد:</strong>
              <span>تخضع كافة طلبات الإعلانات الممولة لمراجعة دقيقة من قِبل إدارة منصة <strong>صيانتي</strong> للتحقق من جودة المحتوى وتوافقه مع المعايير المهنية، على أن يتم إشعاركم بـ <strong>الموافقة ونشر الإعلان أو الرفض مع بيان السبب خلال مدة أقصاها ساعة واحدة (60 دقيقة)</strong> من وقت تقديم الطلب.</span>
            </div>
          </div>
        </div>

        <div class="portal-dual-tabs">
          <button type="button" class="portal-dual-tab ${ap.subTab === 'create' ? 'active' : ''}" onclick="SiyanatiApp.adSetSubTab('create')">
            ✨ إنشاء إعلان ممول جديد
          </button>
          <button type="button" class="portal-dual-tab ${ap.subTab === 'track' ? 'active' : ''}" onclick="SiyanatiApp.adSetSubTab('track')">
            🔍 تتبع حالة إعلاني
          </button>
        </div>

        ${ap.subTab === 'track' ? `
          <div class="card-block">
            <div class="section-title">متابعة حالة طلب الإعلان والإحصائيات</div>
            <p class="muted-note">أدخل الكود المرجعي للإعلان (مثل <strong dir="ltr">AD-1001</strong>) أو رقم الموبايل المسجل في الطلب.</p>
            <div class="comm-pct-row">
              <input type="text" id="ad-track-input" class="search-input" dir="ltr" placeholder="AD-1001" value="${esc(ap.trackQuery)}" oninput="SiyanatiApp.adSetTrackQuery(this.value)">
              <button type="button" class="btn btn-primary" onclick="SiyanatiApp.adRefreshTrack()">بحث</button>
            </div>
          </div>
          ${!tq ? `
            <div class="empty-state">
              <div class="empty-icon">📊</div>
              <h3>أدخل كود الإعلان لمتابعة حالته فوراً</h3>
              <p>يمكنك معرفة حالة المراجعة (خلال ساعة واحدة بحد أقصى)، عدد المشاهدات والنقرات، وتاريخ انتهاء الحملة.</p>
            </div>
          ` : (trackedAds.length === 0 ? `
            <div class="empty-state">
              <div class="empty-icon">🔎</div>
              <h3>لم يتم العثور على طلب إعلان بهذا الرقم</h3>
              <p>تأكد من كتابة الكود المرجعي (مثل AD-1001) أو رقم الهاتف بشكل صحيح.</p>
            </div>
          ` : trackedAds.map((ad) => {
            const st = adStatusBadge[ad.status] || adStatusBadge.pending;
            const pkg = DB.getAdPackage(ad.packageId);
            const sla = ad.status === 'pending' ? formatSlaElapsedAr(ad.createdAt) : null;
            const imps = Number(ad.impressions) || 0;
            const clicks = Number(ad.clicks) || 0;
            const ctr = imps > 0 ? ((clicks / imps) * 100).toFixed(1) : '0.0';
            return `
              <div class="card-block ad-track-card">
                <div class="ticket-card-head">
                  <div>
                    <div class="ticket-model">${esc(ad.title)} <span class="brand-pro" dir="ltr">${esc(ad.adCode)}</span></div>
                    <div class="ticket-sub">${esc(ad.advertiserName)} • ${esc(isEn ? pkg.nameEn : pkg.name)} (${pkg.maxDurationSec}s • ${esc(isEn ? pkg.intervalLabelEn : pkg.intervalLabel)})</div>
                  </div>
                  <span class="status-badge" style="color:${st.color};background:${st.bg}">${st.label}</span>
                </div>
                ${sla ? `<div class="ad-sla-chip ${sla.overdue ? 'warn' : ''}">⏱️ ${esc(sla.text)}</div>` : ''}
                ${ad.status === 'approved' ? `
                  <div class="ticket-meta-pills mt-10">
                    <span class="mini-pill ok">👁️ ${imps}</span>
                    <span class="mini-pill ok">👆 ${clicks}</span>
                    ${ad.packageId === 'vip_30d' ? `<span class="mini-pill warn">📈 CTR: ${ctr}%</span>` : ''}
                    ${ad.expiresAt ? `<span class="mini-pill">📅 ${esc(Receipt.formatDateAr(ad.expiresAt))}</span>` : ''}
                  </div>
                ` : ''}
                ${ad.status === 'rejected' ? `
                  <div class="approval-proof rejected mt-10">
                    <strong>قرار الإدارة (سبب الرفض):</strong>
                    <div class="exp-meta">${esc(ad.reviewNote || 'لم يتوافق الإعلان مع سياسة النشر الخاصة بالمنصة.')}</div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join(''))}
        ` : (ap.lastSubmittedAd ? `
          <div class="card-block ad-success-card">
            <div class="ad-success-icon">✅</div>
            <h3>تم استلام طلب إعلانكم الممول بنجاح</h3>
            <div class="ad-code-badge" dir="ltr">${esc(ap.lastSubmittedAd.adCode)}</div>
            <p class="ad-formal-confirm-text">
              شكراً لاختياركم منصة <strong>صيانتي</strong>. تم تسجيل طلبكم وإحالته مباشرة إلى فريق المراجعة والاعتماد.
              <br><strong>يُرجى العلم بأنه يتم مراجعة الطلب وإصدار قرار الموافقة والنشر أو الاعتذار (الرفض) خلال ساعة واحدة بحد أقصى</strong> من لحظة التقديم.
            </p>
            <div class="detail-box">
              <div class="detail-row"><span>الباقة المختارة:</span><strong>${esc(DB.getAdPackage(ap.lastSubmittedAd.packageId).name)} (${ap.lastSubmittedAd.durationDays} أيام)</strong></div>
              <div class="detail-row"><span>مدة الإعلان وتكراره:</span><strong>${ap.lastSubmittedAd.maxDurationSec} ثانية • ${esc(DB.getAdPackage(ap.lastSubmittedAd.packageId).intervalLabel)}</strong></div>
              <div class="detail-row"><span>نوع الوسائط:</span><strong>${ap.lastSubmittedAd.mediaType === 'video' ? '🎬 فيديو إعلاني' : '🖼️ صورة إعلانية'}</strong></div>
              <div class="detail-row"><span>قيمة الباقة:</span><strong>${esc(Receipt.formatMoney(ap.lastSubmittedAd.price, ap.lastSubmittedAd.currency))}</strong></div>
              <div class="detail-row"><span>حالة الطلب الحالية:</span><strong style="color:#E9C46A">⏳ قيد المراجعة الإدارية (مهلة ساعة واحدة)</strong></div>
              <div class="detail-row"><span>مرجع التحويل:</span><strong dir="ltr">${esc(ap.lastSubmittedAd.paymentRef || '—')}</strong></div>
            </div>
            <div class="btn-grid-2 mt-10">
              <a class="btn btn-wa" href="https://wa.me/${DB.PAYMENT_WHATSAPP}?text=${encodeURIComponent(`مرحباً إدارة صيانتي، قمت بتقديم طلب إعلان ممول برقم مرجعي ${ap.lastSubmittedAd.adCode} (${ap.lastSubmittedAd.title}) — الباقة: ${DB.getAdPackage(ap.lastSubmittedAd.packageId).name} — مرجع التحويل: ${ap.lastSubmittedAd.paymentRef || 'مرفق'}`)}" target="_blank" rel="noopener">💬 إرسال إشعار للإدارة (واتساب)</a>
              <button type="button" class="btn btn-outline" onclick="SiyanatiApp.adTrackCode('${esc(ap.lastSubmittedAd.adCode)}')">🔍 متابعة حالة الطلب</button>
            </div>
            <button type="button" class="btn btn-ghost btn-block mt-10" onclick="SiyanatiApp.adStartAnother()">+ تقديم إعلان ممول آخر</button>
          </div>
        ` : `
          <form onsubmit="SiyanatiApp.submitAdRequest(event)">
            <!-- STEP 1: AUTOMATIC PACKAGES WITH DURATION & INTERVAL -->
            <div class="card-block">
              <div class="section-head-row">
                <div class="section-title">1. اختر باقة الإعلان المناسبة (تسعير تلقائي بعملة بلدك)</div>
                <select class="ad-country-mini" onchange="SiyanatiApp.adSetCountry(this.value)">
                  ${Object.values(DB.COUNTRY_PROFILES).map((cp) => `<option value="${cp.code}" ${countryIso === cp.code ? 'selected' : ''}>${cp.flag} ${cp.name} (${cp.currency})</option>`).join('')}
                </select>
              </div>
              <div class="billing-toggle-wrap" style="margin:10px 0 12px">
                <button type="button" class="billing-opt ${adCycle !== 'yearly' ? 'active' : ''}" onclick="SiyanatiApp.adSetBillingCycle('monthly')">${isEn ? 'Monthly (30 days)' : 'باقة شهرية (30 يوماً)'}</button>
                <button type="button" class="billing-opt ${adCycle === 'yearly' ? 'active' : ''}" onclick="SiyanatiApp.adSetBillingCycle('yearly')">${isEn ? 'Yearly (365 days)' : 'باقة سنوية (365 يوماً)'} <span class="billing-badge">${isEn ? 'Save 20%' : 'وفر 20% 🎁'}</span></button>
              </div>
              <div class="ad-packages-grid">
                ${DB.AD_PACKAGES.map((pkg) => {
                  const pr = DB.getAdPackagePrice(pkg.id, countryIso, adCycle);
                  const isSel = ap.selectedPkg === pkg.id;
                  const feats = isEn ? pkg.featuresEn : pkg.features;
                  const periodSuffix = adCycle === 'yearly' ? (isEn ? 'year (365 days)' : 'سنوياً (365 يوماً)') : (isEn ? 'month (30 days)' : 'شهرياً (30 يوماً)');
                  return `
                    <button type="button" class="ad-pkg-card ${isSel ? 'selected' : ''} ${pkg.popular ? 'popular' : ''} ${pkg.vip ? 'vip-pkg' : ''}" onclick="SiyanatiApp.adSelectPackage('${pkg.id}')">
                      <div class="ad-pkg-head">
                        <strong>${esc(isEn ? pkg.nameEn : pkg.name)}</strong>
                        ${pkg.vip ? '<span class="brand-ultra">VIP 👑</span>' : (pkg.popular ? '<span class="brand-pro">الأكثر اختياراً</span>' : `<span class="mini-pill">${adCycle === 'yearly' ? (isEn ? 'Yearly' : 'سنوي') : (isEn ? 'Monthly' : 'شهري')}</span>`)}
                      </div>
                      <div class="ad-pkg-price">${pr.price.toLocaleString('ar-EG')} <span>${esc(pr.currency)} / ${periodSuffix}</span></div>
                      <div class="ad-pkg-specs-row">
                        <span class="ad-spec-chip">🎬 ${pkg.maxDurationSec === 60 ? (isEn ? 'Max 1 min (60s)' : 'حتى دقيقة (60 ث)') : (isEn ? 'Max ' + pkg.maxDurationSec + 's' : 'حتى ' + pkg.maxDurationSec + ' ثانية')}</span>
                        <span class="ad-spec-chip">⏱️ ${esc(isEn ? pkg.intervalLabelEn : pkg.intervalLabel)}</span>
                      </div>
                      <ul class="ad-pkg-feats">
                        ${feats.map((f) => `<li>${esc(f)}</li>`).join('')}
                      </ul>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- STEP 2: AD CONTENT (IMAGE OR VIDEO) & TARGETING + LIVE PREVIEW -->
            <div class="card-block">
              <div class="section-title">2. تصميم ومحتوى الإعلان (صورة أو فيديو) والاستهداف الذكي</div>
              <div class="ad-builder-layout">
                <div class="ad-builder-fields">
                  <div class="form-grid">
                    <div class="field">
                      <label>اسم المعلن / المحل / الشركة *</label>
                      <input type="text" name="advertiserName" required maxlength="60" placeholder="مثال: شركة التوحيد لقطع الغيار" value="${esc(ap.draftAdvertiser)}" oninput="SiyanatiApp.adUpdateDraft('draftAdvertiser', this.value)">
                    </div>
                    <div class="field">
                      <label>رقم هاتف / واتساب المعلن للتواصل *</label>
                      <input type="tel" name="advertiserPhone" required dir="ltr" placeholder="${prof.dial ? '+' + prof.dial + '...' : '+2010...'}" value="${esc(ap.draftPhone)}" oninput="SiyanatiApp.adUpdateDraft('draftPhone', this.value)">
                    </div>
                  </div>
                  <div class="field">
                    <label>البريد الإلكتروني (اختياري لاستلام إشعارات الإعلان)</label>
                    <input type="email" name="advertiserEmail" dir="ltr" placeholder="name@example.com" value="${esc(ap.draftEmail)}" oninput="SiyanatiApp.adUpdateDraft('draftEmail', this.value)">
                  </div>
                  <div class="field">
                    <label>عنوان الإعلان الرئيسي * (حتى 55 حرفاً)</label>
                    <input type="text" name="title" required maxlength="55" placeholder="مثال: خصم 25% على شاشات الآيفون الأصلية" value="${esc(ap.draftTitle)}" oninput="SiyanatiApp.adUpdateDraft('draftTitle', this.value)">
                  </div>
                  <div class="field">
                    <label>نص الإعلان الترويجي * (حتى 130 حرفاً)</label>
                    <textarea name="description" required rows="2" maxlength="130" placeholder="اكتب عرضك باختصار ووضوح لجذب العملاء..." oninput="SiyanatiApp.adUpdateDraft('draftText', this.value)">${esc(ap.draftText)}</textarea>
                  </div>

                  <!-- MEDIA TYPE SWITCHER: IMAGE OR VIDEO -->
                  <div class="field">
                    <label>نوع الوسائط في الإعلان *</label>
                    <div class="billing-toggle-wrap">
                      <button type="button" class="billing-opt ${!isVideoMode ? 'active' : ''}" onclick="SiyanatiApp.adSetMediaType('image')">🖼️ صورة إعلانية</button>
                      <button type="button" class="billing-opt ${isVideoMode ? 'active' : ''}" onclick="SiyanatiApp.adSetMediaType('video')">🎬 فيديو إعلاني (حتى ${selPkg.maxDurationSec} ثانية)</button>
                    </div>
                  </div>

                  ${!isVideoMode ? `
                    <div class="field">
                      <label>صورة / بانر الإعلان (اختياري)</label>
                      <div class="logo-row">
                        <label class="btn btn-outline btn-sm">🖼️ رفع صورة<input type="file" accept="image/*" hidden onchange="SiyanatiApp.adUploadImage(this.files, 'draftImage')"></label>
                        ${ap.draftImage ? `<span class="mini-pill ok">✓ تم رفع الصورة</span><button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.adClearImage('draftImage')">حذف</button>` : '<span class="exp-meta">JPG / PNG — تُضغط تلقائياً</span>'}
                      </div>
                    </div>
                  ` : `
                    <div class="field ad-video-upload-box">
                      <label>🎬 رفع فيديو إعلاني (الحد الأقصى لباقتك: <strong>${selPkg.maxDurationSec} ثانية</strong> — حتى 8MB)</label>
                      <div class="logo-row">
                        <label class="btn btn-primary btn-sm">🎬 اختيار ملف فيديو (MP4 / WebM)<input type="file" accept="video/mp4,video/webm,video/quicktime" hidden onchange="SiyanatiApp.adUploadVideo(this.files)"></label>
                        ${ap.draftVideoData ? `<span class="mini-pill ok">✓ فيديو جاهز (${ap.draftVideoDur || 0} ثانية)</span><button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.adClearVideo()">حذف</button>` : ''}
                      </div>
                      <div class="mt-10">
                        <input type="url" name="videoUrl" dir="ltr" placeholder="أو الصق رابط فيديو مباشر (https://.../ad.mp4)" value="${esc(ap.draftVideoUrl)}" oninput="SiyanatiApp.adUpdateDraft('draftVideoUrl', this.value)">
                      </div>
                    </div>
                  `}

                  ${isVip ? `
                    <div class="field">
                      <label>🎟️ كود خصم VIP (اختياري — حصري لباقة VIP، يظهر بزر نسخ داخل الإعلان)</label>
                      <input type="text" name="promoCode" maxlength="24" dir="ltr" placeholder="مثال: SIYANATI20" value="${esc(ap.draftPromoCode)}" oninput="SiyanatiApp.adUpdateDraft('draftPromoCode', this.value)">
                    </div>
                  ` : ''}

                  <div class="form-grid">
                    <div class="field">
                      <label>طريقة تواصل العميل عند الضغط على الإعلان *</label>
                      <select name="ctaType" onchange="SiyanatiApp.adSetCtaType(this.value)">
                        ${DB.AD_CTA_TYPES.map((c) => `<option value="${c.id}" ${ap.ctaType === c.id ? 'selected' : ''}>${esc(isEn ? c.labelEn : c.label)}</option>`).join('')}
                      </select>
                    </div>
                    <div class="field">
                      <label>وجهة الزر (${esc(isEn ? ctaDef.labelEn : ctaDef.label)}) *</label>
                      <input type="text" name="ctaValue" required dir="ltr" placeholder="${esc(ctaDef.placeholder)}" value="${esc(ap.draftCtaValue)}" oninput="SiyanatiApp.adUpdateDraft('draftCtaValue', this.value)">
                    </div>
                  </div>

                  <div class="form-grid">
                    <div class="field">
                      <label>نص زر الإعلان (اختياري)</label>
                      <input type="text" name="ctaLabel" maxlength="24" placeholder="${esc(isEn ? ctaDef.btnTextEn : ctaDef.btnText)}" value="${esc(ap.draftCtaLabel)}" oninput="SiyanatiApp.adUpdateDraft('draftCtaLabel', this.value)">
                    </div>
                    <div class="field">
                      <label>الدولة المستهدفة لعرض الإعلان</label>
                      <select name="targetCountry" onchange="SiyanatiApp.adUpdateDraft('targetCountry', this.value)">
                        <option value="ALL" ${ap.targetCountry === 'ALL' ? 'selected' : ''}>🌍 جميع الدول</option>
                        ${Object.values(DB.COUNTRY_PROFILES).map((cp) => `<option value="${cp.code}" ${ap.targetCountry === cp.code ? 'selected' : ''}>${cp.flag} ${cp.name}</option>`).join('')}
                      </select>
                    </div>
                  </div>

                  <div class="field">
                    <label>الجمهور المستهدف</label>
                    <select name="targetAudience" onchange="SiyanatiApp.adUpdateDraft('targetAudience', this.value)">
                      ${DB.AD_AUDIENCES.map((au) => `<option value="${au.id}" ${ap.targetAudience === au.id ? 'selected' : ''}>${esc(isEn ? au.labelEn : au.label)}</option>`).join('')}
                    </select>
                  </div>
                </div>

                <!-- LIVE PREVIEW BOX -->
                <div class="ad-live-preview-col">
                  <div class="ad-preview-label">👁️ معاينة حية لظهور إعلانك أسفل يسار الشاشة:</div>
                  <div class="sponsored-ad-card ${previewTier} preview-mode" id="ad-live-preview-card">
                    <div class="ad-card-top">
                      <span class="ad-badge-pill">${esc(isEn ? selPkg.badgeEn : selPkg.badge)}</span>
                      <span class="ad-timer-pill" dir="ltr">${formatSecTimer(selPkg.maxDurationSec)}</span>
                    </div>
                    <div class="ad-slot-bar"><div class="ad-slot-bar-fill" style="width:100%"></div></div>
                    ${isVideoMode
                      ? `<div class="ad-thumb-wrap ad-video-wrap" id="ad-prev-video-wrap">${previewVideoSrc
                          ? `<video class="ad-video-el" src="${esc(previewVideoSrc)}" autoplay muted loop playsinline></video>`
                          : `<div class="ad-video-empty">🎬 ${isEn ? 'Video' : 'فيديو'} (${selPkg.maxDurationSec}s)</div>`}</div>`
                      : (ap.draftImage ? `<div class="ad-thumb-wrap"><img src="${ap.draftImage}" alt="معاينة الإعلان"></div>` : '')}
                    <div class="ad-card-title" id="ad-prev-title">${esc(previewTitle)}</div>
                    <div class="ad-card-desc" id="ad-prev-desc">${esc(previewDesc)}</div>
                    ${isVip && ap.draftPromoCode.trim() ? `<div class="ad-vip-promo-pill" id="ad-prev-promo">🎟️ <strong dir="ltr">${esc(ap.draftPromoCode.trim())}</strong> 📋</div>` : ''}
                    <div class="ad-card-sponsor" id="ad-prev-sponsor">${isEn ? 'By:' : 'بواسطة:'} ${esc(previewSponsor)}</div>
                    <div class="ad-cta-btn" id="ad-prev-btn">${esc(previewBtn)}</div>
                  </div>
                  <div class="exp-meta mt-10">⏱️ ${esc(isEn ? selPkg.intervalLabelEn : selPkg.intervalLabel)} • ${selPkg.maxDurationSec}s</div>
                </div>
              </div>
            </div>

            <!-- STEP 3: PAYMENT & SUBMISSION -->
            <div class="card-block">
              <div class="section-title">3. سداد قيمة الباقة وإرسال الطلب للاعتماد</div>
              <div class="ad-summary-strip">
                <span>${esc(isEn ? selPkg.nameEn : selPkg.name)} (${adCycle === 'yearly' ? (isEn ? 'Yearly • 365 days' : 'سنوي • 365 يوماً') : (isEn ? 'Monthly • 30 days' : 'شهري • 30 يوماً')} • ${selPkg.maxDurationSec}s • ${esc(isEn ? selPkg.intervalLabelEn : selPkg.intervalLabel)})</span>
                <span class="ad-summary-total">${selectedPricing.price.toLocaleString('ar-EG')} ${esc(selectedPricing.currency)}</span>
              </div>

              <div class="pay-accounts-list mt-10">
                ${payMethods.map((pm) => `
                  <div class="pay-account-item">
                    <div>
                      <strong>${esc(pm.label)}</strong>
                      <div class="pay-account-val" dir="ltr">${esc(pm.value)}</div>
                      <div class="exp-meta">${esc(pm.note)}</div>
                    </div>
                    <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.copyText('${esc(pm.value)}')">نسخ 📋</button>
                  </div>
                `).join('')}
              </div>

              <div class="form-grid mt-10">
                <div class="field">
                  <label>وسيلة التحويل المستخدمة *</label>
                  <select name="paymentMethod" required>
                    ${payMethods.map((pm) => `<option value="${esc(pm.label)}" ${ap.draftPaymentMethod === pm.label ? 'selected' : ''}>${esc(pm.label)}</option>`).join('')}
                    <option value="تحويل بنكي / محفظة أخرى">تحويل بنكي / محفظة أخرى</option>
                  </select>
                </div>
                <div class="field">
                  <label>رقم العملية / المحول منه (مرجع السداد) *</label>
                  <input type="text" name="paymentRef" required dir="ltr" placeholder="رقم المرجع أو الرقم المحوّل منه" value="${esc(ap.draftPaymentRef)}" oninput="SiyanatiApp.adUpdateDraft('draftPaymentRef', this.value)">
                </div>
              </div>

              <div class="field">
                <label>صورة إيصال التحويل (اختياري — يُسرّع الاعتماد)</label>
                <div class="logo-row">
                  <label class="btn btn-outline btn-sm">🧾 إرفاق صورة التحويل<input type="file" accept="image/*" hidden onchange="SiyanatiApp.adUploadImage(this.files, 'draftReceiptImage')"></label>
                  ${ap.draftReceiptImage ? `<span class="mini-pill ok">✓ تم إرفاق الإيصال</span><button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.adClearImage('draftReceiptImage')">حذف</button>` : '<span class="exp-meta">اختياري</span>'}
                </div>
              </div>

              <div class="ad-sla-confirm-note">
                ⏱️ <strong>تعهد رسمي:</strong> لن يتم نشر الإعلان إلا بعد مراجعة إدارة منصة صيانتي، وسيتم إصدار قرار <strong>الموافقة أو الرفض خلال ساعة واحدة بحد أقصى</strong>.
              </div>

              <button type="submit" class="btn btn-primary btn-lg btn-block mt-10">📩 إرسال طلب الإعلان للمراجعة الرسمية</button>
            </div>
          </form>
        `)}
      </div>
    `;
  }

  // ==================== DEVELOPER CONSOLE (5 DEVS + 4 SECTIONS + SMART SECURITY) ====================
  function syncCurrentShopToAdminRegistry() {
    const store = DB.getAdminStore();
    const s = state.settings;
    if (!s) return store;

    // Clean production: register local shop ONLY when the shop owner actually entered a real shop name
    if (!s.shopName || !s.shopName.trim()) {
      const before = (store.shops || []).length;
      store.shops = (store.shops || []).filter((x) => x.id !== 'local_this_shop');
      if (store.shops.length !== before) DB.saveAdminStore(store);
      return store;
    }

    const existingLocal = (store.shops || []).find((x) => x.id === 'local_this_shop');
    const localShop = {
      id: 'local_this_shop',
      shopCode: s.shopCode || 'SH-1001',
      shopName: s.shopName.trim(),
      ownerName: s.ownerName || 'صاحب المحل',
      phone: s.phone || '',
      city: s.area || s.address || '',
      specialty: s.specialty || 'صيانة موبايلات ولابتوب وإلكترونيات',
      currency: s.currency || 'ج.م',
      plan: s.plan || 'free',
      billingCycle: s.billingCycle || 'monthly',
      status: s.subscriptionStatus || (s.plan === 'free' ? 'free' : 'active'),
      ticketsCount: state.tickets.length,
      forSaleCount: DB.getInventory().filter((it) => it.forSale).length,
      ratingAvg: existingLocal ? (Number(existingLocal.ratingAvg) || 0) : 0,
      ratingCount: existingLocal ? (Number(existingLocal.ratingCount) || 0) : 0,
      reviews: existingLocal && Array.isArray(existingLocal.reviews) ? existingLocal.reviews : [],
      joinedAt: (existingLocal && existingLocal.joinedAt) || s.createdAt || new Date().toISOString(),
      expiresAt: s.subscriptionStatus === 'trial' ? s.trialEndsAt : s.paidEndsAt,
      isLocal: true
    };
    const idx = store.shops.findIndex((x) => x.id === 'local_this_shop');
    if (idx >= 0) store.shops[idx] = localShop;
    else store.shops.unshift(localShop);
    DB.saveAdminStore(store);
    return store;
  }

  function getActiveDeveloper() {
    if (!state.admin.activeDevId) return null;
    return DB.findDeveloperById(state.admin.activeDevId);
  }

  function buildDeveloperCustomersList(store) {
    const map = new Map();
    const normKey = (phone, email, name) => {
      const digits = String(phone || '').replace(/[^\d]/g, '').slice(-9);
      if (digits && digits.length >= 6) return 'ph_' + digits;
      const em = String(email || '').trim().toLowerCase();
      if (em) return 'em_' + em;
      return 'name_' + String(name || 'unknown').trim().toLowerCase();
    };
    const ensure = (name, phone, email) => {
      const k = normKey(phone, email, name);
      if (!map.has(k)) {
        map.set(k, {
          key: k,
          name: name || 'عميل بدون اسم',
          phone: phone || '',
          email: email || '',
          isRegisteredAccount: false,
          customerPlan: 'cust_free',
          customerBillingCycle: 'monthly',
          registeredAt: '',
          lastLoginAt: '',
          tickets: [],
          orders: [],
          reviews: [],
          totalSpent: 0,
          disputes: 0,
          lastAt: ''
        });
      }
      const c = map.get(k);
      if ((!c.name || c.name === 'عميل بدون اسم') && name) c.name = name;
      if (!c.phone && phone) c.phone = phone;
      if (!c.email && email) c.email = email;
      return c;
    };

    // 1. Include ALL registered Customer accounts (local + live cloud-synced across devices)
    const localAccounts = typeof DB.getUserAccounts === 'function' ? DB.getUserAccounts() : [];
    const cloudAccounts = typeof DB.getCloudCustomersCache === 'function' ? DB.getCloudCustomersCache() : [];
    const allAccounts = localAccounts.concat(cloudAccounts);
    allAccounts.forEach((u) => {
      if (!u) return;
      const isCust = u.role === 'customer' || (Array.isArray(u.roles) && u.roles.includes('customer'));
      if (!isCust) return;
      const c = ensure(u.name, u.phone, u.email);
      c.isRegisteredAccount = true;
      if (u.email) c.email = u.email;
      if (u.phone) c.phone = u.phone;
      if (u.customerPlan && (c.customerPlan === 'cust_free' || u.customerPlan !== 'cust_free')) {
        c.customerPlan = u.customerPlan;
      }
      if (u.customerBillingCycle) c.customerBillingCycle = u.customerBillingCycle;
      c.registeredAt = u.createdAt || c.registeredAt || '';
      c.lastLoginAt = u.lastLoginAt || c.lastLoginAt || '';
      const dt = u.updatedAt || u.lastLoginAt || u.createdAt || '';
      if (dt > c.lastAt) c.lastAt = dt;
    });

    // 2. Merge repair tickets
    state.tickets.forEach((t) => {
      const c = ensure(t.customerName, t.customerPhone, '');
      c.tickets.push(t);
      if (t.status === 'delivered') c.totalSpent += (Number(t.estimatedCost) || 0);
      if (t.status === 'delivery_disputed') c.disputes += 1;
      const dt = t.updatedAt || t.createdAt || '';
      if (dt > c.lastAt) c.lastAt = dt;
    });

    // 3. Merge storefront purchase orders
    DB.getStoreOrders().forEach((o) => {
      const c = ensure(o.customerName, o.customerPhone, '');
      c.orders.push(o);
      if (o.status === 'completed') c.totalSpent += (Number(o.totalAmount) || 0);
      if ((o.at || '') > c.lastAt) c.lastAt = o.at || '';
    });

    // 4. Merge shop reviews
    (store.shops || []).forEach((sh) => {
      (sh.reviews || []).forEach((r) => {
        const c = ensure(r.customer, r.phone || '', '');
        c.reviews.push(Object.assign({ shopName: sh.shopName, shopCode: sh.shopCode }, r));
        if ((r.at || '') > c.lastAt) c.lastAt = r.at || '';
      });
    });

    return Array.from(map.values()).sort((a, b) => String(b.lastAt).localeCompare(String(a.lastAt)));
  }

  function renderAdminPortal() {
    const ad = state.admin;
    const store = syncCurrentShopToAdminRegistry();

    // ---------- STEP 1: SECURE LOGIN ----------
    const langBtnLabel = (I18n && I18n.isEn()) ? 'عربي' : 'EN';
    if (ad.view === 'login') {
      const lock = DB.getDevLockout();
      const remMins = Math.ceil((lock.remainingMs || 0) / 60000);
      return `
        <div class="ob-wrap">
          <div class="ob-topbar">
            <button type="button" class="ob-back-btn" onclick="SiyanatiApp.closeAdmin()">→ العودة للرئيسية</button>
            <div class="ob-topbar-right">
              <button type="button" class="icon-pill lang-pill" onclick="SiyanatiApp.toggleLanguage()" title="Switch Language">${langBtnLabel}</button>
              <span class="ob-version-tag">🛡️ بوابة المطورين المشفّرة</span>
            </div>
          </div>
          <div class="ob-card dev-auth-card">
            <div class="admin-shield-head">
              <div class="admin-shield-icon">🔐</div>
              <h2>تسجيل دخول فريق المطورين</h2>
              <p class="muted-note">بوابة محمية بتشفير SHA-256 وحماية ضد التخمين (قفل تلقائي بعد 5 محاولات) + تحقق ثنائي TOTP وإغلاق تلقائي للجلسة.</p>
            </div>
            ${lock.locked ? `
              <div class="approval-proof rejected">
                <strong>🔒 تم تفعيل القفل الأمني المؤقت</strong>
                <div class="exp-meta">تم رصد ${lock.attempts} محاولات دخول غير صحيحة. يرجى الانتظار حوالي <strong>${remMins} دقيقة</strong> قبل المحاولة مجدداً.</div>
              </div>
            ` : `
              ${lock.attempts > 0 ? `<div class="mini-pill warn" style="margin-bottom:12px">⚠️ تنبيه أمني: محاولات فاشلة (${lock.attempts} / 5)</div>` : ''}
              <form onsubmit="SiyanatiApp.adminSubmitCreds(event)" autocomplete="off">
                <div class="field">
                  <label>البريد الإلكتروني المعتمد للمطور *</label>
                  <input type="email" name="email" required dir="ltr" autocomplete="off" placeholder="developer@domain.com">
                </div>
                <div class="field">
                  <label>كلمة المرور *</label>
                  <div class="pass-input-wrap">
                    <input type="${ad.showPassword ? 'text' : 'password'}" name="password" required dir="ltr" autocomplete="new-password" placeholder="أدخل كلمة المرور">
                    <button type="button" class="pass-eye-btn" onclick="SiyanatiApp.adminTogglePassVis()" aria-label="إظهار أو إخفاء كلمة المرور">${ad.showPassword ? '🙈' : '👁️'}</button>
                  </div>
                </div>
                <button type="submit" class="btn btn-primary btn-lg btn-block">التحقق والمتابعة ←</button>
              </form>
            `}
          </div>
        </div>
      `;
    }

    // ---------- STEP 2: SMART 2ND FACTOR (GOOGLE AUTHENTICATOR TOTP OR SECURITY CHALLENGE) ----------
    if (ad.view === 'verify') {
      const pendingDev = DB.findDeveloperById(ad.pendingDevId);
      if (!pendingDev) {
        ad.view = 'login';
        return renderAdminPortal();
      }
      const hasTotp = Boolean(pendingDev.totpSecret);
      return `
        <div class="ob-wrap">
          <div class="ob-topbar">
            <button type="button" class="ob-back-btn" onclick="SiyanatiApp.openAdminLogin()">→ رجوع</button>
            <div class="ob-topbar-right">
              <button type="button" class="icon-pill lang-pill" onclick="SiyanatiApp.toggleLanguage()" title="Switch Language">${langBtnLabel}</button>
              <span class="ob-version-tag">${hasTotp ? '🔐 Google Authenticator 2FA' : '🛡️ التحقق الذكي للجلسة'}</span>
            </div>
          </div>
          <div class="ob-card dev-auth-card">
            <div class="admin-shield-head">
              <div class="admin-shield-icon">${hasTotp ? '📱' : '🛡️'}</div>
              <h2>مرحباً، ${esc(pendingDev.name)}</h2>
              <p class="muted-note">
                ${hasTotp
                  ? 'أدخل رمز التحقق المكوّن من 6 أرقام من تطبيق <strong>Google Authenticator</strong> المرتبط بحسابك.'
                  : 'أكمل خطوة التحقق الأمني لتأكيد الجلسة البشرية (يُوصى بتفعيل Google Authenticator من قسم الصلاحيات والتحكم).'}
              </p>
            </div>
            <form onsubmit="SiyanatiApp.adminVerifySecondFactor(event)" autocomplete="off">
              ${hasTotp ? `
                <div class="field">
                  <label>رمز Authenticator (6 أرقام)</label>
                  <input type="text" name="code" required maxlength="6" inputmode="numeric" dir="ltr" class="ob-otp-input" placeholder="000000" autofocus>
                </div>
              ` : `
                <div class="dev-challenge-box">
                  <span>تأكيد أمني — ما ناتج العملية التالية؟</span>
                  <strong dir="ltr">${ad.challengeA} + ${ad.challengeB} = ?</strong>
                </div>
                <div class="field">
                  <label>أدخل الناتج الصحيح *</label>
                  <input type="text" name="code" required inputmode="numeric" dir="ltr" class="ob-otp-input" placeholder="الناتج" autofocus>
                </div>
              `}
              <button type="submit" class="btn btn-primary btn-lg btn-block">🔓 فتح لوحة تحكم المطورين</button>
            </form>
          </div>
        </div>
      `;
    }

    // ---------- STEP 3: 4-SECTION DEVELOPER DASHBOARD ----------
    const activeDev = getActiveDeveloper();
    if (!activeDev || !activeDev.active) {
      ad.view = 'login';
      ad.activeDevId = '';
      return renderAdminPortal();
    }
    const isPrimary = DB.isPrimaryDeveloper(activeDev);
    const perms = isPrimary
      ? { shops: true, customers: true, permissions: true, ads: true }
      : Object.assign({ shops: true, customers: true, ads: true, permissions: false }, activeDev.permissions || {});

    const shops = store.shops || [];
    const customers = buildDeveloperCustomersList(store);
    const allAds = DB.getAds();
    const pendingAdsCount = allAds.filter((a) => a.status === 'pending').length;
    const allSupportReqs = DB.getSupportRequests();
    const openSupportCount = allSupportReqs.filter((r) => r.status === 'open' || r.status === 'in_progress').length;
    const devs = store.developers || [];
    const cloudLive = Boolean(Cloud && Cloud.isConnected());

    // Ensure selected subTab is allowed
    const allowedTabs = [];
    if (perms.shops) allowedTabs.push('shops');
    if (perms.customers) allowedTabs.push('customers');
    allowedTabs.push('permissions'); // Non-primary sees read-only + own 2FA
    if (perms.ads) allowedTabs.push('ads');
    allowedTabs.push('support');
    if (!allowedTabs.includes(ad.subTab)) ad.subTab = allowedTabs[0] || 'permissions';

    const topShell = `
      <div class="ob-wrap dev-console-wrap">
        <div class="ob-topbar">
          <div class="admin-owner-pill ${isPrimary ? 'primary-dev' : ''}">
            ${isPrimary ? '👑' : '🛡️'} ${esc(activeDev.name)} — ${isPrimary ? 'المطور الرئيسي' : 'مطور مشارك'}
          </div>
          <div class="ob-topbar-right">
            <button type="button" class="icon-pill lang-pill" onclick="SiyanatiApp.toggleLanguage()" title="Switch Language">${langBtnLabel}</button>
            <button type="button" class="ob-back-btn" onclick="SiyanatiApp.adminLogout()">🔒 خروج آمن</button>
          </div>
        </div>

        <div class="dev-console-banner">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;width:100%">
            <div>
              <h2>لوحة المراقبة والتحكم المركزية — صيانتي</h2>
              <div class="exp-meta" dir="ltr">${esc(activeDev.email)} • ${activeDev.totpSecret ? '🔐 2FA مفعّل' : '⚠️ يُنصح بتفعيل 2FA'} • ${cloudLive ? '🌐 مزامنة سحابية نشطة' : '📡 وضع محلي (مزامنة تلقائية عند الاتصال)'}</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.adminForceCloudSync()">🔄 تحديث سحابي فوري</button>
          </div>
        </div>

        <div class="dev-sections-grid">
          ${perms.shops ? `
            <button type="button" class="dev-sec-tab ${ad.subTab === 'shops' ? 'active' : ''}" onclick="SiyanatiApp.adminSetSubTab('shops')">
              <span class="dev-sec-ico">🏪</span>
              <span class="dev-sec-title">1. المحلات</span>
              <span class="dev-sec-count">${shops.length}</span>
            </button>
          ` : ''}
          ${perms.customers ? `
            <button type="button" class="dev-sec-tab ${ad.subTab === 'customers' ? 'active' : ''}" onclick="SiyanatiApp.adminSetSubTab('customers')">
              <span class="dev-sec-ico">👥</span>
              <span class="dev-sec-title">2. العملاء العاديين</span>
              <span class="dev-sec-count">${customers.length}</span>
            </button>
          ` : ''}
          <button type="button" class="dev-sec-tab ${ad.subTab === 'permissions' ? 'active' : ''}" onclick="SiyanatiApp.adminSetSubTab('permissions')">
            <span class="dev-sec-ico">🛡️</span>
            <span class="dev-sec-title">3. الصلاحيات والتحكم</span>
            <span class="dev-sec-count">${devs.length}/${DB.MAX_DEVELOPERS}</span>
          </button>
          ${perms.ads ? `
            <button type="button" class="dev-sec-tab ${ad.subTab === 'ads' ? 'active' : ''}" onclick="SiyanatiApp.adminSetSubTab('ads')">
              <span class="dev-sec-ico">📢</span>
              <span class="dev-sec-title">4. الإعلانات الممولة</span>
              <span class="dev-sec-count ${pendingAdsCount > 0 ? 'alert-count' : ''}">${pendingAdsCount > 0 ? pendingAdsCount + ' جديد' : allAds.length}</span>
            </button>
          ` : ''}
          <button type="button" class="dev-sec-tab ${ad.subTab === 'support' ? 'active' : ''}" onclick="SiyanatiApp.adminSetSubTab('support')">
            <span class="dev-sec-ico">📩</span>
            <span class="dev-sec-title">5. الطلبات والشكاوي</span>
            <span class="dev-sec-count ${openSupportCount > 0 ? 'alert-count' : ''}">${openSupportCount > 0 ? openSupportCount + ' مفتوح' : allSupportReqs.length}</span>
          </button>
        </div>
    `;

    let sectionHtml = '';

    // ===== SECTION 1: SHOPS (المحلات بكل حاجه فيها) =====
    if (ad.subTab === 'shops' && perms.shops) {
      const paidCount = shops.filter((s) => s.status === 'active' && s.plan !== 'free').length;
      const trialCount = shops.filter((s) => s.status === 'trial').length;
      const freeCount = shops.filter((s) => s.status === 'free' || s.plan === 'free').length;
      const mrr = shops.reduce((sum, s) => {
        if (s.status !== 'active' || s.plan === 'free') return sum;
        const pl = DB.PLANS_CATALOG[s.plan];
        if (!pl) return sum;
        return sum + (s.billingCycle === 'yearly' ? Math.round(pl.yearlyPrice / 12) : pl.monthlyPrice);
      }, 0);

      const q = ad.search.trim().toLowerCase();
      const filtered = shops.filter((s) => {
        if (ad.filter !== 'all' && s.status !== ad.filter) return false;
        if (q) {
          const hay = `${s.shopName} ${s.shopCode || ''} ${s.ownerName} ${s.phone} ${s.city}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const statusBadgeMap = {
        active: { label: 'مشترك مدفوع', color: '#4ADE9B', bg: 'rgba(74, 222, 155, 0.14)' },
        trial: { label: 'تجربة 3 أيام', color: '#93A8F4', bg: 'rgba(147, 168, 244, 0.14)' },
        free: { label: 'مجاني', color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.14)' },
        expired: { label: 'منتهي', color: '#E9C46A', bg: 'rgba(233, 196, 106, 0.14)' },
        suspended: { label: 'موقوف', color: '#F07B7B', bg: 'rgba(240, 123, 123, 0.14)' }
      };

      sectionHtml = `
        <div class="kpi-grid">
          <div class="kpi-card kpi-teal"><div class="kpi-num">${shops.length}</div><div class="kpi-label">إجمالي المحلات المسجلة</div></div>
          <div class="kpi-card kpi-green"><div class="kpi-num">${paidCount}</div><div class="kpi-label">اشتراكات مدفوعة نشطة</div></div>
          <div class="kpi-card kpi-amber"><div class="kpi-num">${trialCount}</div><div class="kpi-label">في تجربة 3 أيام</div></div>
          <div class="kpi-card kpi-slate"><div class="kpi-num">${mrr.toLocaleString('ar-EG')}</div><div class="kpi-label">دخل شهري متوقع</div></div>
        </div>

        <div class="search-bar-wrap">
          <input type="search" id="admin-search-inp" class="search-input" placeholder="ابحث باسم المحل، الكود SH-، المالك، المدينة أو الموبايل..." value="${esc(ad.search)}" oninput="SiyanatiApp.adminSearch(this.value)">
        </div>

        <div class="filter-strip">
          ${[
            { id: 'all', label: `الكل (${shops.length})` },
            { id: 'active', label: `مدفوع (${paidCount})` },
            { id: 'trial', label: `تجربة (${trialCount})` },
            { id: 'free', label: `مجاني (${freeCount})` },
            { id: 'suspended', label: 'موقوف' }
          ].map((f) => `<button class="filter-pill ${ad.filter === f.id ? 'active' : ''}" onclick="SiyanatiApp.adminSetFilter('${f.id}')">${f.label}</button>`).join('')}
        </div>

        <div class="ticket-list">
          ${filtered.length === 0 ? `
            <div class="empty-state">
              <div class="empty-icon">🏪</div>
              <h3>لا توجد محلات مسجلة مطابقة حالياً</h3>
              <p>بمجرد تسجيل أي محل حقيقي في التطبيق أو مزامنته من السحابة، ستظهر كافة تفاصيله وباقته وإحصائياته هنا.</p>
            </div>
          ` : filtered.map((sh) => {
            const sb = statusBadgeMap[sh.status] || statusBadgeMap.free;
            const plInfo = DB.PLANS_CATALOG[sh.plan] || DB.PLANS_CATALOG.free;
            const waPhone = Receipt.normalizePhone(sh.phone, '20');
            return `
              <div class="card-block admin-shop-card">
                <div class="ticket-card-head">
                  <div>
                    <div class="ticket-model">${esc(sh.shopName)} <span class="brand-pro" dir="ltr">${esc(sh.shopCode || 'SH-1001')}</span> ${sh.isLocal ? '<span class="mini-pill ok">هذا الجهاز</span>' : ''}</div>
                    <div class="ticket-sub">${esc(sh.ownerName || 'صاحب المحل')} • ${esc(sh.city || '—')} • <span dir="ltr">${esc(sh.phone || '—')}</span></div>
                  </div>
                  <span class="status-badge" style="color:${sb.color};background:${sb.bg}">${sb.label}</span>
                </div>
                <div class="ticket-meta-pills mt-10">
                  <span class="mini-pill warn">${esc(plInfo.name)}</span>
                  ${sh.plan !== 'free' ? `<span class="mini-pill">${sh.billingCycle === 'yearly' ? 'سنوي (+شهر مجاناً)' : 'شهري'}</span>` : ''}
                  <span class="mini-pill">📱 ${sh.ticketsCount || 0} جهاز</span>
                  <span class="mini-pill">⭐ ${(Number(sh.ratingAvg) || 0).toFixed(1)} (${sh.ratingCount || 0})</span>
                  ${sh.forSaleCount != null ? `<span class="mini-pill sale-pill">🛍️ ${sh.forSaleCount} منتج للبيع</span>` : ''}
                  ${sh.expiresAt ? `<span class="mini-pill">ينتهي: ${esc(Receipt.formatDateAr(sh.expiresAt))}</span>` : ''}
                </div>
                <div class="admin-shop-actions">
                  <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.adminUpdateShop('${esc(sh.id)}', 'shop', 'monthly', 'active')">تفعيل PRO شهري</button>
                  <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.adminUpdateShop('${esc(sh.id)}', 'center', 'yearly', 'active')">تفعيل ULTRA سنوي</button>
                  <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.adminUpdateShop('${esc(sh.id)}', 'free', 'monthly', 'free')">تحويل لمجاني</button>
                  <button type="button" class="btn btn-danger-outline btn-sm" onclick="SiyanatiApp.adminUpdateShop('${esc(sh.id)}', '${esc(sh.plan)}', '${esc(sh.billingCycle)}', '${sh.status === 'suspended' ? 'active' : 'suspended'}')">${sh.status === 'suspended' ? 'فك الإيقاف' : 'إيقاف المحل'}</button>
                  ${waPhone ? `<a class="btn btn-wa btn-sm" href="https://wa.me/${waPhone}?text=${encodeURIComponent('مرحباً ' + (sh.ownerName || sh.shopName) + '، معك فريق إدارة منصة صيانتي 👋')}" target="_blank" rel="noopener">واتساب</a>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    // ===== SECTION 2: REGULAR CUSTOMERS (العملاء العاديين بكل حاجه فيها) =====
    else if (ad.subTab === 'customers' && perms.customers) {
      const cq = String(ad.custSearch || '').trim().toLowerCase();
      const filteredCusts = customers.filter((c) => {
        if (!cq) return true;
        const hay = `${c.name} ${c.phone} ${c.email || ''} ${c.tickets.map((t) => `${t.ticketNo} ${t.brandModel}`).join(' ')} ${c.orders.map((o) => o.productName).join(' ')}`.toLowerCase();
        return hay.includes(cq);
      });
      const registeredCustCount = customers.filter((c) => c.isRegisteredAccount).length;
      const totalDevices = state.tickets.length;
      const totalOrders = DB.getStoreOrders().length;
      const totalDisputes = state.tickets.filter((t) => t.status === 'delivery_disputed').length;
      const cur = (state.settings && state.settings.currency) || 'ج.م';
      const custPlanLabels = {
        cust_free: 'الباقة المجانية',
        cust_plus: 'عميل بلس 💡',
        cust_vip: 'عميل VIP 👑'
      };

      sectionHtml = `
        <div class="kpi-grid">
          <div class="kpi-card kpi-teal"><div class="kpi-num">${customers.length}</div><div class="kpi-label">إجمالي العملاء (${registeredCustCount} حساب مسجّل)</div></div>
          <div class="kpi-card kpi-green"><div class="kpi-num">${totalDevices}</div><div class="kpi-label">أجهزة صيانة مسجلة</div></div>
          <div class="kpi-card kpi-amber"><div class="kpi-num">${totalOrders}</div><div class="kpi-label">طلبات شراء من المتاجر</div></div>
          <div class="kpi-card kpi-slate"><div class="kpi-num">${totalDisputes}</div><div class="kpi-label">اعتراضات تسليم مفتوحة</div></div>
        </div>

        <div class="search-bar-wrap">
          <input type="search" id="admin-cust-search" class="search-input" placeholder="ابحث باسم العميل، البريد الإلكتروني، رقم الموبايل، رقم الإيصال، أو موديل الجهاز..." value="${esc(ad.custSearch)}" oninput="SiyanatiApp.adminCustSearch(this.value)">
        </div>

        <div class="ticket-list">
          ${filteredCusts.length === 0 ? `
            <div class="empty-state">
              <div class="empty-icon">👥</div>
              <h3>لا توجد بيانات عملاء مسجلة حالياً</h3>
              <p>سيظهر هنا سجل كل عميل عادي بمجرد تسجيله لحسابه أو إضافة جهاز صيانة أو طلب شراء من مخازن المحلات.</p>
            </div>
          ` : filteredCusts.map((c) => {
            const wa = Receipt.normalizePhone(c.phone, (state.settings && state.settings.countryCode) || '20');
            const planLabel = custPlanLabels[c.customerPlan] || 'الباقة المجانية';
            const cycleLabel = c.customerPlan && c.customerPlan !== 'cust_free'
              ? (c.customerBillingCycle === 'yearly' ? 'سنوي' : 'شهري')
              : '';
            return `
              <div class="card-block admin-shop-card">
                <div class="ticket-card-head">
                  <div>
                    <div class="ticket-model">
                      👤 ${esc(c.name)}
                      ${c.isRegisteredAccount ? '<span class="mini-pill ok">✓ حساب مسجّل</span>' : ''}
                      ${c.disputes > 0 ? '<span class="mini-pill danger">⚠️ اعتراض استلام</span>' : ''}
                    </div>
                    <div class="ticket-sub" dir="ltr">${esc(c.phone || 'بدون هاتف')}${c.email ? ' • ' + esc(c.email) : ''}</div>
                  </div>
                  <div class="mini-pill ok">إجمالي تعاملات: ${esc(Receipt.formatMoney(c.totalSpent, cur))}</div>
                </div>
                <div class="ticket-meta-pills mt-10">
                  <span class="mini-pill ${c.customerPlan && c.customerPlan !== 'cust_free' ? 'warn' : ''}">💎 ${esc(planLabel)}${cycleLabel ? ' (' + cycleLabel + ')' : ''}</span>
                  <span class="mini-pill">🔧 أجهزة صيانة: ${c.tickets.length}</span>
                  <span class="mini-pill">🛍️ طلبات متجر: ${c.orders.length}</span>
                  <span class="mini-pill">⭐ تقييمات: ${c.reviews.length}</span>
                  ${c.registeredAt ? `<span class="mini-pill">📅 سجل: ${esc(Receipt.formatDateAr(c.registeredAt))}</span>` : ''}
                </div>
                ${c.tickets.length ? `
                  <div class="dev-cust-sublist">
                    ${c.tickets.slice(0, 4).map((t) => {
                      const st = statusInfo(t.status);
                      return `<div class="dev-cust-item"><span><strong dir="ltr">${esc(t.ticketNo)}</strong> — ${esc(t.brandModel)} (${esc(t.issue)})</span><span class="status-badge" style="color:${st.color};background:${st.bg}">${esc(st.label)}</span></div>`;
                    }).join('')}
                  </div>
                ` : ''}
                ${c.orders.length ? `
                  <div class="dev-cust-sublist">
                    ${c.orders.slice(0, 3).map((o) => `<div class="dev-cust-item"><span>🛍️ ${esc(o.productName)} × ${o.qty}</span><strong>${esc(Receipt.formatMoney(o.totalAmount, cur))}</strong></div>`).join('')}
                  </div>
                ` : ''}
                ${c.phone ? `
                  <div class="admin-shop-actions">
                    <a class="btn btn-outline btn-sm" href="tel:${esc(c.phone)}">📞 اتصال</a>
                    ${wa ? `<a class="btn btn-wa btn-sm" href="https://wa.me/${wa}" target="_blank" rel="noopener">💬 واتساب العميل</a>` : ''}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    // ===== SECTION 3: PERMISSIONS & CONTROL (5 DEVELOPERS + 2FA + AUDIT LOG + FIREBASE) =====
    else if (ad.subTab === 'permissions') {
      const editingDev = ad.editingDevId && ad.editingDevId !== 'new'
        ? devs.find((d) => d.id === ad.editingDevId)
        : null;
      const totpTarget = ad.totpSetupDevId ? devs.find((d) => d.id === ad.totpSetupDevId) : null;
      const totpQrSvg = (ad.totpSetupSecret && totpTarget && global.SiyanatiQR && Security)
        ? global.SiyanatiQR.toSVG(Security.buildTotpUri(totpTarget.email, ad.totpSetupSecret), 170)
        : '';

      sectionHtml = `
        <div class="card-block">
          <div class="section-head-row">
            <div class="section-title">👥 حسابات المطورين المعتمدة (${devs.length} من ${DB.MAX_DEVELOPERS})</div>
            ${isPrimary && devs.length < DB.MAX_DEVELOPERS ? `<button type="button" class="btn btn-primary btn-sm" onclick="SiyanatiApp.adminOpenDevForm('new')">+ إضافة مطور جديد</button>` : ''}
          </div>
          <p class="muted-note">
            ${isPrimary
              ? 'بصفتك <strong>المطور الرئيسي (د. محمود رأفت)</strong>، تملك الصلاحية الحصرية لإضافة وتعديل وإيقاف وحذف حسابات المطورين الأربعة الآخرين وتحديد صلاحيات كل مطور.'
              : 'حساب المطور الرئيسي <strong>د. محمود رأفت</strong> محمي بالكامل ولا يمكن تعديله أو إيقافه. إدارة حسابات المطورين متاحة للمطور الرئيسي فقط.'}
          </p>

          <div class="dev-slots-list">
            ${[1, 2, 3, 4, 5].map((slotNum) => {
              const d = slotNum === 1
                ? devs.find((x) => x.isPrimary)
                : devs.filter((x) => !x.isPrimary)[slotNum - 2];

              if (!d) {
                return `
                  <div class="dev-slot-card empty-slot">
                    <div>
                      <strong>الخانة #${slotNum} — فارغة</strong>
                      <div class="exp-meta">متاحة لإضافة بريد إلكتروني لمطور مشارك</div>
                    </div>
                    ${isPrimary ? `<button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.adminOpenDevForm('new')">+ تعيين مطور</button>` : '<span class="mini-pill">فارغة</span>'}
                  </div>
                `;
              }

              const isMe = d.id === activeDev.id;
              return `
                <div class="dev-slot-card ${d.isPrimary ? 'primary-slot' : ''} ${!d.active ? 'suspended-slot' : ''}">
                  <div class="dev-slot-head">
                    <div>
                      <div class="ticket-model">
                        ${d.isPrimary ? '👑' : '🛡️'} الخانة #${slotNum}: ${esc(d.name)}
                        ${d.isPrimary ? '<span class="brand-ultra">المطور الرئيسي — محمي 🔒</span>' : ''}
                        ${isMe ? '<span class="mini-pill ok">جلستك الحالية</span>' : ''}
                        ${!d.active ? '<span class="mini-pill danger">موقوف</span>' : ''}
                      </div>
                      <div class="ticket-sub" dir="ltr">${esc(d.email)}</div>
                      <div class="exp-meta">${esc(d.title || 'مطور مراقبة وإدارة')} ${d.lastLoginAt ? '• آخر دخول: ' + Receipt.formatDateTimeAr(d.lastLoginAt) : '• لم يسجل دخول بعد'}</div>
                    </div>
                    <span class="mini-pill ${d.totpSecret ? 'ok' : 'warn'}">${d.totpSecret ? '🔐 2FA مفعّل' : '2FA غير مفعّل'}</span>
                  </div>
                  <div class="ticket-meta-pills mt-10">
                    ${d.isPrimary ? '<span class="mini-pill ok">✓ صلاحية كاملة + إدارة المطورين الخمسة</span>' : `
                      <span class="mini-pill ${d.permissions.shops ? 'ok' : ''}">${d.permissions.shops ? '✓' : '✗'} المحلات</span>
                      <span class="mini-pill ${d.permissions.customers ? 'ok' : ''}">${d.permissions.customers ? '✓' : '✗'} العملاء</span>
                      <span class="mini-pill ${d.permissions.ads ? 'ok' : ''}">${d.permissions.ads ? '✓' : '✗'} الإعلانات</span>
                      <span class="mini-pill">🔒 لا يمكنه تعديل حساب د. محمود</span>
                    `}
                  </div>
                  <div class="admin-shop-actions">
                    ${isPrimary && !d.isPrimary ? `
                      <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.adminOpenDevForm('${esc(d.id)}')">✏️ تعديل الصلاحيات</button>
                      <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.adminToggleDevActive('${esc(d.id)}')">${d.active ? '⏸️ إيقاف مؤقت' : '▶️ إعادة تفعيل'}</button>
                      <button type="button" class="btn btn-danger-outline btn-sm" onclick="SiyanatiApp.adminDeleteDev('${esc(d.id)}')">🗑️ حذف</button>
                    ` : ''}
                    ${isPrimary && d.isPrimary ? `
                      <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.adminOpenDevForm('${esc(d.id)}')">🔑 تحديث كلمة مروري</button>
                    ` : ''}
                    ${isMe ? `
                      ${d.totpSecret
                        ? `<button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.adminDisableTotp('${esc(d.id)}')">إيقاف 2FA</button>`
                        : `<button type="button" class="btn btn-primary btn-sm" onclick="SiyanatiApp.adminStartTotpSetup('${esc(d.id)}')">📱 تفعيل Google Authenticator</button>`}
                    ` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          ${isPrimary && ad.editingDevId ? `
            <div class="dev-edit-panel mt-10">
              <div class="section-head-row">
                <div class="section-title">${ad.editingDevId === 'new' ? '➕ إضافة مطور مشارك جديد' : (editingDev && editingDev.isPrimary ? '🔑 تحديث أمان حساب د. محمود رأفت' : '✏️ تعديل حساب وصلاحيات المطور')}</div>
                <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.adminCloseDevForm()">إغلاق ✕</button>
              </div>
              <form onsubmit="SiyanatiApp.adminSaveDevSlot(event)" autocomplete="off">
                <input type="hidden" name="devId" value="${esc(editingDev ? editingDev.id : '')}">
                <div class="form-grid">
                  <div class="field">
                    <label>الاسم *</label>
                    <input type="text" name="name" required placeholder="مثال: م. أحمد علي" value="${esc(editingDev ? editingDev.name : '')}">
                  </div>
                  <div class="field">
                    <label>البريد الإلكتروني *</label>
                    <input type="email" name="email" required dir="ltr" ${editingDev && editingDev.isPrimary ? 'readonly' : ''} placeholder="dev@example.com" value="${esc(editingDev ? editingDev.email : '')}">
                  </div>
                </div>
                ${!(editingDev && editingDev.isPrimary) ? `
                  <div class="field">
                    <label>المسمى الوظيفي</label>
                    <input type="text" name="title" placeholder="مثال: مراقب جودة وإعلانات" value="${esc(editingDev ? editingDev.title : 'مطور مراقبة وإدارة')}">
                  </div>
                ` : ''}
                <div class="field">
                  <label>${editingDev ? 'كلمة مرور جديدة (اتركها فارغة للإبقاء على الحالية)' : 'كلمة المرور * (6 أحرف على الأقل)'}</label>
                  <input type="password" name="newPassword" ${editingDev ? '' : 'required'} minlength="6" dir="ltr" autocomplete="new-password" placeholder="••••••••">
                </div>
                ${!(editingDev && editingDev.isPrimary) ? `
                  <div class="field">
                    <label>الصلاحيات المسموحة لهذا المطور:</label>
                    <div class="dev-perms-checks">
                      <label class="dev-perm-chk"><input type="checkbox" name="perm_shops" ${!editingDev || editingDev.permissions.shops ? 'checked' : ''}><span>🏪 مراقبة وإدارة المحلات</span></label>
                      <label class="dev-perm-chk"><input type="checkbox" name="perm_customers" ${!editingDev || editingDev.permissions.customers ? 'checked' : ''}><span>👥 متابعة العملاء العاديين</span></label>
                      <label class="dev-perm-chk"><input type="checkbox" name="perm_ads" ${!editingDev || editingDev.permissions.ads ? 'checked' : ''}><span>📢 مراجعة وقبول/رفض الإعلانات</span></label>
                    </div>
                    <div class="exp-meta">ملاحظة أمنية: صلاحية إضافة/تعديل المطورين أو المساس بحساب د. محمود رأفت محجوبة دائماً عن المطورين المشاركين.</div>
                  </div>
                ` : ''}
                <button type="submit" class="btn btn-primary btn-block">💾 حفظ حساب المطور</button>
              </form>
            </div>
          ` : ''}
        </div>

        ${ad.totpSetupSecret && totpTarget ? `
          <div class="card-block dev-totp-box">
            <div class="section-head-row">
              <div class="section-title">📱 ربط Google Authenticator لحساب ${esc(totpTarget.email)}</div>
              <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.adminCancelTotpSetup()">إلغاء ✕</button>
            </div>
            <p class="muted-note">امسح كود الـ QR التالي بتطبيق Google Authenticator أو Authy، ثم أدخل الرمز المكوّن من 6 أرقام لتأكيد التفعيل:</p>
            <div class="totp-qr-wrap">
              <div class="totp-qr-svg">${totpQrSvg}</div>
              <div class="totp-secret-text">
                <span>المفتاح اليدوي (Base32):</span>
                <strong dir="ltr">${esc(ad.totpSetupSecret)}</strong>
                <button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.copyText('${esc(ad.totpSetupSecret)}')">نسخ المفتاح 📋</button>
              </div>
            </div>
            <form class="comm-pct-row mt-10" onsubmit="SiyanatiApp.adminConfirmTotpSetup(event)">
              <input type="text" name="totpCode" required maxlength="6" inputmode="numeric" dir="ltr" class="search-input" placeholder="أدخل رمز 6 أرقام">
              <button type="submit" class="btn btn-primary">تأكيد وتفعيل 2FA ✅</button>
            </form>
          </div>
        ` : ''}

        <div class="card-block">
          <div class="section-title">🔥 ربط قاعدة بيانات Firebase السحابية</div>
          <div class="sub-status-pill ${Cloud && Cloud.isConnected() ? 'active' : 'free'}">
            ${Cloud && Cloud.isConnected()
              ? `🟢 متصل فعلياً بـ Firebase (المشروع: ${esc((Cloud.getSavedConfig() || {}).projectId)})`
              : '⚪ الوضع المحلي (Offline) — الصق كود firebaseConfig لتفعيل المزامنة السحابية الحية.'}
          </div>
          ${isPrimary ? `
            <form onsubmit="SiyanatiApp.adminSaveFirebaseConfig(event)">
              <div class="field">
                <label>إعدادات firebaseConfig (JSON)</label>
                <textarea name="fbJson" rows="4" dir="ltr" placeholder='{"apiKey":"AIza...","projectId":"..."}'>${esc(Cloud && Cloud.getSavedConfig() ? JSON.stringify(Cloud.getSavedConfig(), null, 2) : '')}</textarea>
              </div>
              <div class="btn-row">
                <button type="submit" class="btn btn-primary btn-sm">🔗 حفظ والاتصال</button>
                ${Cloud && Cloud.isConfigured() ? `<button type="button" class="btn btn-danger-outline btn-sm" onclick="SiyanatiApp.adminDisconnectFirebase()">فصل الربط</button>` : ''}
              </div>
            </form>
          ` : ''}
        </div>

        <div class="card-block">
          <div class="section-title">📜 سجل الأمان والمراقبة (آخر ${(store.auditLog || []).slice(0, 20).length} حدث)</div>
          <div class="audit-log-list">
            ${(store.auditLog || []).length === 0
              ? '<div class="exp-meta">لا توجد أحداث مسجلة بعد.</div>'
              : (store.auditLog || []).slice(0, 20).map((lg) => `
                <div class="audit-log-item type-${esc(lg.type || 'info')}">
                  <div>
                    <strong>${esc(lg.summary)}</strong>
                    <div class="exp-meta" dir="ltr">${esc(lg.actorName ? lg.actorName + ' (' + lg.actorEmail + ')' : lg.actorEmail)}</div>
                  </div>
                  <span class="exp-meta">${esc(Receipt.formatDateTimeAr(lg.at))}</span>
                </div>
              `).join('')}
          </div>
        </div>
      `;
    }

    // ===== SECTION 4: SPONSORED AD REQUESTS (طلبات الإعلانات الممولة) =====
    else if (ad.subTab === 'ads' && perms.ads) {
      const approvedAds = allAds.filter((a) => a.status === 'approved');
      const rejectedAds = allAds.filter((a) => a.status === 'rejected');
      const totalImps = allAds.reduce((s, a) => s + (Number(a.impressions) || 0), 0);
      const totalClicks = allAds.reduce((s, a) => s + (Number(a.clicks) || 0), 0);
      const filteredAds = allAds.filter((a) => ad.adFilter === 'all' ? true : a.status === ad.adFilter);

      const stMap = {
        pending: { label: '⏳ بانتظار الموافقة', color: '#E9C46A', bg: 'rgba(233,196,106,0.16)' },
        approved: { label: '✅ منشور الآن', color: '#4ADE9B', bg: 'rgba(74,222,155,0.16)' },
        rejected: { label: '❌ مرفوض', color: '#F07B7B', bg: 'rgba(240,123,123,0.16)' },
        paused: { label: '⏸️ متوقف', color: '#94A3B8', bg: 'rgba(148,163,184,0.16)' }
      };

      sectionHtml = `
        <div class="kpi-grid">
          <div class="kpi-card kpi-amber"><div class="kpi-num">${pendingAdsCount}</div><div class="kpi-label">طلبات بانتظار المراجعة (مهلة ساعة)</div></div>
          <div class="kpi-card kpi-green"><div class="kpi-num">${approvedAds.length}</div><div class="kpi-label">إعلانات نشطة حالياً</div></div>
          <div class="kpi-card kpi-teal"><div class="kpi-num">${totalImps.toLocaleString('ar-EG')}</div><div class="kpi-label">إجمالي المشاهدات</div></div>
          <div class="kpi-card kpi-slate"><div class="kpi-num">${totalClicks.toLocaleString('ar-EG')}</div><div class="kpi-label">إجمالي النقرات</div></div>
        </div>

        <div class="filter-strip">
          ${[
            { id: 'pending', label: `⏳ بانتظار الموافقة (${pendingAdsCount})` },
            { id: 'approved', label: `✅ منشور (${approvedAds.length})` },
            { id: 'rejected', label: `❌ مرفوض (${rejectedAds.length})` },
            { id: 'paused', label: '⏸️ متوقف' },
            { id: 'all', label: `الكل (${allAds.length})` }
          ].map((f) => `<button class="filter-pill ${ad.adFilter === f.id ? 'active' : ''}" onclick="SiyanatiApp.adminSetAdFilter('${f.id}')">${f.label}</button>`).join('')}
        </div>

        <div class="ticket-list">
          ${filteredAds.length === 0 ? `
            <div class="empty-state">
              <div class="empty-icon">📢</div>
              <h3>لا توجد طلبات إعلانات في هذا القسم حالياً</h3>
              <p>أي إعلان ممول يُرسل من بوابة «أعلن معنا» يظهر هنا فوراً بكامل بياناته وإيصال السداد لقبوله أو رفضه خلال ساعة.</p>
            </div>
          ` : filteredAds.map((item) => {
            const sb = stMap[item.status] || stMap.pending;
            const pkg = DB.getAdPackage(item.packageId);
            const ctaDef = DB.AD_CTA_TYPES.find((c) => c.id === item.ctaType) || DB.AD_CTA_TYPES[0];
            const audDef = DB.AD_AUDIENCES.find((u) => u.id === item.targetAudience) || DB.AD_AUDIENCES[0];
            const sla = item.status === 'pending' ? formatSlaElapsedAr(item.createdAt) : null;
            const wa = Receipt.normalizePhone(item.advertiserPhone, '20');
            return `
              <div class="card-block admin-ad-card">
                <div class="ticket-card-head">
                  <div>
                    <div class="ticket-model">${esc(item.title)} <span class="brand-pro" dir="ltr">${esc(item.adCode)}</span></div>
                    <div class="ticket-sub">المعلن: <strong>${esc(item.advertiserName)}</strong> • <span dir="ltr">${esc(item.advertiserPhone)}</span> ${item.advertiserEmail ? '• <span dir="ltr">' + esc(item.advertiserEmail) + '</span>' : ''}</div>
                  </div>
                  <span class="status-badge" style="color:${sb.color};background:${sb.bg}">${sb.label}</span>
                </div>

                ${sla ? `<div class="ad-sla-chip ${sla.overdue ? 'warn' : ''}">⏱️ ${esc(sla.text)}</div>` : ''}

                <div class="detail-box mt-10">
                  <div class="detail-row"><span>الباقة والقيمة:</span><strong>${esc(pkg.name)} (${item.durationDays || pkg.durationDays} يوم) — ${esc(Receipt.formatMoney(item.price, item.currency))}</strong></div>
                  <div class="detail-row"><span>المدة وتكرار العرض:</span><strong>${item.mediaType === 'video' ? '🎬 فيديو' : '🖼️ صورة'} • حد أقصى ${item.maxDurationSec || pkg.maxDurationSec} ثانية • ${esc(pkg.intervalLabel)}</strong></div>
                  <div class="detail-row"><span>نص الإعلان:</span><span>${esc(item.description)}</span></div>
                  ${item.promoCode ? `<div class="detail-row"><span>كود خصم VIP:</span><strong dir="ltr">${esc(item.promoCode)}</strong></div>` : ''}
                  <div class="detail-row"><span>الإجراء (CTA):</span><strong>${esc(ctaDef.label)} ← <span dir="ltr">${esc(item.ctaValue)}</span></strong></div>
                  <div class="detail-row"><span>الاستهداف:</span><span>الدولة: ${item.targetCountry === 'ALL' ? 'كل الدول' : esc(item.targetCountry)} • ${esc(audDef.label)}</span></div>
                  <div class="detail-row"><span>بيانات السداد:</span><strong>${esc(item.paymentMethod || '—')} • مرجع: <span dir="ltr">${esc(item.paymentRef || '—')}</span></strong></div>
                  <div class="detail-row"><span>تاريخ التقديم:</span><span>${esc(Receipt.formatDateTimeAr(item.createdAt))}</span></div>
                  ${item.status === 'approved' ? `<div class="detail-row"><span>الأداء والانتهاء:</span><strong>👁️ ${Number(item.impressions) || 0} • 👆 ${Number(item.clicks) || 0} • CTR ${Number(item.impressions) > 0 ? (((Number(item.clicks) || 0) / Number(item.impressions)) * 100).toFixed(1) : '0.0'}% • ينتهي ${esc(Receipt.formatDateAr(item.expiresAt))}</strong></div>` : ''}
                  ${item.reviewNote ? `<div class="detail-row"><span>قرار المراجعة:</span><span>${esc(item.reviewNote)} ${item.reviewedBy ? '(' + esc(item.reviewedBy) + ')' : ''}</span></div>` : ''}
                </div>

                ${(item.image || item.receiptImage || item.videoMediaId || item.videoUrl) ? `
                  <div class="ad-media-review-row mt-10">
                    ${(item.mediaType === 'video' && (item.videoMediaId || item.videoUrl)) ? `<div class="ad-review-img-box"><span>🎬 فيديو الإعلان (${item.videoDurationSec || item.maxDurationSec || pkg.maxDurationSec}s)</span><video controls playsinline class="ad-review-video" ${item.videoUrl ? `src="${esc(item.videoUrl)}"` : ''} ${item.videoMediaId ? `data-ad-media-id="${esc(item.videoMediaId)}"` : ''}></video></div>` : ''}
                    ${item.image ? `<div class="ad-review-img-box"><span>🖼️ صورة الإعلان</span><img src="${item.image}" alt="صورة الإعلان"></div>` : ''}
                    ${item.receiptImage ? `<div class="ad-review-img-box"><span>🧾 إيصال التحويل</span><img src="${item.receiptImage}" alt="إيصال التحويل"></div>` : ''}
                  </div>
                ` : ''}

                <div class="admin-shop-actions">
                  ${item.status !== 'approved' ? `<button type="button" class="btn btn-primary btn-sm" onclick="SiyanatiApp.adminApproveAd('${esc(item.id)}')">✅ قبول ونشر الإعلان</button>` : ''}
                  ${item.status === 'approved' ? `<button type="button" class="btn btn-outline btn-sm" onclick="SiyanatiApp.adminPauseAd('${esc(item.id)}')">⏸️ إيقاف مؤقت</button>` : ''}
                  ${item.status !== 'rejected' ? `<button type="button" class="btn btn-danger-outline btn-sm" onclick="SiyanatiApp.adminRejectAd('${esc(item.id)}')">❌ رفض الإعلان</button>` : ''}
                  ${wa ? `<a class="btn btn-wa btn-sm" href="https://wa.me/${wa}?text=${encodeURIComponent(item.status === 'approved' ? `مرحباً ${item.advertiserName}، يسعدنا إبلاغكم بقبول ونشر إعلانكم الممول (${item.adCode}) على منصة صيانتي ✅` : `مرحباً ${item.advertiserName}، بخصوص طلب إعلانكم الممول (${item.adCode}) على منصة صيانتي: ${item.reviewNote || 'قيد المراجعة'}`)}" target="_blank" rel="noopener">💬 واتساب المعلن</a>` : ''}
                  <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.adminDeleteAd('${esc(item.id)}')">🗑️ حذف</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    // ===== SECTION 5: REQUESTS & COMPLAINTS (الطلبات والشكاوي من جميع المستخدمين) =====
    else if (ad.subTab === 'support') {
      const sq = String(ad.supportSearch || '').trim().toLowerCase();
      const sf = ad.supportFilter || 'open';
      const filteredReqs = allSupportReqs.filter((r) => {
        if (sf !== 'all' && r.status !== sf) return false;
        if (sq) {
          const hay = `${r.reqCode} ${r.senderName} ${r.senderPhone} ${r.senderEmail} ${r.subject} ${r.message} ${r.shopOrTicketRef || ''}`.toLowerCase();
          if (!hay.includes(sq)) return false;
        }
        return true;
      });
      const roleArMap = { owner: 'صاحب محل', tech: 'فني صيانة', customer: 'عميل', advertiser: 'معلن', guest: 'زائر' };

      sectionHtml = `
        <div class="kpi-grid">
          <div class="kpi-card kpi-teal"><div class="kpi-num">${allSupportReqs.length}</div><div class="kpi-label">إجمالي الطلبات والشكاوي</div></div>
          <div class="kpi-card kpi-amber"><div class="kpi-num">${allSupportReqs.filter((r) => r.status === 'open').length}</div><div class="kpi-label">قيد المراجعة (جديد)</div></div>
          <div class="kpi-card kpi-slate"><div class="kpi-num">${allSupportReqs.filter((r) => r.status === 'in_progress').length}</div><div class="kpi-label">جاري المعالجة</div></div>
          <div class="kpi-card kpi-green"><div class="kpi-num">${allSupportReqs.filter((r) => r.status === 'resolved' || r.status === 'closed').length}</div><div class="kpi-label">تم الحل والرد</div></div>
        </div>

        <div class="search-bar-wrap">
          <input type="search" id="admin-support-search" class="search-input" placeholder="ابحث بكود الطلب REQ-، الاسم، الموبايل، أو موضوع الشكوى..." value="${esc(ad.supportSearch)}" oninput="SiyanatiApp.adminSupportSearch(this.value)">
        </div>

        <div class="filter-strip">
          ${[
            { id: 'open', label: `جديد (${allSupportReqs.filter((r) => r.status === 'open').length})` },
            { id: 'in_progress', label: `جاري المعالجة (${allSupportReqs.filter((r) => r.status === 'in_progress').length})` },
            { id: 'resolved', label: `تم الحل (${allSupportReqs.filter((r) => r.status === 'resolved').length})` },
            { id: 'all', label: `الكل (${allSupportReqs.length})` }
          ].map((f) => `<button type="button" class="filter-pill ${sf === f.id ? 'active' : ''}" onclick="SiyanatiApp.adminSetSupportFilter('${f.id}')">${f.label}</button>`).join('')}
        </div>

        <div class="ticket-list">
          ${filteredReqs.length === 0 ? `
            <div class="empty-state">
              <div class="empty-icon">📩</div>
              <h3>لا توجد طلبات أو شكاوى في هذا القسم حالياً</h3>
              <p>أي طلب أو شكوى يرسلها أي عميل أو صاحب محل أو فني أو معلن ستظهر هنا فوراً مع إمكانية الرد المباشر ومزامنتها سحابياً.</p>
            </div>
          ` : filteredReqs.map((r) => {
            const st = DB.SUPPORT_STATUSES[r.status] || DB.SUPPORT_STATUSES.open;
            const tp = DB.SUPPORT_TYPES.find((x) => x.id === r.type) || DB.SUPPORT_TYPES[0];
            const wa = Receipt.normalizePhone(r.senderPhone, '20');
            return `
              <div class="card-block admin-shop-card">
                <div class="ticket-card-head">
                  <div>
                    <div class="ticket-model">${esc(r.subject)} <span class="brand-pro" dir="ltr">${esc(r.reqCode)}</span></div>
                    <div class="ticket-sub">${esc(tp.label)} • ${esc(r.senderName)} (${roleArMap[r.senderRole] || 'مستخدم'}) • <span dir="ltr">${esc(r.senderPhone || '—')}</span> ${r.senderEmail ? '• <span dir="ltr">' + esc(r.senderEmail) + '</span>' : ''}</div>
                  </div>
                  <span class="status-badge" style="color:${st.color};background:${st.bg}">${esc(st.label)}</span>
                </div>
                <div class="detail-box mt-10">
                  <div class="detail-row"><span>تاريخ الإرسال:</span><strong>${esc(Receipt.formatDateTimeAr(r.createdAt))}</strong></div>
                  ${r.shopOrTicketRef ? `<div class="detail-row"><span>المرجع (محل / إيصال):</span><strong dir="ltr">${esc(r.shopOrTicketRef)}</strong></div>` : ''}
                  <div class="detail-row"><span>التفاصيل:</span><span>${esc(r.message)}</span></div>
                </div>
                <form onsubmit="SiyanatiApp.adminReplySupportRequest(event, '${esc(r.id)}')" class="mt-10">
                  <div class="form-grid">
                    <div class="field">
                      <label>تحديث الحالة</label>
                      <select name="status">
                        <option value="open" ${r.status === 'open' ? 'selected' : ''}>⏳ قيد المراجعة</option>
                        <option value="in_progress" ${r.status === 'in_progress' ? 'selected' : ''}>🔧 جاري المعالجة</option>
                        <option value="resolved" ${r.status === 'resolved' ? 'selected' : ''}>✅ تم الحل والرد</option>
                        <option value="closed" ${r.status === 'closed' ? 'selected' : ''}>🔒 مغلق</option>
                      </select>
                    </div>
                    <div class="field">
                      <label>رد إدارة صيانتي الرسمي (يظهر للمستخدم فوراً)</label>
                      <input type="text" name="adminReply" value="${esc(r.adminReply || '')}" placeholder="اكتب ردك الرسمي هنا...">
                    </div>
                  </div>
                  <div class="admin-shop-actions">
                    <button type="submit" class="btn btn-primary btn-sm">✅ حفظ الرد وتحديث الحالة</button>
                    ${wa ? `<a class="btn btn-wa btn-sm" href="https://wa.me/${wa}?text=${encodeURIComponent(`مرحباً ${r.senderName}، بخصوص طلبك/شكواك (${r.reqCode}) على منصة صيانتي:`)}" target="_blank" rel="noopener">💬 واتساب</a>` : ''}
                    <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.adminDeleteSupportRequest('${esc(r.id)}')">🗑️ حذف</button>
                  </div>
                </form>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    return `${topShell}${sectionHtml}</div>`;
  }

  // ==================== LAUNCH ONBOARDING & 4-CARD WELCOME SCREEN ====================
  function renderOnboarding() {
    const ob = state.onboarding;
    const isDark = (document.documentElement.getAttribute('data-theme') || 'dark') === 'dark';
    const langBtnLabel = (I18n && I18n.isEn()) ? 'عربي' : 'EN';

    const activeProf = DB.getCountryProfile(ob.countryIso || (state.settings && state.settings.countryIso) || 'EG');
    const topBar = `
      <div class="ob-topbar">
        ${ob.step !== 'welcome'
          ? `<button type="button" class="ob-back-btn" onclick="SiyanatiApp.obBack()">→ رجوع</button>`
          : `<select class="ob-country-select" onchange="SiyanatiApp.changeShopCountry(this.value)" title="تحديد الدولة والعملة">
              ${Object.values(DB.COUNTRY_PROFILES).map((cp) => `<option value="${cp.code}" ${activeProf.code === cp.code ? 'selected' : ''}>${cp.flag} ${cp.name} (${cp.currency})</option>`).join('')}
            </select>`}
        <div class="ob-topbar-right">
          <button type="button" class="icon-pill support-pill" onclick="SiyanatiApp.openSupportModal()" title="الطلبات والشكاوي / Requests & Complaints">📩 الشكاوى</button>
          <button type="button" class="icon-pill gemini-pill" onclick="SiyanatiApp.openGemini()" title="مساعد جيمناي المجاني / Free Gemini Guide">✨ Gemini</button>
          <button type="button" class="icon-pill lang-pill" onclick="SiyanatiApp.toggleLanguage()" title="تغيير اللغة / Switch Language">${langBtnLabel}</button>
          <button type="button" class="icon-pill" onclick="SiyanatiApp.toggleTheme()" title="تبديل المظهر">${isDark ? '☀️' : '🌙'}</button>
        </div>
      </div>
    `;

    if (ob.step === 'welcome') {
      return `
        <div class="ob-wrap">
          ${topBar}
          <div class="ob-hero">
            <img src="./assets/icon.svg" alt="صيانتي" class="ob-logo" onclick="SiyanatiApp.onBrandLogoTap()" title="صيانتي">
            <div class="ob-brand">صيانتي</div>
            <h1>نظام إدارة مراكز الصيانة ومتابعة الأجهزة لحظياً</h1>
            <p>اختر صفتك للبدء في استخدام منصة صيانتي</p>
          </div>

          <div class="ob-roles ob-roles-4">
            <button type="button" class="ob-role-card primary-role" onclick="SiyanatiApp.obRequireAuth('owner')">
              <div class="ob-role-icon">🏪</div>
              <div class="ob-role-body">
                <strong>أنا صاحب محل / مركز صيانة</strong>
                <span>تسجيل محلك، إدارة المخزن والبيع، إصدار الإيصالات، حساب صافي الربح، وإدارة الفنيين</span>
              </div>
              <span class="ob-arrow">←</span>
            </button>

            <button type="button" class="ob-role-card" onclick="SiyanatiApp.obRequireAuth('tech')">
              <div class="ob-role-icon">🔧</div>
              <div class="ob-role-body">
                <strong>أنا فني صيانة</strong>
                <span>تسجيل الدخول بحساب معتمد من صاحب المحل وكود المحل لإدارة الورشة</span>
              </div>
              <span class="ob-arrow">←</span>
            </button>

            <button type="button" class="ob-role-card" onclick="SiyanatiApp.obRequireAuth('customer')">
              <div class="ob-role-icon">⏱️</div>
              <div class="ob-role-body">
                <strong>أنا عميل — أتابع جهازي وأتصفح المحلات</strong>
                <span>اختيار المحل المناسب للشراء أو المتابعة مع باقات اقتصادية وتوصيات ذكية</span>
              </div>
              <span class="ob-arrow">←</span>
            </button>

            <button type="button" class="ob-role-card ad-role-card" onclick="SiyanatiApp.obRequireAuth('advertiser')">
              <div class="ob-role-icon">📢</div>
              <div class="ob-role-body">
                <strong>أعلن معنا — إنشاء إعلان ممول</strong>
                <span>روّج لنشاطك أو منتجاتك بصور أو فيديو بباقات تلقائية واعتماد رسمي خلال ساعة بحد أقصى</span>
              </div>
              <span class="ob-arrow">←</span>
            </button>
          </div>

          <div class="ob-highlights">
            <span>✓ يعمل بدون إنترنت</span>
            <span>✓ مساعد Gemini AI للجميع</span>
            <span>✓ استلام وتسليم موثّق</span>
            <span>✓ باقات عملاء اقتصادية</span>
          </div>

          <div class="ob-discreet-footer">
            <span>منصة صيانتي © 2026</span>
            <button type="button" class="ob-dev-stealth-btn" onclick="SiyanatiApp.openAdminLogin()" title="بوابة الإدارة" aria-label="بوابة الإدارة">🔐</button>
          </div>
        </div>
      `;
    }

    if (ob.step === 'role_auth') {
      const roleMetaMap = {
        owner: { icon: '🏪', title: 'واجهة صاحب المحل / المركز', sub: 'سجّل دخولك أو أنشئ حساباً جديداً بإدخال كافة بياناتك وبيانات المحل للبدء.' },
        tech: { icon: '🔧', title: 'واجهة فني الصيانة', sub: 'سجّل دخولك باستخدام كود المحل والحساب الذي أنشأه لك صاحب المحل.' },
        customer: { icon: '⏱️', title: 'واجهة العميل والمتابعة والتسوق', sub: 'سجّل دخولك أو أنشئ حساباً جديداً لمتابعة أجهزتك والشراء وتفعيل التوصيات الذكية.' },
        advertiser: { icon: '📢', title: 'واجهة الإعلانات الممولة', sub: 'سجّل دخولك أو أنشئ حساباً جديداً لإنشاء إعلانك الممول ومتابعة اعتماده.' }
      };
      const rm = roleMetaMap[ob.authRole] || roleMetaMap.customer;
      const isTech = ob.authRole === 'tech';
      const isOwner = ob.authRole === 'owner';
      const isForgot = ob.authMode === 'forgot';
      const isReg = !isTech && !isForgot && ob.authMode === 'register';

      if (isForgot) {
        return `
          <div class="ob-wrap">
            ${topBar}
            <div class="ob-card auth-gate-card">
              <div class="auth-role-pill">${rm.icon} ${esc(rm.title)}</div>
              <h2>🔑 استعادة وتغيير كلمة المرور</h2>
              <p class="muted-note">
                ${isTech
                  ? 'يمكن للفني استعادة كلمة مرور حسابه الشخصي فقط بالتحقق من كود المحل وبياناته المسجلة، كما يملك <strong>صاحب المحل فقط</strong> صلاحية تغيير كلمة مرور الفني من الإعدادات.'
                  : 'أدخل بريدك الإلكتروني ورقم موبايلك المسجلين للتحقق من هويتك وتعيين كلمة مرور جديدة فوراً.'}
              </p>
              ${ob.authError ? `<div class="auth-error-box">⚠️ ${esc(ob.authError)}</div>` : ''}
              <form onsubmit="SiyanatiApp.obSubmitForgotPassword(event)" autocomplete="off">
                ${isTech ? `
                  <div class="field">
                    <label>كود المحل المعتمد *</label>
                    <input type="text" name="shopCode" required dir="ltr" placeholder="SH-1001" value="${esc((state.settings && state.settings.shopCode) || '')}">
                  </div>
                  <div class="field">
                    <label>البريد الإلكتروني أو رقم موبايل الفني المسجّل *</label>
                    <input type="text" name="identifier" required dir="ltr" placeholder="tech@shop.com / 010xxxxxxxx">
                  </div>
                  <div class="field">
                    <label>اسم الفني المسجّل *</label>
                    <input type="text" name="name" required minlength="2" placeholder="اكتب اسمك كما سجّله صاحب المحل">
                  </div>
                ` : `
                  <div class="field">
                    <label>البريد الإلكتروني المسجّل *</label>
                    <input type="email" name="email" required dir="ltr" placeholder="name@example.com">
                  </div>
                  <div class="field">
                    <label>رقم الموبايل المسجّل *</label>
                    <input type="tel" name="phone" required dir="ltr" placeholder="010xxxxxxxx">
                  </div>
                `}
                <div class="field">
                  <label>كلمة المرور الجديدة (6 أحرف أو أرقام على الأقل) *</label>
                  <div class="pass-input-wrap">
                    <input type="${ob.authShowPass ? 'text' : 'password'}" name="newPassword" required minlength="6" dir="ltr" autocomplete="new-password" placeholder="أدخل كلمة المرور الجديدة">
                    <button type="button" class="pass-eye-btn" onclick="SiyanatiApp.obToggleAuthPass()" aria-label="إظهار أو إخفاء كلمة المرور">${ob.authShowPass ? '🙈' : '👁️'}</button>
                  </div>
                </div>
                <div class="field">
                  <label>تأكيد كلمة المرور الجديدة *</label>
                  <input type="${ob.authShowPass ? 'text' : 'password'}" name="confirmNewPassword" required minlength="6" dir="ltr" autocomplete="new-password" placeholder="أعد كتابة كلمة المرور الجديدة">
                </div>
                <button type="submit" class="btn btn-primary btn-lg btn-block">✅ تعيين كلمة المرور الجديدة</button>
              </form>
              <div class="auth-switch-row">
                <button type="button" class="auth-link-btn" onclick="SiyanatiApp.obSetAuthMode('login')">← العودة لشاشة تسجيل الدخول</button>
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="ob-wrap">
          ${topBar}
          <div class="ob-card auth-gate-card ${isOwner && isReg ? 'owner-reg-wide' : ''}">
            <div class="auth-role-pill">${rm.icon} ${esc(rm.title)}</div>
            <h2>${isTech ? 'تسجيل دخول الفني المعتمد' : (isReg ? (isOwner ? 'إنشاء حساب صاحب محل وتسجيل المركز' : 'إنشاء حساب جديد') : 'تسجيل الدخول إلى حسابك')}</h2>
            <p class="muted-note">${esc(rm.sub)}</p>

            ${isTech ? `
              <div class="ad-sla-confirm-note" style="margin:10px 0 14px">
                <strong>🔒 تنبيه هام للفنيين:</strong> لا يمكن للفني إنشاء حساب جديد بنفسه. يجب أن يقوم <strong>صاحب المحل</strong> بإنشاء حسابك من داخل «إعدادات المحل ← إدارة حسابات الفنيين» وتزويدك بكود المحل وبيانات الدخول.
              </div>
            ` : `
              <div class="auth-mode-tabs">
                <button type="button" class="auth-mode-tab ${!isReg ? 'active' : ''}" onclick="SiyanatiApp.obSetAuthMode('login')">🔑 لديّ حساب — تسجيل الدخول</button>
                <button type="button" class="auth-mode-tab ${isReg ? 'active' : ''}" onclick="SiyanatiApp.obSetAuthMode('register')">✨ إنشاء حساب جديد</button>
              </div>
            `}

            ${ob.authError ? `<div class="auth-error-box">⚠️ ${esc(ob.authError)}</div>` : ''}

            <form onsubmit="SiyanatiApp.obSubmitRoleAuth(event)" autocomplete="on">
              ${isReg ? `
                ${isOwner ? '<div class="auth-section-divider">1. البيانات الشخصية لصاحب المحل (مطلوبة)</div>' : ''}
                <div class="field">
                  <label>${isOwner ? 'اسم صاحب المحل بالكامل *' : 'الاسم الكامل *'}</label>
                  <input type="text" name="name" required minlength="2" placeholder="اكتب اسمك الكامل">
                </div>
                <div class="form-grid">
                  <div class="field">
                    <label>رقم الموبايل / واتساب *</label>
                    <input type="tel" name="phone" required dir="ltr" placeholder="010xxxxxxxx">
                  </div>
                  <div class="field">
                    <label>البريد الإلكتروني *</label>
                    <input type="email" name="email" required dir="ltr" placeholder="name@example.com">
                  </div>
                </div>

                ${isOwner ? `
                  <div class="auth-section-divider">2. بيانات المحل الأساسية (مطلوبة لإدراج المحل)</div>
                  <div class="form-grid">
                    <div class="field">
                      <label>الدولة والعملة *</label>
                      <select name="countryPreset" onchange="SiyanatiApp.obSelectCountry(this.value)">
                        ${Object.values(DB.COUNTRY_PROFILES).map((cp) => `<option value="${cp.code}" ${(ob.countryIso || 'EG') === cp.code ? 'selected' : ''}>${cp.flag} ${cp.name} (${cp.currency})</option>`).join('')}
                      </select>
                    </div>
                    <div class="field">
                      <label>اسم المحل أو المركز *</label>
                      <input type="text" name="shopName" required minlength="2" placeholder="مثال: مركز النخبة للصيانة">
                    </div>
                  </div>
                  <div class="form-grid">
                    <div class="field">
                      <label>المدينة والمنطقة والعنوان التفصيلي *</label>
                      <input type="text" name="address" required minlength="3" placeholder="مثال: القاهرة - مدينة نصر - شارع عباس العقاد">
                    </div>
                    <div class="field">
                      <label>مواعيد العمل *</label>
                      <input type="text" name="workingHours" required placeholder="مثال: يومياً 10 ص - 11 م" value="يومياً 10 ص - 11 م">
                    </div>
                  </div>
                  <div class="field">
                    <label>الرقم السري لصاحب المحل (PIN لحماية الأرباح عن الفنيين — 4 إلى 8 أرقام) *</label>
                    <input type="password" name="ownerPin" required dir="ltr" minlength="4" maxlength="8" placeholder="مثال: 1234">
                  </div>

                  <div class="optional-docs-box" style="margin-bottom:12px">
                    <div class="optional-docs-head">
                      <strong>3. بيانات المحل الرسمية (اختيارية)</strong>
                      <span class="mini-pill">اختياري — يمكنك تركها فارغة الآن</span>
                    </div>
                    <div class="form-grid">
                      <div class="field">
                        <label>رقم السجل التجاري (اختياري)</label>
                        <input type="text" name="commercialReg" dir="ltr" placeholder="اختياري">
                      </div>
                      <div class="field">
                        <label>رقم البطاقة الضريبية (اختياري)</label>
                        <input type="text" name="taxCard" dir="ltr" placeholder="اختياري">
                      </div>
                    </div>
                    <div class="field" style="margin-bottom:0">
                      <label>رقم الترخيص البلدي / النشاط (اختياري)</label>
                      <input type="text" name="businessLicense" dir="ltr" placeholder="اختياري">
                    </div>
                  </div>
                ` : ''}
              ` : `
                ${isTech ? `
                  <div class="field">
                    <label>كود المحل المعتمد *</label>
                    <input type="text" name="shopCode" required dir="ltr" placeholder="SH-1001" value="${esc((state.settings && state.settings.shopCode) || '')}">
                  </div>
                ` : ''}
                <div class="field">
                  <label>${isTech ? 'البريد الإلكتروني أو رقم موبايل الفني *' : 'البريد الإلكتروني أو رقم الموبايل *'}</label>
                  <input type="text" name="identifier" required dir="ltr" placeholder="name@example.com / 010xxxxxxxx">
                </div>
              `}

              <div class="field">
                <label>${isReg ? 'كلمة المرور (6 أحرف أو أرقام على الأقل) *' : 'كلمة المرور *'}</label>
                <div class="pass-input-wrap">
                  <input type="${ob.authShowPass ? 'text' : 'password'}" name="password" required minlength="6" dir="ltr" autocomplete="${isReg ? 'new-password' : 'current-password'}" placeholder="أدخل كلمة المرور">
                  <button type="button" class="pass-eye-btn" onclick="SiyanatiApp.obToggleAuthPass()" aria-label="إظهار أو إخفاء كلمة المرور">${ob.authShowPass ? '🙈' : '👁️'}</button>
                </div>
              </div>

              ${isReg ? `
                <div class="field">
                  <label>تأكيد كلمة المرور *</label>
                  <input type="${ob.authShowPass ? 'text' : 'password'}" name="confirmPassword" required minlength="6" dir="ltr" autocomplete="new-password" placeholder="أعد كتابة كلمة المرور">
                </div>
              ` : `
                <div class="forgot-pass-row">
                  <button type="button" class="auth-link-btn" onclick="SiyanatiApp.obSetAuthMode('forgot')">🔑 نسيت كلمة المرور؟ استعادة الحساب</button>
                </div>
              `}

              <button type="submit" class="btn btn-primary btn-lg btn-block">
                ${isTech ? 'تسجيل دخول الفني للورشة ←' : (isReg ? (isOwner ? 'إنشاء الحساب وتسجيل المحل ←' : 'إنشاء الحساب والدخول ←') : 'تسجيل الدخول والمتابعة ←')}
              </button>
            </form>

            ${!isTech ? `
              <div class="auth-switch-row">
                ${isReg
                  ? `<span>لديك حساب بالفعل؟</span> <button type="button" class="auth-link-btn" onclick="SiyanatiApp.obSetAuthMode('login')">تسجيل الدخول الآن</button>`
                  : `<span>مستخدم جديد؟</span> <button type="button" class="auth-link-btn" onclick="SiyanatiApp.obSetAuthMode('register')">إنشاء حساب جديد مجاناً</button>`}
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    if (ob.step === 'shop_phone') {
      return `
        <div class="ob-wrap">
          ${topBar}
          <div class="ob-step-indicator">
            <span class="active">1. الحساب</span>
            <span>2. بيانات المحل</span>
            <span>3. الباقة</span>
          </div>
          <div class="ob-card">
            <h2>إنشاء حساب مركز الصيانة</h2>
            <p class="muted-note">اختر دولتك وأدخل رقم موبايل المحل (واتساب) للتواصل مع عملائك وطباعته على الإيصالات.</p>
            <form onsubmit="SiyanatiApp.obSubmitPhone(event)">
              <div class="field">
                <label>الدولة والعملة</label>
                <select name="countryPreset" onchange="SiyanatiApp.obSelectCountry(this.value)">
                  ${Object.values(DB.COUNTRY_PROFILES).map((cp) => `<option value="${cp.code}" ${(ob.countryIso || 'EG') === cp.code ? 'selected' : ''}>${cp.flag} ${cp.name} (${cp.dial ? '+' + cp.dial + ' — ' : ''}${cp.currency})</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label>رقم الموبايل / واتساب المحل *</label>
                <input type="tel" name="phone" required dir="ltr" placeholder="أدخل رقم الموبايل" value="${esc(ob.phone)}">
              </div>
              <button type="submit" class="btn btn-primary btn-lg btn-block">التالي: بيانات المحل ←</button>
            </form>
          </div>
        </div>
      `;
    }

    if (ob.step === 'shop_setup') {
      return `
        <div class="ob-wrap">
          ${topBar}
          <div class="ob-step-indicator">
            <span class="done">✓ الحساب</span>
            <span class="active">2. بيانات المحل</span>
            <span>3. الباقة</span>
          </div>
          <div class="ob-card">
            <h2>جهّز بطاقة محلك</h2>
            <p class="muted-note">ستظهر هذه البيانات تلقائياً على إيصالات الصيانة، وفي دليل المحلات، ورسائل واتساب.</p>
            <form onsubmit="SiyanatiApp.obSubmitShopSetup(event)">
              <div class="field">
                <label>اسم المحل أو المركز *</label>
                <input type="text" name="shopName" required placeholder="اكتب اسم محلك أو مركزك" value="${esc(ob.shopName || (state.settings ? state.settings.shopName : ''))}">
              </div>
              <div class="field">
                <label>المنطقة والعنوان *</label>
                <input type="text" name="address" required placeholder="المدينة - الحي - الشارع" value="${esc(ob.address || (state.settings ? state.settings.address : ''))}">
              </div>
              <div class="field">
                <label>الرقم السري لصاحب المحل (لحماية الأرباح عن الفنيين) *</label>
                <input type="password" name="ownerPin" required dir="ltr" minlength="4" maxlength="8" placeholder="4 إلى 8 أرقام" value="${esc(ob.ownerPin || '')}">
              </div>
              <button type="submit" class="btn btn-primary btn-lg btn-block">التالي: اختيار الباقة ←</button>
            </form>
          </div>
        </div>
      `;
    }

    if (ob.step === 'shop_plan') {
      const cIso = ob.countryIso || (state.settings && state.settings.countryIso) || 'EG';
      const prof = DB.getCountryProfile(cIso);
      const cur = ob.currency || prof.currency;
      const isYearly = ob.billingCycle === 'yearly';
      const plans = ['free', 'shop', 'center'].map((pid) => {
        const pl = DB.PLANS_CATALOG[pid];
        const pricing = DB.getPlanPricing(pid, cIso);
        const price = pid === 'free'
          ? `0 ${cur} / للأبد`
          : (isYearly
            ? `${pricing.yearly.toLocaleString('ar-EG')} ${cur} / سنة (شهر مجاناً)`
            : `${pricing.monthly.toLocaleString('ar-EG')} ${cur} / شهر`);
        const desc = pid === 'free'
          ? 'من 1 حتى 30 جهاز شهرياً • المخزن غير المعروض للبيع مجاناً • فرع واحد'
          : (pid === 'shop'
            ? 'حتى 300 جهاز + متجر البضاعة المعروضة للبيع (30 صنف) + 3 فروع + عمولات (3 فنيين) — تفعيل تلقائي بعد السداد'
            : 'أجهزة غير محدودة (∞) + فروع ومخزن وعمولات غير محدودة (∞) + Excel — تفعيل تلقائي بعد السداد');
        return { id: pid, name: pl.name, price, desc, popular: pl.popular };
      });
      return `
        <div class="ob-wrap">
          ${topBar}
          <div class="ob-step-indicator">
            <span class="done">✓ الحساب</span>
            <span class="done">✓ بيانات المحل</span>
            <span class="active">3. الباقة</span>
          </div>
          <div class="ob-card">
            <h2>اختر باقتك للبدء</h2>
            <p class="muted-note">اختر الباقة المجانية للبدء فوراً، أو اختر باقة مدفوعة (شهري أو سنوي بشهر مجاناً 🎁) — <strong>لا تتفعّل الباقات المدفوعة إلا بعد السداد وتتفعّل تلقائياً في نفس اللحظة</strong>.</p>
            <div class="billing-toggle-wrap" style="margin:10px 0 14px">
              <button type="button" class="billing-opt ${!isYearly ? 'active' : ''}" onclick="SiyanatiApp.obSetBillingCycle('monthly')">اشتراك شهري</button>
              <button type="button" class="billing-opt ${isYearly ? 'active' : ''}" onclick="SiyanatiApp.obSetBillingCycle('yearly')">اشتراك سنوي <span class="billing-badge">شهر مجاناً 🎁</span></button>
            </div>
            <div class="ob-plan-list">
              ${plans.map((pl) => `
                <button type="button" class="ob-plan-item ${ob.plan === pl.id ? 'selected' : ''}" onclick="SiyanatiApp.obSelectPlan('${pl.id}')">
                  <div class="ob-plan-top">
                    <strong>${pl.name} ${pl.popular ? '<span class="brand-pro">الأكثر طلباً</span>' : ''}</strong>
                    <span class="ob-plan-price">${pl.price}</span>
                  </div>
                  <div class="exp-meta">${pl.desc}</div>
                </button>
              `).join('')}
            </div>

            <button type="button" class="btn btn-primary btn-lg btn-block mt-10" onclick="SiyanatiApp.obFinishShop()">
              ${ob.plan === 'free' ? '🚀 بدء التشغيل على الباقة المجانية' : '💳 الانتقال للسداد والتفعيل التلقائي ←'}
            </button>
          </div>
        </div>
      `;
    }

    if (ob.step === 'tech_login') {
      const techs = (state.settings && Array.isArray(state.settings.technicians)) ? state.settings.technicians : [];
      return `
        <div class="ob-wrap">
          ${topBar}
          <div class="ob-card">
            <h2>دخول فني الصيانة 🔧</h2>
            <p class="muted-note">أدخل كود المحل التسلسلي الذي استلمته من مدير المحل واسمك للدخول لورشة الصيانة. (الأرباح والموردين مخفية تماماً عن الفني).</p>
            <form onsubmit="SiyanatiApp.obSubmitTech(event)">
              <div class="field">
                <label>كود المحل *</label>
                <input type="text" name="shopCode" required dir="ltr" placeholder="SH-1001">
              </div>
              <div class="field">
                <label>اسم الفني *</label>
                ${techs.length
                  ? `<select name="techName">${techs.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}</select>`
                  : `<input type="text" name="techName" required placeholder="اكتب اسمك">`
                }
              </div>
              <button type="submit" class="btn btn-primary btn-lg btn-block">دخول لورشة الصيانة ←</button>
            </form>
          </div>
        </div>
      `;
    }

    return '';
  }

  function render() {
    const main = document.getElementById('app-main');
    if (!main || !state.settings) return;
    if (state.admin.view !== 'closed') {
      main.innerHTML = renderAdminPortal();
      hydrateAdVideos(main);
      if (I18n) I18n.applyToDom(main);
      renderSponsoredAdWidget();
      return;
    }
    if (state.onboarding.active) {
      main.innerHTML = renderOnboarding();
      if (I18n) I18n.applyToDom(main);
      renderSponsoredAdWidget();
      return;
    }
    if (state.tab === 'home') main.innerHTML = renderHome();
    else if (state.tab === 'new') {
      main.innerHTML = renderTicketForm();
      initPatternInForm();
    }
    else if (state.tab === 'finance') {
      if (state.role === 'tech') {
        state.tab = 'home';
        updateHeaderAndNav();
        main.innerHTML = renderHome();
      } else {
        main.innerHTML = renderFinance();
      }
    }
    else if (state.tab === 'customers') main.innerHTML = renderCustomers();
    else if (state.tab === 'settings') main.innerHTML = renderSettings();
    else if (state.tab === 'portal') main.innerHTML = renderCustomerPortal();
    else if (state.tab === 'ads') main.innerHTML = renderAdPortal();
    tickAllCountdowns();
    hydrateAdVideos(main);
    if (I18n) I18n.applyToDom(main);
    renderSponsoredAdWidget();
  }

  // ==================== USER ACTIONS ====================
  const actions = {
    setTab,
    onSearch(val) {
      state.searchQuery = val;
      const listContainer = document.querySelector('.ticket-list');
      if (listContainer) {
        render();
        const inp = document.getElementById('home-search');
        if (inp) {
          inp.focus();
          try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
        }
      }
    },
    setFilter(f) {
      state.statusFilter = f;
      render();
    },
    setFinanceSubTab(sub) {
      if (state.role === 'tech') {
        showToast('قائمة الأرباح والموردين متاحة لصاحب المحل فقط', 'warn');
        return;
      }
      state.financeSubTab = sub;
      state.activeSupplierId = null;
      render();
    },
    addSupplier(e) {
      e.preventDefault();
      if (state.role === 'tech') return;
      const fd = new FormData(e.target);
      const opening = Number(fd.get('openingBalance')) || 0;
      const txs = opening > 0
        ? [{ id: 'st_open_' + Date.now(), type: 'purchase', amount: opening, note: 'رصيد افتتاحي سابق', date: new Date().toISOString().slice(0, 10) }]
        : [];
      DB.saveSupplier({
        name: String(fd.get('name') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        specialty: String(fd.get('specialty') || '').trim(),
        transactions: txs
      });
      render();
      showToast('تم إضافة المورد بنجاح 🏪', 'ok');
    },
    openSupplierDetail(id) {
      if (state.role === 'tech') return;
      state.activeSupplierId = id;
      render();
    },
    closeSupplierDetail() {
      state.activeSupplierId = null;
      render();
    },
    addSupplierTx(e, supplierId) {
      e.preventDefault();
      if (state.role === 'tech') return;
      const fd = new FormData(e.target);
      DB.addSupplierTransaction(supplierId, {
        type: String(fd.get('type') || 'purchase'),
        amount: Number(fd.get('amount')) || 0,
        date: String(fd.get('date') || new Date().toISOString().slice(0, 10)),
        note: String(fd.get('note') || '').trim()
      });
      render();
      showToast('تم تسجيل الحركة في حساب المورد ✅', 'ok');
    },
    deleteSupplierTx(supplierId, txId) {
      if (state.role === 'tech') return;
      if (!confirm('حذف هذه الحركة من كشف حساب المورد؟')) return;
      DB.deleteSupplierTransaction(supplierId, txId);
      render();
      showToast('تم حذف الحركة', 'info');
    },
    deleteSupplier(id) {
      if (state.role === 'tech') return;
      if (!confirm('هل أنت متأكد من حذف هذا المورد وكشف حسابه؟')) return;
      DB.deleteSupplier(id);
      state.activeSupplierId = null;
      render();
      showToast('تم حذف المورد', 'info');
    },
    copyPaymentValue(val) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(() => showToast('تم نسخ الرقم: ' + val + ' ✅', 'ok')).catch(() => {
          prompt('انسخ الرقم:', val);
        });
      } else {
        prompt('انسخ الرقم:', val);
      }
    },
    setInvView(v) {
      state.invView = v || 'split';
      render();
    },
    onInvSearch(val) {
      state.invSearch = val;
      render();
      const inp = document.getElementById('inv-search-inp');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
      }
    },
    syncInvRadio(inp) {
      const wrap = inp && inp.closest('.inv-split-choice');
      if (!wrap) return;
      wrap.querySelectorAll('.inv-radio-card').forEach((card) => {
        const r = card.querySelector('input[type="radio"]');
        card.classList.toggle('selected', Boolean(r && r.checked));
      });
    },
    async onInvPhotoFile(files) {
      if (!files || !files[0]) return;
      try {
        state.invDraftPhoto = await DB.compressImageFile(files[0], 640, 0.72);
        render();
        showToast('تم تجهيز صورة المنتج بنجاح 📷', 'ok');
      } catch (e) {
        showToast('تعذر قراءة الصورة', 'warn');
      }
    },
    editInventoryItem(id) {
      const item = DB.getInventory().find((x) => x.id === id);
      if (!item) return;
      state.invEditingId = item.id;
      state.invDraftPhoto = item.photo || '';
      state.invView = item.forSale ? 'for_sale' : 'internal';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    cancelEditInventory() {
      state.invEditingId = null;
      state.invDraftPhoto = '';
      render();
    },
    addInventoryItem(e) {
      e.preventDefault();
      const effPlan = getEffectivePlan();
      const fd = new FormData(e.target);
      const requestedForSale = String(fd.get('forSale') || '0') === '1';
      if (effPlan === 'free' && requestedForSale) {
        showToast('👑 قائمة البضاعة المعروضة للبيع متاحة في الباقات المدفوعة (PRO / ULTRA) فقط', 'warn');
        actions.openCheckout('shop');
        return;
      }
      const forSale = effPlan === 'free' ? false : requestedForSale;
      const isEdit = Boolean(state.invEditingId);
      const existing = isEdit ? DB.getInventory().find((x) => x.id === state.invEditingId) : null;
      if (!isEdit && effPlan === 'shop') {
        const limit = (state.settings && state.settings.proInventoryLimit) || 30;
        if (DB.getInventory().length >= limit) {
          showToast(`وصلت للحد الأقصى لمخزن PRO (${limit} صنف). رقّي إلى ULTRA لعدد غير محدود ∞!`, 'warn');
          setTab('settings');
          return;
        }
      }
      DB.saveInventoryItem({
        id: existing ? existing.id : undefined,
        name: String(fd.get('name') || '').trim(),
        category: String(fd.get('category') || 'إكسسوارات وشواحن'),
        condition: String(fd.get('condition') || 'جديد'),
        warranty: String(fd.get('warranty') || '').trim(),
        description: String(fd.get('description') || '').trim(),
        sku: String(fd.get('sku') || '').trim(),
        qty: Math.max(0, Number(fd.get('qty')) || 0),
        minQty: Math.max(0, Number(fd.get('minQty')) || 2),
        buyPrice: Math.max(0, Number(fd.get('buyPrice')) || 0),
        sellPrice: Math.max(0, Number(fd.get('sellPrice')) || 0),
        forSale,
        photo: state.invDraftPhoto || (existing ? (existing.photo || '') : '')
      });
      state.invEditingId = null;
      state.invDraftPhoto = '';
      syncCloudStorefrontSafe();
      render();
      showToast(isEdit
        ? 'تم حفظ تعديلات المنتج بنجاح ✅'
        : (forSale ? 'تم إضافة المنتج لقسم البضاعة المعروضة للبيع 🛍️' : 'تم إضافة الصنف للمخزن الداخلي غير المعروض 🔧'), 'ok');
    },
    toggleInventoryForSale(id) {
      const item = DB.getInventory().find((x) => x.id === id);
      if (!item) return;
      const nextForSale = !item.forSale;
      if (nextForSale && getEffectivePlan() === 'free') {
        showToast('👑 عرض البضاعة للبيع للعملاء متاح في الباقات المدفوعة (PRO / ULTRA) فقط', 'warn');
        actions.openCheckout('shop');
        return;
      }
      item.forSale = nextForSale;
      DB.saveInventoryItem(item);
      syncCloudStorefrontSafe();
      render();
      showToast(item.forSale ? `🛍️ تم عرض "${item.name}" للبيع للعملاء الآن` : `🔒 تم نقل "${item.name}" للبضاعة غير المعروضة (داخلي)`, 'ok');
    },
    adjustInventoryQty(id, delta) {
      const list = DB.getInventory();
      const item = list.find((x) => x.id === id);
      if (!item) return;
      item.qty = Math.max(0, (Number(item.qty) || 0) + delta);
      DB.saveInventoryItem(item);
      syncCloudStorefrontSafe();
      render();
    },
    removeInventoryItem(id) {
      if (!confirm('حذف الصنف من المخزن نهائياً؟')) return;
      DB.deleteInventoryItem(id);
      syncCloudStorefrontSafe();
      render();
      showToast('تم حذف الصنف', 'info');
    },
    openInventoryTradeModal(itemId, mode) {
      const item = DB.getInventory().find((x) => x.id === itemId);
      if (!item) return;
      const modal = document.getElementById('receipt-modal');
      if (!modal) return;
      const cur = state.settings.currency || 'ج.م';
      const isSale = mode === 'sale';
      const defaultPrice = isSale ? (Number(item.sellPrice) || 0) : (Number(item.buyPrice) || 0);
      const suppliers = DB.getSuppliers();
      modal.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-ticket-no">${isSale ? '💵 عملية بيع مباشر من المخزن' : '📥 عملية شراء / توريد بضاعة'}</div>
              <h3>${esc(item.name)}</h3>
            </div>
            <button class="modal-close" onclick="SiyanatiApp.closeReceiptModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="detail-box" style="margin-bottom:12px">
              <div class="detail-row"><span>الرصيد المتاح حالياً:</span><strong>${item.qty} قطعة</strong></div>
              <div class="detail-row"><span>القسم:</span><strong>${item.forSale ? '🛍️ معروض للبيع للعملاء' : '🔒 مخزن داخلي'}</strong></div>
              <div class="detail-row"><span>سعر الشراء المسجل:</span><strong>${esc(Receipt.formatMoney(item.buyPrice, cur))}</strong></div>
              <div class="detail-row"><span>سعر البيع المسجل:</span><strong>${esc(Receipt.formatMoney(item.sellPrice, cur))}</strong></div>
            </div>
            <form onsubmit="SiyanatiApp.submitInventoryTrade(event, '${esc(item.id)}', '${isSale ? 'sale' : 'purchase'}')">
              <div class="form-grid">
                <div class="field">
                  <label>الكمية *</label>
                  <input type="number" name="qty" id="trade-qty" min="1" ${isSale ? `max="${Math.max(1, item.qty)}"` : ''} value="1" required oninput="SiyanatiApp.updateTradePreview(${Number(item.buyPrice) || 0}, '${isSale ? 'sale' : 'purchase'}')">
                </div>
                <div class="field">
                  <label>${isSale ? `سعر بيع القطعة (${esc(cur)}) *` : `سعر شراء القطعة (${esc(cur)}) *`}</label>
                  <input type="number" name="unitPrice" id="trade-unit-price" min="0" step="any" value="${defaultPrice}" required oninput="SiyanatiApp.updateTradePreview(${Number(item.buyPrice) || 0}, '${isSale ? 'sale' : 'purchase'}')">
                </div>
              </div>

              <div class="remaining-preview" id="trade-calc-preview">
                <span>${isSale ? 'إجمالي الفاتورة للعميل:' : 'إجمالي تكلفة الشراء:'}</span>
                <strong>${esc(Receipt.formatMoney(defaultPrice, cur))}</strong>
              </div>

              <div class="form-grid">
                <div class="field">
                  <label>${isSale ? 'اسم العميل المشتري (اختياري)' : 'المورد / تاجر الجملة (اختياري)'}</label>
                  <input type="text" name="counterparty" placeholder="${isSale ? 'عميل نقدي' : 'اسم التاجر'}">
                </div>
                <div class="field">
                  <label>طريقة الدفع</label>
                  <select name="paymentMethod">
                    <option value="كاش">كاش / نقدي</option>
                    <option value="إنستا باي / محفظة">إنستا باي / محفظة</option>
                    <option value="تحويل بنكي / بطاقة">تحويل بنكي / بطاقة</option>
                    ${!isSale ? '<option value="آجل على الحساب">آجل على الحساب</option>' : ''}
                  </select>
                </div>
              </div>

              ${!isSale && suppliers.length ? `
                <div class="field">
                  <label>ربط الفاتورة بحساب مورد (اختياري — يسجل آجل في الموردين)</label>
                  <select name="supplierId">
                    <option value="">— بدون ربط بمورد —</option>
                    ${suppliers.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}
                  </select>
                </div>
              ` : ''}

              ${!isSale ? `
                <label class="check-chip" style="margin-bottom:10px;width:100%">
                  <input type="checkbox" name="recordAsExpense" value="1">
                  <span>تسجيل مبلغ الشراء كمصروف نقدي في حسابات المحل</span>
                </label>
              ` : ''}

              <div class="field">
                <label>ملاحظة (اختياري)</label>
                <input type="text" name="note" placeholder="رقم فاتورة أو ملاحظة...">
              </div>

              <button type="submit" class="btn ${isSale ? 'btn-success' : 'btn-primary'} btn-lg btn-block">
                ${isSale ? '✅ تأكيد البيع وخصم المخزن وإضافة الربح' : '📥 تأكيد الشراء وإضافة الكمية للمخزن'}
              </button>
            </form>
          </div>
        </div>
      `;
      modal.classList.add('open');
    },
    updateTradePreview(baseCost, mode) {
      const cur = state.settings.currency || 'ج.م';
      const qty = Math.max(1, Number((document.getElementById('trade-qty') || {}).value) || 1);
      const price = Math.max(0, Number((document.getElementById('trade-unit-price') || {}).value) || 0);
      const tot = qty * price;
      const box = document.getElementById('trade-calc-preview');
      if (!box) return;
      if (mode === 'sale') {
        const prof = tot - qty * (Number(baseCost) || 0);
        box.innerHTML = `<span>الإجمالي: <strong>${esc(Receipt.formatMoney(tot, cur))}</strong></span><strong style="color:#4ADE9B">صافي الربح: +${esc(Receipt.formatMoney(prof, cur))}</strong>`;
      } else {
        box.innerHTML = `<span>إجمالي تكلفة التوريد:</span><strong>${esc(Receipt.formatMoney(tot, cur))}</strong>`;
      }
    },
    async submitInventoryTrade(e, itemId, mode) {
      e.preventDefault();
      const item = DB.getInventory().find((x) => x.id === itemId);
      if (!item) return;
      const fd = new FormData(e.target);
      const qty = Math.max(1, Math.round(Number(fd.get('qty')) || 1));
      const unitPrice = Math.max(0, Number(fd.get('unitPrice')) || 0);
      const counterparty = String(fd.get('counterparty') || '').trim();
      const paymentMethod = String(fd.get('paymentMethod') || 'كاش');
      const note = String(fd.get('note') || '').trim();
      const totalAmount = qty * unitPrice;

      if (mode === 'sale') {
        if (qty > Number(item.qty)) {
          showToast(`الكمية المتاحة في المخزن هي ${item.qty} قطعة فقط`, 'warn');
          return;
        }
        const unitCost = Number(item.buyPrice) || 0;
        const profit = totalAmount - qty * unitCost;
        item.qty = Math.max(0, Number(item.qty) - qty);
        DB.saveInventoryItem(item);
        DB.addInventoryTransaction({
          type: 'sale',
          itemId: item.id,
          itemName: item.name,
          qty,
          unitPrice,
          unitCost,
          totalAmount,
          profit,
          counterparty: counterparty || 'عميل نقدي',
          paymentMethod,
          note
        });
        syncCloudStorefrontSafe();
        closeReceiptModal();
        render();
        showToast(`✅ تم بيع ${qty} × ${item.name} وإضافة الربح (${Receipt.formatMoney(profit, state.settings.currency)}) للأرباح!`, 'ok');
      } else {
        item.qty = Number(item.qty) + qty;
        if (unitPrice > 0) item.buyPrice = unitPrice;
        DB.saveInventoryItem(item);
        DB.addInventoryTransaction({
          type: 'purchase',
          itemId: item.id,
          itemName: item.name,
          qty,
          unitPrice,
          unitCost: unitPrice,
          totalAmount,
          profit: 0,
          counterparty: counterparty || 'توريد مخزن',
          paymentMethod,
          note
        });
        const supId = String(fd.get('supplierId') || '');
        if (supId) {
          DB.addSupplierTransaction(supId, {
            type: 'purchase',
            amount: totalAmount,
            note: `توريد مخزن: ${qty} × ${item.name}` + (note ? ' — ' + note : '')
          });
        }
        if (fd.get('recordAsExpense') === '1' && totalAmount > 0) {
          await DB.saveExpense({
            title: `شراء بضاعة: ${item.name} (×${qty})`,
            amount: totalAmount,
            category: 'قطع غيار ومخزون',
            date: new Date().toISOString().slice(0, 10)
          });
          await refreshData();
        }
        syncCloudStorefrontSafe();
        closeReceiptModal();
        render();
        showToast(`📥 تم إضافة ${qty} قطعة من "${item.name}" للمخزن بنجاح!`, 'ok');
      }
    },
    deleteInvTransaction(txId) {
      if (!confirm('حذف هذه الحركة من سجل البيع والشراء؟')) return;
      DB.deleteInventoryTransaction(txId);
      render();
      showToast('تم حذف الحركة من السجل', 'info');
    },
    completeStoreOrder(orderId) {
      const ord = DB.getStoreOrders().find((o) => o.id === orderId);
      if (!ord || ord.status !== 'pending') return;
      const item = DB.getInventory().find((x) => x.id === ord.productId);
      const qty = Math.max(1, Number(ord.qty) || 1);
      const unitPrice = Number(ord.unitPrice) || (item ? Number(item.sellPrice) : 0);
      const unitCost = item ? (Number(item.buyPrice) || 0) : 0;
      const totalAmount = qty * unitPrice;
      const profit = totalAmount - qty * unitCost;
      if (item) {
        if (qty > Number(item.qty)) {
          showToast(`الكمية المتاحة من "${item.name}" هي ${item.qty} فقط`, 'warn');
          return;
        }
        item.qty = Math.max(0, Number(item.qty) - qty);
        DB.saveInventoryItem(item);
      }
      DB.addInventoryTransaction({
        type: 'sale',
        itemId: ord.productId,
        itemName: ord.productName,
        qty,
        unitPrice,
        unitCost,
        totalAmount,
        profit,
        counterparty: ord.customerName || 'عميل متجر',
        paymentMethod: 'طلب متجر',
        note: ord.note || ''
      });
      DB.updateStoreOrderStatus(orderId, 'completed');
      syncCloudStorefrontSafe();
      render();
      showToast('✅ تم تأكيد البيع وخصم المخزن وإضافة الربح للحسابات!', 'ok');
    },
    cancelStoreOrder(orderId) {
      if (!confirm('إلغاء هذا الطلب؟')) return;
      DB.updateStoreOrderStatus(orderId, 'cancelled');
      render();
      showToast('تم إلغاء الطلب', 'info');
    },
    previewMyStorefront() {
      if (state.role !== 'customer') {
        showToast('🔒 لا يمكن الانتقال لشاشة العميل مباشرة — يرجى تسجيل الخروج أولاً ثم تسجيل الدخول كعميل', 'warn');
        return;
      }
      const code = String((state.settings && state.settings.shopCode) || 'SH-1001').toUpperCase();
      state.portalTab = 'shops';
      state.portalSelectedShopCode = code;
      state.portalShopSubView = 'store';
      state.portalStoreCategory = 'all';
      state.portalStoreSearch = '';
      setTab('portal');
    },
    selectPortalShop(shopCode, subView) {
      const code = String(shopCode || '').trim().toUpperCase();
      state.portalTab = 'shops';
      state.portalSelectedShopCode = code;
      state.portalShopSubView = subView || 'menu';
      state.portalStoreCategory = 'all';
      state.portalStoreSearch = '';
      if (Cloud && Cloud.isConnected() && typeof Cloud.fetchPublicStorefront === 'function') {
        Cloud.fetchPublicStorefront(code).then((items) => {
          if (items && items.length) {
            state.portalCloudStorefront[code] = items;
            render();
          }
        }).catch(() => {});
      }
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    closePortalSelectedShop() {
      state.portalSelectedShopCode = '';
      state.portalShopSubView = 'menu';
      render();
    },
    setPortalShopSubView(view) {
      state.portalShopSubView = view || 'menu';
      render();
    },
    setPortalStoreCategory(cat) {
      state.portalStoreCategory = cat || 'all';
      render();
    },
    onPortalStoreSearch(val) {
      state.portalStoreSearch = val;
      render();
      const inp = document.getElementById('portal-store-search');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
      }
    },
    openCustomerBuyModal(shopCode, productId) {
      const code = String(shopCode || '').trim().toUpperCase();
      const store = syncCurrentShopToAdminRegistry();
      const sh = (store.shops || []).find((s) => String(s.shopCode || '').toUpperCase() === code);
      const products = getShopStoreProductsForPortal(code);
      const prod = products.find((p) => p.id === productId);
      if (!sh || !prod) return;
      const modal = document.getElementById('receipt-modal');
      if (!modal) return;
      const cur = sh.currency || state.settings.currency || 'ج.م';
      const prof = DB.getCountryProfile(state.settings.countryIso || DB.detectCountryOffline());
      const dialPrefix = prof.dial ? '+' + prof.dial : '+';

      modal.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-ticket-no">🛒 طلب شراء من ${esc(sh.shopName)}</div>
              <h3>${esc(prod.name)}</h3>
            </div>
            <button class="modal-close" onclick="SiyanatiApp.closeReceiptModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="detail-box" style="margin-bottom:12px">
              <div class="detail-row"><span>سعر القطعة:</span><strong style="color:var(--gold-light)">${esc(Receipt.formatMoney(prod.sellPrice, cur))}</strong></div>
              <div class="detail-row"><span>المتاح بالمخزن:</span><strong>${prod.qty} قطعة</strong></div>
              ${prod.condition ? `<div class="detail-row"><span>الحالة:</span><strong>${esc(prod.condition)}</strong></div>` : ''}
              ${prod.warranty ? `<div class="detail-row"><span>الضمان:</span><strong>${esc(prod.warranty)}</strong></div>` : ''}
            </div>
            <form onsubmit="SiyanatiApp.submitCustomerBuyOrder(event, '${esc(code)}', '${esc(prod.id)}')">
              <div class="form-grid">
                <div class="field">
                  <label>الكمية المطلوبة *</label>
                  <input type="number" name="qty" min="1" max="${Math.max(1, prod.qty)}" value="1" required oninput="document.getElementById('cust-buy-total').textContent = SiyanatiReceipt.formatMoney((Number(this.value)||1)*${Number(prod.sellPrice)||0}, '${esc(cur)}')">
                </div>
                <div class="field">
                  <label>طريقة الاستلام</label>
                  <select name="deliveryMethod">
                    <option value="استلام من المحل">استلام من المحل</option>
                    <option value="توصيل للعنوان">توصيل للعنوان</option>
                  </select>
                </div>
              </div>
              <div class="remaining-preview">
                <span>الإجمالي المطلوب:</span>
                <strong id="cust-buy-total">${esc(Receipt.formatMoney(prod.sellPrice, cur))}</strong>
              </div>
              <div class="field">
                <label>اسمك *</label>
                <input type="text" name="customerName" required placeholder="مثال: أحمد علي">
              </div>
              <div class="field">
                <label>رقم موبايلك (واتساب) *</label>
                <div class="phone-prefix-group" dir="ltr">
                  <span class="phone-cc-box">${prof.flag} ${esc(dialPrefix)}</span>
                  <input type="tel" name="customerPhoneLocal" required placeholder="1012345678">
                </div>
              </div>
              <div class="field">
                <label>ملاحظة للمحل (اللون / العنوان / وقت الحضور)</label>
                <input type="text" name="note" placeholder="اختياري">
              </div>
              <button type="submit" class="btn btn-primary btn-lg btn-block">✅ تأكيد طلب الشراء</button>
            </form>
          </div>
        </div>
      `;
      modal.classList.add('open');
    },
    submitCustomerBuyOrder(e, shopCode, productId) {
      e.preventDefault();
      const code = String(shopCode || '').trim().toUpperCase();
      const store = syncCurrentShopToAdminRegistry();
      const sh = (store.shops || []).find((s) => String(s.shopCode || '').toUpperCase() === code);
      const products = getShopStoreProductsForPortal(code);
      const prod = products.find((p) => p.id === productId);
      if (!sh || !prod) return;

      const fd = new FormData(e.target);
      const qty = Math.max(1, Math.min(Number(prod.qty) || 1, Math.round(Number(fd.get('qty')) || 1)));
      const customerName = String(fd.get('customerName') || '').trim();
      const localNum = String(fd.get('customerPhoneLocal') || '').replace(/[^\d]/g, '').replace(/^0+/, '');
      const prof = DB.getCountryProfile(state.settings.countryIso || DB.detectCountryOffline());
      const fullPhone = (prof.dial ? '+' + prof.dial : '') + localNum;
      const deliveryMethod = String(fd.get('deliveryMethod') || 'استلام من المحل');
      const note = String(fd.get('note') || '').trim();
      const cur = sh.currency || state.settings.currency || 'ج.م';
      const totalAmount = qty * (Number(prod.sellPrice) || 0);

      const orderRec = {
        shopCode: code,
        shopName: sh.shopName,
        productId: prod.id,
        productName: prod.name,
        qty,
        unitPrice: Number(prod.sellPrice) || 0,
        totalAmount,
        customerName,
        customerPhone: fullPhone,
        deliveryMethod,
        note
      };

      const localCode = String((state.settings && state.settings.shopCode) || 'SH-1001').toUpperCase();
      if (code === localCode) {
        DB.addStoreOrder(orderRec);
      }
      if (Cloud && Cloud.isConnected() && typeof Cloud.submitPublicStoreOrder === 'function') {
        Cloud.submitPublicStoreOrder(code, orderRec).catch(() => {});
      }

      const shopWa = Receipt.normalizePhone(sh.phone, state.settings.countryCode);
      const waText = [
        `مرحباً *${sh.shopName}* 👋`,
        `أرغب في شراء المنتج التالي من مخزنكم على تطبيق *صيانتي*:`,
        `🛍️ المنتج: *${prod.name}*`,
        `🔢 الكمية: *${qty}*`,
        `💰 الإجمالي: *${Receipt.formatMoney(totalAmount, cur)}*`,
        `📦 الاستلام: ${deliveryMethod}`,
        `👤 الاسم: ${customerName}`,
        `📱 الموبايل: ${fullPhone}`,
        note ? `📝 ملاحظة: ${note}` : ''
      ].filter(Boolean).join('\n');

      const modal = document.getElementById('receipt-modal');
      if (modal) {
        modal.innerHTML = `
          <div class="modal-sheet">
            <div class="modal-header">
              <h3>🎉 تم إرسال طلب الشراء بنجاح!</h3>
              <button class="modal-close" onclick="SiyanatiApp.closeReceiptModal()">✕</button>
            </div>
            <div class="modal-body" style="text-align:center">
              <div class="approval-proof approved" style="text-align:right">
                <strong>✅ تم تسجيل طلبك لدى ${esc(sh.shopName)}</strong>
                <div class="exp-meta">${esc(prod.name)} × ${qty} — الإجمالي: <strong>${esc(Receipt.formatMoney(totalAmount, cur))}</strong></div>
              </div>
              ${shopWa ? `
                <a class="btn btn-wa btn-lg btn-block mt-10" href="https://wa.me/${shopWa}?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener">
                  💬 تأكيد الطلب فوراً على واتساب المحل
                </a>
              ` : ''}
              <button type="button" class="btn btn-outline btn-block mt-10" onclick="SiyanatiApp.closeReceiptModal()">متابعة التسوق</button>
            </div>
          </div>
        `;
      }
      showToast('تم إرسال طلب الشراء للمحل بنجاح 🛒', 'ok');
    },
    async updateCommissionPct() {
      const val = Math.max(0, Math.min(100, Number((document.getElementById('inp-comm-pct') || {}).value) || 0));
      state.settings.techCommissionPct = val;
      await DB.saveSettings(state.settings);
      render();
      showToast(`تم تحديث نسبة العمولة إلى ${val}%`, 'ok');
    },
    exportFinanceExcel() {
      if (getEffectivePlan() !== 'center') {
        showToast('تصدير تقارير Excel ميزة حصرية لباقة ULTRA', 'warn');
        setTab('settings');
        return;
      }
      const p = state.financePeriod;
      const delivered = state.tickets.filter((t) => t.status === 'delivered' && filterByPeriod(t.deliveredAt || t.updatedAt, p));
      const rows = [['رقم الإيصال', 'العميل', 'الجهاز', 'الفني', 'تاريخ التسليم', 'السعر للعميل', 'تكلفة القطعة', 'صافي الربح']];
      delivered.forEach((t) => {
        const rev = Number(t.estimatedCost) || 0;
        const parts = Number(t.partsCost) || 0;
        rows.push([t.ticketNo, t.customerName, t.brandModel, t.technician || '', toLocalYMD(t.deliveredAt || t.updatedAt), rev, parts, rev - parts]);
      });
      const csv = '\uFEFF' + rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `siyanati-ultra-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('تم تنزيل ملف Excel (CSV) بنجاح 📊', 'ok');
    },
    setFinancePeriod(p) {
      state.financePeriod = p;
      render();
    },
    setFinanceDate(val) {
      if (!val) return;
      state.financeDate = val;
      render();
    },
    resetFinanceToday() {
      state.financeDate = new Date().toISOString().slice(0, 10);
      render();
    },
    setFinanceMonthPart(part, val) {
      const parts = String(state.financeMonth || new Date().toISOString().slice(0, 7)).split('-');
      let y = parts[0] || String(new Date().getFullYear());
      let m = parts[1] || String(new Date().getMonth() + 1).padStart(2, '0');
      if (part === 'year') y = String(val);
      if (part === 'month') m = String(val).padStart(2, '0');
      state.financeMonth = `${y}-${m}`;
      render();
    },
    setFinanceYear(val) {
      state.financeYear = String(val);
      render();
    },
    stepFinancePeriod(delta) {
      const p = state.financePeriod;
      if (p === 'day') {
        const d = new Date(state.financeDate + 'T12:00:00');
        d.setDate(d.getDate() + delta);
        state.financeDate = toLocalYMD(d.toISOString());
      } else if (p === 'month') {
        const parts = String(state.financeMonth).split('-');
        const d = new Date(Number(parts[0]), (Number(parts[1]) || 1) - 1 + delta, 1);
        state.financeMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      } else if (p === 'year') {
        state.financeYear = String((Number(state.financeYear) || new Date().getFullYear()) + delta);
      }
      render();
    },
    onCustomerSearch(val) {
      state.customerQuery = val;
      render();
      const inp = document.querySelector('.search-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(val.length, val.length);
      }
    },
    syncChipGroup(groupId) {
      const grp = document.getElementById(groupId);
      if (!grp) return;
      grp.querySelectorAll('.chip-radio').forEach((lbl) => {
        const inp = lbl.querySelector('input');
        lbl.classList.toggle('selected', inp && inp.checked);
      });
    },
    onLockTypeChange(type) {
      actions.syncChipGroup('lock-type-chips');
      const pinW = document.getElementById('lock-pin-wrap');
      const patW = document.getElementById('lock-pattern-wrap');
      if (pinW) pinW.style.display = type === 'pin' ? 'block' : 'none';
      if (patW) patW.style.display = type === 'pattern' ? 'flex' : 'none';
      if (type === 'pattern') initPatternInForm();
    },
    clearPattern() {
      state.draftPattern = [];
      if (state.activePatternCtrl) state.activePatternCtrl.clear();
    },
    autoFillCustomer(name) {
      const match = state.tickets.find((t) => t.customerName === name);
      const phoneInp = document.getElementById('inp-cust-phone');
      if (match && phoneInp && !phoneInp.value) {
        phoneInp.value = match.customerPhone;
      }
    },
    updateRemainingCalc() {
      const est = Number((document.getElementById('inp-est-cost') || {}).value) || 0;
      const dep = Number((document.getElementById('inp-deposit') || {}).value) || 0;
      const rem = Math.max(0, est - dep);
      const out = document.getElementById('calc-remaining');
      if (out) out.textContent = Receipt.formatMoney(rem, state.settings.currency || 'ج.م');
    },
    async onPhotoFiles(files) {
      if (!files || !files.length) return;
      const remainingSlots = Math.max(0, 4 - state.draftPhotos.length);
      if (remainingSlots === 0) {
        showToast('الحد الأقصى 4 صور لكل تذكرة', 'warn');
        return;
      }
      const list = Array.from(files).slice(0, remainingSlots);
      for (const file of list) {
        try {
          const compressed = await DB.compressImageFile(file, 900, 0.72);
          state.draftPhotos.push(compressed);
        } catch (e) {
          showToast('تعذر قراءة إحدى الصور', 'warn');
        }
      }
      const grid = document.getElementById('photo-preview-grid');
      if (grid) grid.innerHTML = renderDraftPhotosHtml();
      showToast('تم إضافة الصور وضغطها تلقائياً', 'ok');
    },
    removeDraftPhoto(idx) {
      state.draftPhotos.splice(idx, 1);
      const grid = document.getElementById('photo-preview-grid');
      if (grid) grid.innerHTML = renderDraftPhotosHtml();
    },
    selectDurationPreset(mins) {
      state.draftDurationMins = Number(mins) || 60;
      const dInp = document.getElementById('inp-dur-days');
      const hInp = document.getElementById('inp-dur-hours');
      const hidden = document.getElementById('inp-dur-mins');
      const dueInp = document.getElementById('inp-due-date');
      const prev = document.getElementById('dur-preview-text');
      if (dInp) dInp.value = Math.floor(state.draftDurationMins / 1440);
      if (hInp) hInp.value = Number(((state.draftDurationMins % 1440) / 60).toFixed(1));
      if (hidden) hidden.value = state.draftDurationMins;
      const readyIso = new Date(Date.now() + state.draftDurationMins * 60000).toISOString();
      if (dueInp) dueInp.value = readyIso.slice(0, 10);
      if (prev) prev.innerHTML = `موعد التسليم المحسوب: <strong>${esc(Receipt.formatDateTimeAr(readyIso))}</strong>`;
      document.querySelectorAll('#duration-preset-chips .dur-chip').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('onclick') === `SiyanatiApp.selectDurationPreset(${mins})`);
      });
    },
    onCustomDurationInput() {
      const days = Math.max(0, Number((document.getElementById('inp-dur-days') || {}).value) || 0);
      const hours = Math.max(0, Number((document.getElementById('inp-dur-hours') || {}).value) || 0);
      const mins = Math.max(5, Math.round(days * 1440 + hours * 60));
      state.draftDurationMins = mins;
      const hidden = document.getElementById('inp-dur-mins');
      const dueInp = document.getElementById('inp-due-date');
      const prev = document.getElementById('dur-preview-text');
      if (hidden) hidden.value = mins;
      const readyIso = new Date(Date.now() + mins * 60000).toISOString();
      if (dueInp) dueInp.value = readyIso.slice(0, 10);
      if (prev) prev.innerHTML = `موعد التسليم المحسوب: <strong>${esc(Receipt.formatDateTimeAr(readyIso))}</strong>`;
      document.querySelectorAll('#duration-preset-chips .dur-chip').forEach((btn) => btn.classList.remove('active'));
    },
    async extendTicketTime(id, extraMins) {
      const t = state.tickets.find((x) => x.id === id);
      if (!t) return;
      const base = Math.max(Date.now(), t.readyAt ? new Date(t.readyAt).getTime() : Date.now());
      t.readyAt = new Date(base + extraMins * 60000).toISOString();
      t.durationMinutes = (Number(t.durationMinutes) || 0) + extraMins;
      t.dueDate = t.readyAt.slice(0, 10);
      t.history = t.history || [];
      t.history.push({ status: t.status, at: new Date().toISOString(), note: `تمديد موعد التسليم +${Receipt.formatDurationAr(extraMins)}` });
      await DB.saveTicket(t);
      await refreshData();
      syncCloudTicketSafe(t);
      render();
      renderDetailModal();
      showToast(`تم تمديد وقت التسليم بـ ${Receipt.formatDurationAr(extraMins)}`, 'ok');
    },
    openCustomerPortal(initialCode) {
      if (state.role !== 'customer') {
        showToast('🔒 لا يمكن الانتقال لشاشة العميل بدون تسجيل الخروج أولاً ثم تسجيل الدخول كعميل', 'warn');
        return;
      }
      if (typeof initialCode === 'string' && initialCode) {
        state.portalTab = 'track';
        state.portalShopCode = (state.settings && state.settings.shopCode) || 'SH-1001';
        state.portalTrackMode = 'receipt';
        state.portalQuery = initialCode;
        actions.lookupCloudTicketIfNeeded(initialCode);
      } else {
        state.portalTab = 'shops';
      }
      state.activeDetailId = null;
      renderDetailModal();
      setTab('portal');
    },
    setPortalTab(t) {
      state.portalTab = t;
      render();
    },
    setPortalAreaFilter(area) {
      state.portalAreaFilter = area;
      render();
    },
    setPortalSortBy(sort) {
      state.portalSortBy = sort;
      render();
    },
    onPortalShopSearch(val) {
      state.portalShopSearch = val;
      render();
      const inp = document.getElementById('portal-shop-search');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
      }
    },
    trackInShop(shopCode) {
      state.portalShopCode = String(shopCode || '').trim().toUpperCase();
      state.portalTab = 'track';
      state.portalQuery = '';
      state.portalPhoneLocal = '';
      render();
      showToast(`تم اختيار المحل (${state.portalShopCode}) — ابحث برقم موبايلك أو الإيصال`, 'ok');
    },
    submitPortalShopCode(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const code = String(fd.get('shopCode') || '').trim().toUpperCase();
      if (!code) return;
      actions.trackInShop(code);
    },
    clearPortalShopCode() {
      state.portalShopCode = '';
      state.portalQuery = '';
      state.portalPhoneLocal = '';
      render();
    },
    setPortalTrackMode(m) {
      state.portalTrackMode = m;
      render();
    },
    onPortalPhoneInput(val) {
      state.portalPhoneLocal = val;
      render();
      const inp = document.getElementById('portal-phone-inp');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
      }
    },
    openQrScanner() {
      const modal = document.getElementById('receipt-modal');
      if (!modal) return;
      modal.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <h3>📷 مسح QR Code الإيصال</h3>
            <button class="modal-close" onclick="SiyanatiApp.closeQrScanner()">✕</button>
          </div>
          <div class="modal-body" style="text-align:center">
            <div class="qr-cam-box">
              <video id="qr-video" playsinline autoplay muted></video>
              <div id="qr-cam-status" class="exp-meta mt-10">جاري تشغيل الكاميرا... وجّه الكاميرا نحو الـ QR المطبوع على الإيصال</div>
            </div>
            <form class="mt-10" onsubmit="SiyanatiApp.applyScannedQrText(event)">
              <div class="field">
                <label>أو الصق نص/رابط الـ QR مباشرة (لو الكاميرا غير متاحة)</label>
                <input type="text" name="qrText" dir="ltr" placeholder="SH-1001|SR-1002 أو ?shop=SH-1001&track=SR-1002">
              </div>
              <button type="submit" class="btn btn-primary btn-block">فتح التذكرة فوراً</button>
            </form>
          </div>
        </div>
      `;
      modal.classList.add('open');

      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then((stream) => {
          state.qrScannerStream = stream;
          const vid = document.getElementById('qr-video');
          if (vid) vid.srcObject = stream;
          const statusEl = document.getElementById('qr-cam-status');
          if ('BarcodeDetector' in window) {
            const detector = new BarcodeDetector({ formats: ['qr_code'] });
            const scanLoop = async () => {
              if (!state.qrScannerStream || !vid) return;
              try {
                const codes = await detector.detect(vid);
                if (codes && codes.length && codes[0].rawValue) {
                  actions.handleParsedQrValue(codes[0].rawValue);
                  return;
                }
              } catch (e) {}
              requestAnimationFrame(scanLoop);
            };
            requestAnimationFrame(scanLoop);
          } else if (statusEl) {
            statusEl.textContent = 'الكاميرا تعمل — يمكنك لصق كود الـ QR بالأسفل أو استخدام كاميرا الموبايل مباشرة.';
          }
        }).catch(() => {
          const statusEl = document.getElementById('qr-cam-status');
          if (statusEl) statusEl.textContent = 'تعذر الوصول للكاميرا — يمكنك كتابة كود المحل (مثل SH-1001) أو لصق نص الـ QR بالأسفل.';
        });
      }
    },
    closeQrScanner() {
      if (state.qrScannerStream) {
        state.qrScannerStream.getTracks().forEach((tr) => tr.stop());
        state.qrScannerStream = null;
      }
      closeReceiptModal();
    },
    applyScannedQrText(e) {
      e.preventDefault();
      const raw = String(new FormData(e.target).get('qrText') || '').trim();
      if (raw) actions.handleParsedQrValue(raw);
    },
    handleParsedQrValue(raw) {
      actions.closeQrScanner();
      let shopCode = (state.settings && state.settings.shopCode) || 'SH-1001';
      let ticketCode = '';
      try {
        if (raw.includes('http') || raw.includes('?')) {
          const u = new URL(raw.startsWith('http') ? raw : 'https://x.local/' + raw);
          if (u.searchParams.get('shop')) shopCode = u.searchParams.get('shop').toUpperCase();
          if (u.searchParams.get('track')) ticketCode = u.searchParams.get('track').toUpperCase();
        } else if (raw.includes('|')) {
          const parts = raw.split('|').map((s) => s.trim().toUpperCase());
          if (parts[0].startsWith('SH-')) { shopCode = parts[0]; ticketCode = parts[1] || ''; }
          else { ticketCode = parts[0]; }
        } else if (/^SH-\d+/i.test(raw)) {
          shopCode = raw.toUpperCase();
        } else {
          ticketCode = raw.toUpperCase();
        }
      } catch (e) {
        ticketCode = raw.toUpperCase();
      }
      state.portalTab = 'track';
      state.portalShopCode = shopCode;
      if (ticketCode) {
        state.portalTrackMode = 'receipt';
        state.portalQuery = ticketCode;
        actions.lookupCloudTicketIfNeeded(ticketCode);
      }
      render();
      showToast('تمت قراءة الـ QR بنجاح ✅', 'ok');
    },
    selectRatingStars(n) {
      state.draftRatingStars = Number(n) || 5;
      render();
    },
    async submitCustomerRating(ticketId) {
      const t = state.tickets.find((x) => x.id === ticketId || x.ticketNo === ticketId);
      if (!t) return;
      const stars = Math.max(1, Math.min(5, Number(state.draftRatingStars) || 5));
      const pct = stars * 20;
      const noteEl = document.getElementById('cust-rating-note-' + (t.id || t.ticketNo));
      const note = noteEl ? String(noteEl.value || '').trim() : '';
      const nowIso = new Date().toISOString();
      t.customerRating = { stars, pct, note, at: nowIso };
      await DB.saveTicket(t);
      await refreshData();
      const targetShopCode = state.portalShopCode || (state.settings && state.settings.shopCode) || 'SH-1001';
      DB.addShopReview(targetShopCode, {
        customer: t.customerName || 'عميل',
        stars,
        pct,
        note: note || `تقييم ${stars} نجوم (${pct}%)`,
        at: nowIso
      });
      render();
      showToast(`شكراً لتقييمك (${stars} نجوم — ${pct}%) ⭐ ظهر التقييم الآن في دليل المحلات!`, 'ok');
    },
    previewAsCustomer(ticketNo) {
      actions.openCustomerPortal(ticketNo);
    },
    async lookupCloudTicketIfNeeded(val) {
      const q = String(val || '').trim();
      if (!q || !Cloud || !Cloud.isConnected()) return;
      const localMatch = state.tickets.find((t) => String(t.ticketNo || '').toLowerCase() === q.toLowerCase());
      if (localMatch) return;
      if (/^sr-\d+/i.test(q)) {
        const cloudDoc = await Cloud.fetchPublicTicket(q);
        if (cloudDoc) {
          state.portalCloudTicket = cloudDoc;
          render();
        }
      }
    },
    onPortalInput(val) {
      state.portalQuery = val;
      state.portalCloudTicket = null;
      render();
      actions.lookupCloudTicketIfNeeded(val);
      const inp = document.getElementById('portal-search-inp');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
      }
    },
    setPortalQuery(code) {
      state.portalTrackMode = 'receipt';
      state.portalQuery = code;
      actions.lookupCloudTicketIfNeeded(code);
      render();
    },
    async customerRespond(ticketId, decision) {
      let t = state.tickets.find((x) => x.id === ticketId);
      const isCloudOnly = !t && state.portalCloudTicket && (state.portalCloudTicket.ticketId === ticketId || state.portalCloudTicket.ticketNo === ticketId);
      if (isCloudOnly) t = state.portalCloudTicket;
      if (!t) return;
      const noteEl = document.getElementById('cust-approval-note-' + ticketId);
      const note = noteEl ? String(noteEl.value || '').trim() : '';
      const now = new Date().toISOString();

      if (decision === 'reject') {
        if (!confirm('هل أنت متأكد من رفض الصيانة وإلغاء الإصلاح؟')) return;
        if (isCloudOnly && Cloud && Cloud.isConnected()) {
          await Cloud.submitPublicCustomerApproval(t.ticketNo, 'reject', note, t.durationMinutes, t.estimatedCost);
          t.status = 'rejected';
          t.customerApproval = { decision: 'rejected', at: now, amount: Number(t.estimatedCost) || 0, note };
          render();
          showToast('تم إبلاغ المحل برفض الصيانة — يمكنك استلام جهازك', 'info');
          return;
        }
        t.status = 'rejected';
        t.customerApproval = { decision: 'rejected', at: now, amount: Number(t.estimatedCost) || 0, note };
        t.history = t.history || [];
        t.history.push({ status: 'rejected', at: now, note: 'رفض العميل الصيانة إلكترونياً' + (note ? ': ' + note : '') });
        await DB.saveTicket(t);
        await refreshData();
        syncCloudTicketSafe(t);
        render();
        showToast('تم إبلاغ المحل برفض الصيانة — يمكنك استلام جهازك', 'info');
        return;
      }

      const durMins = Math.max(15, Number(t.durationMinutes) || 120);
      if (isCloudOnly && Cloud && Cloud.isConnected()) {
        await Cloud.submitPublicCustomerApproval(t.ticketNo, 'approve', note, durMins, t.estimatedCost);
        t.status = 'repairing';
        t.readyAt = new Date(Date.now() + durMins * 60000).toISOString();
        t.customerApproval = { decision: 'approved', at: now, amount: Number(t.estimatedCost) || 0, note };
        render();
        showToast('✅ تمت موافقتك بنجاح! بدأت الصيانة والعدّاد التنازلي الآن', 'ok');
        return;
      }
      t.status = 'repairing';
      t.durationMinutes = durMins;
      t.readyAt = new Date(Date.now() + durMins * 60000).toISOString();
      t.dueDate = t.readyAt.slice(0, 10);
      t.customerApproval = { decision: 'approved', at: now, amount: Number(t.estimatedCost) || 0, note };
      t.history = t.history || [];
      t.history.push({
        status: 'repairing',
        at: now,
        note: `وافق العميل إلكترونياً على السعر (${Receipt.formatMoney(t.estimatedCost, state.settings.currency || 'ج.م')}) وبدأ العدّاد التنازلي` + (note ? ' — ' + note : '')
      });
      await DB.saveTicket(t);
      await refreshData();
      syncCloudTicketSafe(t);
      render();
      showToast('✅ تمت موافقتك بنجاح! بدأت الصيانة والعدّاد التنازلي الآن', 'ok');
    },
    cyclePreCheck(checkId) {
      if (state.draftPreCheck.powerOffUntestable) return;
      state.draftPreCheck.items = state.draftPreCheck.items || {};
      const cur = state.draftPreCheck.items[checkId] || 'untested';
      const next = cur === 'untested' ? 'ok' : (cur === 'ok' ? 'fault' : 'untested');
      state.draftPreCheck.items[checkId] = next;
      const btn = document.querySelector(`.precheck-btn[onclick="SiyanatiApp.cyclePreCheck('${checkId}')"]`);
      if (btn) {
        btn.className = `precheck-btn state-${next}`;
        const st = btn.querySelector('.precheck-st');
        if (st) st.textContent = next === 'ok' ? '✅ سليم' : (next === 'fault' ? '❌ عطل' : '⚪ لم يُفحص');
      }
    },
    markAllPreChecksOk() {
      state.draftPreCheck.powerOffUntestable = false;
      state.draftPreCheck.items = {};
      (DB.PRE_REPAIR_CHECKS || []).forEach((c) => { state.draftPreCheck.items[c.id] = 'ok'; });
      const chk = document.getElementById('chk-poweroff-untestable');
      if (chk) chk.checked = false;
      const grid = document.getElementById('precheck-grid');
      if (grid) {
        grid.classList.remove('is-disabled');
        grid.querySelectorAll('.precheck-btn').forEach((btn) => {
          btn.className = 'precheck-btn state-ok';
          const st = btn.querySelector('.precheck-st');
          if (st) st.textContent = '✅ سليم';
        });
      }
      showToast('تم تعيين كافة نقاط الفحص: سليم ✅', 'ok');
    },
    togglePreCheckPowerOff(checked) {
      state.draftPreCheck.powerOffUntestable = Boolean(checked);
      const grid = document.getElementById('precheck-grid');
      if (grid) grid.classList.toggle('is-disabled', Boolean(checked));
    },
    toggleDataBackupAck(checked) {
      state.draftDataBackupAck = Boolean(checked);
    },
    clearIntakeSignature() {
      state.draftIntakeSignature = '';
      if (state.activeIntakeSigCtrl) state.activeIntakeSigCtrl.clear();
    },
    toggleRevealPickupPin(key) {
      state.revealPickupPin = state.revealPickupPin || {};
      state.revealPickupPin[key] = !state.revealPickupPin[key];
      if (state.activeDetailId) renderDetailModal();
      else render();
    },
    async submitTicket(e) {
      e.preventDefault();
      const form = e.target;
      const fd = new FormData(form);
      const isEdit = Boolean(state.editingTicketId);

      if (!isEdit) {
        const limit = getMonthlyLimitForCurrentPlan();
        const used = countThisMonthTickets();
        if (Number.isFinite(limit) && used >= limit) {
          const eff = getEffectivePlan();
          showToast(eff === 'free'
            ? `وصلت للحد الشهري للباقة المجانية (${limit} جهاز). رقّي إلى PRO أو ULTRA!`
            : `وصلت للحد الشهري لباقة PRO (${limit} جهاز). رقّي إلى ULTRA لعدد غير محدود!`, 'warn');
          setTab('settings');
          return;
        }
      }

      const existing = isEdit ? state.tickets.find((t) => t.id === state.editingTicketId) : null;
      const ticketNo = existing ? existing.ticketNo : await DB.nextTicketNumber();
      const now = new Date().toISOString();

      const checklist = [];
      form.querySelectorAll('input[name="checklist"]:checked').forEach((cb) => checklist.push(cb.value));

      const lockType = fd.get('lockType') || 'none';
      const durMins = Math.max(5, Number(fd.get('durationMinutes')) || state.draftDurationMins || 60);
      const computedReadyAt = (isEdit && existing && existing.readyAt && existing.durationMinutes === durMins)
        ? existing.readyAt
        : new Date(Date.now() + durMins * 60000).toISOString();

      const pickupPin = (existing && existing.pickupPin) ? existing.pickupPin : DB.generatePickupPin();
      const intakeSignature = state.draftIntakeSignature || (existing ? (existing.intakeSignature || '') : '');
      const preCheck = {
        powerOffUntestable: Boolean(state.draftPreCheck && state.draftPreCheck.powerOffUntestable),
        items: Object.assign({}, (state.draftPreCheck && state.draftPreCheck.items) || {})
      };

      const ticket = {
        id: existing ? existing.id : 't_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        ticketNo,
        pickupPin,
        customerName: String(fd.get('customerName') || '').trim(),
        customerPhone: String(fd.get('customerPhone') || '').trim(),
        deviceType: fd.get('deviceType') || 'mobile',
        brandModel: String(fd.get('brandModel') || '').trim(),
        color: String(fd.get('color') || '').trim(),
        serial: String(fd.get('serial') || '').trim(),
        lockType,
        lockPin: lockType === 'pin' ? String(fd.get('lockPin') || '').trim() : '',
        lockPattern: lockType === 'pattern' ? state.draftPattern.slice() : [],
        checklist,
        preCheck,
        dataBackupAck: Boolean(state.draftDataBackupAck),
        intakeSignature,
        intakeSignedAt: intakeSignature ? ((existing && existing.intakeSignedAt) || now) : null,
        receivedBy: existing ? (existing.receivedBy || 'المدير') : (state.role === 'owner' ? 'صاحب المحل' : 'فني'),
        issue: String(fd.get('issue') || '').trim(),
        notes: String(fd.get('notes') || '').trim(),
        estimatedCost: Number(fd.get('estimatedCost')) || 0,
        partsCost: state.role === 'owner' ? (Number(fd.get('partsCost')) || 0) : (existing ? (existing.partsCost || 0) : 0),
        deposit: Number(fd.get('deposit')) || 0,
        warrantyDays: Number(fd.get('warrantyDays')) || 0,
        branchId: String(fd.get('branchId') || getBranches()[0].id),
        branchName: getBranchNameById(String(fd.get('branchId') || getBranches()[0].id)),
        technician: String(fd.get('technician') || ''),
        durationMinutes: durMins,
        readyAt: computedReadyAt,
        dueDate: String(fd.get('dueDate') || computedReadyAt.slice(0, 10)),
        status: existing ? existing.status : 'received',
        deliveredAt: existing ? existing.deliveredAt : null,
        deliveryMarkedAt: existing ? (existing.deliveryMarkedAt || null) : null,
        deliveryAutoConfirmAt: existing ? (existing.deliveryAutoConfirmAt || null) : null,
        deliveryConfirmation: existing ? (existing.deliveryConfirmation || null) : null,
        customerApproval: existing ? (existing.customerApproval || null) : null,
        customerRating: existing ? (existing.customerRating || null) : null,
        handover: existing ? (existing.handover || null) : null,
        photos: state.draftPhotos.slice(),
        createdAt: existing ? existing.createdAt : now,
        history: existing ? (existing.history || []) : [{
          status: 'received',
          at: now,
          note: `تم الاستلام الموثّق (${state.role === 'owner' ? 'المدير' : 'فني'})` + (intakeSignature ? ' + توقيع العميل ✅' : '') + ' + كود أمان 🔑'
        }]
      };

      await DB.saveTicket(ticket);
      await refreshData();
      syncCloudTicketSafe(ticket);
      state.editingTicketId = null;
      state.draftPhotos = [];
      state.draftPattern = [];
      state.draftPreCheck = { powerOffUntestable: false, items: {} };
      state.draftIntakeSignature = '';
      showToast(isEdit ? 'تم حفظ التعديلات بنجاح ✅' : `تم حفظ التذكرة ${ticketNo} وتوليد كود الاستلام السري 🔑`, 'ok');
      setTab('home');
      actions.openDetail(ticket.id);
    },
    openDetail(id) {
      state.activeDetailId = id;
      renderDetailModal();
    },
    closeDetail() {
      state.activeDetailId = null;
      renderDetailModal();
    },
    editTicket(id) {
      const t = state.tickets.find((x) => x.id === id);
      if (!t) return;
      state.activeDetailId = null;
      renderDetailModal();
      state.editingTicketId = t.id;
      state.draftPhotos = (t.photos || []).slice();
      state.draftPattern = (t.lockPattern || []).slice();
      state.draftDurationMins = Number(t.durationMinutes) || 60;
      state.draftPreCheck = t.preCheck
        ? { powerOffUntestable: Boolean(t.preCheck.powerOffUntestable), items: Object.assign({}, t.preCheck.items || {}) }
        : { powerOffUntestable: false, items: {} };
      state.draftIntakeSignature = t.intakeSignature || '';
      state.draftDataBackupAck = t.dataBackupAck !== false;
      setTab('new', { keepEditing: true });
    },
    async changeStatus(id, newStatus) {
      if (newStatus === 'delivery_pending' || newStatus === 'delivered') {
        return actions.openSecureDeliveryModal(id);
      }
      const t = state.tickets.find((x) => x.id === id);
      if (!t || t.status === newStatus) return;
      t.status = newStatus;
      t.history = t.history || [];
      t.history.push({ status: newStatus, at: new Date().toISOString(), note: '' });
      await DB.saveTicket(t);
      await refreshData();
      syncCloudTicketSafe(t);
      render();
      renderDetailModal();
      showToast('تم تحديث حالة الجهاز إلى: ' + statusInfo(newStatus).label, 'ok');
    },
    openSecureDeliveryModal(id) {
      const t = state.tickets.find((x) => x.id === id);
      if (!t) return;
      const modal = document.getElementById('receipt-modal');
      if (!modal) return;
      const cur = state.settings.currency || 'ج.م';
      const total = Number(t.estimatedCost) || 0;
      const deposit = Number(t.deposit) || 0;
      const rem = Math.max(0, total - deposit);
      state.draftDeliveryPhotos = [];
      state.draftDeliverySignature = '';
      if (state.activeDeliverySigCtrl) {
        state.activeDeliverySigCtrl.destroy();
        state.activeDeliverySigCtrl = null;
      }

      modal.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-ticket-no" dir="ltr">🛡️ بوابة التسليم الآمن — ${esc(t.ticketNo)}</div>
              <h3>${esc(t.brandModel)} • ${esc(t.customerName)}</h3>
            </div>
            <button class="modal-close" onclick="SiyanatiApp.closeSecureDeliveryModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="remaining-preview" style="margin-top:0">
              <span>المتبقي للتحصيل عند التسليم:</span>
              <strong>${esc(Receipt.formatMoney(rem, cur))}</strong>
            </div>

            <form onsubmit="SiyanatiApp.submitSecureDelivery(event, '${esc(t.id)}')">
              <div class="security-box">
                <div class="section-title" style="margin-bottom:6px">1. 🔑 التحقق من هوية المستلم بكود الاستلام السري</div>
                <div class="field">
                  <label>أدخل كود الاستلام السري (4 أرقام) من العميل / الإيصال:</label>
                  <input type="text" name="enteredPin" id="inp-delivery-pin" dir="ltr" maxlength="6" inputmode="numeric" placeholder="مثال: 4829" oninput="SiyanatiApp.onDeliveryPinInput('${esc(t.id)}', this.value)">
                  <div id="delivery-pin-status" class="exp-meta" style="margin-top:5px">اطلب الكود من العميل للتحقق الأمني قبل تسليم الجهاز</div>
                </div>

                <label class="check-chip" style="width:100%;margin-top:4px">
                  <input type="checkbox" name="delegatedMode" id="chk-delegated-del" value="1" onchange="SiyanatiApp.toggleDelegatedDelivery(this.checked)">
                  <span>🪪 تسليم لمفوّض عن العميل / فقدان الكود (يتطلب تسجيل اسم وهوية المستلم)</span>
                </label>

                <div id="delegated-fields" style="display:none;margin-top:8px">
                  <div class="form-grid">
                    <div class="field"><label>اسم المستلم الفعلي *</label><input type="text" name="receiverName" id="inp-receiver-name" placeholder="الاسم بالكامل"></div>
                    <div class="field"><label>رقم الهوية / الموبايل *</label><input type="text" name="receiverId" id="inp-receiver-id" dir="ltr" placeholder="رقم البطاقة أو الموبايل"></div>
                  </div>
                </div>
              </div>

              <div class="security-box mt-10">
                <div class="section-title" style="margin-bottom:6px">2. ✅ فحص ما بعد الصيانة مع العميل</div>
                <div class="postcheck-list">
                  ${(DB.POST_REPAIR_CHECKS || []).map((c) => `
                    <label class="check-chip" style="width:100%">
                      <input type="checkbox" name="postChecks" value="${esc(c.id)}" checked>
                      <span>${esc(c.label)}</span>
                    </label>
                  `).join('')}
                </div>
              </div>

              <div class="security-box mt-10">
                <div class="section-title" style="margin-bottom:6px">3. 📸 تصوير الجهاز بعد الصيانة (اختياري — مقارنة قبل/بعد)</div>
                <label class="btn btn-outline btn-sm btn-block" style="cursor:pointer;text-align:center">
                  📷 إضافة صور للجهاز وهو سليم (حتى صورتين)
                  <input type="file" accept="image/*" capture="environment" multiple hidden onchange="SiyanatiApp.onDeliveryPhotoFiles(this.files)">
                </label>
                <div id="delivery-photo-grid" class="photo-grid mt-10"></div>
              </div>

              <div class="security-box mt-10">
                <div class="sig-pad-head">
                  <span>4. ✍️ توقيع العميل / المستلم الإلكتروني على سلامة الاستلام:</span>
                  <button type="button" class="btn btn-ghost btn-sm" onclick="SiyanatiApp.clearDeliverySignature()">مسح</button>
                </div>
                <canvas id="delivery-signature-canvas" class="sig-canvas"></canvas>
                <div id="delivery-sig-status" class="exp-meta">توقيع العميل يوثّق استلام الجهاز سليماً ويحمي الطرفين</div>
              </div>

              <div class="exp-meta mt-10" style="text-align:center;color:var(--gold-light)">
                ⏳ بعد التسجيل تبقى التذكرة بانتظار تأكيد العميل من تطبيقه (مهلة 24 ساعة للاعتراض) ثم يُضاف المكسب للأرباح تلقائياً.
              </div>

              <button type="submit" class="btn btn-success btn-lg btn-block mt-10">
                🛡️ توثيق وتسجيل "تم التسليم" (مهلة 24 ساعة للتأكيد)
              </button>
            </form>
          </div>
        </div>
      `;
      modal.classList.add('open');

      setTimeout(() => {
        const c = document.getElementById('delivery-signature-canvas');
        if (c && Signature) {
          state.activeDeliverySigCtrl = Signature.attach(c, '', (dataUrl) => {
            state.draftDeliverySignature = dataUrl;
            const st = document.getElementById('delivery-sig-status');
            if (st) st.textContent = dataUrl ? '✅ تم تسجيل توقيع الاستلام بنجاح' : 'توقيع العميل يوثّق استلام الجهاز سليماً ويحمي الطرفين';
          });
        }
      }, 60);
    },
    closeSecureDeliveryModal() {
      if (state.activeDeliverySigCtrl) {
        state.activeDeliverySigCtrl.destroy();
        state.activeDeliverySigCtrl = null;
      }
      state.draftDeliveryPhotos = [];
      state.draftDeliverySignature = '';
      closeReceiptModal();
    },
    onDeliveryPinInput(ticketId, val) {
      const t = state.tickets.find((x) => x.id === ticketId);
      const st = document.getElementById('delivery-pin-status');
      if (!t || !st) return;
      const clean = String(val || '').trim();
      if (!clean) {
        st.textContent = 'اطلب الكود من العميل للتحقق الأمني قبل تسليم الجهاز';
        st.style.color = '';
        return;
      }
      if (String(t.pickupPin || '') === clean) {
        st.textContent = '✅ كود الاستلام السري مطابق 100% — هوية العميل مؤكدة!';
        st.style.color = '#4ADE9B';
      } else {
        st.textContent = '⚠️ الكود غير مطابق للكود المسجل على الإيصال';
        st.style.color = '#F07B7B';
      }
    },
    toggleDelegatedDelivery(checked) {
      const box = document.getElementById('delegated-fields');
      if (box) box.style.display = checked ? 'block' : 'none';
      const rn = document.getElementById('inp-receiver-name');
      const ri = document.getElementById('inp-receiver-id');
      if (rn) rn.required = Boolean(checked);
      if (ri) ri.required = Boolean(checked);
    },
    async onDeliveryPhotoFiles(files) {
      if (!files || !files.length) return;
      const slots = Math.max(0, 2 - state.draftDeliveryPhotos.length);
      if (!slots) {
        showToast('الحد الأقصى صورتين عند التسليم', 'warn');
        return;
      }
      for (const f of Array.from(files).slice(0, slots)) {
        try {
          const img = await DB.compressImageFile(f, 800, 0.7);
          state.draftDeliveryPhotos.push(img);
        } catch (e) {}
      }
      const g = document.getElementById('delivery-photo-grid');
      if (g) {
        g.innerHTML = state.draftDeliveryPhotos.map((src, i) => `
          <div class="photo-thumb"><img src="${src}" alt="بعد الصيانة"><button type="button" class="photo-del" onclick="SiyanatiApp.removeDeliveryPhoto(${i})">×</button></div>
        `).join('');
      }
    },
    removeDeliveryPhoto(idx) {
      state.draftDeliveryPhotos.splice(idx, 1);
      const g = document.getElementById('delivery-photo-grid');
      if (g) {
        g.innerHTML = state.draftDeliveryPhotos.map((src, i) => `
          <div class="photo-thumb"><img src="${src}" alt="بعد الصيانة"><button type="button" class="photo-del" onclick="SiyanatiApp.removeDeliveryPhoto(${i})">×</button></div>
        `).join('');
      }
    },
    clearDeliverySignature() {
      state.draftDeliverySignature = '';
      if (state.activeDeliverySigCtrl) state.activeDeliverySigCtrl.clear();
    },
    async submitSecureDelivery(e, id) {
      e.preventDefault();
      const t = state.tickets.find((x) => x.id === id);
      if (!t) return;
      const fd = new FormData(e.target);
      const enteredPin = String(fd.get('enteredPin') || '').trim();
      const delegated = fd.get('delegatedMode') === '1';
      const receiverName = String(fd.get('receiverName') || '').trim();
      const receiverId = String(fd.get('receiverId') || '').trim();
      const pinMatches = Boolean(t.pickupPin && enteredPin === String(t.pickupPin));

      if (!pinMatches && !delegated) {
        showToast('⚠️ أدخل كود الاستلام السري المطابق، أو فعّل خيار التسليم لمفوّض مع بيانات الهوية', 'warn');
        return;
      }
      if (delegated && (!receiverName || !receiverId)) {
        showToast('⚠️ يجب تسجيل اسم ورقم هوية/موبايل المستلم المفوّض لحماية الطرفين', 'warn');
        return;
      }

      const postChecks = [];
      e.target.querySelectorAll('input[name="postChecks"]:checked').forEach((cb) => postChecks.push(cb.value));

      const nowIso = new Date().toISOString();
      const autoAt = new Date(Date.now() + 24 * 3600000).toISOString();
      t.status = 'delivery_pending';
      t.deposit = Number(t.estimatedCost) || 0;
      t.deliveryMarkedAt = nowIso;
      t.deliveryAutoConfirmAt = autoAt;
      t.deliveredAt = null;
      t.deliveryConfirmation = null;
      t.handover = {
        pinVerified: pinMatches,
        delegated: !pinMatches && delegated,
        receiverName: delegated ? receiverName : '',
        receiverId: delegated ? receiverId : '',
        postChecks,
        photos: state.draftDeliveryPhotos.slice(),
        signature: state.draftDeliverySignature || '',
        deliveredBy: state.role === 'owner' ? 'صاحب المحل' : 'فني',
        at: nowIso
      };
      t.history = t.history || [];
      t.history.push({
        status: 'delivery_pending',
        at: nowIso,
        note: `تسليم موثّق (${pinMatches ? 'تم التحقق بالكود السري 🔑' : 'مفوّض: ' + receiverName})` + (state.draftDeliverySignature ? ' + توقيع العميل ✍️' : '') + ' — مهلة 24 ساعة لتأكيد العميل'
      });

      await DB.saveTicket(t);
      await refreshData();
      syncCloudTicketSafe(t);
      actions.closeSecureDeliveryModal();
      render();
      renderDetailModal();
      showToast('🛡️ تم توثيق التسليم الآمن — بانتظار تأكيد العميل (24 ساعة للاعتراض) وبعدها يُحتسب المكسب', 'ok');
    },
    async deliverAndCollect(id) {
      return actions.openSecureDeliveryModal(id);
    },
    async customerDeliveryRespond(ticketId, decision) {
      let t = state.tickets.find((x) => x.id === ticketId || x.ticketNo === ticketId);
      const isCloudOnly = !t && state.portalCloudTicket && (state.portalCloudTicket.ticketId === ticketId || state.portalCloudTicket.ticketNo === ticketId);
      if (isCloudOnly) t = state.portalCloudTicket;
      if (!t) return;
      const noteEl = document.getElementById('cust-delivery-note-' + (t.id || t.ticketNo));
      const note = noteEl ? String(noteEl.value || '').trim() : '';
      const nowIso = new Date().toISOString();

      if (decision === 'dispute') {
        if (!confirm('هل تريد تسجيل اعتراض أنك لم تستلم الجهاز بعد؟')) return;
        if (isCloudOnly && Cloud && Cloud.isConnected()) {
          await Cloud.submitPublicDeliveryResponse(t.ticketNo, 'dispute', note);
        }
        t.status = 'delivery_disputed';
        t.deliveredAt = null;
        t.deliveryConfirmation = { status: 'disputed', at: nowIso, note: note || 'اعترض العميل: لم يتم استلام الجهاز' };
        if (!isCloudOnly) {
          t.history = t.history || [];
          t.history.push({ status: 'delivery_disputed', at: nowIso, note: '⚠️ اعترض العميل على التسليم: ' + (note || 'لم يستلم الجهاز') });
          await DB.saveTicket(t);
          await refreshData();
          syncCloudTicketSafe(t);
        }
        render();
        showToast('⚠️ تم تسجيل اعتراضك وإبلاغ إدارة المحل فوراً', 'warn');
        return;
      }

      if (isCloudOnly && Cloud && Cloud.isConnected()) {
        await Cloud.submitPublicDeliveryResponse(t.ticketNo, 'confirm', note);
      }
      t.status = 'delivered';
      t.deliveredAt = nowIso;
      t.deliveryConfirmation = { status: 'confirmed_by_customer', at: nowIso, note };
      if (!isCloudOnly) {
        t.history = t.history || [];
        t.history.push({ status: 'delivered', at: nowIso, note: '✅ وافق العميل وأكّد استلام الجهاز — تم احتساب المكسب في الأرباح' + (note ? ' (' + note + ')' : '') });
        await DB.saveTicket(t);
        await refreshData();
        syncCloudTicketSafe(t);
      }
      render();
      showToast('✅ تم تأكيد استلام الجهاز بنجاح — شكراً لتعاملك معنا!', 'ok');
    },
    selectBranch(branchId) {
      state.activeBranchId = branchId;
      render();
    },
    openAddBranchModal() {
      if (state.role === 'tech') {
        showToast('إضافة الفروع متاحة لصاحب المحل فقط', 'warn');
        return;
      }
      const branches = getBranches();
      const limit = getBranchLimitForCurrentPlan();
      const eff = getEffectivePlan();
      if (Number.isFinite(limit) && branches.length >= limit) {
        const modal = document.getElementById('receipt-modal');
        if (!modal) return;
        const canTrial = !state.settings.trialUsed;
        modal.innerHTML = `
          <div class="modal-sheet">
            <div class="modal-header">
              <h3>🏢 إضافة فرع جديد</h3>
              <button class="modal-close" onclick="SiyanatiApp.closeReceiptModal()">✕</button>
            </div>
            <div class="modal-body">
              <div class="ultra-lock-card">
                <span class="${eff === 'free' ? 'brand-pro' : 'brand-ultra'}">${eff === 'free' ? 'متاح في PRO (3 فروع) و ULTRA (∞)' : 'ميزة ULTRA — فروع غير محدودة ∞'}</span>
                <h3>وصلت للحد الأقصى للفروع (${branches.length} / ${limit})</h3>
                <p>${eff === 'free'
                  ? 'الباقة المجانية تشمل فرع واحد فقط. رقّي إلى PRO لإضافة حتى 3 فروع، أو ULTRA لعدد فروع غير محدود (∞)!'
                  : 'باقة PRO تشمل حتى 3 فروع. رقّي إلى ULTRA لإضافة عدد غير محدود من الفروع (∞)!'}</p>
                <div class="btn-row">
                  ${eff === 'free' ? `<button type="button" class="btn btn-outline" onclick="SiyanatiApp.closeReceiptModal(); SiyanatiApp.chooseProPlan('shop')">${canTrial ? 'جرّب PRO 3 أيام' : 'ترقية لـ PRO (3 فروع)'}</button>` : ''}
                  <button type="button" class="btn btn-primary" onclick="SiyanatiApp.closeReceiptModal(); SiyanatiApp.chooseProPlan('center')">${canTrial ? 'جرّب ULTRA 3 أيام' : 'ترقية لـ ULTRA (∞)'}</button>
                </div>
              </div>
            </div>
          </div>
        `;
        modal.classList.add('open');
        return;
      }
      const modal = document.getElementById('receipt-modal');
      if (!modal) return;
      modal.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-ticket-no">الفروع (${branches.length} / ${Number.isFinite(limit) ? limit : '∞'})</div>
              <h3>🏢 إضافة فرع جديد</h3>
            </div>
            <button class="modal-close" onclick="SiyanatiApp.closeReceiptModal()">✕</button>
          </div>
          <div class="modal-body">
            <form onsubmit="SiyanatiApp.submitNewBranch(event)">
              <div class="field">
                <label>اسم الفرع *</label>
                <input type="text" name="branchName" required placeholder="مثال: فرع مدينة نصر / فرع المعادي">
              </div>
              <div class="field">
                <label>عنوان الفرع</label>
                <input type="text" name="branchAddress" placeholder="الشارع والمنطقة">
              </div>
              <div class="field">
                <label>رقم هاتف الفرع</label>
                <input type="tel" name="branchPhone" dir="ltr" placeholder="010...">
              </div>
              <button type="submit" class="btn btn-primary btn-lg btn-block">✅ حفظ وإضافة الفرع</button>
            </form>
          </div>
        </div>
      `;
      modal.classList.add('open');
    },
    async submitNewBranch(e) {
      e.preventDefault();
      const branches = getBranches().slice();
      const limit = getBranchLimitForCurrentPlan();
      if (Number.isFinite(limit) && branches.length >= limit) {
        showToast('وصلت للحد الأقصى للفروع في باقتك الحالية', 'warn');
        closeReceiptModal();
        return;
      }
      const fd = new FormData(e.target);
      const newBr = {
        id: 'br_' + Date.now().toString(36),
        name: String(fd.get('branchName') || '').trim(),
        address: String(fd.get('branchAddress') || '').trim(),
        phone: String(fd.get('branchPhone') || '').trim()
      };
      branches.push(newBr);
      state.settings.branches = branches;
      await DB.saveSettings(state.settings);
      await refreshData();
      state.activeBranchId = newBr.id;
      closeReceiptModal();
      render();
      showToast(`🏢 تم إضافة "${newBr.name}" بنجاح!`, 'ok');
    },
    async deleteBranch(branchId) {
      if (state.role === 'tech') return;
      if (!confirm('حذف هذا الفرع؟ (ستبقى تذاكره محفوظة في كل الفروع)')) return;
      const branches = getBranches().filter((b) => b.id !== branchId);
      state.settings.branches = branches.length ? branches : [{ id: 'br_main', name: 'الفرع الرئيسي', address: state.settings.address || '', phone: state.settings.phone || '' }];
      await DB.saveSettings(state.settings);
      await refreshData();
      if (state.activeBranchId === branchId) state.activeBranchId = 'all';
      render();
      showToast('تم حذف الفرع', 'info');
    },
    async deleteTicket(id) {
      if (!confirm('هل أنت متأكد من حذف هذه التذكرة نهائياً؟')) return;
      const existing = state.tickets.find((x) => x.id === id);
      await DB.deleteTicket(id);
      if (Cloud && Cloud.isConnected() && existing) {
        Cloud.deleteTicketCloud(existing.id, existing.ticketNo).catch(() => {});
      }
      state.activeDetailId = null;
      await refreshData();
      renderDetailModal();
      render();
      showToast('تم حذف التذكرة', 'info');
    },
    openReceiptPreview,
    closeReceiptModal,
    doPrint(ticketId) {
      const t = state.tickets.find((x) => x.id === ticketId);
      if (t) Receipt.printReceipt(t, state.settings, state.receiptFormat);
    },
    async addExpense(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      await DB.saveExpense({
        title: String(fd.get('title') || '').trim(),
        amount: Number(fd.get('amount')) || 0,
        category: String(fd.get('category') || ''),
        date: String(fd.get('date') || new Date().toISOString().slice(0, 10))
      });
      await refreshData();
      render();
      showToast('تم تسجيل المصروف بنجاح', 'ok');
    },
    async deleteExpense(id) {
      if (!confirm('حذف هذا المصروف؟')) return;
      await DB.deleteExpense(id);
      await refreshData();
      render();
      showToast('تم حذف المصروف', 'info');
    },
    switchRole(targetRole) {
      if (targetRole === state.role) return;
      showToast('🔒 لا يمكن الانتقال لواجهة أخرى مباشرة — يرجى تسجيل الخروج أولاً ثم تسجيل الدخول في الواجهة المطلوبة', 'warn');
    },
    toggleRoleQuick() {
      showToast('🔒 للانتقال بين واجهة المدير والفني والعميل يرجى تسجيل الخروج أولاً', 'warn');
    },
    logoutUser() {
      state.authUser = null;
      state.role = 'owner';
      state.tab = 'home';
      state.activeDetailId = null;
      state.checkoutPlanId = null;
      state.portalSelectedShopCode = '';
      state.portalShopSubView = 'menu';
      state.adPortal.fromOnboarding = false;
      state.adPortal.lastSubmittedAd = null;
      state.onboarding.active = true;
      state.onboarding.step = 'welcome';
      state.onboarding.authMode = 'login';
      state.onboarding.authError = '';
      closeReceiptModal();
      renderDetailModal();
      updateHeaderAndNav();
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
      showToast('🚪 تم تسجيل الخروج بنجاح — اختر الواجهة المطلوبة لتسجيل الدخول', 'info');
    },
    openChangePasswordModal() {
      if (!state.authUser || !state.authUser.id) {
        showToast('يرجى تسجيل الدخول أولاً لتغيير كلمة المرور', 'warn');
        return;
      }
      const modal = document.getElementById('receipt-modal');
      if (!modal) return;
      const roleLabels = {
        owner: '👑 صاحب المحل (المدير)',
        tech: '🔧 فني الصيانة (حسابك الشخصي فقط)',
        customer: '⏱️ حساب العميل',
        advertiser: '📢 حساب المعلن'
      };
      const isTech = state.role === 'tech';
      modal.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-ticket-no">${roleLabels[state.role] || 'حساب المستخدم'}</div>
              <h3>🔑 تغيير كلمة المرور الخاصة بك</h3>
            </div>
            <button type="button" class="modal-close" onclick="SiyanatiApp.closeReceiptModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="ad-sla-confirm-note" style="margin-bottom:12px">
              ${isTech
                ? '🔒 يمكنك تغيير كلمة مرور <strong>حسابك الشخصي فقط</strong>. لا يملك أي فني صلاحية تغيير كلمة مرور فني آخر — <strong>صاحب المحل فقط</strong> يملك صلاحية تعديل كلمات مرور الفنيين.'
                : '🔒 تغيير كلمة مرور حسابك الشخصي المسجل باسم: <strong>' + esc(state.authUser.name || '') + '</strong>.'}
            </div>
            <form onsubmit="SiyanatiApp.submitChangeOwnPassword(event)" autocomplete="off">
              <div class="field">
                <label>كلمة المرور الحالية *</label>
                <input type="password" name="currentPassword" required dir="ltr" autocomplete="current-password" placeholder="أدخل كلمة المرور الحالية">
              </div>
              <div class="field">
                <label>كلمة المرور الجديدة (6 أحرف أو أرقام على الأقل) *</label>
                <input type="password" name="newPassword" required minlength="6" dir="ltr" autocomplete="new-password" placeholder="أدخل كلمة المرور الجديدة">
              </div>
              <div class="field">
                <label>تأكيد كلمة المرور الجديدة *</label>
                <input type="password" name="confirmNewPassword" required minlength="6" dir="ltr" autocomplete="new-password" placeholder="أعد كتابة كلمة المرور الجديدة">
              </div>
              <button type="submit" class="btn btn-primary btn-lg btn-block">✅ حفظ كلمة المرور الجديدة</button>
            </form>
          </div>
        </div>
      `;
      modal.classList.add('open');
    },
    async submitChangeOwnPassword(e) {
      e.preventDefault();
      if (!state.authUser || !state.authUser.id) return;
      const fd = new FormData(e.target);
      const currentPassword = String(fd.get('currentPassword') || '');
      const newPassword = String(fd.get('newPassword') || '');
      const confirmNewPassword = String(fd.get('confirmNewPassword') || '');
      if (newPassword.length < 6) {
        showToast('كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف أو أرقام', 'warn');
        return;
      }
      if (newPassword !== confirmNewPassword) {
        showToast('كلمتا المرور الجديدتان غير متطابقتين', 'warn');
        return;
      }
      const res = state.role === 'tech'
        ? await DB.changeTechOwnPassword(state.authUser.id, currentPassword, newPassword)
        : await DB.changeUserOwnPassword(state.authUser.id, currentPassword, newPassword);
      if (!res || !res.ok) {
        showToast((res && res.error) || 'تعذر تغيير كلمة المرور', 'warn');
        return;
      }
      closeReceiptModal();
      showToast('✅ تم تغيير كلمة المرور الخاصة بك بنجاح! استخدمها عند تسجيل الدخول القادم', 'ok');
    },
    toggleTheme() {
      const cur = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('siyanati_theme', next); } catch (e) {}
      const btn = document.getElementById('btn-theme-toggle');
      if (btn) {
        btn.innerHTML = next === 'dark'
          ? '<svg class="theme-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
          : '<svg class="theme-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
      }
      showToast(next === 'light' ? 'المظهر النهاري اللؤلؤي ☀️' : 'المظهر الليلي الفخم 🌙', 'info');
    },
    async saveShopSettings(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const techs = String(fd.get('technicians') || '')
        .split(/[,،]/)
        .map((x) => x.trim())
        .filter(Boolean);
      const updated = Object.assign({}, state.settings, {
        shopName: String(fd.get('shopName') || '').trim(),
        area: String(fd.get('area') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        countryIso: String(fd.get('countryIso') || state.settings.countryIso || 'EG'),
        countryLockedByUser: true,
        countryCode: String(fd.get('countryCode') || '20').trim(),
        currency: String(fd.get('currency') || 'ج.م'),
        ownerPin: String(fd.get('ownerPin') || '1234').trim() || '1234',
        address: String(fd.get('address') || '').trim(),
        workingHours: String(fd.get('workingHours') || '').trim(),
        commercialReg: String(fd.get('commercialReg') || '').trim(),
        taxCard: String(fd.get('taxCard') || '').trim(),
        businessLicense: String(fd.get('businessLicense') || '').trim(),
        terms: String(fd.get('terms') || '').trim(),
        technicians: techs.length ? techs : ['الفني']
      });
      await DB.saveSettings(updated);
      await refreshData();
      updateHeaderAndNav();
      render();
      showToast('تم حفظ إعدادات المحل بنجاح ✅', 'ok');
    },
    async ownerCreateTechAccount(e) {
      e.preventDefault();
      if (state.role !== 'owner') {
        showToast('إنشاء حسابات الفنيين متاح لصاحب المحل فقط', 'warn');
        return;
      }
      const fd = new FormData(e.target);
      const shopCode = (state.settings && state.settings.shopCode) || 'SH-1001';
      const name = String(fd.get('techName') || '').trim();
      const identifier = String(fd.get('techIdentifier') || '').trim();
      const password = String(fd.get('techPassword') || '');
      const res = await DB.createShopTechnicianAccount({
        shopCode,
        name,
        identifier,
        password,
        createdBy: (state.authUser && state.authUser.name) || (state.settings && state.settings.shopName) || 'صاحب المحل'
      });
      if (!res || !res.ok) {
        showToast((res && res.error) || 'تعذر إنشاء حساب الفني', 'warn');
        return;
      }
      // Also append technician name to shop's technician dropdown list if not present
      const currentTechs = Array.isArray(state.settings.technicians) ? state.settings.technicians.slice() : [];
      if (name && !currentTechs.includes(name)) {
        currentTechs.push(name);
        await DB.saveSettings(Object.assign({}, state.settings, { technicians: currentTechs }));
        await refreshData();
      }
      e.target.reset();
      render();
      showToast(`تم إنشاء حساب الفني "${name}" بنجاح — يمكنه الآن تسجيل الدخول بكود المحل ${shopCode} ✅`, 'ok');
    },
    ownerToggleTechAccount(techId) {
      if (state.role !== 'owner') return;
      const updated = DB.toggleShopTechnicianStatus(techId);
      if (!updated) return;
      render();
      showToast(updated.status === 'suspended' ? `تم إيقاف حساب الفني ${updated.name}` : `تم تفعيل حساب الفني ${updated.name} ✅`, 'info');
    },
    async ownerResetTechPassword(techId) {
      if (state.role !== 'owner') return;
      const nextPass = prompt('أدخل كلمة المرور الجديدة للفني (6 أحرف أو أرقام على الأقل):');
      if (nextPass === null) return;
      const res = await DB.resetShopTechnicianPassword(techId, nextPass);
      if (!res || !res.ok) {
        showToast((res && res.error) || 'تعذر تحديث كلمة المرور', 'warn');
        return;
      }
      showToast(`تم تحديث كلمة مرور الفني ${res.tech.name} بنجاح ✅`, 'ok');
    },
    ownerDeleteTechAccount(techId) {
      if (state.role !== 'owner') return;
      if (!confirm('حذف حساب هذا الفني نهائياً؟ لن يتمكن من الدخول مجدداً.')) return;
      DB.deleteShopTechnicianAccount(techId);
      render();
      showToast('تم حذف حساب الفني نهائياً', 'info');
    },
    async onLogoUpload(files) {
      if (!files || !files[0]) return;
      const logo = await DB.compressImageFile(files[0], 300, 0.8);
      state.settings.logo = logo;
      await DB.saveSettings(state.settings);
      render();
      showToast('تم تحديث لوجو المحل', 'ok');
    },
    async clearLogo() {
      state.settings.logo = '';
      await DB.saveSettings(state.settings);
      render();
    },
    setBillingCycleView(cycle) {
      state.billingCycleView = cycle;
      render();
    },
    async chooseProPlan(planId) {
      actions.openCheckout(planId, 'shop');
    },
    openCheckout(planId, kindOrOpts) {
      const opts = typeof kindOrOpts === 'object' && kindOrOpts ? kindOrOpts : { kind: kindOrOpts || 'shop' };
      const kind = opts.kind === 'customer' ? 'customer' : 'shop';
      const defaultCycle = kind === 'customer'
        ? (state.custBillingCycle === 'yearly' ? 'yearly' : 'monthly')
        : (state.billingCycleView === 'yearly' ? 'yearly' : 'monthly');
      state.checkoutPlanId = planId;
      state.checkout = {
        kind,
        planId,
        billingCycle: opts.billingCycle === 'yearly' ? 'yearly' : (opts.billingCycle === 'monthly' ? 'monthly' : defaultCycle),
        channel: 'card',
        receiptImage: '',
        fromOnboarding: Boolean(opts.fromOnboarding),
        error: '',
        lastReceipt: null
      };
      renderCheckoutModal();
    },
    switchCheckoutCycle(cycle) {
      const next = cycle === 'yearly' ? 'yearly' : 'monthly';
      state.checkout.billingCycle = next;
      if (state.checkout.kind === 'customer') state.custBillingCycle = next;
      else state.billingCycleView = next;
      state.checkout.error = '';
      renderCheckoutModal();
    },
    setCheckoutChannel(channel) {
      state.checkout.channel = channel === 'transfer' ? 'transfer' : 'card';
      state.checkout.error = '';
      renderCheckoutModal();
    },
    async onCheckoutReceiptUpload(files) {
      if (!files || !files[0]) return;
      try {
        const img = await DB.compressImageFile(files[0], 680, 0.78);
        state.checkout.receiptImage = img;
        state.checkout.error = '';
        renderCheckoutModal();
        showToast('تم إرفاق صورة إيصال التحويل بنجاح ✅', 'ok');
      } catch (err) {
        showToast('تعذر قراءة صورة الإيصال المختارة', 'warn');
      }
    },
    clearCheckoutReceipt() {
      state.checkout.receiptImage = '';
      renderCheckoutModal();
    },
    closeCheckout() {
      const wasOnboarding = Boolean(state.checkout && state.checkout.fromOnboarding);
      const hadReceipt = Boolean(state.checkout && state.checkout.lastReceipt);
      state.checkoutPlanId = null;
      state.checkout = {
        kind: 'shop',
        planId: null,
        billingCycle: 'monthly',
        channel: 'card',
        receiptImage: '',
        fromOnboarding: false,
        error: '',
        lastReceipt: null
      };
      closeReceiptModal();
      if (wasOnboarding) {
        state.role = 'owner';
        state.onboarding.active = false;
        setTab('home');
        if (!hadReceipt) {
          showToast('تم بدء تشغيل محلك على الباقة المجانية — يمكنك السداد والتفعيل التلقائي لأي باقة في أي وقت', 'info');
        }
      }
    },
    async submitVerifiedPayment(e) {
      e.preventDefault();
      const ck = state.checkout;
      if (!ck || !ck.planId) return;
      const fd = new FormData(e.target);
      const countryIso = (state.settings && state.settings.countryIso) || DB.detectCountryOffline();
      const prof = DB.getCountryProfile(countryIso);
      const cur = (state.settings && state.settings.currency) || prof.currency;
      const isYearly = ck.billingCycle === 'yearly';

      let amount = 0;
      let planLabel = '';
      if (ck.kind === 'customer') {
        const pr = DB.getCustomerPlanPricing(ck.planId, countryIso, ck.billingCycle);
        amount = pr.price;
        planLabel = pr.plan.name;
      } else {
        const pl = DB.PLANS_CATALOG[ck.planId];
        if (!pl) return;
        const pr = DB.getPlanPricing(pl.id, countryIso);
        amount = isYearly ? pr.yearly : pr.monthly;
        planLabel = pl.name;
      }

      const verifyRes = DB.verifyAndRecordPayment({
        planType: ck.kind,
        planId: ck.planId,
        billingCycle: ck.billingCycle,
        amount,
        currency: cur,
        countryIso,
        paymentChannel: ck.channel,
        cardHolder: String(fd.get('cardHolder') || '').trim(),
        cardNumber: String(fd.get('cardNumber') || '').trim(),
        cardExpiry: String(fd.get('cardExpiry') || '').trim(),
        cardCvv: String(fd.get('cardCvv') || '').trim(),
        paymentMethod: String(fd.get('paymentMethod') || '').trim(),
        paymentRef: String(fd.get('paymentRef') || '').trim(),
        payerName: String(fd.get('payerName') || fd.get('cardHolder') || (state.authUser && state.authUser.name) || '').trim(),
        payerPhone: String(fd.get('payerPhone') || (state.authUser && state.authUser.phone) || (state.settings && state.settings.phone) || '').trim(),
        receiptImage: ck.receiptImage || '',
        shopCode: (state.settings && state.settings.shopCode) || ''
      });

      if (!verifyRes || !verifyRes.ok) {
        ck.error = (verifyRes && verifyRes.error) || 'تعذر التحقق من السداد — يرجى مراجعة البيانات وإعادة المحاولة';
        renderCheckoutModal();
        showToast(ck.error, 'warn');
        return;
      }

      const receipt = verifyRes.receipt;
      ck.error = '';
      if (Cloud && typeof Cloud.syncPaymentReceipt === 'function') {
        await Cloud.syncPaymentReceipt(receipt).catch(() => {});
      }

      // AUTOMATIC ACTIVATION WITH ZERO MANUAL INTERVENTION
      if (ck.kind === 'customer') {
        if (state.authUser && state.authUser.id) {
          const updatedUser = DB.updateUserCustomerPlan(state.authUser.id, ck.planId, receipt.receiptCode, ck.billingCycle);
          if (updatedUser) {
            state.authUser = updatedUser;
            DB.mergeCloudCustomers([updatedUser]);
            if (Cloud && typeof Cloud.syncRegisteredCustomer === 'function') {
              Cloud.syncRegisteredCustomer(updatedUser).catch(() => {});
            }
          }
        }
        try {
          localStorage.setItem('siyanati_guest_cust_plan', ck.planId);
          localStorage.setItem('siyanati_guest_cust_cycle', ck.billingCycle);
        } catch (err) {}
      } else {
        const updatedShop = Object.assign({}, state.settings, {
          plan: ck.planId,
          billingCycle: ck.billingCycle,
          subscriptionStatus: 'active',
          trialUsed: true,
          paidEndsAt: receipt.expiresAt,
          lastPaymentReceiptId: receipt.id,
          lastPaymentReceiptCode: receipt.receiptCode
        });
        await DB.saveSettings(updatedShop);
        await refreshData();
        syncCurrentShopToAdminRegistry();
        if (Cloud && typeof Cloud.syncShop === 'function') {
          Cloud.syncShop(updatedShop, state.tickets.length).catch(() => {});
        }
        syncCloudStorefrontSafe();
        updateHeaderAndNav();
      }

      ck.lastReceipt = receipt;
      render();
      renderCheckoutModal();
      showToast(`✅ تم السداد وتفعيل «${planLabel}» تلقائياً فوراً (${receipt.receiptCode})`, 'ok');
    },
    async confirmPaidSubscription() {
      // Strictly blocked: paid plans can NEVER be activated without going through verified payment checkout!
      showToast('🔒 لا يمكن تفعيل أي باقة إلا بعد إتمام السداد داخل بوابة الدفع الآلي', 'warn');
      renderCheckoutModal();
    },

    // ---------- GLOBAL REQUESTS & COMPLAINTS ACTIONS (الطلبات والشكاوي للجميع) ----------
    openSupportModal(initialTab) {
      state.support.open = true;
      state.support.tab = initialTab === 'track' ? 'track' : 'new';
      state.support.lastCreated = null;
      renderSupportModal();
    },
    closeSupportModal() {
      state.support.open = false;
      renderSupportModal();
    },
    setSupportTab(tab) {
      state.support.tab = tab === 'track' ? 'track' : 'new';
      if (tab === 'new') state.support.lastCreated = null;
      renderSupportModal();
    },
    setSupportType(type) {
      state.support.type = ['request', 'complaint', 'suggestion'].includes(type) ? type : 'complaint';
      renderSupportModal();
    },
    setSupportTrackQuery(val) {
      state.support.trackQuery = val;
      renderSupportModal();
      const inp = document.getElementById('support-track-inp');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
      }
    },
    submitSupportRequest(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const senderRole = state.onboarding.active
        ? 'guest'
        : (['owner', 'tech', 'customer', 'advertiser'].includes(state.role) ? state.role : 'guest');
      const res = DB.createSupportRequest({
        type: state.support.type || 'complaint',
        senderRole,
        senderName: String(fd.get('senderName') || '').trim(),
        senderPhone: String(fd.get('senderPhone') || '').trim(),
        senderEmail: String(fd.get('senderEmail') || '').trim(),
        shopOrTicketRef: String(fd.get('shopOrTicketRef') || '').trim(),
        subject: String(fd.get('subject') || '').trim(),
        message: String(fd.get('message') || '').trim()
      });
      if (!res || !res.ok) {
        showToast((res && res.error) || 'يرجى استكمال جميع الحقول المطلوبة', 'warn');
        return;
      }
      if (Cloud && typeof Cloud.syncSupportRequest === 'function') {
        Cloud.syncSupportRequest(res.request).catch(() => {});
      }
      state.support.lastCreated = res.request;
      renderSupportModal();
      if (state.admin.view === 'dashboard') render();
      showToast(`✅ تم إرسال طلبك/شكواك بنجاح برقم متابعة ${res.request.reqCode}`, 'ok');
    },
    async downgradeToFree() {
      const updated = Object.assign({}, state.settings, {
        plan: 'free',
        subscriptionStatus: 'free'
      });
      await DB.saveSettings(updated);
      await refreshData();
      syncCurrentShopToAdminRegistry();
      updateHeaderAndNav();
      actions.closeCheckout();
      render();
      showToast('تم الرجوع للباقة المجانية — جميع بياناتك محفوظة بالكامل', 'info');
    },
    copyText(text) {
      const val = String(text || '');
      if (!val) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(() => showToast('تم النسخ إلى الحافظة ✅', 'ok')).catch(() => {
          prompt('انسخ النص التالي:', val);
        });
      } else {
        prompt('انسخ النص التالي:', val);
      }
    },
    onBrandLogoTap() {
      logoTapCount++;
      clearTimeout(logoTapTimer);
      if (logoTapCount >= 5) {
        logoTapCount = 0;
        actions.openAdminLogin();
        return;
      }
      logoTapTimer = setTimeout(() => { logoTapCount = 0; }, 1600);
    },

    // ---------- BILINGUAL (AR / EN) SWITCHER ----------
    toggleLanguage() {
      if (!I18n) return;
      const next = I18n.toggleLang();
      const slot = document.getElementById('sponsored-ad-slot');
      if (slot) slot.removeAttribute('data-rendered-ad');
      updateHeaderAndNav();
      render();
      showToast(next === 'en' ? 'Language switched to English ✅' : 'تم التبديل إلى اللغة العربية ✅', 'ok');
    },

    // ---------- SPONSORED ADS WIDGET & PORTAL ACTIONS ----------
    toggleAdMute() {
      state.adWidget.muted = !state.adWidget.muted;
      const slot = document.getElementById('sponsored-ad-slot');
      if (slot) {
        const vid = slot.querySelector('video.ad-video-el');
        if (vid) vid.muted = state.adWidget.muted;
        const btn = slot.querySelector('.ad-mute-btn');
        if (btn) btn.textContent = state.adWidget.muted ? '🔇' : '🔊';
      }
    },
    resetAdWidgetPosition() {
      try { localStorage.removeItem(LS_AD_POS_KEY); } catch (e) {}
      const slot = document.getElementById('sponsored-ad-slot');
      if (slot) applySavedAdWidgetPosition(slot);
      showToast('تم إرجاع شاشة الإعلانات لمكانها الافتراضي ↺', 'info');
    },
    onSponsoredAdClick(adId) {
      const ad = DB.getAds().find((a) => a.id === adId);
      if (!ad) return;
      DB.recordAdMetric(ad.id, 'clicks');
      const val = String(ad.ctaValue || '').trim();
      if (ad.ctaType === 'whatsapp') {
        const wa = Receipt.normalizePhone(val, (state.settings && state.settings.countryCode) || '20');
        if (wa) window.open(`https://wa.me/${wa}?text=${encodeURIComponent('مرحباً، شاهدت إعلانكم (' + ad.title + ') على تطبيق صيانتي')}`, '_blank', 'noopener');
      } else if (ad.ctaType === 'phone') {
        window.location.href = 'tel:' + val;
      } else if (ad.ctaType === 'url') {
        const safeUrl = /^https?:\/\//i.test(val) ? val : ('https://' + val);
        window.open(safeUrl, '_blank', 'noopener');
      } else if (ad.ctaType === 'shop') {
        const code = val.toUpperCase();
        if (state.role === 'customer' && !state.onboarding.active) {
          state.portalTab = 'shops';
          state.portalSelectedShopCode = code;
          state.portalShopSubView = 'store';
          setTab('portal');
          showToast('جاري فتح متجر المحل المعلن...', 'info');
        } else {
          actions.copyText(code);
          showToast(`🏪 كود المحل المعلن (${code}) تم نسخه — سجّل دخولك كعميل لتصفح متجره`, 'info');
        }
      }
    },
    openAdPortal(fromOnboarding) {
      if (!state.authUser) {
        actions.obRequireAuth('advertiser');
        return;
      }
      if (state.role !== 'advertiser') {
        showToast('🔒 للدخول لبوابة الإعلانات يرجى تسجيل الخروج أولاً ثم الدخول كمعلن', 'warn');
        return;
      }
      state.adPortal.fromOnboarding = Boolean(fromOnboarding);
      state.adPortal.countryIso = (state.settings && state.settings.countryIso) || DB.detectCountryOffline();
      state.adPortal.lastSubmittedAd = null;
      if (state.authUser) {
        if (!state.adPortal.draftAdvertiser && state.authUser.name) state.adPortal.draftAdvertiser = state.authUser.name;
        if (!state.adPortal.draftPhone && state.authUser.phone) state.adPortal.draftPhone = state.authUser.phone;
        if (!state.adPortal.draftEmail && state.authUser.email) state.adPortal.draftEmail = state.authUser.email;
      }
      state.onboarding.active = false;
      state.admin.view = 'closed';
      state.activeDetailId = null;
      renderDetailModal();
      setTab('ads');
    },
    closeAdPortal() {
      actions.logoutUser();
    },
    adSetSubTab(sub) {
      state.adPortal.subTab = sub;
      render();
    },
    adSetCountry(iso) {
      state.adPortal.countryIso = iso;
      render();
    },
    adSetBillingCycle(cycle) {
      state.adPortal.billingCycle = cycle === 'yearly' ? 'yearly' : 'monthly';
      render();
    },
    adSelectPackage(pkgId) {
      state.adPortal.selectedPkg = pkgId;
      const pkg = DB.getAdPackage(pkgId);
      if (state.adPortal.draftVideoDur && state.adPortal.draftVideoDur > pkg.maxDurationSec) {
        state.adPortal.draftVideoData = '';
        state.adPortal.draftVideoMime = '';
        state.adPortal.draftVideoDur = 0;
        showToast(`تم حذف الفيديو المرفوع لأن مدته تتجاوز حد الباقة الجديدة (${pkg.maxDurationSec} ثانية)`, 'warn');
      }
      render();
    },
    adSetMediaType(type) {
      state.adPortal.mediaType = type === 'video' ? 'video' : 'image';
      render();
    },
    adSetCtaType(type) {
      state.adPortal.ctaType = type;
      render();
    },
    adUpdateDraft(field, value) {
      state.adPortal[field] = value;
      // Update live preview card in-place without re-rendering form inputs
      const ap = state.adPortal;
      const isEn = Boolean(I18n && I18n.isEn());
      const ctaDef = DB.AD_CTA_TYPES.find((c) => c.id === ap.ctaType) || DB.AD_CTA_TYPES[0];
      const tEl = document.getElementById('ad-prev-title');
      const dEl = document.getElementById('ad-prev-desc');
      const sEl = document.getElementById('ad-prev-sponsor');
      const bEl = document.getElementById('ad-prev-btn');
      if (tEl) tEl.textContent = ap.draftTitle.trim() || (isEn ? 'Your Catchy Ad Headline Here' : 'عنوان إعلانك الجذاب يظهر هنا');
      if (dEl) dEl.textContent = ap.draftText.trim() || (isEn ? 'Write a short offer description to appear in the permanent bottom-left ad box.' : 'اكتب وصفاً مختصراً لعرضك أو خدمتك ليظهر بوضوح في شاشة الإعلانات الدائمة أسفل يسار الشاشة.');
      if (sEl) sEl.textContent = (isEn ? 'By: ' : 'بواسطة: ') + (ap.draftAdvertiser.trim() || (isEn ? 'Your Shop or Company' : 'اسم محلك أو شركتك'));
      if (bEl) bEl.textContent = ap.draftCtaLabel.trim() || (isEn ? ctaDef.btnTextEn : ctaDef.btnText);

      if (field === 'draftPromoCode') {
        const promoEl = document.getElementById('ad-prev-promo');
        if (promoEl) {
          const code = String(value || '').trim();
          promoEl.style.display = code ? '' : 'none';
          const strong = promoEl.querySelector('strong');
          if (strong) strong.textContent = code;
        } else if (ap.selectedPkg === 'vip_30d' && String(value || '').trim()) {
          // Insert promo pill cleanly inside live preview if not yet rendered
          if (sEl && sEl.parentNode) {
            const pill = document.createElement('div');
            pill.className = 'ad-vip-promo-pill';
            pill.id = 'ad-prev-promo';
            pill.innerHTML = `🎟️ <strong dir="ltr">${esc(String(value).trim())}</strong> 📋`;
            sEl.parentNode.insertBefore(pill, sEl);
          }
        }
      }
      if (field === 'draftVideoUrl' && ap.mediaType === 'video' && !ap.draftVideoData) {
        const vUrl = String(value || '').trim();
        const prevWrap = document.querySelector('.ad-live-preview-col .ad-video-wrap');
        if (prevWrap) {
          if (vUrl) {
            prevWrap.innerHTML = `<video class="ad-video-el" src="${esc(vUrl)}" autoplay loop muted playsinline></video>`;
          } else {
            prevWrap.innerHTML = `<div class="ad-video-empty">🎬 ${isEn ? 'Video Preview' : 'معاينة الفيديو'}</div>`;
          }
        }
      }
    },
    async adUploadImage(files, field) {
      if (!files || !files[0]) return;
      try {
        const dataUrl = await DB.compressImageFile(files[0], 560, 0.78);
        state.adPortal[field] = dataUrl;
        render();
        showToast('تم رفع الصورة وضغطها بنجاح ✅', 'ok');
      } catch (e) {
        showToast('تعذر قراءة الصورة المختارة', 'warn');
      }
    },
    adClearImage(field) {
      state.adPortal[field] = '';
      render();
    },
    async adUploadVideo(files) {
      if (!files || !files[0]) return;
      const pkg = DB.getAdPackage(state.adPortal.selectedPkg);
      try {
        const res = await DB.readVideoFileWithDuration(files[0], pkg.maxDurationSec, 8);
        state.adPortal.draftVideoData = res.dataUrl;
        state.adPortal.draftVideoMime = res.mimeType;
        state.adPortal.draftVideoDur = res.durationSec;
        render();
        showToast(`تم تجهيز الفيديو الإعلاني بنجاح (${res.durationSec} ثانية) ✅`, 'ok');
      } catch (err) {
        showToast((err && err.message) || 'تعذر قراءة ملف الفيديو المختار', 'warn');
      }
    },
    adClearVideo() {
      state.adPortal.draftVideoData = '';
      state.adPortal.draftVideoMime = '';
      state.adPortal.draftVideoDur = 0;
      render();
    },
    async submitAdRequest(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const ap = state.adPortal;
      const countryIso = ap.countryIso || (state.settings && state.settings.countryIso) || DB.detectCountryOffline();
      const adCycle = ap.billingCycle === 'yearly' ? 'yearly' : 'monthly';
      const pricing = DB.getAdPackagePrice(ap.selectedPkg, countryIso, adCycle);
      const pkg = pricing.pkg;
      const title = String(fd.get('title') || '').trim();
      const description = String(fd.get('description') || '').trim();
      const advertiserName = String(fd.get('advertiserName') || '').trim();
      const advertiserPhone = String(fd.get('advertiserPhone') || '').trim();
      const ctaValue = String(fd.get('ctaValue') || '').trim();
      const paymentRef = String(fd.get('paymentRef') || '').trim();
      const mediaType = ap.mediaType === 'video' ? 'video' : 'image';
      const videoUrl = mediaType === 'video' ? String(fd.get('videoUrl') || ap.draftVideoUrl || '').trim() : '';
      const promoCode = pkg.id === 'vip_30d' ? String(fd.get('promoCode') || ap.draftPromoCode || '').trim().slice(0, 24) : '';

      if (!title || !description || !advertiserName || !advertiserPhone || !ctaValue || !paymentRef) {
        showToast('يرجى استكمال جميع الحقول المطلوبة ومرجع التحويل', 'warn');
        return;
      }

      if (mediaType === 'video') {
        if (!ap.draftVideoData && !videoUrl) {
          showToast('يرجى رفع ملف فيديو أو لصق رابط فيديو مباشر للإعلان', 'warn');
          return;
        }
        if (ap.draftVideoData && ap.draftVideoDur > pkg.maxDurationSec) {
          showToast(`مدة الفيديو تتجاوز الحد الأقصى للباقة (${pkg.maxDurationSec} ثانية)`, 'warn');
          return;
        }
      }

      let videoMediaId = '';
      if (mediaType === 'video' && ap.draftVideoData) {
        videoMediaId = 'advid_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
        await DB.saveAdMedia(videoMediaId, ap.draftVideoData, ap.draftVideoMime);
      }

      const adRec = DB.saveAd({
        packageId: pkg.id,
        billingCycle: pricing.billingCycle,
        durationDays: pricing.durationDays,
        maxDurationSec: pkg.maxDurationSec,
        intervalMinutes: pkg.intervalMinutes,
        price: pricing.price,
        currency: pricing.currency,
        countryIso,
        advertiserName,
        advertiserPhone,
        advertiserEmail: String(fd.get('advertiserEmail') || '').trim(),
        title,
        description,
        ctaType: String(fd.get('ctaType') || ap.ctaType || 'whatsapp'),
        ctaValue,
        ctaLabel: String(fd.get('ctaLabel') || '').trim(),
        targetCountry: String(fd.get('targetCountry') || 'ALL'),
        targetAudience: String(fd.get('targetAudience') || 'all'),
        paymentMethod: String(fd.get('paymentMethod') || '').trim(),
        paymentRef,
        mediaType,
        image: mediaType === 'image' ? (ap.draftImage || '') : '',
        videoMediaId,
        videoUrl,
        videoDurationSec: mediaType === 'video' ? (ap.draftVideoDur || pkg.maxDurationSec) : 0,
        promoCode,
        receiptImage: ap.draftReceiptImage || '',
        status: 'pending'
      });

      if (Cloud && Cloud.isConnected() && typeof Cloud.submitPublicAdRequest === 'function') {
        Cloud.submitPublicAdRequest(adRec).catch(() => {});
      }

      ap.lastSubmittedAd = adRec;
      ap.draftTitle = '';
      ap.draftText = '';
      ap.draftCtaValue = '';
      ap.draftCtaLabel = '';
      ap.draftPromoCode = '';
      ap.draftPaymentRef = '';
      ap.draftImage = '';
      ap.draftVideoData = '';
      ap.draftVideoMime = '';
      ap.draftVideoDur = 0;
      ap.draftVideoUrl = '';
      ap.draftReceiptImage = '';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`تم تسجيل طلب الإعلان ${adRec.adCode} — المراجعة خلال ساعة واحدة بحد أقصى ✅`, 'ok');
    },
    adTrackCode(code) {
      state.adPortal.trackQuery = code;
      state.adPortal.subTab = 'track';
      state.adPortal.lastSubmittedAd = null;
      render();
    },
    adSetTrackQuery(val) {
      state.adPortal.trackQuery = val;
      render();
      const inp = document.getElementById('ad-track-input');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
      }
    },
    adRefreshTrack() {
      render();
    },
    adStartAnother() {
      state.adPortal.lastSubmittedAd = null;
      render();
    },

    // ---------- SMART SECURE 5-DEVELOPER CONSOLE ACTIONS ----------
    openAdminLogin() {
      state.admin.view = 'login';
      state.admin.activeDevId = '';
      state.admin.pendingDevId = '';
      state.admin.showPassword = false;
      state.admin.editingDevId = '';
      state.admin.totpSetupSecret = '';
      state.admin.totpSetupDevId = '';
      state.activeDetailId = null;
      renderDetailModal();
      updateHeaderAndNav();
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    adminLogout() {
      const active = getActiveDeveloper();
      if (active) {
        DB.addDevAuditLog({
          type: 'logout',
          actorEmail: active.email,
          actorName: active.name,
          summary: 'تسجيل خروج آمن من لوحة المطورين'
        });
      }
      if (Cloud && typeof Cloud.stopDeveloperListeners === 'function') {
        Cloud.stopDeveloperListeners();
      }
      state.admin.view = 'login';
      state.admin.activeDevId = '';
      state.admin.pendingDevId = '';
      state.admin.showPassword = false;
      state.admin.editingDevId = '';
      state.admin.totpSetupSecret = '';
      state.admin.totpSetupDevId = '';
      updateHeaderAndNav();
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
      showToast('🔒 تم تسجيل الخروج الآمن من لوحة المطورين', 'info');
    },
    closeAdmin() {
      const active = getActiveDeveloper();
      if (active) {
        DB.addDevAuditLog({
          type: 'logout',
          actorEmail: active.email,
          actorName: active.name,
          summary: 'إغلاق بوابة المطورين والعودة للتطبيق'
        });
      }
      if (Cloud && typeof Cloud.stopDeveloperListeners === 'function') {
        Cloud.stopDeveloperListeners();
      }
      state.admin.view = 'closed';
      state.admin.activeDevId = '';
      state.admin.pendingDevId = '';
      state.admin.editingDevId = '';
      state.admin.totpSetupSecret = '';
      state.admin.totpSetupDevId = '';
      if (location.hash === '#dev-console') {
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
      }
      if (!state.authUser) {
        state.onboarding.active = true;
        state.onboarding.step = 'welcome';
      }
      updateHeaderAndNav();
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    adminTogglePassVis() {
      state.admin.showPassword = !state.admin.showPassword;
      render();
    },
    adminSubmitCreds(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const email = String(fd.get('email') || '').trim().toLowerCase();
      const pass = String(fd.get('password') || '');
      const res = DB.verifyDeveloperCredentials(email, pass);
      if (!res.ok) {
        if (res.reason === 'locked') {
          showToast('🔒 البوابة مقفلة مؤقتاً لمدة 15 دقيقة بسبب تكرار المحاولات الخاطئة', 'warn');
        } else if (res.reason === 'suspended') {
          showToast('⛔ هذا الحساب موقوف حالياً من قِبل المطور الرئيسي', 'warn');
        } else {
          const left = Math.max(0, 5 - ((res.lockout && res.lockout.attempts) || 0));
          showToast(left > 0 ? `بيانات الدخول غير صحيحة (متبقي ${left} محاولات قبل القفل)` : '🔒 تم قفل البوابة لمدة 15 دقيقة', 'warn');
        }
        render();
        return;
      }
      state.admin.pendingDevId = res.developer.id;
      state.admin.pendingEmail = res.developer.email;
      state.admin.challengeA = Math.floor(11 + Math.random() * 29);
      state.admin.challengeB = Math.floor(7 + Math.random() * 19);
      state.admin.view = 'verify';
      if (Cloud && typeof Cloud.tryDeveloperFirebaseAuth === 'function') {
        Cloud.tryDeveloperFirebaseAuth(email, pass).catch(() => {});
      }
      render();
    },
    adminVerifySecondFactor(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const code = String(fd.get('code') || '').trim();
      const dev = DB.findDeveloperById(state.admin.pendingDevId);
      if (!dev) {
        actions.openAdminLogin();
        return;
      }
      if (dev.totpSecret) {
        if (!Security || !Security.verifyTotp(dev.totpSecret, code)) {
          DB.recordDevLoginFailure(dev.email);
          showToast('رمز Google Authenticator غير صحيح أو منتهي الصلاحية', 'warn');
          render();
          return;
        }
      } else {
        const expected = state.admin.challengeA + state.admin.challengeB;
        if (Number(code) !== expected) {
          DB.recordDevLoginFailure(dev.email);
          state.admin.challengeA = Math.floor(11 + Math.random() * 29);
          state.admin.challengeB = Math.floor(7 + Math.random() * 19);
          showToast('ناتج التحقق الأمني غير صحيح — أعد المحاولة', 'warn');
          render();
          return;
        }
      }
      DB.markDeveloperLoggedIn(dev.id);
      state.admin.activeDevId = dev.id;
      state.admin.pendingDevId = '';
      state.admin.lastActivityAt = Date.now();
      state.admin.view = 'dashboard';
      state.admin.subTab = 'shops';
      if (Cloud && Cloud.isConnected()) {
        if (typeof Cloud.startDeveloperListeners === 'function') Cloud.startDeveloperListeners();
        actions.adminForceCloudSync(true);
      }
      render();
      showToast(`أهلاً بك يا ${dev.name} 🛡️`, 'ok');
    },
    async adminForceCloudSync(silent) {
      state.admin.lastActivityAt = Date.now();
      if (!Cloud) return;
      if (!Cloud.isConnected()) {
        await Cloud.init().catch(() => {});
      }
      if (Cloud.isConnected()) {
        await Cloud.flushOutbox().catch(() => {});
        const [cloudShops, cloudCusts, cloudReqs, cloudAds] = await Promise.all([
          typeof Cloud.fetchAllShopsForAdmin === 'function' ? Cloud.fetchAllShopsForAdmin().catch(() => null) : null,
          typeof Cloud.fetchRegisteredCustomersForAdmin === 'function' ? Cloud.fetchRegisteredCustomersForAdmin().catch(() => null) : null,
          typeof Cloud.fetchAllSupportRequestsForAdmin === 'function' ? Cloud.fetchAllSupportRequestsForAdmin().catch(() => null) : null,
          typeof Cloud.fetchAllAdRequestsForAdmin === 'function' ? Cloud.fetchAllAdRequestsForAdmin().catch(() => null) : null
        ]);
        if (cloudShops && cloudShops.length) DB.mergeCloudPublicShops(cloudShops);
        if (cloudCusts && cloudCusts.length) DB.mergeCloudCustomers(cloudCusts);
        if (cloudReqs && cloudReqs.length) DB.mergeCloudSupportRequests(cloudReqs);
        if (cloudAds && cloudAds.length) DB.mergeCloudAds(cloudAds);
        render();
        if (!silent) showToast('🌐 تم تحديث ومزامنة كافة البيانات السحابية بنجاح ✅', 'ok');
      } else if (!silent) {
        showToast('تعذر الاتصال بالسحابة حالياً — جاري العمل بالبيانات المحلية', 'warn');
      }
    },
    adminSetSubTab(t) {
      state.admin.lastActivityAt = Date.now();
      state.admin.subTab = t;
      render();
    },
    adminSetFilter(f) {
      state.admin.lastActivityAt = Date.now();
      state.admin.filter = f;
      render();
    },
    adminSearch(val) {
      state.admin.lastActivityAt = Date.now();
      state.admin.search = val;
      render();
      const inp = document.getElementById('admin-search-inp');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
      }
    },
    adminCustSearch(val) {
      state.admin.lastActivityAt = Date.now();
      state.admin.custSearch = val;
      render();
      const inp = document.getElementById('admin-cust-search');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
      }
    },
    adminSetAdFilter(f) {
      state.admin.lastActivityAt = Date.now();
      state.admin.adFilter = f;
      render();
    },
    adminSetSupportFilter(f) {
      state.admin.lastActivityAt = Date.now();
      state.admin.supportFilter = f;
      render();
    },
    adminSupportSearch(val) {
      state.admin.lastActivityAt = Date.now();
      state.admin.supportSearch = val;
      render();
      const inp = document.getElementById('admin-support-search');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
      }
    },
    adminReplySupportRequest(e, reqId) {
      e.preventDefault();
      state.admin.lastActivityAt = Date.now();
      const dev = getActiveDeveloper();
      if (!dev) return;
      const fd = new FormData(e.target);
      const status = String(fd.get('status') || 'resolved');
      const adminReply = String(fd.get('adminReply') || '').trim();
      const updated = DB.replySupportRequest(reqId, {
        status,
        adminReply,
        repliedBy: dev.name || dev.email
      });
      if (!updated) return;
      DB.addDevAuditLog({
        type: 'support_replied',
        actorEmail: dev.email,
        actorName: dev.name,
        summary: `الرد على الطلب/الشكوى ${updated.reqCode} وتحديث حالته إلى ${status}`
      });
      if (Cloud && typeof Cloud.syncSupportRequest === 'function') {
        Cloud.syncSupportRequest(updated).catch(() => {});
      }
      render();
      showToast(`✅ تم حفظ الرد وتحديث حالة ${updated.reqCode} ورفعه سحابياً`, 'ok');
    },
    adminDeleteSupportRequest(reqId) {
      state.admin.lastActivityAt = Date.now();
      const dev = getActiveDeveloper();
      if (!dev) return;
      if (!confirm('حذف هذا الطلب / الشكوى من السجل؟')) return;
      DB.deleteSupportRequest(reqId);
      render();
      showToast('تم حذف الطلب من السجل', 'info');
    },
    async adminUpdateShop(shopId, plan, cycle, status) {
      state.admin.lastActivityAt = Date.now();
      const dev = getActiveDeveloper();
      if (!dev) return;
      const store = DB.getAdminStore();
      const sh = store.shops.find((x) => x.id === shopId);
      if (!sh) return;
      sh.plan = plan;
      sh.billingCycle = cycle;
      sh.status = status;
      const days = status === 'trial' ? 3 : (cycle === 'yearly' ? 365 : 30);
      sh.expiresAt = plan === 'free' ? null : new Date(Date.now() + days * 86400000).toISOString();
      DB.saveAdminStore(store);
      if (Cloud && typeof Cloud.syncPublicShop === 'function') {
        Cloud.syncPublicShop(sh).catch(() => {});
      }
      DB.addDevAuditLog({
        type: 'shop_updated',
        actorEmail: dev.email,
        actorName: dev.name,
        summary: `تحديث حالة/باقة محل "${sh.shopName}" إلى ${plan} (${status})`
      });

      if (shopId === 'local_this_shop') {
        const updated = Object.assign({}, state.settings, {
          plan,
          billingCycle: cycle,
          subscriptionStatus: status,
          paidEndsAt: sh.expiresAt
        });
        await DB.saveSettings(updated);
        await refreshData();
        if (Cloud && typeof Cloud.syncShop === 'function') {
          Cloud.syncShop(updated, state.tickets.length).catch(() => {});
        }
      }
      render();
      showToast(`تم تحديث باقة "${sh.shopName}" بنجاح ✅`, 'ok');
    },
    adminOpenDevForm(devId) {
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active || !DB.isPrimaryDeveloper(active)) {
        showToast('إدارة حسابات المطورين متاحة حصرياً لـ د. محمود رأفت', 'warn');
        return;
      }
      state.admin.editingDevId = devId;
      render();
    },
    adminCloseDevForm() {
      state.admin.editingDevId = '';
      render();
    },
    adminSaveDevSlot(e) {
      e.preventDefault();
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active || !DB.isPrimaryDeveloper(active)) {
        showToast('هذه الصلاحية محصورة فقط في المطور الرئيسي (د. محمود رأفت)', 'warn');
        return;
      }
      const fd = new FormData(e.target);
      try {
        DB.saveDeveloperSlot(active.email, {
          id: String(fd.get('devId') || '').trim(),
          name: String(fd.get('name') || '').trim(),
          title: String(fd.get('title') || '').trim(),
          email: String(fd.get('email') || '').trim(),
          newPassword: String(fd.get('newPassword') || ''),
          active: true,
          permissions: {
            shops: fd.get('perm_shops') === 'on',
            customers: fd.get('perm_customers') === 'on',
            ads: fd.get('perm_ads') === 'on'
          }
        });
        state.admin.editingDevId = '';
        render();
        showToast('تم حفظ بيانات وصلاحيات المطور بنجاح ✅', 'ok');
      } catch (err) {
        showToast(err.message || 'تعذر حفظ بيانات المطور', 'warn');
      }
    },
    adminToggleDevActive(devId) {
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active || !DB.isPrimaryDeveloper(active)) {
        showToast('هذه الصلاحية محصورة في المطور الرئيسي فقط', 'warn');
        return;
      }
      const target = DB.findDeveloperById(devId);
      if (!target || target.isPrimary) {
        showToast('لا يمكن إيقاف حساب المطور الرئيسي إطلاقاً', 'warn');
        return;
      }
      try {
        DB.saveDeveloperSlot(active.email, {
          id: target.id,
          name: target.name,
          title: target.title,
          email: target.email,
          active: !target.active,
          permissions: target.permissions
        });
        render();
        showToast(target.active ? 'تم إيقاف حساب المطور مؤقتاً' : 'تم إعادة تفعيل حساب المطور ✅', 'info');
      } catch (err) {
        showToast(err.message, 'warn');
      }
    },
    adminDeleteDev(devId) {
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active || !DB.isPrimaryDeveloper(active)) {
        showToast('هذه الصلاحية محصورة في المطور الرئيسي فقط', 'warn');
        return;
      }
      const target = DB.findDeveloperById(devId);
      if (!target || target.isPrimary) {
        showToast('لا يمكن حذف حساب د. محمود رأفت إطلاقاً', 'warn');
        return;
      }
      if (!confirm(`هل أنت متأكد من حذف حساب المطور "${target.name}" (${target.email}) نهائياً؟`)) return;
      try {
        DB.deleteDeveloperSlot(active.email, devId);
        render();
        showToast('تم حذف حساب المطور بنجاح', 'info');
      } catch (err) {
        showToast(err.message, 'warn');
      }
    },
    adminStartTotpSetup(devId) {
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active || (!DB.isPrimaryDeveloper(active) && active.id !== devId)) return;
      state.admin.totpSetupDevId = devId;
      state.admin.totpSetupSecret = Security.generateTotpSecret(20);
      render();
    },
    adminCancelTotpSetup() {
      state.admin.totpSetupDevId = '';
      state.admin.totpSetupSecret = '';
      render();
    },
    adminConfirmTotpSetup(e) {
      e.preventDefault();
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active || !state.admin.totpSetupSecret) return;
      const fd = new FormData(e.target);
      const code = String(fd.get('totpCode') || '').trim();
      if (!Security.verifyTotp(state.admin.totpSetupSecret, code)) {
        showToast('الرمز غير متطابق — تأكد من مسح الـ QR وإدخال الرمز الحالي', 'warn');
        return;
      }
      try {
        DB.updateDeveloperTotp(active.email, state.admin.totpSetupDevId, state.admin.totpSetupSecret);
        state.admin.totpSetupDevId = '';
        state.admin.totpSetupSecret = '';
        render();
        showToast('🔐 تم تفعيل Google Authenticator 2FA بنجاح!', 'ok');
      } catch (err) {
        showToast(err.message, 'warn');
      }
    },
    adminDisableTotp(devId) {
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active) return;
      if (!confirm('إيقاف التحقق الثنائي (Google Authenticator) لهذا الحساب؟')) return;
      try {
        DB.updateDeveloperTotp(active.email, devId, '');
        render();
        showToast('تم إيقاف التحقق الثنائي', 'info');
      } catch (err) {
        showToast(err.message, 'warn');
      }
    },
    adminApproveAd(adId) {
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active) return;
      const ad = DB.getAds().find((a) => a.id === adId);
      if (!ad) return;
      const pkg = DB.getAdPackage(ad.packageId);
      const days = Number(ad.durationDays) || pkg.durationDays || 7;
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + days * 86400000).toISOString();
      const updated = DB.saveAd(Object.assign({}, ad, {
        status: 'approved',
        startsAt: nowIso,
        expiresAt,
        reviewedAt: nowIso,
        reviewedBy: active.name,
        reviewNote: 'تمت الموافقة ونشر الإعلان رسمياً'
      }));
      DB.addDevAuditLog({
        type: 'ad_approved',
        actorEmail: active.email,
        actorName: active.name,
        summary: `قبول ونشر الإعلان الممول ${ad.adCode} (${ad.title})`
      });
      if (Cloud && Cloud.isConnected() && typeof Cloud.syncPublicAd === 'function') {
        Cloud.syncPublicAd(updated).catch(() => {});
      }
      render();
      showToast(`✅ تم اعتماد ونشر الإعلان ${ad.adCode} — يظهر الآن في التطبيق!`, 'ok');
    },
    adminRejectAd(adId) {
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active) return;
      const ad = DB.getAds().find((a) => a.id === adId);
      if (!ad) return;
      const reason = prompt('اكتب سبب الرفض الرسمي (سيظهر للمعلن عند متابعة طلبه):', 'المحتوى أو بيانات السداد غير مكتملة — يرجى التواصل مع الإدارة');
      if (reason === null) return;
      const nowIso = new Date().toISOString();
      const updated = DB.saveAd(Object.assign({}, ad, {
        status: 'rejected',
        reviewedAt: nowIso,
        reviewedBy: active.name,
        reviewNote: String(reason || '').trim() || 'لم يتم استيفاء شروط النشر'
      }));
      DB.addDevAuditLog({
        type: 'ad_rejected',
        actorEmail: active.email,
        actorName: active.name,
        summary: `رفض الإعلان الممول ${ad.adCode}: ${updated.reviewNote}`
      });
      if (Cloud && Cloud.isConnected() && typeof Cloud.syncPublicAd === 'function') {
        Cloud.syncPublicAd(updated).catch(() => {});
      }
      render();
      showToast(`تم رفض الإعلان ${ad.adCode} وتسجيل السبب الرسمي`, 'info');
    },
    adminPauseAd(adId) {
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active) return;
      const ad = DB.getAds().find((a) => a.id === adId);
      if (!ad) return;
      const updated = DB.saveAd(Object.assign({}, ad, {
        status: 'paused',
        reviewedBy: active.name,
        reviewNote: 'تم إيقاف الإعلان مؤقتاً من قِبل الإدارة'
      }));
      if (Cloud && Cloud.isConnected() && typeof Cloud.syncPublicAd === 'function') {
        Cloud.syncPublicAd(updated).catch(() => {});
      }
      render();
      showToast(`تم إيقاف الإعلان ${ad.adCode} مؤقتاً`, 'info');
    },
    adminDeleteAd(adId) {
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active) return;
      const ad = DB.getAds().find((a) => a.id === adId);
      if (!ad) return;
      if (!confirm(`حذف الإعلان الممول ${ad.adCode} نهائياً؟`)) return;
      if (ad.videoMediaId && typeof DB.deleteAdMedia === 'function') {
        DB.deleteAdMedia(ad.videoMediaId).catch(() => {});
      }
      if (state.adWidget.currentAdId === adId) {
        state.adWidget.currentAdId = '';
        state.adWidget.remainingSec = 0;
        state.adWidget.totalSec = 0;
      }
      DB.deleteAd(adId);
      DB.addDevAuditLog({
        type: 'ad_deleted',
        actorEmail: active.email,
        actorName: active.name,
        summary: `حذف الإعلان ${ad.adCode} (${ad.title})`
      });
      render();
      showToast('تم حذف الإعلان', 'info');
    },
    async adminSaveFirebaseConfig(e) {
      e.preventDefault();
      state.admin.lastActivityAt = Date.now();
      const active = getActiveDeveloper();
      if (!active || !DB.isPrimaryDeveloper(active)) {
        showToast('إعدادات السحابة متاحة للمطور الرئيسي فقط', 'warn');
        return;
      }
      if (!Cloud) return;
      const fd = new FormData(e.target);
      let raw = String(fd.get('fbJson') || '').trim();
      try {
        raw = raw.replace(/const\s+firebaseConfig\s*=\s*/, '').replace(/;\s*$/, '');
        raw = raw.replace(/([{,]\s*)([A-Za-z0-9_]+)\s*:/g, '$1"$2":').replace(/'/g, '"');
        const parsed = JSON.parse(raw);
        Cloud.saveConfig(parsed);
        const res = await Cloud.init();
        if (res.connected) {
          await Cloud.syncShop(state.settings, state.tickets.length);
          for (const t of state.tickets) await Cloud.syncTicket(t, state.settings);
          showToast('🔥 تم الاتصال بـ Firebase ومزامنة البيانات بنجاح!', 'ok');
        } else {
          showToast('تم حفظ الإعدادات لكن تعذر الاتصال الآن: ' + (res.reason || ''), 'warn');
        }
        render();
      } catch (err) {
        showToast('تأكد من نسخ كود firebaseConfig بشكل صحيح (يحتوي apiKey و projectId)', 'warn');
      }
    },
    adminDisconnectFirebase() {
      const active = getActiveDeveloper();
      if (!active || !DB.isPrimaryDeveloper(active) || !Cloud) return;
      Cloud.clearConfig();
      render();
      showToast('تم فصل الربط السحابي — التطبيق يعمل محلياً الآن', 'info');
    },

    // ---------- ONBOARDING & BACKUP ACTIONS ----------
    obSetBillingCycle(cycle) {
      state.onboarding.billingCycle = cycle;
      render();
    },
    async setPlan(plan) {
      if (plan === 'free') return actions.downgradeToFree();
      return actions.chooseProPlan(plan);
    },
    async exportData() {
      const json = await DB.exportBackup();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `siyanati-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('تم تحميل ملف النسخة الاحتياطية', 'ok');
    },
    async importData(files) {
      if (!files || !files[0]) return;
      try {
        const text = await files[0].text();
        const parsed = JSON.parse(text);
        await DB.importBackup(parsed);
        await refreshData();
        updateHeaderAndNav();
        render();
        showToast('تم استعادة النسخة الاحتياطية بنجاح ✅', 'ok');
      } catch (err) {
        showToast('فشل استعادة الملف — تأكد إنه نسخة احتياطية صحيحة', 'warn');
      }
    },
    obGo(step) {
      state.onboarding.step = step;
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    obRequireAuth(role) {
      state.onboarding.active = true;
      state.onboarding.step = 'role_auth';
      state.onboarding.authRole = role || 'customer';
      state.onboarding.authMode = 'login';
      state.onboarding.authShowPass = false;
      state.onboarding.authError = '';
      state.admin.view = 'closed';
      state.activeDetailId = null;
      renderDetailModal();
      updateHeaderAndNav();
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    obSetAuthMode(mode) {
      if (state.onboarding.authRole === 'tech') {
        state.onboarding.authMode = mode === 'forgot' ? 'forgot' : 'login';
        state.onboarding.authError = '';
        render();
        return;
      }
      if (mode === 'register' || mode === 'forgot') {
        state.onboarding.authMode = mode;
      } else {
        state.onboarding.authMode = 'login';
      }
      state.onboarding.authError = '';
      render();
    },
    async obSubmitForgotPassword(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const ob = state.onboarding;
      const role = ob.authRole || 'customer';
      const newPassword = String(fd.get('newPassword') || '');
      const confirmNewPassword = String(fd.get('confirmNewPassword') || '');
      if (newPassword.length < 6) {
        ob.authError = 'كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف أو أرقام';
        render();
        return;
      }
      if (newPassword !== confirmNewPassword) {
        ob.authError = 'كلمتا المرور الجديدتان غير متطابقتين — يرجى التأكد';
        render();
        return;
      }
      let res = null;
      if (role === 'tech') {
        res = await DB.resetTechOwnPasswordByIdentity({
          shopCode: String(fd.get('shopCode') || '').trim().toUpperCase(),
          identifier: String(fd.get('identifier') || '').trim(),
          name: String(fd.get('name') || '').trim(),
          newPassword
        });
      } else {
        res = await DB.resetUserPasswordByIdentity({
          role,
          email: String(fd.get('email') || '').trim(),
          phone: String(fd.get('phone') || '').trim(),
          newPassword
        });
      }
      if (!res || !res.ok) {
        ob.authError = (res && res.error) || 'تعذر التحقق من البيانات المسجلة';
        render();
        return;
      }
      ob.authError = '';
      ob.authMode = 'login';
      render();
      showToast('✅ تم تحديث كلمة المرور بنجاح! يمكنك تسجيل الدخول بها الآن', 'ok');
    },
    obToggleAuthPass() {
      state.onboarding.authShowPass = !state.onboarding.authShowPass;
      render();
    },
    async obSubmitRoleAuth(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const ob = state.onboarding;
      const role = ob.authRole || 'customer';
      const isTech = role === 'tech';
      const isOwner = role === 'owner';
      const isReg = !isTech && ob.authMode === 'register';
      const password = String(fd.get('password') || '');
      const shopCode = String(fd.get('shopCode') || '').trim().toUpperCase();
      let res = null;

      if (isTech) {
        // Technicians CANNOT self-register; must authenticate against an account created by their Shop Owner
        res = await DB.authenticateShopTechnician({
          shopCode,
          identifier: String(fd.get('identifier') || '').trim(),
          password
        });
      } else if (isReg) {
        const confirmPassword = String(fd.get('confirmPassword') || '');
        if (password !== confirmPassword) {
          ob.authError = 'كلمتا المرور غير متطابقتين — يرجى التأكد وإعادة المحاولة';
          render();
          return;
        }
        if (isOwner) {
          const shopName = String(fd.get('shopName') || '').trim();
          const address = String(fd.get('address') || '').trim();
          const workingHours = String(fd.get('workingHours') || '').trim();
          const ownerPin = String(fd.get('ownerPin') || '').trim();
          if (shopName.length < 2) {
            ob.authError = 'يرجى إدخال اسم المحل أو المركز بشكل صحيح';
            render();
            return;
          }
          if (address.length < 3) {
            ob.authError = 'يرجى إدخال المدينة والعنوان التفصيلي للمحل';
            render();
            return;
          }
          if (!workingHours) {
            ob.authError = 'يرجى إدخال مواعيد عمل المحل';
            render();
            return;
          }
          if (ownerPin.length < 4) {
            ob.authError = 'الرقم السري لصاحب المحل (PIN) يجب ألا يقل عن 4 أرقام';
            render();
            return;
          }
        }
        res = await DB.registerUserAccount({
          role,
          name: String(fd.get('name') || '').trim(),
          phone: String(fd.get('phone') || '').trim(),
          email: String(fd.get('email') || '').trim(),
          password,
          shopCode
        });
      } else {
        res = await DB.authenticateUserAccount({
          role,
          identifier: String(fd.get('identifier') || '').trim(),
          password,
          shopCode
        });
      }

      if (!res || !res.ok) {
        ob.authError = (res && res.error) || 'تعذر إتمام العملية — يرجى مراجعة البيانات';
        render();
        return;
      }

      const user = res.user;
      state.authUser = user;
      ob.authError = '';

      if (role === 'owner') {
        if (isReg) {
          const cIso = String(fd.get('countryPreset') || ob.countryIso || 'EG');
          const prof = DB.getCountryProfile(cIso);
          ob.countryIso = prof.code;
          ob.currency = prof.currency;
          ob.countryCode = prof.dial;
          ob.phone = user.phone || '';
          ob.shopName = String(fd.get('shopName') || '').trim();
          ob.address = String(fd.get('address') || '').trim();
          ob.workingHours = String(fd.get('workingHours') || '').trim();
          ob.ownerPin = String(fd.get('ownerPin') || '').trim();
          // Optional official shop documents
          ob.commercialReg = String(fd.get('commercialReg') || '').trim();
          ob.taxCard = String(fd.get('taxCard') || '').trim();
          ob.businessLicense = String(fd.get('businessLicense') || '').trim();
          ob.ownerFullName = user.name || '';
          ob.ownerEmail = user.email || '';
          ob.step = 'shop_plan';
          render();
          showToast(`تم تسجيل حسابك وبيانات "${ob.shopName}" بنجاح — اختر باقة المحل للبدء ✅`, 'ok');
          return;
        }
        if (state.settings && state.settings.shopName) {
          state.role = 'owner';
          state.onboarding.active = false;
          setTab('home');
          showToast(`أهلاً بك يا ${user.name} في ${state.settings.shopName} ✅`, 'ok');
        } else {
          const iso = (state.settings && state.settings.countryIso) || DB.detectCountryOffline();
          const prof = DB.getCountryProfile(iso);
          ob.countryIso = prof.code;
          ob.currency = prof.currency;
          ob.countryCode = prof.dial;
          ob.phone = user.phone || ob.phone || '';
          ob.shopName = '';
          ob.address = '';
          ob.ownerPin = '';
          ob.step = ob.phone ? 'shop_setup' : 'shop_phone';
          render();
          showToast(`تم تسجيل الدخول بنجاح يا ${user.name} — استكمل بيانات محلك ✅`, 'ok');
        }
        return;
      }

      if (role === 'tech') {
        state.role = 'tech';
        state.onboarding.active = false;
        setTab('home');
        showToast(`أهلاً بك كفني معتمد: ${user.name} (الأرباح مخفية) ✅`, 'ok');
        return;
      }

      if (role === 'advertiser') {
        state.role = 'advertiser';
        state.adPortal.draftAdvertiser = user.name || state.adPortal.draftAdvertiser;
        state.adPortal.draftPhone = user.phone || state.adPortal.draftPhone;
        state.adPortal.draftEmail = user.email || state.adPortal.draftEmail;
        actions.openAdPortal(true);
        showToast(`أهلاً بك يا ${user.name} في بوابة الإعلانات الممولة ✅`, 'ok');
        return;
      }

      // Customer role — immediately sync registered customer globally to Cloud + Dev Console
      const custRecord = Object.assign({}, user, {
        role: 'customer',
        countryIso: (state.settings && state.settings.countryIso) || DB.detectCountryOffline()
      });
      if (typeof DB.mergeCloudCustomers === 'function') DB.mergeCloudCustomers([custRecord]);
      if (Cloud && typeof Cloud.syncRegisteredCustomer === 'function') {
        Cloud.syncRegisteredCustomer(custRecord).catch(() => {});
      }
      state.role = 'customer';
      state.onboarding.active = false;
      state.portalTab = 'shops';
      state.portalShopCode = '';
      setTab('portal');
      showToast(`أهلاً بك يا ${user.name}! اختر المحل للشراء أو متابعة جهازك ⏱️`, 'ok');
    },
    setCustBillingCycle(cycle) {
      state.custBillingCycle = cycle === 'yearly' ? 'yearly' : 'monthly';
      render();
    },
    activateCustomerPlan(planId) {
      const plan = DB.getCustomerPlan(planId);
      const cycle = state.custBillingCycle === 'yearly' ? 'yearly' : 'monthly';
      const isEn = Boolean(I18n && I18n.isEn());
      if (plan.id === 'cust_free') {
        if (state.authUser && state.authUser.id) {
          const updated = DB.updateUserCustomerPlan(state.authUser.id, 'cust_free', '', 'monthly');
          if (updated) {
            state.authUser = updated;
            DB.mergeCloudCustomers([updated]);
            if (Cloud && typeof Cloud.syncRegisteredCustomer === 'function') {
              Cloud.syncRegisteredCustomer(updated).catch(() => {});
            }
          }
        }
        try {
          localStorage.setItem('siyanati_guest_cust_plan', 'cust_free');
          localStorage.setItem('siyanati_guest_cust_cycle', 'monthly');
        } catch (e) {}
        render();
        showToast(isEn ? 'Switched to Customer Free Plan' : 'تم التبديل للباقة المجانية للعميل', 'info');
        return;
      }
      // Strictly enforce payment before activation — auto-activates immediately after verified payment!
      actions.openCheckout(plan.id, { kind: 'customer', billingCycle: cycle });
    },

    // ---------- GEMINI FREE READ-ONLY TEXT HELPER (AVAILABLE TO EVERYONE) ----------
    openGemini(prefillPrompt) {
      state.gemini.open = true;
      state.gemini.draftInput = typeof prefillPrompt === 'string' ? prefillPrompt : '';
      renderGeminiModal();
      const inp = document.getElementById('gemini-prompt-input');
      if (inp) setTimeout(() => inp.focus(), 60);
    },
    closeGemini() {
      state.gemini.open = false;
      renderGeminiModal();
    },
    clearGeminiChat() {
      state.gemini.messages = [];
      state.gemini.draftInput = '';
      renderGeminiModal();
    },
    async askGeminiQuick(promptText) {
      const q = String(promptText || '').trim();
      if (!q || state.gemini.loading || !Gemini) return;
      state.gemini.draftInput = '';
      state.gemini.messages.push({ sender: 'user', text: q });
      state.gemini.loading = true;
      renderGeminiModal();
      const isEn = Boolean(I18n && I18n.isEn());
      const ctx = {
        lang: isEn ? 'en' : 'ar',
        role: getActiveRoleForGemini(),
        shopName: (state.settings && state.settings.shopName) || '',
        currency: (state.settings && state.settings.currency) || (isEn ? 'EGP' : 'ج.م'),
        statsSummary: state.tickets.length ? `Tickets count: ${state.tickets.length}.` : ''
      };
      try {
        const res = await Gemini.ask(q, ctx);
        state.gemini.messages.push({ sender: 'ai', text: (res && res.text) || '...' });
      } catch (err) {
        state.gemini.messages.push({ sender: 'ai', text: isEn ? 'Unable to answer right now. Please try again.' : 'تعذر الرد حالياً، يرجى المحاولة مجدداً.' });
      }
      state.gemini.loading = false;
      renderGeminiModal();
    },
    async sendGeminiMessage(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const q = String(fd.get('prompt') || '').trim();
      if (!q) return;
      await actions.askGeminiQuick(q);
    },
    obBack() {
      const prevMap = {
        role_auth: 'welcome',
        shop_phone: 'role_auth',
        shop_setup: state.onboarding.phone ? 'role_auth' : 'shop_phone',
        shop_plan: 'shop_setup',
        tech_login: 'welcome'
      };
      state.onboarding.authError = '';
      state.onboarding.step = prevMap[state.onboarding.step] || 'welcome';
      render();
    },
    async changeShopCountry(isoCode) {
      const prof = DB.getCountryProfile(isoCode);
      state.onboarding.countryIso = prof.code;
      state.onboarding.currency = prof.currency;
      state.onboarding.countryCode = prof.dial;
      const updated = Object.assign({}, state.settings, {
        countryIso: prof.code,
        countryLockedByUser: true,
        currency: prof.currency,
        countryCode: prof.dial
      });
      await DB.saveSettings(updated);
      await refreshData();
      render();
      showToast(`تم التحويل إلى ${prof.flag} ${prof.name} (${prof.currency})`, 'ok');
    },
    obStartShop() {
      actions.obRequireAuth('owner');
    },
    obSelectCountry(isoCode) {
      const prof = DB.getCountryProfile(isoCode);
      state.onboarding.countryIso = prof.code;
      state.onboarding.countryCode = prof.dial;
      state.onboarding.currency = prof.currency;
    },
    obSubmitPhone(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const phone = String(fd.get('phone') || '').trim();
      if (phone.replace(/[^\d]/g, '').length < 7) {
        showToast('يرجى إدخال رقم موبايل صحيح', 'warn');
        return;
      }
      state.onboarding.phone = phone;
      state.onboarding.step = 'shop_setup';
      render();
    },
    obSubmitShopSetup(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.onboarding.shopName = String(fd.get('shopName') || '').trim();
      state.onboarding.address = String(fd.get('address') || '').trim();
      const pin = String(fd.get('ownerPin') || '').trim();
      if (pin.length < 4) {
        showToast('الرقم السري لصاحب المحل يجب ألا يقل عن 4 أرقام', 'warn');
        return;
      }
      state.onboarding.ownerPin = pin;
      state.onboarding.step = 'shop_plan';
      render();
    },
    obSelectPlan(planId) {
      state.onboarding.plan = planId;
      render();
    },
    async obFinishShop() {
      const ob = state.onboarding;
      const wantsPaid = ob.plan && ob.plan !== 'free';
      const assignedCode = state.settings.shopCode || DB.nextSequentialShopCode();
      const updated = Object.assign({}, state.settings, {
        shopCode: assignedCode,
        shopName: ob.shopName || state.settings.shopName,
        phone: ob.phone || state.settings.phone,
        area: ob.address || state.settings.area || '',
        address: ob.address || state.settings.address,
        workingHours: ob.workingHours || state.settings.workingHours || 'يومياً 10 ص - 11 م',
        ownerFullName: ob.ownerFullName || state.settings.ownerFullName || '',
        ownerEmail: ob.ownerEmail || state.settings.ownerEmail || '',
        commercialReg: ob.commercialReg !== undefined ? ob.commercialReg : (state.settings.commercialReg || ''),
        taxCard: ob.taxCard !== undefined ? ob.taxCard : (state.settings.taxCard || ''),
        businessLicense: ob.businessLicense !== undefined ? ob.businessLicense : (state.settings.businessLicense || ''),
        countryIso: ob.countryIso || state.settings.countryIso || 'EG',
        countryLockedByUser: true,
        currency: ob.currency || state.settings.currency,
        countryCode: ob.countryCode || state.settings.countryCode,
        ownerPin: ob.ownerPin || state.settings.ownerPin,
        plan: 'free',
        billingCycle: ob.billingCycle || 'monthly',
        subscriptionStatus: 'free',
        createdAt: state.settings.createdAt || new Date().toISOString()
      });
      await DB.saveSettings(updated);
      await refreshData();
      syncCurrentShopToAdminRegistry();
      if (Cloud && typeof Cloud.syncShop === 'function') {
        Cloud.syncShop(updated, state.tickets.length).catch(() => {});
      }
      try { localStorage.setItem('siyanati_onboarded', '1'); } catch (e) {}

      if (wantsPaid) {
        // Paid plan CANNOT activate until payment is verified -> open payment checkout immediately!
        actions.openCheckout(ob.plan, {
          kind: 'shop',
          billingCycle: ob.billingCycle || 'monthly',
          fromOnboarding: true
        });
        showToast('💳 أكمل السداد الآن ليتم تفعيل باقتك تلقائياً فوراً بدون أي تدخل', 'info');
        return;
      }

      state.role = 'owner';
      state.onboarding.active = false;
      setTab('home');
      showToast(`أهلاً بك في ${updated.shopName} على الباقة المجانية 🎉`, 'ok');
    },
    obSubmitTech(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const code = String(fd.get('shopCode') || '').trim().toUpperCase();
      const techName = String(fd.get('techName') || '').trim();
      if (!code || !techName) {
        showToast('أدخل كود المحل واسم الفني للمتابعة', 'warn');
        return;
      }
      state.role = 'tech';
      state.onboarding.active = false;
      try { localStorage.setItem('siyanati_onboarded', '1'); } catch (e) {}
      setTab('home');
      showToast(`تم الدخول كفني: ${techName} (الأرباح مخفية)`, 'ok');
    },
    obEnterAsCustomer() {
      actions.obRequireAuth('customer');
    },
    replayOnboarding() {
      state.authUser = null;
      state.onboarding.active = true;
      state.onboarding.step = 'welcome';
      state.onboarding.authError = '';
      state.activeDetailId = null;
      renderDetailModal();
      updateHeaderAndNav();
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    async wipeData() {
      if (!confirm('سيتم مسح جميع التذاكر والمصاريف والموردين للبدء من الصفر. هل أنت متأكد؟')) return;
      await DB.clearAllData();
      DB.clearSuppliers();
      await refreshData();
      render();
      showToast('تم مسح البيانات بنجاح — جاهز للشغل الحقيقي!', 'info');
    }
  };

  async function boot() {
    await DB.init();
    await DB.purgeLegacyDemoDataOnce();
    await refreshData();

    // Auto-migrate any older saved tickets that don't have readyAt/durationMinutes/pickupPin yet
    let migrated = false;
    for (const t of state.tickets) {
      let dirty = false;
      if (!t.readyAt || !t.durationMinutes) {
        t.durationMinutes = t.durationMinutes || 120;
        if (t.status === 'delivered' || t.status === 'ready') {
          t.readyAt = t.deliveredAt || t.updatedAt || new Date().toISOString();
        } else {
          t.readyAt = new Date(Date.now() + t.durationMinutes * 60000).toISOString();
        }
        dirty = true;
      }
      if (!t.pickupPin) {
        t.pickupPin = DB.generatePickupPin();
        dirty = true;
      }
      if (dirty) {
        await DB.saveTicket(t);
        migrated = true;
      }
    }
    if (migrated) await refreshData();

    // Auto-detect country & currency on first launch
    if (!state.settings.countryLockedByUser) {
      const offlineIso = DB.detectCountryOffline();
      const prof = DB.getCountryProfile(offlineIso);
      if (state.settings.countryIso !== prof.code || state.settings.currency !== prof.currency) {
        state.settings.countryIso = prof.code;
        state.settings.currency = prof.currency;
        state.settings.countryCode = prof.dial;
        await DB.saveSettings(state.settings);
      }
      state.onboarding.countryIso = prof.code;
      state.onboarding.currency = prof.currency;
      state.onboarding.countryCode = prof.dial;

      DB.detectCountryOnline().then(async (onlineIso) => {
        if (!onlineIso || state.settings.countryLockedByUser) return;
        const p2 = DB.getCountryProfile(onlineIso);
        if (state.settings.countryIso !== p2.code) {
          state.settings.countryIso = p2.code;
          state.settings.currency = p2.currency;
          state.settings.countryCode = p2.dial;
          state.onboarding.countryIso = p2.code;
          state.onboarding.currency = p2.currency;
          state.onboarding.countryCode = p2.dial;
          await DB.saveSettings(state.settings);
          render();
        }
      });
    } else {
      state.onboarding.countryIso = state.settings.countryIso;
      state.onboarding.currency = state.settings.currency;
      state.onboarding.countryCode = state.settings.countryCode;
    }

    // ALWAYS open strictly on the main Program Interface (4-card Welcome screen)
    // unless an explicit #dev-console hash is opened by the developer
    const params = new URLSearchParams(location.search);
    const trackCode = params.get('track');
    state.authUser = null;
    if (location.hash === '#dev-console') {
      state.admin.view = 'login';
      state.onboarding.active = false;
    } else {
      state.admin.view = 'closed';
      state.onboarding.active = true;
      state.onboarding.step = 'welcome';
      state.tab = 'home';
      if (trackCode) {
        state.portalTrackMode = 'receipt';
        state.portalQuery = trackCode;
      }
    }

    // Keep draggable ad box safely within viewport on resize
    window.addEventListener('resize', () => {
      const slot = document.getElementById('sponsored-ad-slot');
      if (slot) applySavedAdWidgetPosition(slot);
    });

    // Discreet keyboard shortcut (Ctrl+Shift+D) + brand icon 5-tap trigger + idle auto-lock
    document.addEventListener('keydown', (ev) => {
      if (ev.ctrlKey && ev.shiftKey && (ev.key === 'D' || ev.key === 'd')) {
        ev.preventDefault();
        actions.openAdminLogin();
      }
    });
    window.addEventListener('hashchange', () => {
      if (location.hash === '#dev-console') actions.openAdminLogin();
    });
    const brandIcon = document.querySelector('.brand-icon');
    if (brandIcon) {
      brandIcon.addEventListener('click', () => actions.onBrandLogoTap());
    }

    updateHeaderAndNav();
    await autoConfirmExpiredDeliveries();
    render();
    setInterval(tickAllCountdowns, 1000);
    setInterval(autoConfirmExpiredDeliveries, 60000);

    // Permanent sponsored ads duration (15s/30s/60s) & interval cooldown (2h/1.5h/1h) ticker
    setInterval(tickSponsoredAdPlayback, 1000);

    // Developer console 30-minute idle auto-lock
    setInterval(() => {
      if (state.admin.view === 'dashboard' && state.admin.lastActivityAt) {
        if (Date.now() - state.admin.lastActivityAt > DEV_IDLE_TIMEOUT_MS) {
          actions.adminLogout();
          showToast('🔒 تم قفل لوحة المطورين تلقائياً بعد 30 دقيقة من الخمول', 'info');
        }
      }
    }, 30000);

    // Real-time Global Cloud Sync & Cross-Tab Instant Broadcast
    if (Cloud) {
      if (typeof Cloud.onRealtimeEvent === 'function') {
        Cloud.onRealtimeEvent((channel, payload) => {
          if (channel === 'public_shops' && Array.isArray(payload)) {
            DB.mergeCloudPublicShops(payload);
            if (state.tab === 'portal' || state.admin.view === 'dashboard') render();
          } else if (channel === 'shops' && Array.isArray(payload)) {
            DB.mergeCloudPublicShops(payload);
            if (state.admin.view === 'dashboard') render();
          } else if (channel === 'registered_customers' && Array.isArray(payload)) {
            DB.mergeCloudCustomers(payload);
            if (state.admin.view === 'dashboard') render();
          } else if (channel === 'support_requests' && Array.isArray(payload)) {
            DB.mergeCloudSupportRequests(payload);
            if (state.support.open) renderSupportModal();
            if (state.admin.view === 'dashboard') render();
          } else if ((channel === 'public_ads' || channel === 'ad_requests') && Array.isArray(payload)) {
            DB.mergeCloudAds(payload);
            renderSponsoredAdWidget();
            if (state.admin.view === 'dashboard') render();
          }
        });
      }

      if (Cloud.isConfigured()) {
        Cloud.init().then(async (res) => {
          if (res && res.connected) {
            if (typeof Cloud.startGlobalListeners === 'function') {
              Cloud.startGlobalListeners();
            }
            if (state.settings.shopName) {
              const shopOk = await Cloud.syncShop(state.settings, state.tickets.length);
              if (shopOk) {
                for (const t of state.tickets) {
                  await Cloud.syncTicket(t, state.settings);
                }
                syncCloudStorefrontSafe();
              }
            }
            // Push any locally registered customers that haven't synced yet
            const localCusts = DB.getUserAccounts().filter((u) => u && (u.role === 'customer' || (Array.isArray(u.roles) && u.roles.includes('customer'))));
            for (const cu of localCusts.slice(0, 20)) {
              Cloud.syncRegisteredCustomer(cu).catch(() => {});
            }
            if (typeof Cloud.fetchAllPublicShops === 'function') {
              const pubShops = await Cloud.fetchAllPublicShops();
              if (pubShops && pubShops.length) {
                DB.mergeCloudPublicShops(pubShops);
                if (state.tab === 'portal' || state.admin.view === 'dashboard') render();
              }
            }
            if (typeof Cloud.fetchPublicAds === 'function') {
              const pubAds = await Cloud.fetchPublicAds();
              if (pubAds && pubAds.length) {
                DB.mergeCloudAds(pubAds);
                renderSponsoredAdWidget();
              }
            }
            if (trackCode) await actions.lookupCloudTicketIfNeeded(trackCode);
          }
        }).catch(() => {});
      }
    }

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      let swReloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (swReloading) return;
        swReloading = true;
        window.location.reload();
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          try { reg.update(); } catch (e) {}
          setInterval(() => { try { reg.update(); } catch (e) {} }, 5 * 60 * 1000);
        })
        .catch(() => {});
    }
  }

  global.SiyanatiApp = actions;
  document.addEventListener('DOMContentLoaded', boot);
})(window);
