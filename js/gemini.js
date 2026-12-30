/* ==========================================================================
   SIYANATI PRO v12 — FREE READ-ONLY TEXT GEMINI ASSISTANT
   Locked to the simplest free lightweight Gemini model (gemini-3.1-flash-lite)
   with built-in zero-cost text engine. Strictly text-only assistance:
   cannot modify app settings, cannot change models, cannot alter data.
   ========================================================================== */
(function (global) {
  'use strict';

  const FREE_MODEL = 'gemini-3.1-flash-lite';

  function getQuickPrompts(role, lang) {
    const isEn = lang === 'en';
    if (role === 'owner') {
      return isEn ? [
        'How can I increase my repair shop net profit?',
        'Write a professional WhatsApp ready-for-pickup message',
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

  function builtInSmartReply(prompt, ctx) {
    const q = String(prompt || '').toLowerCase();
    const isEn = ctx && ctx.lang === 'en';
    const role = (ctx && ctx.role) || 'customer';
    const cur = (ctx && ctx.currency) || (isEn ? 'EGP' : 'ج.م');

    // Guard: strictly read-only text assistant — politely decline any attempt to modify settings/data/models
    if (/تعديل النظام|تغيير النموذج|غير الاعدادات|حذف البيانات|احذف|ادخل على|عدل كلمة المرور|change model|edit settings|modify database|delete account|hack|admin access/.test(q)) {
      return isEn
        ? '✨ **Gemini Free Assistant (Read-Only Text Help):**\nI am a free, text-only help assistant. I cannot access, edit, or change any app settings, accounts, or models — I am here strictly to answer your questions and guide you in writing!'
        : '✨ **مساعد جيمناي المجاني (مساعدة نصية فقط):**\nأنا مساعد مجاني للمساعدة النصية والإرشاد فقط، ولا أملك أي صلاحية للدخول أو تعديل الإعدادات أو الحسابات أو النموذج. يمكنك سؤالي بالكتابة عن أي عطل أو استفسار وسأساعدك فوراً!';
    }

    if (/بطار|شحن|يشحن|سخون|حرار|battery|charg|overheat|drain|hot/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Lite Diagnosis — Battery & Charging:**',
            '• **First Checks:** Inspect the charging port for lint/oxidation, test with a certified cable & adapter, and check Battery Health (< 80% needs replacement).',
            '• **Overheating:** Check background apps, damaged battery cells, or power IC draw on a DC power supply.',
            '• **Estimated Repair Time:** 30 – 60 minutes for battery or charging flex replacement; 2 – 4 hours if charging IC micro-soldering is needed.',
            '• **Safety Tip:** Always verify charging current (A/V) on a USB tester before final handover.'
          ].join('\n')
        : [
            '✨ **تشخيص جيمناي المجاني — البطارية والشحن والسخونة:**',
            '• **الفحص المبدئي:** تنظيف سوكيت الشحن بعناية، وتجربة كابل وشاحن أصلي، ومراجعة نسبة صحة البطارية (أقل من 80% يوصى بتغييرها).',
            '• **أسباب السخونة:** انتفاخ أو تلف خلايا البطارية، أو سحب تيار زائد في آي سي الشحن (يُقاس على الباور سبلاي).',
            '• **الوقت التقديري للإصلاح:** من 30 إلى 60 دقيقة لتغيير البطارية أو فلاتة الشحن، ومن 2 إلى 4 ساعات لأعطال آي سي الشحن.',
            '• **نصيحة أمان:** تأكد من قياس أمبير الشحن وفحص الحرارة لمدة 10 دقائق قبل التسليم النهائي للعميل.'
          ].join('\n');
    }

    if (/شاش|باغ|لمس|تاتش|كسر|screen|glass|touch|display|oled|lcd|crack/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Lite Diagnosis — Screen & Glass:**',
            '• **Glass-Only vs Full Display:** If colors are crystal clear (no black spots, green lines, or dead touch zones), **outer glass replacement** saves 40–60% while keeping the original panel.',
            '• **Full Display Needed:** Required if there are lines, black spots, flickering, or unresponsive touch.',
            '• **Estimated Time:** 45 – 90 minutes (plus True Tone / Face ID sensor transfer on iPhones).',
            '• **Safety Tip:** Always document screen condition with intake photos & test Face ID / proximity sensor before closing.'
          ].join('\n')
        : [
            '✨ **تشخيص جيمناي المجاني — الشاشة والباغة واللمس:**',
            '• **باغة أم شاشة كاملة؟** إذا كانت الصورة واضحة تماماً بدون بقع سوداء أو خطوط ملونة واللمس يعمل في كل الزوايا ← يمكن **تغيير الباغة الخارجية فقط** وتوفير 40% إلى 60% مع الاحتفاظ بالشاشة الأصلية.',
            '• **تغيير شاشة كاملة:** ضروري في حالة وجود خطوط أو بقع سوداء أو توقف اللمس.',
            '• **الوقت التقديري:** من 45 إلى 90 دقيقة (مع نقل بيانات True Tone وحساس الفيس آي دي في الآيفون).',
            '• **نصيحة صيانتي:** صوّر الجهاز عند الاستلام وتأكد من تجربة اللمس وحساس المكالمات والكاميرا الأمامية قبل التسليم.'
          ].join('\n');
    }

    if (/ماء|مياه|ميه|سائل|سوائل|غرق|بلل|water|liquid|wet|spill/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Lite Emergency Guide — Liquid Damage:**',
            '1. **Power off immediately** — DO NOT plug in the charger or shake the phone.',
            '2. **Do NOT use a hairdryer or rice** (heat melts seals; rice leaves starch dust inside ports).',
            '3. **Technician Protocol:** Disconnect battery first, inspect board under microscope, clean with 99% isopropyl alcohol / ultrasonic bath, and check rails before powering on.',
            '4. **Documentation:** Mark device as "Untestable / Liquid Damage" on the intake checklist to protect both parties.'
          ].join('\n')
        : [
            '✨ **دليل جيمناي العاجل — أعطال السوائل والماء:**',
            '1. **أغلق الجهاز فوراً** ولا توصّله بالشاحن نهائياً لمنع حدوث قفلة كهربائية.',
            '2. **تجنب السشوار والأرز** (الحرارة تتلف الحساسات والأرز يترك غباراً داخل المنافذ).',
            '3. **بروتوكول الفني:** فصل البطارية أولاً ← فحص البوردة تحت الميكروسكوب ← تنظيف بالأيزوبروبيل 99% أو حوض الألتراسونيك ← قياس الممانعات قبل التوصيل.',
            '4. **توثيق صيانتي:** فعّل خيار «الجهاز طافئ / تضرر بسوائل» في قائمة الفحص المسبق لحماية حق العميل والمحل معاً.'
          ].join('\n');
    }

    if (/ربح|ارباح|أرباح|مبيع|مخزن|سعر|تسعير|profit|sales|storefront|revenue|inventory|pricing/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Lite Shop Growth Tips:**',
            '• **Activate For-Sale Storefront:** Display fast-moving accessories (original cables, 25W+ chargers, cases, screen protectors) in the paid **For-Sale** half of Inventory.',
            '• **Bundle & Upsell:** Offer a discounted tempered glass or charger bundle when delivering a repaired screen (+25% average ticket profit).',
            '• **Track Real Net Profit:** Enter exact `Parts Cost` per ticket + daily shop expenses so your net margin stays crystal clear.',
            '• **Reviews Drive Orders:** Send the Siyanati tracking link on WhatsApp so satisfied customers rate your shop.'
          ].join('\n')
        : [
            '✨ **توصيات جيمناي لزيادة أرباح ومبيعات محلك:**',
            '• **تفعيل المخزن المعروض للبيع:** اعرض الإكسسوارات سريعة الدوران (شواحن أصلية، كابلات، جرابات، اسكرينات) في قائمة **المعروض للبيع** لتظهر لكل عميل يتصفح محلك.',
            '• **عروض الدمج عند التسليم:** اعرض اسكرينة حماية أو شاحن بخصم خاص مع كل عملية تغيير شاشة أو بطارية (يرفع صافي الربح 20%–35%).',
            '• **ضبط صافي الربح الحقيقي:** سجّل تكلفة قطعة الغيار بدقة داخل كل تذكرة والمصاريف اليومية في قسم الأرباح.',
            '• **ارفع تقييمك في الدليل:** أرسل رابط متابعة الجهاز للعميل ليقيّم محلك بعد التسليم فيرتفع ترتيبك في اقتراحات العملاء!'
          ].join('\n');
    }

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

    if (/اعلان|إعلان|باقة|باقه|ترويج|كود خصم|ممول|ad |ads|promo|package|campaign|marketing/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Lite Advertising Copy & Strategy:**',
            '• **Headline Idea:** "Original Screens & 25W Chargers — Up to 25% Off Today!"',
            '• **Short Description:** "Certified warranty, express 60-min repair & live countdown tracking. Tap now to message us on WhatsApp."',
            '• **Suggested VIP Promo Code:** `SIYANATI25` (great for the 60s VIP Package!).',
            '• **Monthly vs Yearly:** Every package is available **Monthly** or **Yearly** (save 20% on yearly plans!).'
          ].join('\n')
        : [
            '✨ **مقترح جيمناي لحملتك الإعلانية على صيانتي:**',
            '• **عنوان جذاب مقترح:** «خصم 25% على الشاشات الأصلية وصيانة الآيفون واللابتوب بالضمان!»',
            '• **وصف مختصر مقنع:** «فحص فوري، قطع غيار أصلية، وتسليم خلال ساعة مع متابعة مباشرة. اضغط الآن للتواصل واتساب!»',
            '• **كود خصم VIP مقترح:** `SIYANATI25` (يظهر قابلاً للنسخ بضغطة واحدة داخل إعلان باقة VIP).',
            '• **شهري أو سنوي:** جميع الباقات متاحة الآن بنظام **شهري** أو **سنوي** (بتوفير 20% عند الاشتراك السنوي).'
          ].join('\n');
    }

    if (/عميل|بلس|توصي|اقتراح|أفضل محل|افضل محل|اختار|باقات العملاء|plus|vip|recommend|choose|trusted/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Lite Customer Recommendations:**',
            '• **Choosing the Best Shop:** Look for shops with **90%+ rating**, a **Verified Docs badge**, clear warranty terms, and an active For-Sale storefront.',
            '• **Customer Plus (Budget — Monthly / Yearly):** Unlocks smart top-rated shop suggestions, best storefront deals, and warranty check reminders.',
            '• **Customer VIP Gold (Monthly / Yearly):** Adds a **Fast-Track VIP Check-in Pass**, full Warranty Vault, and early VIP promo codes!',
            '• **Pickup Security Tip:** Keep your 4-digit **Pickup PIN** private until you inspect your repaired device in person.'
          ].join('\n')
        : [
            '✨ **توصيات جيمناي الذكية للعملاء:**',
            '• **كيف تختار أفضل محل صيانة؟** اختر المحلات الأعلى تقييماً (90% فأكثر)، وابحث عن شارة **«محل موثّق رسمياً»**، وتأكد من وجود ضمان واضح.',
            '• **باقة العميل بلس (شهري أو سنوي بسعر رمزي):** تفتح لك اقتراحات ذكية لأفضل المحلات والعروض ومقارنة سريعة وتنبيهات فحص الضمان.',
            '• **باقة العميل VIP الذهبية (شهري أو سنوي):** تضيف لك بطاقة **أولوية الفحص والاستلام السريع (VIP Pass)** + خزنة شاملة لفواتيرك وضماناتك + أكواد خصم حصرية.',
            '• **نصيحة أمان:** احتفظ بكود الاستلام السري (4 أرقام) ولا تسلمه للمحل إلا بعد تجربة جهازك.'
          ].join('\n');
    }

    if (/باسورد|كلمة المرور|كلمة السر|نسيت|password|forgot|reset/.test(q)) {
      return isEn
        ? [
            '✨ **Password Help:**',
            '• **While Logged In:** Tap the **🔑** button in the top bar (or Settings) to change your own password anytime.',
            '• **Forgot Password:** On the Login screen, tap **"Forgot Password?"** and verify your registered Email & Phone (or Shop Code + Name for technicians).',
            '• **Technician Rule:** No one can change another technician’s password — ONLY the Shop Owner can reset a technician’s password from Shop Settings.'
          ].join('\n')
        : [
            '✨ **مساعدة تغيير واستعادة كلمة المرور:**',
            '• **أثناء تسجيل الدخول:** اضغط على زر **🔑** في الشريط العلوي لتغيير كلمة مرورك الشخصية في أي وقت.',
            '• **في حالة نسيان كلمة المرور:** اضغط على **«نسيت كلمة المرور؟»** في شاشة الدخول وتحقق ببياناتك المسجلة لتعيين كلمة مرور جديدة.',
            '• **قاعدة أمان الفنيين:** لا يملك أي مستخدم أو فني تغيير كلمة مرور فني آخر — **صاحب المحل فقط** هو المخوّل بتعديل كلمة مرور أي فني من الإعدادات.'
          ].join('\n');
    }

    if (/لابتوب|تسليم|فحص|قائمة|laptop|handover|checklist|quality/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini Lite Quality & Diagnostics Checklist:**',
            '1. Test display brightness, touch corners, speakers, mic, cameras, Wi-Fi/Bluetooth & charging amperage.',
            '2. For laptops: inspect fan/thermal paste temperatures, battery cycle count, SSD health, hinges & keyboard.',
            '3. Confirm all customer accessories (SIM tray, charger, case) are returned.',
            '4. Complete the **Secure Delivery Gate** (4-digit Pickup PIN + post-repair checklist + digital signature).'
          ].join('\n')
        : [
            '✨ **قائمة جيمناي للفحص والجودة قبل التسليم:**',
            '1. اختبار إضاءة الشاشة، كامل زوايا اللمس، السماعة، المايك، الكاميرات، الواي فاي، وتيار الشحن.',
            '2. لأجهزة اللابتوب: فحص حرارة المعالج ونظافة المروحة والمعجون الحراري، حالة البطارية، والهارد SSD، والمفصلات.',
            '3. التأكد من تسليم كافة مرفقات العميل المسجلة (بيت الشريحة، الجراب، الشاحن...).',
            '4. إتمام **بوابة التسليم الآمن** (كود الاستلام السري + الفحص النهائي + توقيع العميل الرقمي).'
          ].join('\n');
    }

    return isEn
      ? [
          `✨ **Gemini Lite Free Assistant (${role} — Text Help Only):**`,
          'I am here to help you in writing with:',
          '• **Device Diagnostics:** Screen, battery, charging, water damage, or laptop faults & time estimates.',
          '• **Shop Growth:** Pricing, net profit tips, WhatsApp messages & storefront ideas.',
          '• **Customer Guidance:** Choosing top-rated shops, warranty tips & Plus/VIP plans.',
          '• **Ad Copywriting:** Catchy headlines, descriptions & VIP promo codes.'
        ].join('\n')
      : [
          '✨ **مساعد جيمناي المجاني (Gemini Lite — للمساعدة النصية فقط):**',
          'أهلاً بك! يسعدني مساعدتك بالكتابة فوراً في أي من التالي:',
          '• **تشخيص الأعطال:** شاشة، بطارية، شحن، سوائل، سخونة، أو أعطال اللابتوب مع تقدير الوقت والتكلفة.',
          '• **إدارة المحلات:** زيادة الأرباح، التسعير، رسائل واتساب احترافية، وأفكار لمبيعات المتجر.',
          '• **توصيات العملاء:** اختيار أفضل المحلات، نصائح الضمان، وباقات العملاء الشهرية والسنوية.',
          '• **صياغة الإعلانات:** كتابة إعلانات ممولة جذابة وأكواد خصم VIP.'
        ].join('\n');
  }

  async function ask(prompt, ctx) {
    const clean = String(prompt || '').trim();
    if (!clean) {
      return { ok: false, text: (ctx && ctx.lang === 'en') ? 'Please type a question first.' : 'يرجى كتابة سؤالك أولاً.' };
    }
    return {
      ok: true,
      text: builtInSmartReply(clean, ctx),
      source: 'gemini-lite-free',
      model: FREE_MODEL
    };
  }

  global.SiyanatiGemini = Object.freeze({
    FREE_MODEL,
    getQuickPrompts,
    ask
  });
})(window);
