(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizePhone(phone, countryCode) {
    let digits = String(phone || '').replace(/[^\d]/g, '');
    if (!digits) return '';
    const cc = String(countryCode || '20').replace(/[^\d]/g, '');
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (digits.startsWith('0') && cc) {
      digits = cc + digits.slice(1);
    } else if (!digits.startsWith(cc) && digits.length <= 10 && cc) {
      digits = cc + digits;
    }
    return digits;
  }

  function formatMoney(amount, currency) {
    const n = Number(amount) || 0;
    return n.toLocaleString('ar-EG') + ' ' + (currency || 'ج.م');
  }

  function formatDateAr(isoOrDate) {
    if (!isoOrDate) return '—';
    const d = new Date(isoOrDate);
    if (isNaN(d.getTime())) return String(isoOrDate);
    return d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function formatDateTimeAr(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('ar-EG', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  function formatDurationAr(mins) {
    const m = Math.round(Number(mins) || 0);
    if (!m) return '';
    if (m < 60) return `${m} دقيقة`;
    const hours = Math.floor(m / 60);
    const remM = m % 60;
    if (hours < 24) {
      if (hours === 1 && !remM) return 'ساعة واحدة';
      if (hours === 2 && !remM) return 'ساعتين';
      return remM ? `${hours} ساعة و ${remM} دقيقة` : `${hours} ساعات`;
    }
    const days = Math.floor(hours / 24);
    const remH = hours % 24;
    const dLabel = days === 1 ? 'يوم واحد' : (days === 2 ? 'يومين' : `${days} أيام`);
    return remH ? `${dLabel} و ${remH} ساعة` : dLabel;
  }

  function buildWhatsAppMessage(ticket, settings, templateType) {
    const cur = settings.currency || 'ج.م';
    const total = Number(ticket.estimatedCost) || 0;
    const deposit = Number(ticket.deposit) || 0;
    const remaining = Math.max(0, total - deposit);
    const shop = settings.shopName || 'مركز الصيانة';
    const hours = settings.workingHours ? `\n🕒 مواعيد العمل: ${settings.workingHours}` : '';
    const addr = settings.address ? `\n📍 العنوان: ${settings.address}` : '';
    const durText = formatDurationAr(ticket.durationMinutes);
    const readyAtText = ticket.readyAt ? formatDateTimeAr(ticket.readyAt) : (ticket.dueDate ? formatDateAr(ticket.dueDate) : '');

    if (templateType === 'received') {
      return [
        `مرحباً أ/ ${ticket.customerName} 👋`,
        `تم استلام جهازك في *${shop}* بنجاح ✅`,
        ``,
        `🧾 رقم الإيصال: *${ticket.ticketNo}*`,
        ticket.pickupPin ? `🔑 كود الاستلام السري: *${ticket.pickupPin}* (مطلوب عند الاستلام لحمايتك)` : '',
        `📱 الجهاز: ${ticket.brandModel}`,
        ticket.serial ? `🔢 IMEI / Serial: ${ticket.serial}` : '',
        `🔧 العطل المسجل: ${ticket.issue}`,
        `💰 التكلفة المبدئية: ${formatMoney(total, cur)}`,
        `💵 العربون المدفوع: ${formatMoney(deposit, cur)}`,
        `📌 المتبقي: *${formatMoney(remaining, cur)}*`,
        durText ? `⏱️ مدة التسليم المتفق عليها: *${durText}*` : '',
        readyAtText ? `📅 موعد التسليم: *${readyAtText}*` : '',
        ticket.warrantyDays ? `🛡️ الضمان على الصيانة: ${ticket.warrantyDays} يوم` : '',
        ``,
        `سنتواصل معك فور الانتهاء من الفحص والصيانة.${addr}`
      ].filter(Boolean).join('\n');
    }

    if (templateType === 'quote') {
      return [
        `مرحباً أ/ ${ticket.customerName} 👋`,
        `بخصوص جهازك *${ticket.brandModel}* (إيصال رقم ${ticket.ticketNo}) في *${shop}*:`,
        ``,
        `🔍 تم فحص الجهاز وتبين أن المطلوب هو: *${ticket.issue}*`,
        `💰 التكلفة الإجمالية: *${formatMoney(total, cur)}*`,
        ticket.warrantyDays ? `🛡️ شامل ضمان لمدة ${ticket.warrantyDays} يوم` : '',
        ``,
        `هل نبدأ في الصيانة؟ برجاء الرد بالموافقة ✅`
      ].filter(Boolean).join('\n');
    }

    if (templateType === 'ready') {
      return [
        `مرحباً أ/ ${ticket.customerName} 🎉`,
        `نحب نبشرك إن جهازك *${ticket.brandModel}* (إيصال رقم ${ticket.ticketNo}) أصبح *جاهز للاستلام* الآن ✅`,
        ``,
        `💰 الإجمالي: ${formatMoney(total, cur)}`,
        `💵 المدفوع سابقاً: ${formatMoney(deposit, cur)}`,
        `📌 المبلغ المتبقي عند الاستلام: *${formatMoney(remaining, cur)}*`,
        ticket.pickupPin ? `🔑 يرجى إبراز كود الاستلام السري (*${ticket.pickupPin}*) عند الاستلام.` : '',
        hours,
        addr,
        ``,
        `في انتظار تشريفك في *${shop}* 🤝`
      ].filter(Boolean).join('\n');
    }

    if (templateType === 'reminder') {
      return [
        `مرحباً أ/ ${ticket.customerName} 👋`,
        `تذكير لطيف من *${shop}* بأن جهازك *${ticket.brandModel}* (إيصال رقم ${ticket.ticketNo}) جاهز للاستلام لدينا.`,
        `📌 المبلغ المتبقي: *${formatMoney(remaining, cur)}*`,
        hours,
        addr,
        `يرجى إحضار الإيصال وكود الاستلام السري عند الحضور.`
      ].filter(Boolean).join('\n');
    }

    return `مرحباً أ/ ${ticket.customerName}، نتواصل معك من ${shop} بخصوص إيصال رقم ${ticket.ticketNo}.`;
  }

  function buildWhatsAppUrl(ticket, settings, templateType) {
    const phone = normalizePhone(ticket.customerPhone, settings.countryCode);
    const text = buildWhatsAppMessage(ticket, settings, templateType);
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  }

  function summarizePreCheck(ticket) {
    if (!ticket || !ticket.preCheck) return '';
    if (ticket.preCheck.powerOffUntestable) {
      return 'الجهاز مستلم فاصل باور (تعذر فحص الوظائف قبل التشغيل)';
    }
    const items = ticket.preCheck.items || {};
    const checks = (global.SiyanatiDB && global.SiyanatiDB.PRE_REPAIR_CHECKS) || [];
    const faults = [];
    const okCount = checks.filter((c) => items[c.id] === 'ok').length;
    checks.forEach((c) => {
      if (items[c.id] === 'fault') faults.push(c.label);
    });
    if (faults.length) return `سليم (${okCount}) • ملاحظات/أعطال عند الاستلام: ${faults.join('، ')}`;
    if (okCount) return `تم فحص ${okCount} نقطة سليمة عند الاستلام`;
    return '';
  }

  function renderReceiptHTML(ticket, settings, format) {
    format = format || 'thermal';
    const cur = settings.currency || 'ج.م';
    const total = Number(ticket.estimatedCost) || 0;
    const deposit = Number(ticket.deposit) || 0;
    const remaining = Math.max(0, total - deposit);
    const shopCode = (settings && settings.shopCode) || 'SH-1001';
    const qrPayload = (location.protocol === 'http:' || location.protocol === 'https:')
      ? `${location.origin}${location.pathname}?shop=${encodeURIComponent(shopCode)}&track=${encodeURIComponent(ticket.ticketNo)}`
      : `${shopCode}|${ticket.ticketNo}|${ticket.customerPhone}`;
    const qrSvg = global.SiyanatiQR ? global.SiyanatiQR.toSVG(qrPayload, format === 'thermal' ? 96 : 112) : '';
    const statusObj = (global.SiyanatiDB.STATUSES || []).find((s) => s.id === ticket.status) || { label: ticket.status };
    const checklistText = (ticket.checklist && ticket.checklist.length) ? ticket.checklist.join(' • ') : 'لا يوجد مرفقات مسجلة';
    const preCheckText = summarizePreCheck(ticket);
    const showWatermark = settings.plan === 'free';
    const isDelivered = ticket.status === 'delivered';

    return `
      <div class="receipt-sheet receipt-${format}" dir="rtl">
        <div class="receipt-header">
          ${settings.logo ? `<img src="${settings.logo}" alt="Logo" class="receipt-logo">` : ''}
          <h2 class="receipt-shop">${esc(settings.shopName)}</h2>
          ${settings.address ? `<div class="receipt-meta">${esc(settings.address)}</div>` : ''}
          ${settings.phone ? `<div class="receipt-meta" dir="ltr">${esc(settings.phone)}</div>` : ''}
          <div class="receipt-badge">${isDelivered ? 'شهادة تسليم وضمان صيانة موثقة ✅' : 'إيصال استلام صيانة موثّق'}</div>
        </div>

        <div class="receipt-divider"></div>

        <div class="receipt-grid">
          <div><span>كود المحل:</span> <strong dir="ltr">${esc(shopCode)}</strong></div>
          <div><span>رقم الإيصال:</span> <strong dir="ltr">${esc(ticket.ticketNo)}</strong></div>
          <div><span>العميل:</span> <strong>${esc(ticket.customerName)}</strong></div>
          <div><span>التاريخ:</span> <strong>${esc(formatDateAr(ticket.createdAt))}</strong></div>
        </div>

        ${ticket.pickupPin ? `
          <div class="receipt-pin-box">
            <span>🔑 كود الاستلام السري (مطلوب عند التسليم):</span>
            <strong dir="ltr">${esc(ticket.pickupPin)}</strong>
          </div>
        ` : ''}

        <div class="receipt-divider"></div>

        <div class="receipt-section">
          <div class="receipt-row"><span>الجهاز:</span><strong>${esc(ticket.brandModel)}${ticket.color ? ' (' + esc(ticket.color) + ')' : ''}</strong></div>
          ${ticket.serial ? `<div class="receipt-row"><span>IMEI / Serial:</span><strong dir="ltr">${esc(ticket.serial)}</strong></div>` : ''}
          <div class="receipt-row"><span>العطل:</span><strong>${esc(ticket.issue)}</strong></div>
          <div class="receipt-row"><span>الحالة والمرفقات:</span><span>${esc(checklistText)}</span></div>
          ${preCheckText ? `<div class="receipt-row"><span>فحص ما قبل الصيانة:</span><span>${esc(preCheckText)}</span></div>` : ''}
          <div class="receipt-row"><span>حالة الصيانة:</span><strong>${esc(statusObj.label)}</strong></div>
          ${ticket.readyAt ? `<div class="receipt-row"><span>موعد التسليم:</span><strong>${esc(formatDateTimeAr(ticket.readyAt))}</strong></div>` : (ticket.dueDate ? `<div class="receipt-row"><span>التسليم المتوقع:</span><strong>${esc(formatDateAr(ticket.dueDate))}</strong></div>` : '')}
          ${ticket.durationMinutes ? `<div class="receipt-row"><span>المدة المتفق عليها:</span><strong>${esc(formatDurationAr(ticket.durationMinutes))}</strong></div>` : ''}
          ${ticket.warrantyDays ? `<div class="receipt-row"><span>الضمان:</span><strong>${esc(ticket.warrantyDays)} يوم</strong></div>` : ''}
          ${ticket.handover && ticket.handover.pinVerified ? `<div class="receipt-row"><span>التحقق الأمني للتسليم:</span><strong>✅ تم التحقق بالكود السري</strong></div>` : ''}
          ${ticket.handover && ticket.handover.receiverName ? `<div class="receipt-row"><span>المستلم المفوّض:</span><strong>${esc(ticket.handover.receiverName)} (${esc(ticket.handover.receiverId || '')})</strong></div>` : ''}
        </div>

        <div class="receipt-divider"></div>

        <div class="receipt-totals">
          <div class="receipt-row"><span>التكلفة الإجمالية:</span><strong>${esc(formatMoney(total, cur))}</strong></div>
          <div class="receipt-row"><span>العربون المدفوع:</span><strong>${esc(formatMoney(deposit, cur))}</strong></div>
          <div class="receipt-row receipt-remaining"><span>المتبقي للدفع:</span><strong>${esc(formatMoney(remaining, cur))}</strong></div>
        </div>

        ${(ticket.intakeSignature || (ticket.handover && ticket.handover.signature)) ? `
          <div class="receipt-divider"></div>
          <div class="receipt-sigs">
            ${ticket.intakeSignature ? `<div class="receipt-sig-col"><span>توقيع العميل عند الاستلام</span><img src="${ticket.intakeSignature}" alt="توقيع الاستلام"></div>` : ''}
            ${(ticket.handover && ticket.handover.signature) ? `<div class="receipt-sig-col"><span>توقيع العميل عند التسليم</span><img src="${ticket.handover.signature}" alt="توقيع التسليم"></div>` : ''}
          </div>
        ` : ''}

        <div class="receipt-qr-box">
          ${qrSvg}
          <div class="receipt-qr-caption">امسح الكود للتحقق السريع من التذكرة والضمان<br><strong dir="ltr">${esc(ticket.ticketNo)}</strong></div>
        </div>

        ${settings.terms ? `<div class="receipt-terms">${esc(settings.terms).replace(/\n/g, '<br>')}</div>` : ''}
        ${showWatermark ? `<div class="receipt-watermark">تم الإصدار عبر تطبيق صيانتي</div>` : ''}
      </div>
    `;
  }

  function printReceipt(ticket, settings, format) {
    const area = document.getElementById('print-area');
    if (!area) return;
    area.className = 'print-area print-mode-' + (format || 'thermal');
    area.innerHTML = renderReceiptHTML(ticket, settings, format || 'thermal');
    setTimeout(() => {
      window.print();
    }, 80);
  }

  global.SiyanatiReceipt = {
    esc,
    normalizePhone,
    formatMoney,
    formatDateAr,
    formatDateTimeAr,
    formatDurationAr,
    buildWhatsAppMessage,
    buildWhatsAppUrl,
    renderReceiptHTML,
    printReceipt
  };
})(window);
