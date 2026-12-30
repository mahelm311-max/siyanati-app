(function (global) {
  'use strict';

  const LS_FB_KEY = 'siyanati_fb_config_v1';
  const LS_SHOP_ID_KEY = 'siyanati_shop_uid_v1';
  const LS_OUTBOX_KEY = 'siyanati_cloud_outbox_v1';
  const FB_VER = '10.14.1';

  let fbApp = null;
  let fbAuth = null;
  let fbDb = null;
  let connected = false;
  let lastError = '';
  let lastSyncAt = '';
  let sdkLoaded = false;
  let bc = null;
  let activeUnsubs = [];
  let devUnsubs = [];
  let syncListeners = [];

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('siyanati_realtime_sync_v13');
    }
  } catch (e) {}

  function notifyLocalChange(channel, payload) {
    try {
      if (bc) bc.postMessage({ channel, payload, at: Date.now() });
    } catch (e) {}
  }

  function onRealtimeEvent(cb) {
    if (typeof cb !== 'function') return;
    syncListeners.push(cb);
    if (bc) {
      bc.onmessage = (ev) => {
        const data = ev && ev.data;
        if (!data) return;
        syncListeners.forEach((fn) => {
          try { fn(data.channel, data.payload, 'broadcast'); } catch (e) {}
        });
      };
    }
  }

  function emitRealtime(channel, payload, source) {
    lastSyncAt = new Date().toISOString();
    syncListeners.forEach((fn) => {
      try { fn(channel, payload, source || 'cloud'); } catch (e) {}
    });
  }

  function getSavedConfig() {
    try {
      const raw = localStorage.getItem(LS_FB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.apiKey && parsed.projectId) return parsed;
      }
    } catch (e) {}
    const def = global.SIYANATI_FIREBASE_CONFIG || {};
    if (def.apiKey && def.projectId) return def;
    return null;
  }

  function saveConfig(cfg) {
    if (!cfg || !cfg.apiKey || !cfg.projectId) {
      throw new Error('يجب إدخال apiKey و projectId على الأقل');
    }
    const clean = {
      apiKey: String(cfg.apiKey || '').trim(),
      authDomain: String(cfg.authDomain || `${cfg.projectId}.firebaseapp.com`).trim(),
      projectId: String(cfg.projectId || '').trim(),
      storageBucket: String(cfg.storageBucket || '').trim(),
      messagingSenderId: String(cfg.messagingSenderId || '').trim(),
      appId: String(cfg.appId || '').trim()
    };
    localStorage.setItem(LS_FB_KEY, JSON.stringify(clean));
    return clean;
  }

  function clearConfig() {
    localStorage.removeItem(LS_FB_KEY);
    stopAllListeners();
    connected = false;
    fbApp = null;
    fbAuth = null;
    fbDb = null;
  }

  function getLocalShopId() {
    let id = '';
    try { id = localStorage.getItem(LS_SHOP_ID_KEY) || ''; } catch (e) {}
    if (!id) {
      id = 'shop_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
      try { localStorage.setItem(LS_SHOP_ID_KEY, id); } catch (e) {}
    }
    return id;
  }

  function getCurrentUid() {
    if (fbAuth && fbAuth.currentUser && fbAuth.currentUser.uid) return fbAuth.currentUser.uid;
    return getLocalShopId();
  }

  function getShopDocId() {
    if (fbAuth && fbAuth.currentUser && fbAuth.currentUser.uid) {
      return 'shop_' + fbAuth.currentUser.uid;
    }
    return getLocalShopId();
  }

  function isValidEmailStr(val) {
    return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(String(val || '').trim());
  }

  function maskCustomerName(name) {
    const clean = String(name || '').trim();
    if (!clean) return '';
    const first = clean.split(/\s+/)[0] || '';
    if (first.length <= 2) return first + '***';
    return first.slice(0, 2) + '***';
  }

  // ==================== OFFLINE OUTBOX QUEUE (AUTO-FLUSH WHEN ONLINE) ====================
  function readOutbox() {
    try {
      const raw = localStorage.getItem(LS_OUTBOX_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeOutbox(list) {
    try {
      localStorage.setItem(LS_OUTBOX_KEY, JSON.stringify((list || []).slice(-120)));
    } catch (e) {}
  }

  function enqueueOutbox(op, payload) {
    const q = readOutbox();
    q.push({ op, payload, at: new Date().toISOString() });
    writeOutbox(q);
  }

  async function flushOutbox() {
    if (!connected || !fbDb || !navigator.onLine) return 0;
    const q = readOutbox();
    if (!q.length) return 0;
    const remaining = [];
    let flushed = 0;
    for (const item of q) {
      let ok = false;
      try {
        if (item.op === 'customer') ok = await syncRegisteredCustomer(item.payload, true);
        else if (item.op === 'public_shop') ok = await syncPublicShop(item.payload, true);
        else if (item.op === 'support') ok = await syncSupportRequest(item.payload, true);
        else if (item.op === 'payment') ok = await syncPaymentReceipt(item.payload, true);
        else if (item.op === 'ad_request') ok = await submitPublicAdRequest(item.payload, true);
        else if (item.op === 'public_ad') ok = await syncPublicAd(item.payload, true);
        else ok = true;
      } catch (e) {
        ok = false;
      }
      if (ok) flushed++;
      else remaining.push(item);
    }
    writeOutbox(remaining);
    if (flushed > 0) lastSyncAt = new Date().toISOString();
    return flushed;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = resolve;
      s.onerror = () => reject(new Error('Failed to load ' + src));
      document.head.appendChild(s);
    });
  }

  async function ensureSdk() {
    if (sdkLoaded && global.firebase && global.firebase.firestore) return;
    const base = `https://www.gstatic.com/firebasejs/${FB_VER}`;
    await loadScript(`${base}/firebase-app-compat.js`);
    await loadScript(`${base}/firebase-auth-compat.js`);
    await loadScript(`${base}/firebase-firestore-compat.js`);
    sdkLoaded = true;
  }

  async function init() {
    const cfg = getSavedConfig();
    if (!cfg) {
      connected = false;
      return { connected: false, reason: 'not_configured' };
    }
    if (!navigator.onLine) {
      connected = false;
      return { connected: false, reason: 'offline' };
    }
    try {
      await ensureSdk();
      if (!global.firebase.apps.length) {
        fbApp = global.firebase.initializeApp(cfg);
      } else {
        fbApp = global.firebase.app();
      }
      fbAuth = global.firebase.auth();
      fbDb = global.firebase.firestore();
      try {
        await fbDb.enablePersistence({ synchronizeTabs: true });
      } catch (e) {}

      if (!fbAuth.currentUser) {
        try {
          await fbAuth.signInAnonymously();
        } catch (authErr) {
          console.warn('Firebase anonymous auth skipped:', authErr.message);
        }
      }
      connected = true;
      lastError = '';
      lastSyncAt = new Date().toISOString();
      flushOutbox().catch(() => {});
      return { connected: true, projectId: cfg.projectId };
    } catch (err) {
      connected = false;
      lastError = err.message || String(err);
      return { connected: false, reason: lastError };
    }
  }

  // Silently attempt Firebase Email/Password auth when Primary Developer logs in
  async function tryDeveloperFirebaseAuth(email, password) {
    if (!connected || !fbAuth || !email || !password) return false;
    try {
      await fbAuth.signInWithEmailAndPassword(email, password);
      return true;
    } catch (e) {
      return false;
    }
  }

  // ==================== REAL-TIME LIVE LISTENERS (WORLDWIDE SYNC) ====================
  function stopAllListeners() {
    activeUnsubs.forEach((u) => { try { if (typeof u === 'function') u(); } catch (e) {} });
    activeUnsubs = [];
    stopDeveloperListeners();
  }

  function stopDeveloperListeners() {
    devUnsubs.forEach((u) => { try { if (typeof u === 'function') u(); } catch (e) {} });
    devUnsubs = [];
  }

  function startGlobalListeners() {
    if (!connected || !fbDb) return;
    activeUnsubs.forEach((u) => { try { if (typeof u === 'function') u(); } catch (e) {} });
    activeUnsubs = [];

    // 1. Live Public Shops Directory (Egypt, Gulf, Worldwide)
    try {
      const u1 = fbDb.collection('public_shops').orderBy('updatedAt', 'desc').limit(200).onSnapshot(
        (snap) => {
          const list = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
          emitRealtime('public_shops', list, 'cloud');
        },
        () => {}
      );
      activeUnsubs.push(u1);
    } catch (e) {}

    // 2. Live Approved Sponsored Ads
    try {
      const u2 = fbDb.collection('public_ads').where('status', '==', 'approved').limit(40).onSnapshot(
        (snap) => {
          const list = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
          emitRealtime('public_ads', list, 'cloud');
        },
        () => {}
      );
      activeUnsubs.push(u2);
    } catch (e) {}

    // 3. Live User's Own Support Requests / Complaints (to see Developer Replies instantly!)
    try {
      const uid = fbAuth && fbAuth.currentUser ? fbAuth.currentUser.uid : '';
      if (uid) {
        const u3 = fbDb.collection('support_requests').where('ownerUid', '==', uid).limit(50).onSnapshot(
          (snap) => {
            const list = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
            emitRealtime('support_requests', list, 'cloud');
          },
          () => {}
        );
        activeUnsubs.push(u3);
      }
    } catch (e) {}
  }

  function startDeveloperListeners() {
    if (!connected || !fbDb) return;
    stopDeveloperListeners();

    // 1. Live Registered Customers
    try {
      const u1 = fbDb.collection('registered_customers').orderBy('createdAt', 'desc').limit(300).onSnapshot(
        (snap) => {
          const list = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
          emitRealtime('registered_customers', list, 'cloud');
        },
        () => {}
      );
      devUnsubs.push(u1);
    } catch (e) {}

    // 2. Live Support Requests & Complaints (ALL users)
    try {
      const u2 = fbDb.collection('support_requests').orderBy('createdAt', 'desc').limit(200).onSnapshot(
        (snap) => {
          const list = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
          emitRealtime('support_requests', list, 'cloud');
        },
        () => {}
      );
      devUnsubs.push(u2);
    } catch (e) {}

    // 3. Live Ad Requests
    try {
      const u3 = fbDb.collection('ad_requests').orderBy('createdAt', 'desc').limit(150).onSnapshot(
        (snap) => {
          const list = snap.docs.map((d) => {
            const row = Object.assign({ id: d.id }, d.data());
            if (row.status === 'pending_review') row.status = 'pending';
            return row;
          });
          emitRealtime('ad_requests', list, 'cloud');
        },
        () => {}
      );
      devUnsubs.push(u3);
    } catch (e) {}

    // 4. Live Shops
    try {
      const u4 = fbDb.collection('shops').orderBy('updatedAt', 'desc').limit(200).onSnapshot(
        (snap) => {
          const list = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
          emitRealtime('shops', list, 'cloud');
        },
        () => {}
      );
      devUnsubs.push(u4);
    } catch (e) {}
  }

  // ==================== CLOUD WRITE-THROUGH OPERATIONS ====================

  async function syncRegisteredCustomer(user, fromOutbox) {
    if (!user || !user.id) return false;
    notifyLocalChange('registered_customers', [user]);
    if (!connected || !fbDb) {
      if (!fromOutbox) enqueueOutbox('customer', user);
      return false;
    }
    try {
      const uid = getCurrentUid();
      const now = new Date().toISOString();
      const docRef = fbDb.collection('registered_customers').doc(String(user.id));
      const existing = await docRef.get().catch(() => null);
      const emailClean = isValidEmailStr(user.email) ? String(user.email).trim().slice(0, 120) : '';
      const requestedPlan = ['cust_free', 'cust_plus', 'cust_vip'].includes(user.customerPlan) ? user.customerPlan : 'cust_free';
      const baseFields = {
        id: String(user.id),
        ownerUid: uid,
        name: String(user.name || 'عميل').slice(0, 100),
        phone: String(user.phone || '').slice(0, 32),
        email: emailClean,
        role: 'customer',
        requestedPlan,
        customerBillingCycle: user.customerBillingCycle === 'yearly' ? 'yearly' : 'monthly',
        planPaymentRef: String(user.planPaymentRef || '').slice(0, 80),
        countryIso: String(user.countryIso || 'EG').slice(0, 10),
        lastLoginAt: user.lastLoginAt || now,
        updatedAt: now
      };
      if (!existing || !existing.exists) {
        baseFields.customerPlan = 'cust_free';
        baseFields.planExpiresAt = null;
        baseFields.createdAt = user.createdAt || now;
        await docRef.set(baseFields);
      } else {
        await docRef.update(baseFields);
      }
      lastSyncAt = now;
      return true;
    } catch (e) {
      if (!fromOutbox) enqueueOutbox('customer', user);
      return false;
    }
  }

  async function syncPublicShop(shop, fromOutbox) {
    if (!shop || !shop.shopCode || !shop.shopName) return false;
    notifyLocalChange('public_shops', [shop]);
    if (!connected || !fbDb) {
      if (!fromOutbox) enqueueOutbox('public_shop', shop);
      return false;
    }
    try {
      const uid = getCurrentUid();
      const shopCode = String(shop.shopCode).trim().toUpperCase().slice(0, 40);
      const shopId = String(shop.id && String(shop.id).startsWith('shop_') ? shop.id : getShopDocId()).slice(0, 128);
      const now = new Date().toISOString();
      const docRef = fbDb.collection('public_shops').doc(shopCode);
      const existing = await docRef.get().catch(() => null);
      const mutableFields = {
        shopName: String(shop.shopName || '').slice(0, 120),
        ownerName: String(shop.ownerName || '').slice(0, 100),
        phone: String(shop.phone || '').slice(0, 32),
        city: String(shop.city || '').slice(0, 140),
        specialty: String(shop.specialty || 'صيانة موبايلات ولابتوب وإلكترونيات').slice(0, 160),
        currency: String(shop.currency || 'ج.م').slice(0, 16),
        countryIso: String(shop.countryIso || 'EG').slice(0, 10),
        billingCycle: shop.billingCycle === 'yearly' ? 'yearly' : 'monthly',
        ticketsCount: Math.max(0, Number(shop.ticketsCount) || 0),
        forSaleCount: Math.max(0, Number(shop.forSaleCount) || 0),
        workingHours: String(shop.workingHours || '').slice(0, 150),
        updatedAt: now
      };
      if (!existing || !existing.exists) {
        await docRef.set(Object.assign(mutableFields, {
          shopCode,
          shopId,
          ownerUid: uid,
          plan: 'free',
          status: 'free',
          ratingAvg: 0,
          ratingCount: 0,
          verifiedDocs: false,
          createdAt: shop.joinedAt || shop.createdAt || now
        }));
      } else {
        await docRef.update(mutableFields);
      }
      lastSyncAt = now;
      return true;
    } catch (e) {
      if (!fromOutbox) enqueueOutbox('public_shop', shop);
      return false;
    }
  }

  async function syncSupportRequest(req, fromOutbox) {
    if (!req || !req.id) return false;
    notifyLocalChange('support_requests', [req]);
    if (!connected || !fbDb) {
      if (!fromOutbox) enqueueOutbox('support', req);
      return false;
    }
    try {
      const uid = getCurrentUid();
      const now = new Date().toISOString();
      const docRef = fbDb.collection('support_requests').doc(String(req.id));
      const existing = await docRef.get().catch(() => null);
      if (existing && existing.exists) {
        await docRef.update({
          status: ['open', 'in_progress', 'resolved', 'closed'].includes(req.status) ? req.status : 'open',
          adminReply: String(req.adminReply || '').slice(0, 2000),
          repliedBy: String(req.repliedBy || '').slice(0, 100),
          repliedAt: req.repliedAt || now,
          updatedAt: now
        });
      } else {
        await docRef.set({
          id: String(req.id),
          reqCode: String(req.reqCode || 'REQ-1001').slice(0, 24),
          ownerUid: uid,
          type: ['request', 'complaint', 'suggestion'].includes(req.type) ? req.type : 'request',
          senderRole: ['owner', 'tech', 'customer', 'advertiser', 'guest'].includes(req.senderRole) ? req.senderRole : 'guest',
          senderName: String(req.senderName || 'مستخدم').slice(0, 100),
          senderPhone: String(req.senderPhone || '').slice(0, 32),
          senderEmail: isValidEmailStr(req.senderEmail) ? String(req.senderEmail).trim().slice(0, 120) : '',
          shopOrTicketRef: String(req.shopOrTicketRef || '').slice(0, 60),
          subject: String(req.subject || '').slice(0, 140),
          message: String(req.message || '').slice(0, 2000),
          status: 'open',
          adminReply: '',
          repliedBy: '',
          repliedAt: null,
          createdAt: req.createdAt || now,
          updatedAt: now
        });
      }
      lastSyncAt = now;
      return true;
    } catch (e) {
      if (!fromOutbox) enqueueOutbox('support', req);
      return false;
    }
  }

  async function syncPaymentReceipt(receipt, fromOutbox) {
    if (!receipt || !receipt.id) return false;
    notifyLocalChange('payment_receipts', [receipt]);
    if (!connected || !fbDb) {
      if (!fromOutbox) enqueueOutbox('payment', receipt);
      return false;
    }
    try {
      const uid = getCurrentUid();
      const now = new Date().toISOString();
      await fbDb.collection('payment_receipts').doc(String(receipt.id)).set({
        id: String(receipt.id),
        receiptCode: String(receipt.receiptCode || '').slice(0, 32),
        ownerUid: uid,
        planType: ['shop', 'customer', 'ad'].includes(receipt.planType) ? receipt.planType : 'shop',
        planId: String(receipt.planId || '').slice(0, 40),
        billingCycle: receipt.billingCycle === 'yearly' ? 'yearly' : 'monthly',
        amount: Math.max(0.01, Number(receipt.amount) || 1),
        currency: String(receipt.currency || 'ج.م').slice(0, 16),
        countryIso: String(receipt.countryIso || 'EG').slice(0, 10),
        paymentChannel: receipt.paymentChannel === 'card' ? 'card' : 'transfer',
        paymentMethod: String(receipt.paymentMethod || '').slice(0, 80),
        paymentRef: String(receipt.paymentRef || '').slice(0, 80),
        payerName: String(receipt.payerName || '').slice(0, 100),
        payerPhone: String(receipt.payerPhone || '').slice(0, 32),
        shopCode: String(receipt.shopCode || '').slice(0, 40),
        status: 'pending_verification',
        createdAt: receipt.createdAt || now
      });
      lastSyncAt = now;
      return true;
    } catch (e) {
      if (!fromOutbox) enqueueOutbox('payment', receipt);
      return false;
    }
  }

  async function syncShop(settings, ticketsCount) {
    if (!settings || !settings.shopName) return false;
    const forSaleCount = (global.SiyanatiDB && typeof global.SiyanatiDB.getInventory === 'function')
      ? global.SiyanatiDB.getInventory().filter((it) => it.forSale).length
      : 0;
    const shopCode = String(settings.shopCode || 'SH-1001').trim().toUpperCase().slice(0, 40);
    const now = new Date().toISOString();

    if (!connected || !fbDb) return false;
    try {
      const uid = getCurrentUid();
      const shopId = getShopDocId();
      const docRef = fbDb.collection('shops').doc(shopId);
      const existing = await docRef.get().catch(() => null);
      const mutableShop = {
        shopName: String(settings.shopName || '').slice(0, 120),
        phone: String(settings.phone || '').slice(0, 32),
        address: String(settings.address || '').slice(0, 250),
        workingHours: String(settings.workingHours || '').slice(0, 150),
        currency: String(settings.currency || 'ج.م').slice(0, 16),
        countryIso: String(settings.countryIso || 'EG').slice(0, 8),
        billingCycle: settings.billingCycle === 'yearly' ? 'yearly' : 'monthly',
        requestedPlan: ['free', 'shop', 'center'].includes(settings.plan) ? settings.plan : 'free',
        lastPaymentReceiptId: String(settings.lastPaymentReceiptId || '').slice(0, 128),
        ticketsCount: Math.max(0, Number(ticketsCount) || 0),
        updatedAt: now
      };
      if (!existing || !existing.exists) {
        await docRef.set(Object.assign({}, mutableShop, {
          shopCode,
          ownerUid: uid,
          plan: 'free',
          subscriptionStatus: 'free',
          trialUsed: false,
          trialEndsAt: null,
          paidEndsAt: null,
          createdAt: settings.createdAt || now
        }));
      } else {
        await docRef.update(mutableShop);
      }

      // Sync public directory entry AFTER parent shop exists (so rules verify isShopOwner(shopId)!)
      await syncPublicShop({
        id: shopId,
        shopCode,
        shopName: settings.shopName,
        ownerName: settings.ownerFullName || settings.ownerName || 'صاحب المحل',
        phone: settings.phone || '',
        city: settings.area || settings.address || '',
        specialty: settings.specialty || 'صيانة موبايلات ولابتوب وإلكترونيات',
        currency: settings.currency || 'ج.م',
        countryIso: settings.countryIso || 'EG',
        billingCycle: settings.billingCycle || 'monthly',
        ticketsCount: Number(ticketsCount) || 0,
        forSaleCount,
        workingHours: settings.workingHours || '',
        createdAt: settings.createdAt || now
      });

      lastSyncAt = now;
      return true;
    } catch (e) {
      console.warn('syncShop failed:', e.message);
      return false;
    }
  }

  async function syncTicket(ticket, settings) {
    if (!connected || !fbDb || !ticket) return false;
    try {
      const shopId = getShopDocId();
      const now = new Date().toISOString();
      const privateCopy = Object.assign({}, ticket, {
        photos: [],
        photosCount: (ticket.photos || []).length,
        checklist: Array.isArray(ticket.checklist) ? ticket.checklist.slice(0, 20).map((x) => String(x || '').slice(0, 80)) : [],
        lockPattern: Array.isArray(ticket.lockPattern) ? ticket.lockPattern.slice(0, 9).map((n) => Number(n) || 0) : [],
        history: Array.isArray(ticket.history) ? ticket.history.slice(-15).map((h) => ({
          status: String((h && h.status) || 'received').slice(0, 40),
          at: String((h && h.at) || now).slice(0, 40),
          note: String((h && h.note) || '').slice(0, 200)
        })) : [],
        createdAt: ticket.createdAt || now,
        updatedAt: now
      });
      await fbDb.collection('shops').doc(shopId).collection('tickets').doc(ticket.id).set(privateCopy, { merge: true });

      const publicCode = String(ticket.ticketNo || ticket.id).trim().toUpperCase();
      const handoverSummary = ticket.handover ? {
        pinVerified: Boolean(ticket.handover.pinVerified),
        delegated: Boolean(ticket.handover.delegated),
        postChecks: Array.isArray(ticket.handover.postChecks) ? ticket.handover.postChecks.slice(0, 15).map((x) => String(x || '').slice(0, 60)) : [],
        hasSignature: Boolean(ticket.handover.signature),
        at: ticket.handover.at || null
      } : null;
      await fbDb.collection('public_tracking').doc(publicCode).set({
        shopId,
        ticketId: ticket.id,
        ticketNo: publicCode,
        customerName: maskCustomerName(ticket.customerName),
        shopName: (settings && settings.shopName) || '',
        shopPhone: (settings && settings.phone) || '',
        shopAddress: (settings && settings.address) || '',
        shopHours: (settings && settings.workingHours) || '',
        currency: (settings && settings.currency) || 'ج.م',
        brandModel: ticket.brandModel || '',
        issue: ticket.issue || '',
        status: ticket.status || 'received',
        estimatedCost: Number(ticket.estimatedCost) || 0,
        deposit: Number(ticket.deposit) || 0,
        warrantyDays: Number(ticket.warrantyDays) || 0,
        durationMinutes: Number(ticket.durationMinutes) || 60,
        branchName: ticket.branchName || '',
        preCheck: ticket.preCheck || null,
        hasPickupPin: Boolean(ticket.pickupPin),
        hasIntakeSignature: Boolean(ticket.intakeSignature),
        handover: handoverSummary,
        readyAt: ticket.readyAt || null,
        deliveredAt: ticket.deliveredAt || null,
        deliveryMarkedAt: ticket.deliveryMarkedAt || null,
        deliveryAutoConfirmAt: ticket.deliveryAutoConfirmAt || null,
        deliveryConfirmation: ticket.deliveryConfirmation || null,
        customerApproval: ticket.customerApproval || null,
        createdAt: ticket.createdAt || now,
        updatedAt: now
      }, { merge: true });
      lastSyncAt = now;
      return true;
    } catch (e) {
      console.warn('syncTicket failed:', e.message);
      return false;
    }
  }

  async function syncPublicStorefront(settings, forSaleItems) {
    if (!connected || !fbDb || !settings) return false;
    try {
      const uid = getCurrentUid();
      const shopId = getShopDocId();
      const shopCode = String(settings.shopCode || 'SH-1001').trim().toUpperCase();
      const now = new Date().toISOString();
      const sfRef = fbDb.collection('public_storefronts').doc(shopCode);
      let sfExists = false;
      try {
        const snap = await sfRef.get();
        sfExists = snap.exists;
      } catch (e) {}
      if (sfExists) {
        await sfRef.update({
          shopName: String(settings.shopName || '').slice(0, 120),
          currency: String(settings.currency || 'ج.م').slice(0, 10),
          updatedAt: now
        });
      } else {
        await sfRef.set({
          ownerUid: uid,
          shopId,
          shopCode,
          shopName: String(settings.shopName || '').slice(0, 120),
          currency: String(settings.currency || 'ج.م').slice(0, 10),
          createdAt: now,
          updatedAt: now
        });
      }

      const safeProducts = (Array.isArray(forSaleItems) ? forSaleItems : [])
        .filter((it) => Boolean(it && it.forSale && it.id))
        .slice(0, 120);
      for (const it of safeProducts) {
        const pid = String(it.id).slice(0, 80);
        const prodRef = sfRef.collection('products').doc(pid);
        let prodCreatedAt = it.createdAt || now;
        try {
          const pSnap = await prodRef.get();
          if (pSnap.exists && pSnap.data() && pSnap.data().createdAt) {
            prodCreatedAt = pSnap.data().createdAt;
          }
        } catch (e) {}
        await prodRef.set({
          id: pid,
          name: String(it.name || '').slice(0, 140),
          category: String(it.category || 'أخرى').slice(0, 60),
          condition: String(it.condition || 'جديد').slice(0, 50),
          sellPrice: Math.max(0, Number(it.sellPrice) || 0),
          qty: Math.max(0, Math.round(Number(it.qty) || 0)),
          warranty: String(it.warranty || '').slice(0, 80),
          description: String(it.description || '').slice(0, 260),
          forSale: true,
          createdAt: prodCreatedAt,
          updatedAt: now
        });
      }
      lastSyncAt = now;
      return true;
    } catch (e) {
      console.warn('syncPublicStorefront failed:', e.message);
      return false;
    }
  }

  async function fetchPublicStorefront(shopCode) {
    if (!connected || !fbDb || !shopCode) return null;
    try {
      const code = String(shopCode).trim().toUpperCase();
      const snap = await fbDb.collection('public_storefronts').doc(code).collection('products').limit(120).get();
      if (!snap.empty) {
        return snap.docs.map((d) => Object.assign({ id: d.id }, d.data())).filter((p) => p.forSale !== false);
      }
      return [];
    } catch (e) {
      return null;
    }
  }

  async function submitPublicStoreOrder(shopCode, order) {
    if (!connected || !fbDb || !shopCode || !order) return false;
    try {
      const code = String(shopCode).trim().toUpperCase();
      const uid = getCurrentUid();
      const now = new Date().toISOString();
      await fbDb.collection('public_store_orders').add({
        ownerUid: uid,
        shopCode: code,
        productId: String(order.productId || '').slice(0, 80),
        productName: String(order.productName || '').slice(0, 140),
        qty: Math.max(1, Math.min(99, Math.round(Number(order.qty) || 1))),
        unitPrice: Math.max(0, Number(order.unitPrice) || 0),
        totalAmount: Math.max(0, Number(order.totalAmount) || 0),
        customerName: String(order.customerName || '').slice(0, 100),
        customerPhone: String(order.customerPhone || '').slice(0, 30),
        deliveryMethod: String(order.deliveryMethod || 'استلام من المحل').slice(0, 60),
        note: String(order.note || '').slice(0, 300),
        status: 'pending',
        createdAt: now,
        at: now
      });
      return true;
    } catch (e) {
      console.warn('submitPublicStoreOrder failed:', e.message);
      return false;
    }
  }

  async function deleteTicketCloud(ticketId, ticketNo) {
    if (!connected || !fbDb) return;
    try {
      const shopId = getShopDocId();
      await fbDb.collection('shops').doc(shopId).collection('tickets').doc(ticketId).delete();
      if (ticketNo) {
        await fbDb.collection('public_tracking').doc(String(ticketNo).trim().toUpperCase()).delete();
      }
    } catch (e) {}
  }

  async function fetchPublicTicket(ticketNo) {
    if (!connected || !fbDb || !ticketNo) return null;
    try {
      const code = String(ticketNo).trim().toUpperCase();
      const doc = await fbDb.collection('public_tracking').doc(code).get();
      return doc.exists ? doc.data() : null;
    } catch (e) {
      return null;
    }
  }

  async function submitPublicCustomerApproval(ticketNo, decision, note, durationMinutes, estimatedCost) {
    if (!connected || !fbDb || !ticketNo) return false;
    try {
      const code = String(ticketNo).trim().toUpperCase();
      const now = new Date().toISOString();
      const uid = getCurrentUid();
      await fbDb.collection('public_tracking_actions').add({
        ownerUid: uid,
        ticketNo: code,
        actionType: 'approval',
        decision: decision === 'approve' ? 'approved' : 'rejected',
        amount: Math.max(0, Number(estimatedCost) || 0),
        durationMinutes: Math.max(15, Math.min(525600, Number(durationMinutes) || 120)),
        note: String(note || '').slice(0, 200),
        createdAt: now
      });
      return true;
    } catch (e) {
      console.warn('submitPublicCustomerApproval failed:', e.message);
      return false;
    }
  }

  async function submitPublicDeliveryResponse(ticketNo, decision, note) {
    if (!connected || !fbDb || !ticketNo) return false;
    try {
      const code = String(ticketNo).trim().toUpperCase();
      const now = new Date().toISOString();
      const uid = getCurrentUid();
      await fbDb.collection('public_tracking_actions').add({
        ownerUid: uid,
        ticketNo: code,
        actionType: 'delivery',
        decision: decision === 'confirm' ? 'confirmed_by_customer' : 'disputed',
        amount: 0,
        durationMinutes: 0,
        note: String(note || '').slice(0, 300),
        createdAt: now
      });
      return true;
    } catch (e) {
      console.warn('submitPublicDeliveryResponse failed:', e.message);
      return false;
    }
  }

  async function fetchAllPublicShops() {
    if (!connected || !fbDb) return null;
    try {
      const snap = await fbDb.collection('public_shops').orderBy('updatedAt', 'desc').limit(200).get();
      return snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    } catch (e) {
      return null;
    }
  }

  async function fetchAllShopsForAdmin() {
    if (!connected || !fbDb) return null;
    try {
      const snap = await fbDb.collection('shops').orderBy('updatedAt', 'desc').limit(200).get();
      return snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    } catch (e) {
      return await fetchAllPublicShops();
    }
  }

  async function fetchRegisteredCustomersForAdmin() {
    if (!connected || !fbDb) return null;
    try {
      const snap = await fbDb.collection('registered_customers').orderBy('createdAt', 'desc').limit(300).get();
      return snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    } catch (e) {
      return null;
    }
  }

  async function fetchAllSupportRequestsForAdmin() {
    if (!connected || !fbDb) return null;
    try {
      const snap = await fbDb.collection('support_requests').orderBy('createdAt', 'desc').limit(200).get();
      return snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    } catch (e) {
      return null;
    }
  }

  async function submitPublicAdRequest(ad, fromOutbox) {
    if (!ad || !ad.id) return false;
    notifyLocalChange('ad_requests', [ad]);
    if (!connected || !fbDb) {
      if (!fromOutbox) enqueueOutbox('ad_request', ad);
      return false;
    }
    try {
      const uid = getCurrentUid();
      const emailClean = isValidEmailStr(ad.advertiserEmail) ? String(ad.advertiserEmail).trim().slice(0, 100) : '';
      await fbDb.collection('ad_requests').doc(String(ad.id)).set({
        id: String(ad.id),
        ownerUid: uid,
        adCode: String(ad.adCode || '').slice(0, 24),
        packageId: String(ad.packageId || 'featured_7d').slice(0, 32),
        billingCycle: ad.billingCycle === 'yearly' ? 'yearly' : 'monthly',
        durationDays: Math.max(1, Math.min(366, Number(ad.durationDays) || 30)),
        maxDurationSec: Math.max(5, Math.min(60, Number(ad.maxDurationSec) || 15)),
        intervalMinutes: Math.max(15, Math.min(1440, Number(ad.intervalMinutes) || 120)),
        price: Math.max(0, Number(ad.price) || 0),
        currency: String(ad.currency || 'ج.م').slice(0, 10),
        countryIso: String(ad.countryIso || 'EG').slice(0, 10),
        advertiserName: String(ad.advertiserName || '').slice(0, 80),
        advertiserPhone: String(ad.advertiserPhone || '').slice(0, 32),
        advertiserEmail: emailClean,
        title: String(ad.title || '').slice(0, 80),
        description: String(ad.description || '').slice(0, 200),
        mediaType: ad.mediaType === 'video' ? 'video' : 'image',
        videoUrl: String(ad.videoUrl || '').slice(0, 350),
        promoCode: String(ad.promoCode || '').slice(0, 24),
        ctaType: String(ad.ctaType || 'whatsapp').slice(0, 20),
        ctaValue: String(ad.ctaValue || '').slice(0, 200),
        ctaLabel: String(ad.ctaLabel || '').slice(0, 40),
        targetCountry: String(ad.targetCountry || 'ALL').slice(0, 10),
        targetAudience: String(ad.targetAudience || 'all').slice(0, 20),
        paymentMethod: String(ad.paymentMethod || '').slice(0, 80),
        paymentRef: String(ad.paymentRef || '').slice(0, 80),
        paymentReceiptCode: String(ad.paymentReceiptCode || '').slice(0, 32),
        status: 'pending_review',
        createdAt: ad.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      lastSyncAt = new Date().toISOString();
      return true;
    } catch (e) {
      if (!fromOutbox) enqueueOutbox('ad_request', ad);
      console.warn('submitPublicAdRequest failed:', e.message);
      return false;
    }
  }

  async function syncPublicAd(ad, fromOutbox) {
    if (!ad || !ad.id) return false;
    notifyLocalChange('public_ads', [ad]);
    if (!connected || !fbDb) {
      if (!fromOutbox) enqueueOutbox('public_ad', ad);
      return false;
    }
    try {
      const id = String(ad.id);
      if (ad.status === 'approved') {
        await fbDb.collection('public_ads').doc(id).set({
          id,
          adCode: String(ad.adCode || '').slice(0, 24),
          packageId: String(ad.packageId || 'featured_7d'),
          billingCycle: ad.billingCycle === 'yearly' ? 'yearly' : 'monthly',
          durationDays: Math.max(1, Math.min(366, Number(ad.durationDays) || 30)),
          maxDurationSec: Math.max(5, Math.min(60, Number(ad.maxDurationSec) || 15)),
          intervalMinutes: Math.max(15, Math.min(1440, Number(ad.intervalMinutes) || 120)),
          advertiserName: String(ad.advertiserName || '').slice(0, 80),
          title: String(ad.title || '').slice(0, 80),
          description: String(ad.description || '').slice(0, 200),
          mediaType: ad.mediaType === 'video' ? 'video' : 'image',
          videoUrl: String(ad.videoUrl || '').slice(0, 350),
          promoCode: String(ad.promoCode || '').slice(0, 24),
          ctaType: String(ad.ctaType || 'whatsapp'),
          ctaValue: String(ad.ctaValue || '').slice(0, 200),
          ctaLabel: String(ad.ctaLabel || '').slice(0, 40),
          targetCountry: String(ad.targetCountry || 'ALL'),
          targetAudience: String(ad.targetAudience || 'all'),
          status: 'approved',
          startsAt: ad.startsAt || new Date().toISOString(),
          expiresAt: ad.expiresAt || null,
          reviewedAt: ad.reviewedAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }, { merge: true });
      } else {
        await fbDb.collection('public_ads').doc(id).delete().catch(() => {});
      }
      const cloudAdStatus = (!ad.status || ad.status === 'pending') ? 'pending_review' : String(ad.status);
      await fbDb.collection('ad_requests').doc(id).set({
        status: cloudAdStatus,
        reviewNote: String(ad.reviewNote || '').slice(0, 300),
        reviewedBy: String(ad.reviewedBy || '').slice(0, 80),
        reviewedAt: ad.reviewedAt || new Date().toISOString(),
        startsAt: ad.startsAt || null,
        expiresAt: ad.expiresAt || null,
        updatedAt: new Date().toISOString()
      }, { merge: true }).catch(() => {});
      lastSyncAt = new Date().toISOString();
      return true;
    } catch (e) {
      if (!fromOutbox) enqueueOutbox('public_ad', ad);
      console.warn('syncPublicAd failed:', e.message);
      return false;
    }
  }

  async function fetchPublicAds() {
    if (!connected || !fbDb) return null;
    try {
      const snap = await fbDb.collection('public_ads').where('status', '==', 'approved').limit(40).get();
      return snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    } catch (e) {
      return null;
    }
  }

  async function fetchAllAdRequestsForAdmin() {
    if (!connected || !fbDb) return null;
    try {
      const snap = await fbDb.collection('ad_requests').orderBy('createdAt', 'desc').limit(150).get();
      return snap.docs.map((d) => {
        const row = Object.assign({ id: d.id }, d.data());
        if (row.status === 'pending_review') row.status = 'pending';
        return row;
      });
    } catch (e) {
      return null;
    }
  }

  global.addEventListener('online', () => {
    if (!connected) {
      init().then((res) => {
        if (res && res.connected) startGlobalListeners();
      }).catch(() => {});
    } else {
      flushOutbox().catch(() => {});
    }
  });

  global.SiyanatiCloud = {
    getSavedConfig,
    saveConfig,
    clearConfig,
    isConfigured: () => Boolean(getSavedConfig()),
    isConnected: () => connected,
    getLastError: () => lastError,
    getLastSyncAt: () => lastSyncAt,
    getPendingOutboxCount: () => readOutbox().length,
    init,
    tryDeveloperFirebaseAuth,
    onRealtimeEvent,
    startGlobalListeners,
    startDeveloperListeners,
    stopDeveloperListeners,
    stopAllListeners,
    flushOutbox,
    syncRegisteredCustomer,
    syncPublicShop,
    syncSupportRequest,
    syncPaymentReceipt,
    syncShop,
    syncTicket,
    syncPublicStorefront,
    fetchPublicStorefront,
    submitPublicStoreOrder,
    deleteTicketCloud,
    fetchPublicTicket,
    submitPublicCustomerApproval,
    submitPublicDeliveryResponse,
    fetchAllPublicShops,
    fetchAllShopsForAdmin,
    fetchRegisteredCustomersForAdmin,
    fetchAllSupportRequestsForAdmin,
    submitPublicAdRequest,
    syncPublicAd,
    fetchPublicAds,
    fetchAllAdRequestsForAdmin
  };
})(window);
