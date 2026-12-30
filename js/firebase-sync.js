(function (global) {
  'use strict';

  const LS_FB_KEY = 'siyanati_fb_config_v1';
  const LS_SHOP_ID_KEY = 'siyanati_shop_uid_v1';
  const FB_VER = '10.14.1';

  let fbApp = null;
  let fbAuth = null;
  let fbDb = null;
  let connected = false;
  let lastError = '';
  let sdkLoaded = false;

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

      // Sign in anonymously if no user signed in yet (for shop device ownership)
      if (!fbAuth.currentUser) {
        try {
          await fbAuth.signInAnonymously();
        } catch (authErr) {
          // Anonymous auth might not be enabled yet; public tracking still works
          console.warn('Firebase anonymous auth skipped:', authErr.message);
        }
      }
      connected = true;
      lastError = '';
      return { connected: true, projectId: cfg.projectId };
    } catch (err) {
      connected = false;
      lastError = err.message || String(err);
      return { connected: false, reason: lastError };
    }
  }

  function getShopDocId() {
    if (fbAuth && fbAuth.currentUser && fbAuth.currentUser.uid) {
      return 'shop_' + fbAuth.currentUser.uid;
    }
    return getLocalShopId();
  }

  async function syncShop(settings, ticketsCount) {
    if (!connected || !fbDb) return false;
    try {
      const uid = fbAuth && fbAuth.currentUser ? fbAuth.currentUser.uid : null;
      const shopId = getShopDocId();
      await fbDb.collection('shops').doc(shopId).set({
        ownerUid: uid || shopId,
        shopName: settings.shopName || '',
        phone: settings.phone || '',
        address: settings.address || '',
        workingHours: settings.workingHours || '',
        currency: settings.currency || 'ج.م',
        countryIso: settings.countryIso || 'EG',
        plan: settings.plan || 'free',
        billingCycle: settings.billingCycle || 'monthly',
        subscriptionStatus: settings.subscriptionStatus || 'free',
        trialUsed: Boolean(settings.trialUsed),
        trialEndsAt: settings.trialEndsAt || null,
        paidEndsAt: settings.paidEndsAt || null,
        ticketsCount: Number(ticketsCount) || 0,
        updatedAt: new Date().toISOString()
      }, { merge: true });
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
      // 1. Private ticket doc (strip heavy base64 photos to keep Firestore 100% free & fast)
      const privateCopy = Object.assign({}, ticket, {
        photos: [],
        photosCount: (ticket.photos || []).length,
        updatedAt: new Date().toISOString()
      });
      await fbDb.collection('shops').doc(shopId).collection('tickets').doc(ticket.id).set(privateCopy, { merge: true });

      // 2. Public-safe tracking mirror (strictly NO partsCost, NO lockPin, NO lockPattern, NO raw pickupPin, NO internal notes)
      const publicCode = String(ticket.ticketNo || ticket.id).trim().toUpperCase();
      const handoverSummary = ticket.handover ? {
        pinVerified: Boolean(ticket.handover.pinVerified),
        delegated: Boolean(ticket.handover.delegated),
        postChecks: Array.isArray(ticket.handover.postChecks) ? ticket.handover.postChecks : [],
        hasSignature: Boolean(ticket.handover.signature),
        at: ticket.handover.at || null
      } : null;
      await fbDb.collection('public_tracking').doc(publicCode).set({
        shopId,
        ticketId: ticket.id,
        ticketNo: publicCode,
        customerName: ticket.customerName || '',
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
        createdAt: ticket.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }, { merge: true });
      return true;
    } catch (e) {
      console.warn('syncTicket failed:', e.message);
      return false;
    }
  }

  async function syncPublicStorefront(settings, forSaleItems) {
    if (!connected || !fbDb || !settings) return false;
    try {
      const uid = fbAuth && fbAuth.currentUser ? fbAuth.currentUser.uid : null;
      const shopId = getShopDocId();
      const shopCode = String(settings.shopCode || 'SH-1001').trim().toUpperCase();
      // Strictly publish ONLY forSale items and NEVER buyPrice
      const safeProducts = (Array.isArray(forSaleItems) ? forSaleItems : [])
        .filter((it) => Boolean(it && it.forSale))
        .slice(0, 120)
        .map((it) => ({
          id: String(it.id || ''),
          name: String(it.name || '').slice(0, 140),
          category: String(it.category || 'أخرى').slice(0, 60),
          condition: String(it.condition || 'جديد').slice(0, 50),
          sellPrice: Math.max(0, Number(it.sellPrice) || 0),
          qty: Math.max(0, Number(it.qty) || 0),
          warranty: String(it.warranty || '').slice(0, 80),
          description: String(it.description || '').slice(0, 260),
          forSale: true
        }));
      await fbDb.collection('public_storefronts').doc(shopCode).set({
        ownerUid: uid || shopId,
        shopId,
        shopCode,
        shopName: String(settings.shopName || '').slice(0, 120),
        currency: String(settings.currency || 'ج.م').slice(0, 10),
        products: safeProducts,
        updatedAt: new Date().toISOString()
      }, { merge: true });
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
      const doc = await fbDb.collection('public_storefronts').doc(code).get();
      if (!doc.exists) return null;
      const data = doc.data();
      return Array.isArray(data && data.products) ? data.products.filter((p) => p.forSale !== false) : [];
    } catch (e) {
      return null;
    }
  }

  async function submitPublicStoreOrder(shopCode, order) {
    if (!connected || !fbDb || !shopCode || !order) return false;
    try {
      const code = String(shopCode).trim().toUpperCase();
      await fbDb.collection('public_store_orders').add({
        shopCode: code,
        productId: String(order.productId || '').slice(0, 80),
        productName: String(order.productName || '').slice(0, 140),
        qty: Math.max(1, Math.min(99, Number(order.qty) || 1)),
        unitPrice: Math.max(0, Number(order.unitPrice) || 0),
        totalAmount: Math.max(0, Number(order.totalAmount) || 0),
        customerName: String(order.customerName || '').slice(0, 100),
        customerPhone: String(order.customerPhone || '').slice(0, 30),
        deliveryMethod: String(order.deliveryMethod || 'استلام من المحل').slice(0, 60),
        note: String(order.note || '').slice(0, 300),
        status: 'pending',
        at: new Date().toISOString()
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
      const newStatus = decision === 'approve' ? 'repairing' : 'rejected';
      const dur = Math.max(15, Number(durationMinutes) || 120);
      const readyAt = decision === 'approve' ? new Date(Date.now() + dur * 60000).toISOString() : null;
      await fbDb.collection('public_tracking').doc(code).update({
        status: newStatus,
        readyAt,
        customerApproval: {
          decision: decision === 'approve' ? 'approved' : 'rejected',
          at: now,
          amount: Number(estimatedCost) || 0,
          note: String(note || '').slice(0, 200)
        },
        updatedAt: now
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
      if (decision === 'confirm') {
        await fbDb.collection('public_tracking').doc(code).update({
          status: 'delivered',
          deliveredAt: now,
          deliveryConfirmation: {
            status: 'confirmed_by_customer',
            at: now,
            note: String(note || '').slice(0, 300)
          },
          updatedAt: now
        });
      } else {
        await fbDb.collection('public_tracking').doc(code).update({
          status: 'delivery_disputed',
          deliveredAt: null,
          deliveryConfirmation: {
            status: 'disputed',
            at: now,
            note: String(note || 'اعترض العميل على التسليم').slice(0, 300)
          },
          updatedAt: now
        });
      }
      return true;
    } catch (e) {
      console.warn('submitPublicDeliveryResponse failed:', e.message);
      return false;
    }
  }

  async function fetchAllShopsForAdmin() {
    if (!connected || !fbDb) return null;
    try {
      const snap = await fbDb.collection('shops').orderBy('updatedAt', 'desc').limit(200).get();
      return snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    } catch (e) {
      return null;
    }
  }

  async function submitPublicAdRequest(ad) {
    if (!connected || !fbDb || !ad || !ad.id) return false;
    try {
      await fbDb.collection('ad_requests').doc(String(ad.id)).set({
        id: String(ad.id),
        adCode: String(ad.adCode || '').slice(0, 24),
        packageId: String(ad.packageId || 'featured_7d').slice(0, 32),
        durationDays: Math.max(1, Math.min(90, Number(ad.durationDays) || 7)),
        maxDurationSec: Math.max(5, Math.min(60, Number(ad.maxDurationSec) || 15)),
        intervalMinutes: Math.max(15, Math.min(1440, Number(ad.intervalMinutes) || 120)),
        price: Math.max(0, Number(ad.price) || 0),
        currency: String(ad.currency || 'ج.م').slice(0, 10),
        countryIso: String(ad.countryIso || 'EG').slice(0, 10),
        advertiserName: String(ad.advertiserName || '').slice(0, 80),
        advertiserPhone: String(ad.advertiserPhone || '').slice(0, 32),
        advertiserEmail: String(ad.advertiserEmail || '').slice(0, 100),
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
        status: 'pending',
        createdAt: ad.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      return true;
    } catch (e) {
      console.warn('submitPublicAdRequest failed:', e.message);
      return false;
    }
  }

  async function syncPublicAd(ad) {
    if (!connected || !fbDb || !ad || !ad.id) return false;
    try {
      const id = String(ad.id);
      if (ad.status === 'approved') {
        await fbDb.collection('public_ads').doc(id).set({
          id,
          adCode: String(ad.adCode || '').slice(0, 24),
          packageId: String(ad.packageId || 'featured_7d'),
          durationDays: Number(ad.durationDays) || 7,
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
      await fbDb.collection('ad_requests').doc(id).set({
        status: String(ad.status || 'pending'),
        reviewNote: String(ad.reviewNote || '').slice(0, 300),
        reviewedBy: String(ad.reviewedBy || '').slice(0, 80),
        reviewedAt: ad.reviewedAt || new Date().toISOString(),
        startsAt: ad.startsAt || null,
        expiresAt: ad.expiresAt || null,
        updatedAt: new Date().toISOString()
      }, { merge: true }).catch(() => {});
      return true;
    } catch (e) {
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
      const snap = await fbDb.collection('ad_requests').orderBy('createdAt', 'desc').limit(100).get();
      return snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    } catch (e) {
      return null;
    }
  }

  global.SiyanatiCloud = {
    getSavedConfig,
    saveConfig,
    clearConfig,
    isConfigured: () => Boolean(getSavedConfig()),
    isConnected: () => connected,
    getLastError: () => lastError,
    init,
    syncShop,
    syncTicket,
    syncPublicStorefront,
    fetchPublicStorefront,
    submitPublicStoreOrder,
    deleteTicketCloud,
    fetchPublicTicket,
    submitPublicCustomerApproval,
    submitPublicDeliveryResponse,
    fetchAllShopsForAdmin,
    submitPublicAdRequest,
    syncPublicAd,
    fetchPublicAds,
    fetchAllAdRequestsForAdmin
  };
})(window);
