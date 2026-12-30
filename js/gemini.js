/* ==========================================================================
   SIYANATI PRO v11 — GEMINI AI ASSISTANT FOR EVERYONE
   Supports live Google Gemini Interactions API (v1 / gemini-helium) when an
   API key is configured, plus an instant bilingual built-in smart engine so
   every user (Shop Owner, Technician, Customer, Advertiser, Guest) gets
   immediate answers online or offline with zero errors.
   ========================================================================== */
(function (global) {
  'use strict';

  const DB = global.SiyanatiDB;
  const DEFAULT_MODEL = 'gemini-helium';
  let lastInteractionId = '';

  function getConfig() {
    if (DB && typeof DB.getGeminiConfig === 'function') {
      return DB.getGeminiConfig();
    }
    return { apiKey: '', model: DEFAULT_MODEL };
  }

  function saveConfig(cfg) {
    lastInteractionId = '';
    if (DB && typeof DB.saveGeminiConfig === 'function') {
      return DB.saveGeminiConfig(cfg);
    }
    return { apiKey: '', model: DEFAULT_MODEL };
  }

  function hasApiKey() {
    const cfg = getConfig();
    return Boolean(cfg && cfg.apiKey && cfg.apiKey.length >= 10);
  }

  function resetSession() {
    lastInteractionId = '';
  }

  function getQuickPrompts(role, lang) {
    const isEn = lang === 'en';
    if (role === 'owner') {
      return isEn ? [
        'Analyze how to increase my repair shop profit',
        'Draft a professional WhatsApp ready-for-pickup message',
        'Diagnose an iPhone charging port issue & estimate time',
        'Tips to boost sales in my For-Sale Storefront'
      ] : [
        'كيف أزيد صافي أرباح مركز الصيانة هذا الشهر؟',
        'اكتب لي رسالة واتساب احترافية لإبلاغ العميل أن جهازه جاهز',
        'تشخيص عطل شحن آيفون وتقدير الوقت والتكلفة',
        'أفكار لزيادة مبيعات المخزن المعروض للبيع'
      ];
    }
    if (role === 'tech') {
      return isEn ? [
        'Step-by-step check for phone not charging',
        'Water damage emergency inspection checklist',
        'Laptop overheating diagnostic steps',
        'Pre-handover quality test checklist'
      ] : [
        'خطوات فحص هاتف لا يشحن بشكل احترافي',
        'إجراءات الطوارئ لجهاز سقط في الماء',
        'خطوات تشخيص سخونة اللابتوب المفاجئة',
        'قائمة الفحص السريع قبل تسليم الجهاز للعميل'
      ];
    }
    if (role === 'advertiser') {
      return isEn ? [
        'Write a catchy 15s ad headline & text for a repair shop',
        'Suggest a strong VIP promo code & offer',
        'Which ad package (15s / 30s / 60s VIP) fits me best?'
      ] : [
        'اكتب لي عنوان ووصف إعلان جذاب لمركز صيانة موبايلات',
        'اقترح لي كود خصم VIP وعرض يجذب العملاء فوراً',
        'أي باقة إعلانية (15ث / 30ث / 60ث VIP) أنسب لنشاطي؟'
      ];
    }
    // Customer / Welcome default
    return isEn ? [
      'My phone battery drains fast — what should I check?',
      'Screen cracked but touch works — glass or full display?',
      'How do I choose the most trusted repair shop?',
      'What perks do Customer Plus & VIP plans unlock?'
    ] : [
      'بطارية موبايلي بتخلص بسرعة — أعمل إيه قبل الصيانة؟',
      'الشاشة اتكسرت بس اللمس شغال — أغير باغة ولا شاشة كاملة؟',
      'إزاي أختار أفضل وأأمن محل صيانة على صيانتي؟',
      'إيه مميزات باقات العملاء بلس و VIP والتوصيات؟'
    ];
  }

  function buildSystemInstruction(ctx) {
    const isEn = ctx && ctx.lang === 'en';
    const role = (ctx && ctx.role) || 'customer';
    const shopName = (ctx && ctx.shopName) || '';
    const stats = (ctx && ctx.statsSummary) || '';
    if (isEn) {
      return [
        'You are Gemini AI inside Siyanati Pro, a mobile & laptop repair shop platform.',
        `Active user role: ${role}. ${shopName ? 'Shop: ' + shopName + '.' : ''} ${stats}`,
        'Answer concisely, clearly, and practically in English using bullet points where helpful.',
        'Focus on device repair diagnostics, cost/time guidance, shop management, storefront merchandising, customer recommendations, or ad copywriting.'
      ].join(' ');
    }
    return [
      'أنت مساعد جيمناي الذكي (Gemini AI) المدمج داخل تطبيق صيانتي لإدارة مراكز صيانة الموبايل واللابتوب وخدمة العملاء.',
      `صفة المستخدم الحالية: ${role}. ${shopName ? 'اسم المحل: ' + shopName + '.' : ''} ${stats}`,
      'أجب باللغة العربية بأسلوب عملي وواضح ومنظم بنقاط مختصرة.',
      'تخصصك: تشخيص أعطال الموبايل واللابتوب وتقدير وقت وتكلفة الصيانة، توصيات العملاء، إدارة أرباح ومخزن المحل، وصياغة الإعلانات ورسائل العملاء.'
    ].join(' ');
  }

  function extractInteractionText(data) {
    if (!data || typeof data !== 'object') return '';
    if (typeof data.output_text === 'string' && data.output_text.trim()) return data.output_text.trim();
    const steps = Array.isArray(data.steps) ? data.steps : [];
    const chunks = [];
    for (let i = steps.length - 1; i >= 0; i--) {
      const st = steps[i];
      if (!st || st.type !== 'model_output') continue;
      const content = Array.isArray(st.content) ? st.content : [];
      for (const part of content) {
        if (part && part.type === 'text' && typeof part.text === 'string') {
          chunks.push(part.text);
        }
      }
      if (chunks.length) break;
    }
    if (chunks.length) return chunks.join('\n').trim();
    // Secondary check if outputs array present
    if (Array.isArray(data.outputs)) {
      const out = data.outputs
        .filter((o) => o && o.type === 'text' && o.text)
        .map((o) => o.text)
        .join('\n')
        .trim();
      if (out) return out;
    }
    return '';
  }

  async function callLiveGeminiApi(prompt, ctx) {
    const cfg = getConfig();
    if (!cfg.apiKey) return null;
    const model = cfg.model || DEFAULT_MODEL;
    const body = {
      model,
      input: String(prompt || '').trim(),
      system_instruction: buildSystemInstruction(ctx)
    };
    if (lastInteractionId) {
      body.previous_interaction_id = lastInteractionId;
    }

    const resp = await fetch('https://generativelanguage.googleapis.com/v1/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cfg.apiKey
      },
      body: JSON.stringify(body)
    });
    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => '');
      throw new Error(`HTTP ${resp.status}: ${errTxt.slice(0, 140)}`);
    }
    const data = await resp.json();
    if (data && data.id) lastInteractionId = data.id;
    const text = extractInteractionText(data);
    if (!text) throw new Error('Empty response from Gemini API');
    return { ok: true, text, source: 'gemini-api', model };
  }

  function builtInSmartReply(prompt, ctx) {
    const q = String(prompt || '').toLowerCase();
    const isEn = ctx && ctx.lang === 'en';
    const role = (ctx && ctx.role) || 'customer';
    const cur = (ctx && ctx.currency) || (isEn ? 'EGP' : 'ج.م');

    // 1. Battery / Charging issues
    if (/بطار|شحن|يشحن|سخون|حرار|battery|charg|overheat|drain|hot/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Smart Diagnosis — Battery & Charging:**',
            '• **First Checks:** Inspect the charging port for lint/oxidation, test with a certified cable & adapter, and check Battery Health (< 80% needs replacement).',
            '• **Overheating:** Check background apps, damaged battery cells, or power IC draw on a DC power supply.',
            '• **Estimated Repair Time:** 30 – 60 minutes for battery or charging flex replacement; 2 – 4 hours if charging IC micro-soldering is needed.',
            '• **Pro Tip:** Always verify charging current (A/V) on a USB tester before final handover.'
          ].join('\n')
        : [
            '✨ **تشخيص جيمناي الذكي — البطارية والشحن والسخونة:**',
            '• **الفحص المبدئي:** تنظيف سوكيت الشحن بعناية، وتجربة كابل وشاحن أصلي، ومراجعة نسبة صحة البطارية (أقل من 80% يوصى بتغييرها).',
            '• **أسباب السخونة:** انتفاخ أو تلف خلايا البطارية، أو سحب تيار زائد في آي سي الشحن (يُقاس على الباور سبلاي).',
            '• **الوقت التقديري للإصلاح:** من 30 إلى 60 دقيقة لتغيير البطارية أو فلاتة الشحن، ومن 2 إلى 4 ساعات لأعطال آي سي الشحن.',
            '• **نصيحة أمان:** تأكد من قياس أمبير الشحن وفحص الحرارة لمدة 10 دقائق قبل التسليم النهائي للعميل.'
          ].join('\n');
    }

    // 2. Screen / Glass / Touch issues
    if (/شاش|باغ|لمس|تاتش|كسر|screen|glass|touch|display|oled|lcd|crack/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Smart Diagnosis — Screen & Glass:**',
            '• **Glass-Only vs Full Display:** If colors are crystal clear (no black ink spots, green lines, or dead touch zones), **outer glass replacement** saves 40–60% of the cost while keeping the original panel.',
            '• **Full Display Needed:** Required if there are lines, black spots, flickering, or unresponsive touch.',
            '• **Estimated Time:** 45 – 90 minutes (plus True Tone / Face ID sensor transfer on iPhones).',
            '• **Safety Tip:** Always document screen condition with intake photos & test Face ID / proximity sensor before closing the device.'
          ].join('\n')
        : [
            '✨ **تشخيص جيمناي الذكي — الشاشة والباغة واللمس:**',
            '• **باغة أم شاشة كاملة؟** إذا كانت الصورة واضحة تماماً بدون بقع سوداء أو خطوط ملونة واللمس يعمل في كل الزوايا ← يمكن **تغيير الباغة الخارجية فقط** وتوفير 40% إلى 60% مع الاحتفاظ بالشاشة الأصلية.',
            '• **تغيير شاشة كاملة:** ضروري في حالة وجود خطوط أو بقع سوداء أو توقف اللمس.',
            '• **الوقت التقديري:** من 45 إلى 90 دقيقة (مع نقل بيانات True Tone وحساس الفيس آي دي في الآيفون).',
            '• **نصيحة صيانتي:** صوّر الجهاز عند الاستلام وتأكد من تجربة اللمس وحساس المكالمات والكاميرا الأمامية قبل التسليم.'
          ].join('\n');
    }

    // 3. Water / Liquid damage
    if (/ماء|مياه|ميه|سائل|سوائل|غرق|بلل|water|liquid|wet|spill/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Emergency Guide — Liquid Damage:**',
            '1. **Power off immediately** — DO NOT plug in the charger or shake the phone.',
            '2. **Do NOT use a hairdryer or rice** (heat melts seals; rice leaves starch dust inside ports).',
            '3. **Technician Protocol:** Disconnect battery first, inspect board under microscope for corrosion, clean with 99% isopropyl alcohol / ultrasonic bath, and check shorts on main rails before powering on.',
            '4. **Customer Note:** Mark device as "Untestable / Liquid Damage" on the Siyanati intake checklist to protect both parties.'
          ].join('\n')
        : [
            '✨ **دليل جيمناي العاجل — أعطال السوائل والماء:**',
            '1. **أغلق الجهاز فوراً** ولا توصّله بالشاحن نهائياً لمنع حدوث قفلة كهربائية.',
            '2. **تجنب السشوار والأرز** (الحرارة تتلف الحساسات والأرز يترك غباراً داخل المنافذ).',
            '3. **بروتوكول الفني:** فصل البطارية أولاً ← فحص البوردة تحت الميكروسكوب ← تنظيف بالأيزوبروبيل 99% أو حوض الألتراسونيك ← قياس الممانعات قبل التوصيل.',
            '4. **توثيق صيانتي:** فعّل خيار «الجهاز طافئ / تضرر بسوائل» في قائمة الفحص المسبق لحماية حق العميل والمحل معاً.'
          ].join('\n');
    }

    // 4. Profit / Business / Storefront / Sales
    if (/ربح|ارباح|أرباح|مبيع|مخزن|سعر|تسعير|profit|sales|storefront|revenue|inventory|pricing/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Shop Growth Recommendations:**',
            '• **Activate For-Sale Storefront:** Display fast-moving accessories (original cables, 25W+ chargers, MagSafe cases, screen protectors) in the **For-Sale** half of Inventory so every repair customer sees them.',
            '• **Bundle & Upsell:** Offer a discounted tempered glass or charger bundle when delivering a repaired screen (+25% average ticket profit).',
            '• **Track Real Net Profit:** Always enter exact `Parts Cost` per ticket + daily shop expenses so your net margin stays crystal clear.',
            '• **Reviews Drive Orders:** Send the Siyanati tracking link on WhatsApp so satisfied customers rate your shop and boost your ranking in the directory.'
          ].join('\n')
        : [
            '✨ **توصيات جيمناي لزيادة أرباح ومبيعات محلك:**',
            '• **تفعيل المخزن المعروض للبيع:** اعرض الإكسسوارات سريعة الدوران (شواحن أصلية، كابلات، جرابات، اسكرينات) في قائمة **المعروض للبيع** لتظهر لكل عميل يتصفح محلك.',
            '• **عروض الدمج عند التسليم:** اعرض اسكرينة حماية أو شاحن بخصم خاص مع كل عملية تغيير شاشة أو بطارية (يرفع صافي الربح 20%–35%).',
            '• **ضبط صافي الربح الحقيقي:** سجّل تكلفة قطعة الغيار بدقة داخل كل تذكرة والمصاريف اليومية في قسم الأرباح.',
            '• **ارفع تقييمك في الدليل:** أرسل رابط متابعة الجهاز للعميل ليقيّم محلك بعد التسليم فيرتفع ترتيبك في اقتراحات العملاء!'
          ].join('\n');
    }

    // 5. WhatsApp message drafting
    if (/واتساب|رسالة|رساله|ابلاغ|إبلاغ|whatsapp|message|draft|template/.test(q)) {
      return isEn
        ? [
            '✨ **Ready-to-Send WhatsApp Message:**',
            '"Hello [Customer Name] 👋, great news! Your device ([Device Model]) has passed all quality checks and is ready for pickup at [Shop Name]. Please bring your 4-digit Pickup PIN from your receipt. Remaining balance: [Amount] ' + cur + '. We look forward to serving you!"'
          ].join('\n')
        : [
            '✨ **رسالة واتساب احترافية جاهزة للإرسال:**',
            '«أهلاً بحضرتك أ/ [اسم العميل] 👋، يسعدنا إبلاغك بأن جهازك ([موديل الجهاز]) تم إصلاحه واجتاز كافة اختبارات الجودة بنجاح وجاهز للاستلام الآن من [اسم المحل]. يرجى إحضار كود الاستلام السري (4 أرقام) الموجود بالإيصال. المتبقي: [المبلغ] ' + cur + '. نشرف بزيارتك دائماً! ✅»'
          ].join('\n');
    }

    // 6. Advertising / Marketing / VIP Promo
    if (/اعلان|إعلان|باقة|باقه|ترويج|كود خصم|ممول|ad |ads|promo|package|campaign|marketing/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Advertising Copy & Strategy:**',
            '• **Headline Idea:** "Original Screens & 25W Chargers — Up to 25% Off Today!"',
            '• **Short Description:** "Certified warranty, express 60-min repair & live countdown tracking. Tap now to message us on WhatsApp."',
            '• **Suggested VIP Promo Code:** `SIYANATI25` (great for the 60s VIP Package!).',
            '• **Best Package Choice:** Choose **Starter (15s / every 2h)** for quick 3-day flash offers, **Gold Weekly (30s / every 1.5h)** for steady leads, or **VIP Monthly (60s / every 1h)** for video showcases + copyable VIP discount code + 40% savings.'
          ].join('\n')
        : [
            '✨ **مقترح جيمناي لحملتك الإعلانية على صيانتي:**',
            '• **عنوان جذاب مقترح:** «خصم 25% على الشاشات الأصلية وصيانة الآيفون واللابتوب بالضمان!»',
            '• **وصف مختصر مقنع:** «فحص فوري، قطع غيار أصلية، وتسليم خلال ساعة مع متابعة مباشرة. اضغط الآن للتواصل واتساب!»',
            '• **كود خصم VIP مقترح:** `SIYANATI25` (يظهر قابلاً للنسخ بضغطة واحدة داخل إعلان باقة VIP).',
            '• **اختيار الباقة الأنسب:** **البداية (15ث / كل ساعتين)** لعروض 3 أيام السريعة، **الأسبوعية (30ث / كل ساعة ونصف)** لجذب العملاء باستمرار، و**VIP الشهرية (دقيقة كاملة / كل ساعة)** لإعلانات الفيديو وكود الخصم وتوفير 40%.'
          ].join('\n');
    }

    // 7. Customer plans / shop selection / recommendations
    if (/عميل|بلس|توصي|اقتراح|أفضل محل|افضل محل|اختار|باقات العملاء|plus|vip|recommend|choose|trusted/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Customer Recommendations:**',
            '• **Choosing the Best Shop:** Look for shops with **90%+ rating**, an active **Verified Docs badge** (Commercial Reg/Tax Card), clear warranty terms, and a live For-Sale storefront.',
            '• **Customer Plus (Budget):** Unlocks smart top-rated shop suggestions, best storefront deals, and warranty check reminders for a tiny monthly price.',
            '• **Customer VIP Gold:** Adds a **Fast-Track VIP Check-in Pass**, priority Gemini cost estimation, a full Warranty Vault, and early VIP promo codes!',
            '• **Pickup Security Tip:** Always keep your 4-digit **Pickup PIN** private until you inspect your repaired device in person.'
          ].join('\n')
        : [
            '✨ **توصيات جيمناي الذكية للعملاء:**',
            '• **كيف تختار أفضل محل صيانة؟** اختر المحلات الأعلى تقييماً (90% فأكثر)، وابحث عن شارة **«محل موثّق رسمياً»**، وتأكد من وجود ضمان واضح ومتجر بضاعة معروضة بأسعار شفافة.',
            '• **باقة العميل بلس (اقتصادية جداً):** تفتح لك اقتراحات ذكية لأفضل المحلات والعروض ومقارنة سريعة وتنبيهات فحص الضمان بسعر رمزي شهرياً.',
            '• **باقة العميل VIP الذهبية:** تضيف لك بطاقة **أولوية الفحص والاستلام السريع (VIP Pass)** + تقدير تكلفة الأعطال بالذكاء الاصطناعي + خزنة شاملة لفواتيرك وضماناتك + أكواد خصم حصرية.',
            '• **نصيحة أمان:** احتفظ بكود الاستلام السري (4 أرقام) ولا تسلمه للمحل إلا بعد تجربة جهازك والتأكد من إصلاحه.'
          ].join('\n');
    }

    // 8. Pre-handover / Laptop / General Checklist
    if (/لابتوب|تسليم|فحص|قائمة|laptop|handover|checklist|quality/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Quality & Diagnostics Checklist:**',
            '1. Test display brightness, touch corners, speakers, mic, cameras, Wi-Fi/Bluetooth & charging amperage.',
            '2. For laptops: inspect fan/thermal paste temperatures, battery cycle count, SSD health, hinges & keyboard keys.',
            '3. Confirm all customer accessories (SIM tray, charger, case) are returned.',
            '4. Complete the Siyanati **Secure Delivery Gate** (4-digit Pickup PIN + post-repair checklist + customer digital signature).'
          ].join('\n')
        : [
            '✨ **قائمة جيمناي للفحص والجودة قبل التسليم:**',
            '1. اختبار إضاءة الشاشة، كامل زوايا اللمس، السماعة، المايك، الكاميرات، الواي فاي، وتيار الشحن.',
            '2. لأجهزة اللابتوب: فحص حرارة المعالج ونظافة المروحة والمعجون الحراري، حالة البطارية، والهارد SSD، والمفصلات.',
            '3. التأكد من تسليم كافة مرفقات العميل المسجلة (بيت الشريحة، الجراب، الشاحن...).',
            '4. إتمام **بوابة التسليم الآمن** في صيانتي (كود الاستلام السري + الفحص النهائي + توقيع العميل الرقمي).'
          ].join('\n');
    }

    // Default helpful bilingual reply
    return isEn
      ? [
          `✨ **Gemini AI (Siyanati Assistant — ${role}):**`,
          'I am ready to help! You can ask me about:',
          '• **Device Diagnostics:** Screen, battery, charging, water damage, or laptop faults & time estimates.',
          '• **Shop Growth:** Pricing, net profit optimization, WhatsApp messages & storefront ideas.',
          '• **Customer Guidance:** Choosing top-rated shops, warranty tips & Plus/VIP recommendations.',
          '• **Ad Copywriting:** Catchy headlines, descriptions & VIP promo codes.',
          '*(Tip: Tap ⚙️ above to connect a live Google Gemini API Key with `gemini-helium` for unlimited open-ended AI answers!)*'
        ].join('\n')
      : [
          '✨ **مساعد جيمناي الذكي (Siyanati Gemini AI):**',
          'أهلاً بك! يسعدني مساعدتك فوراً في أي من التالي:',
          '• **تشخيص الأعطال:** شاشة، بطارية، شحن، سوائل، سخونة، أو أعطال اللابتوب مع تقدير الوقت والتكلفة.',
          '• **إدارة المحلات:** زيادة الأرباح، التسعير، رسائل واتساب احترافية، وأفكار لمبيعات المتجر.',
          '• **توصيات العملاء:** اختيار أفضل المحلات، نصائح الضمان، ومزايا باقات بلس و VIP.',
          '• **صياغة الإعلانات:** كتابة إعلانات ممولة جذابة وأكواد خصم VIP.',
          '*(معلومة: يمكنك الضغط على ⚙️ بالأعلى لإدخال مفتاح Google Gemini API وتفعيل نموذج `gemini-helium` المباشر في أي وقت!)*'
        ].join('\n');
  }

  async function ask(prompt, ctx) {
    const clean = String(prompt || '').trim();
    if (!clean) {
      return { ok: false, text: (ctx && ctx.lang === 'en') ? 'Please type a question first.' : 'يرجى كتابة سؤالك أولاً.' };
    }
    if (hasApiKey() && navigator.onLine) {
      try {
        const live = await callLiveGeminiApi(clean, ctx);
        if (live && live.ok) return live;
      } catch (err) {
        console.warn('Gemini live API fallback to smart engine:', err && err.message);
        const fallback = builtInSmartReply(clean, ctx);
        const note = (ctx && ctx.lang === 'en')
          ? '\n\n⚠️ *(Live Gemini API unreachable — answered via Built-in Smart Engine)*'
          : '\n\n⚠️ *(تعذر الاتصال بـ Gemini API الآن — تم الرد عبر المحرك الذكي المدمج)*';
        return { ok: true, text: fallback + note, source: 'gemini-smart', model: DEFAULT_MODEL };
      }
    }
    return {
      ok: true,
      text: builtInSmartReply(clean, ctx),
      source: 'gemini-smart',
      model: DEFAULT_MODEL
    };
  }

  global.SiyanatiGemini = {
    DEFAULT_MODEL,
    getConfig,
    saveConfig,
    hasApiKey,
    resetSession,
    getQuickPrompts,
    ask
  };
})(window);
