(function (global) {
  'use strict';

  // Standard Free Gemini Step-by-Step Guide Assistant (مساعد جيمناي العادي المجاني للجميع)
  // Strictly free, open to everyone, read-only text guidance explaining step-by-step how the user performs tasks themselves.
  const FREE_MODEL = 'gemini-3.1-flash-lite';

  function getQuickPrompts(role, lang) {
    const isEn = lang === 'en';
    if (role === 'owner') {
      return isEn
        ? [
            'How do I add products for sale vs internal inventory?',
            'How do I create a Technician account & change their password?',
            'How do I upgrade & pay to auto-activate PRO/ULTRA?',
            'How do I submit a complaint or support request?'
          ]
        : [
            'كيف أضيف بضاعة للبيع ومخزن داخلي غير معروض؟',
            'ما خطوات إنشاء حساب فني وتغيير كلمة مروره؟',
            'كيف أسدّد وأفعّل باقة PRO أو ULTRA تلقائياً؟',
            'كيف أقدّم طلباً أو شكوى لإدارة البرنامج؟'
          ];
    }
    if (role === 'tech') {
      return isEn
        ? [
            'Step-by-step: How do I receive & deliver a device safely?',
            'Diagnose a phone that will not charge',
            'How do I change my own password?',
            'How do I send a complaint or request?'
          ]
        : [
            'ما خطوات استلام وتسليم جهاز بأمان بكود الاستلام؟',
            'خطوات تشخيص موبايل لا يشحن أو يشحن ببطء',
            'كيف أغيّر كلمة المرور الخاصة بي كفني؟',
            'كيف أقدّم طلباً أو شكوى داخل التطبيق؟'
          ];
    }
    if (role === 'advertiser') {
      return isEn
        ? [
            'Step-by-step: How do I launch a monthly or yearly ad?',
            'How do I upload an image or video ad?',
            'Write a catchy ad headline & promo code for me',
            'How do I track my ad approval status?'
          ]
        : [
            'ما خطوات إنشاء إعلان ممول شهري أو سنوي؟',
            'كيف أرفع صورة أو فيديو للإعلان الممول؟',
            'اقترح لي عنواناً جذاباً ونصاً لإعلاني وكود خصم',
            'كيف أتابع حالة الموافقة على إعلاني؟'
          ];
    }
    return isEn
      ? [
          'Step-by-step: How do I track my device & approve a quote?',
          'How do I subscribe & pay for Customer Plus or VIP?',
          'How do I buy a product from a shop storefront?',
          'How do I submit a complaint or support request?'
        ]
      : [
          'ما خطوات متابعة جهازي والموافقة على السعر؟',
          'كيف أسدّد وأفعّل باقة العميل بلس أو VIP تلقائياً؟',
          'كيف أشتري منتجاً من مخزن أحد المحلات؟',
          'كيف أقدّم طلباً أو شكوى لإدارة صيانتي؟'
        ];
  }

  function stepByStepReply(prompt, ctx) {
    const isEn = ctx && ctx.lang === 'en';
    const q = String(prompt || '').toLowerCase();
    const cur = (ctx && ctx.currency) || (isEn ? 'EGP' : 'ج.م');

    // 1. Direct modification request -> gently explain read-only & give the user the steps to do it themselves
    if (/تعديل اعداد|تغيير الاعداد|غيّر النموذج|غير النموذج|ادخل غير|عدل جوه|تعديل البيانات|احذف الحساب|change model|edit settings|modify app|api key|مفتاح api/.test(q)) {
      return isEn
        ? [
            '✨ **Gemini (Free Step-by-Step Guide):**',
            'I am a free guide assistant — I cannot modify settings or data directly, so here is how **you** can do it safely step by step:',
            '1. **Change your password:** Tap the **🔑** button in the top bar (or Settings) and enter your current + new password.',
            '2. **Edit shop info / technicians (Shop Owner only):** Open the **Settings (الإعدادات)** tab at the bottom.',
            '3. **Switch between Owner / Tech / Customer / Advertiser:** Tap **🚪 Sign Out** first, then sign in to your chosen interface.',
            '4. **Need help from Platform Support?** Tap **📩 Requests & Complaints** in the top bar to send a message directly to the team.'
          ].join('\n')
        : [
            '✨ **مساعد جيمناي العادي (إرشاد بالخطوات — مجاني للجميع):**',
            'أنا هنا لأساعدك بالكتابة وأعطيك **الخطوات الدقيقة لتنفذ طلبك بنفسك بأمان** (لا أقوم بتعديل بياناتك أو إعداداتك تلقائياً):',
            '1. **لتعديل بيانات محلك أو فروعك (لصاحب المحل):** افتح تبويب **«الإعدادات»** من الشريط السفلي ثم عدّل البيانات واضغط **«💾 حفظ إعدادات المحل»**.',
            '2. **لتغيير كلمة مرورك:** اضغط زر **🔑** في الشريط العلوي وأدخل كلمة المرور الحالية ثم الجديدة.',
            '3. **للانتقال لواجهة أخرى (مدير / فني / عميل / معلن):** اضغط **🚪 خروج** أولاً ثم سجّل الدخول في الواجهة المطلوبة.',
            '4. **لإرسال طلب أو شكوى للإدارة:** اضغط زر **📩 الطلبات والشكاوي** في الشريط العلوي في أي وقت.'
          ].join('\n');
    }

    // 2. Requests & Complaints (الطلبات والشكاوي)
    if (/شكوى|شكوي|شكاوى|شكاوي|طلب|دعم|مشكله|مشكلة|complaint|support|ticket|issue with/.test(q) && !/عطل|شاشة|بطارية|شحن|سائل/.test(q)) {
      return isEn
        ? [
            '📩 **Step-by-Step: Submit a Request or Complaint:**',
            '1. Tap the **📩 Requests & Complaints** button in the top bar (available on every screen).',
            '2. Choose the type: **⚠️ Complaint**, **📩 Support Request**, or **💡 Suggestion**.',
            '3. Enter a clear subject, full details, and (optionally) a Shop Code or Receipt Number.',
            '4. Tap **Submit** — you immediately receive a tracking code (e.g. `REQ-1001`) synced to the cloud.',
            '5. Open the **Track My Requests** tab inside the same window anytime to read the team’s official reply!'
          ].join('\n')
        : [
            '📩 **خطوات تقديم طلب أو شكوى داخل التطبيق:**',
            '1. اضغط على زر **«📩 شكاوى وطلبات»** الموجود في الشريط العلوي من أي شاشة داخل التطبيق.',
            '2. اختر نوع الرسالة: **⚠️ شكوى** أو **📩 طلب جديد** أو **💡 اقتراح تطوير**.',
            '3. اكتب عنواناً واضحاً وتفاصيل طلبك أو شكواك (ويمكنك إضافة كود المحل أو رقم الإيصال إن وُجد).',
            '4. اضغط **«📩 إرسال الطلب / الشكوى»** — سيظهر لك كود متابعة فوري (مثل `REQ-1001`) ويصل مباشرة لإدارة المطورين.',
            '5. يمكنك متابعة الرد الرسمي في أي وقت من تبويب **«🔍 متابعة طلباتي وشكاويي»** داخل نفس النافذة.'
          ].join('\n');
    }

    // 3. Payment & Automatic Plan Activation (الدفع وتفعيل الباقات)
    if (/سداد|دفع|باقة|باقه|اشتراك|تفعيل|ترقية|ترقيه|بلس|vip|pro|ultra|pay|subscribe|upgrade|plan|monthly|yearly/.test(q) && !/اعلان|إعلان|ممول/.test(q)) {
      return isEn
        ? [
            '💳 **Step-by-Step: Pay & Auto-Activate Any Paid Plan (Monthly or Yearly):**',
            '1. Open **Settings → Plans** (for Shop PRO/ULTRA) OR **💎 Plans & Tips** (for Customer Plus/VIP).',
            '2. Choose **Monthly** or **Yearly** (save up to 2 months free!) and tap the plan you want.',
            '3. The **Automated Payment Gateway** opens — pick **Instant Card Payment** (Visa/Mastercard/Mada/Meeza) OR **Verified Instant Transfer** (InstaPay/Vodafone Cash/STC Pay/Bank + transfer reference + receipt screenshot).',
            '4. Complete the payment form and tap **Confirm Payment & Auto-Activate**.',
            '5. Your payment receipt (`PAY-XXXXXX`) is verified automatically and your plan activates **immediately with zero waiting**!'
          ].join('\n')
        : [
            '💳 **خطوات السداد وتفعيل أي باقة تلقائياً (شهري أو سنوي):**',
            '1. افتح **«الإعدادات ← الباقات»** (لباقات المحلات PRO / ULTRA) أو تبويب **«💎 باقاتي والتوصيات»** (لباقات العملاء بلس / VIP).',
            '2. اختر نظام الاشتراك **شهري** أو **سنوي** (بتوفير يصل لشهرين مجاناً 🎁) واضغط على الباقة المطلوبة.',
            '3. ستفتح لك **بوابة السداد الآلي** — لا يتم تفعيل أي باقة مدفوعة إلا بعد إتمام السداد عبر إحدى الطريقتين:',
            '   • **الدفع بالبطاقة البنكية (فيزا / ماستركارد / مدى / ميزة):** أدخل بيانات البطاقة واضغط سداد.',
            '   • **التحويل الفوري الموثّق (إنستا باي / فودافون كاش / STC Pay / بنكي):** حوّل المبلغ وأدخل رقم مرجع العملية + صورة إيصال التحويل.',
            '4. بمجرد تأكيد السداد يصدر إيصال رسمي (`PAY-XXXXXX`) و**تتفعّل باقتك تلقائياً في نفس اللحظة بدون أي تدخل يدوي**!'
          ].join('\n');
    }

    // 4. Inventory (For Sale vs Internal)
    if (/مخزن|بضاعة|بضاعه|منتج|معروض|بيع|متجر|inventory|storefront|product|stock|buy/.test(q)) {
      return isEn
        ? [
            '🛍️ **Step-by-Step: Manage Dual Inventory or Shop from a Storefront:**',
            '• **For Shop Owners:**',
            '  1. Tap the **Inventory (المخزن)** tab at the bottom.',
            '  2. Tap **+ Add Item** and choose either **🛍️ For Sale to Customers** (available on paid PRO/ULTRA plans) or **🔧 Internal Not-For-Sale** (100% FREE on all plans).',
            '  3. Fill in item name, quantity, buy price (private), sell price, warranty & photo, then tap **Save**.',
            '• **For Customers Buying Products:**',
            '  1. Sign in as a **Customer** → pick a shop from the **Shops Directory**.',
            '  2. Tap **🛍️ Browse Shop Inventory (For Sale Only)**.',
            '  3. Pick a product → tap **🛒 Buy / Order** → enter quantity & contact info to confirm!'
          ].join('\n')
        : [
            '🛍️ **خطوات إدارة المخزن أو الشراء من متجر المحل:**',
            '• **لصاحب المحل:**',
            '  1. افتح تبويب **«المخزن»** من الشريط السفلي.',
            '  2. اضغط **«+ إضافة صنف»** واختر القسم المناسب:',
            '     - **🛍️ بضاعة معروضة للبيع:** تظهر للعملاء تلقائياً (متاحة في الباقات المدفوعة PRO / ULTRA بعد السداد).',
            '     - **🔧 بضاعة غير معروضة للبيع:** مخزون داخلي لقطع الغيار متاح **مجاناً** ومخفي تماماً عن العملاء.',
            '  3. أدخل الاسم، الكمية، سعر الشراء (سري)، سعر البيع، والصورة واضغط **حفظ**.',
            '• **للعميل (الشراء من المخزن):**',
            '  1. سجّل دخولك كعميل ← اختر المحل من **«دليل المحلات»**.',
            '  2. اضغط **«🛍️ تصفح مخزن المحل (البضاعة المعروضة للبيع)»** واختر المنتج ثم اضغط **«🛒 شراء / طلب»**.'
          ].join('\n');
    }

    // 5. Technician Account Management
    if (/فني|فنيين|ورشة|ورشه|technician|tech account|workshop/.test(q)) {
      return isEn
        ? [
            '👨‍🔧 **Step-by-Step: Create & Manage Technician Accounts (Shop Owner Only):**',
            '1. Sign in as **Shop Owner** and open **Settings (الإعدادات)**.',
            '2. Scroll to **👨‍🔧 Manage Technician Accounts**.',
            '3. Enter the Technician’s **Full Name**, **Email or Phone**, and **Password (6+ chars)**, then tap **+ Create Authorized Technician Account**.',
            '4. Share your **Shop Code** (e.g. `SH-1001`) + credentials with the technician so they can sign in under **I am a Repair Technician**.',
            '5. **Security Rule:** Only the Shop Owner can reset another technician’s password (via the `🔑` button next to their name); technicians cannot create accounts or edit other technicians.'
          ].join('\n')
        : [
            '👨‍🔧 **خطوات إنشاء وإدارة حسابات الفنيين (لصاحب المحل فقط):**',
            '1. سجّل دخولك كـ **صاحب محل** وافتح تبويب **«الإعدادات»**.',
            '2. انزل لقسم **«👨‍🔧 إدارة حسابات الفنيين»**.',
            '3. أدخل **اسم الفني**، **البريد أو الموبايل**، و**كلمة المرور (6 أحرف فأكثر)** ثم اضغط **«+ إنشاء حساب فني معتمد»**.',
            '4. أعطِ الفني **كود المحل** (مثل `SH-1001`) وبياناته ليدخل من خانة **«أنا فني صيانة»**.',
            '5. **قاعدة الأمان:** لا يمكن للفني إنشاء حساب بنفسه أو تعديل كلمة مرور فني آخر — **صاحب المحل فقط** يغيّر كلمة مرور أي فني من زر `🔑` بجوار اسمه.'
          ].join('\n');
    }

    // 6. Password Change & Forgot Password
    if (/باسورد|كلمة المرور|كلمة السر|نسيت|password|forgot|reset/.test(q)) {
      return isEn
        ? [
            '🔑 **Step-by-Step: Change or Recover Your Password:**',
            '• **If you are logged in:**',
            '  1. Tap the **🔑** button in the top bar (or **🔑 Change My Password** in Settings).',
            '  2. Enter your Current Password, then New Password + Confirm, and tap **Save**.',
            '• **If you forgot your password:**',
            '  1. On the Login screen for your role, tap **🔑 Forgot Password? Recover Account**.',
            '  2. Verify your registered **Email + Phone** (or **Shop Code + Identifier + Name** for Technicians).',
            '  3. Enter your New Password and tap **Set New Password** — then sign in immediately!',
            '• **Note for Technicians:** Only the Shop Owner can change another technician’s password.'
          ].join('\n')
        : [
            '🔑 **خطوات تغيير أو استعادة كلمة المرور:**',
            '• **إذا كنت مسجّلاً الدخول حالياً:**',
            '  1. اضغط على زر **🔑** في الشريط العلوي (أو **«🔑 تغيير كلمة مروري»** من الإعدادات).',
            '  2. أدخل كلمة المرور الحالية، ثم الجديدة وتأكيدها واضغط **«✅ حفظ كلمة المرور الجديدة»**.',
            '• **إذا نسيت كلمة المرور قبل الدخول:**',
            '  1. في شاشة تسجيل الدخول اختر **«🔑 نسيت كلمة المرور؟ استعادة الحساب»**.',
            '  2. أدخل **البريد الإلكتروني + رقم الموبايل المسجلين** (وللفني: كود المحل + الإيميل/الموبايل + الاسم المسجل).',
            '  3. اكتب كلمة المرور الجديدة واضغط **«✅ تعيين كلمة المرور الجديدة»** ثم سجّل دخولك فوراً.',
            '• **تنبيه للفنيين:** صاحب المحل فقط هو المخوّل بتعديل كلمة مرور فني آخر.'
          ].join('\n');
    }

    // 7. Sponsored Ads Step-by-Step
    if (/اعلان|إعلان|ممول|ترويج|كود خصم|ad |ads|promo|campaign|marketing/.test(q)) {
      return isEn
        ? [
            '📢 **Step-by-Step: Launch a Sponsored Ad (Monthly or Yearly):**',
            '1. From the Welcome screen, tap **📢 Advertise With Us** and sign in (or create an account).',
            '2. **Step 1:** Choose **Monthly (30 days)** or **Yearly (365 days — Save 20%)** and select your package (15s/2h, 30s/1.5h, or VIP 60s/1h).',
            '3. **Step 2:** Write your headline & short text, upload an **Image or Video**, choose the CTA button (WhatsApp / Call / Link / Shop Storefront), and preview it live.',
            '4. **Step 3:** Complete payment details (method + transfer reference) and submit.',
            '5. Your ad is officially reviewed within **1 hour max**, and you can track its status & views anytime in **🔍 Track My Ad**!'
          ].join('\n')
        : [
            '📢 **خطوات إطلاق إعلان ممول (شهري أو سنوي):**',
            '1. من الشاشة الرئيسية اختر **«أعلن معنا — إنشاء إعلان ممول»** وسجّل دخولك أو أنشئ حساباً.',
            '2. **الخطوة 1:** اختر **باقة شهرية (30 يوماً)** أو **باقة سنوية (365 يوماً بتوفير 20%)** وحدد الباقة المناسبة (15 ثانية كل ساعتين / 30 ثانية كل ساعة ونصف / VIP دقيقة كاملة كل ساعة).',
            '3. **الخطوة 2:** اكتب عنواناً جذاباً ووصفاً مختصراً، وارفع **صورة أو فيديو**، وحدد زر التواصل (واتساب / اتصال / رابط / متجرك) وشاهد المعاينة الحية.',
            '4. **الخطوة 3:** أدخل بيانات السداد ومرجع التحويل ثم اضغط **«📩 إرسال طلب الإعلان»**.',
            '5. تتم المراجعة الرسمية خلال **ساعة واحدة بحد أقصى**، ويمكنك متابعة الحالة والمشاهدات من تبويب **«🔍 تتبع حالة إعلاني»**.'
          ].join('\n');
    }

    // 8. Receive / Deliver Device & Customer Tracking
    if (/استلام|تسليم|تذكرة|تذكره|ايصال|إيصال|متابعة|متابعه|تتبع|كود استلام|receive|deliver|handover|track|receipt|pin/.test(q)) {
      return isEn
        ? [
            '🛡️ **Step-by-Step: Receive, Track & Securely Deliver a Device:**',
            '• **For Shop / Technician (Receiving):**',
            '  1. Tap **+ Receive (+ استلام)** in the bottom bar.',
            '  2. Fill in customer info, device model, fault, lock code/pattern, pre-repair checklist, photos & digital intake signature, then tap **Save** — a secret 4-digit **Pickup PIN** is generated automatically.',
            '• **For Shop / Technician (Secure Delivery):**',
            '  1. Open the ticket → tap **🛡️ Secure Delivery Gate**.',
            '  2. Enter the customer’s 4-digit Pickup PIN, run the post-repair check, capture the delivery signature, and confirm.',
            '• **For Customers (Live Tracking):**',
            '  1. Sign in as **Customer** → open **⏱️ Track Device** → enter the Shop Code + Receipt Number (or scan QR) to watch the live countdown and approve quotes!'
          ].join('\n')
        : [
            '🛡️ **خطوات استلام الجهاز ومتابعته وتسليمه بأمان:**',
            '• **للمحل والفني (استلام جهاز جديد):**',
            '  1. اضغط **«+ استلام»** في الشريط السفلي.',
            '  2. أدخل بيانات العميل، نوع الجهاز والعطل، فحص الحالة قبل الصيانة، الصور، وتوقيع العميل، ثم احفظ — يصدر تلقائياً **إيصال برقم تسلسلي + كود استلام سري (4 أرقام)**.',
            '• **للمحل والفني (التسليم الآمن):**',
            '  1. افتح بطاقة الجهاز ← اضغط **«🛡️ بوابة التسليم الآمن»**.',
            '  2. أدخل كود الاستلام السري من العميل، وأكمل الفحص بعد الصيانة وتوقيع الاستلام.',
            '• **للعميل (متابعة الجهاز والموافقة على السعر):**',
            '  1. سجّل دخولك كعميل ← افتح تبويب **«⏱️ متابعة جهازي»** ← أدخل كود المحل ورقم الإيصال (أو امسح QR) لمتابعة العدّاد المباشر والموافقة على السعر وتأكيد الاستلام.'
          ].join('\n');
    }

    // 9. Hardware Diagnostics (Screen / Battery / Charging / Water / Laptop)
    if (/شاشة|شاشه|تاتش|كسر|screen|display|touch/.test(q)) {
      return isEn
        ? [
            '🔧 **Step-by-Step Screen Diagnosis & Repair Guide:**',
            '1. Check if display shows black/lines (OLED/LCD damaged) vs glass-only crack (touch works cleanly).',
            '2. Test the replacement screen connector before sealing the frame (check True Tone / Face ID flex carefully).',
            '3. Record pre-repair & post-repair checklist items inside the ticket to protect warranty.',
            `4. Typical time: **30–60 mins**; typical range: **${cur === '$' ? '$45–$180' : '800–4500 ' + cur}** depending on Original vs Copy.`
          ].join('\n')
        : [
            '🔧 **خطوات تشخيص وصيانة أعطال الشاشة والتاتش:**',
            '1. افحص هل الكسر في **الباغة الخارجية فقط** (الصورة واللمس سليمان) أم في **الشاشة الداخلية** (سواد / خطوط / عدم استجابة).',
            '2. جرّب الشاشة الجديدة قبل التقفيل النهائي (تأكد من سطوع الألوان، كامل زوايا اللمس، وحساس المكالمات / Face ID).',
            '3. وثّق الفحص والصور داخل التذكرة قبل وبعد الصيانة لحفظ حقوق العميل والمحل.',
            `4. الوقت المتوقع: **30 إلى 60 دقيقة** — التكلفة التقريبية: **${cur === '$' ? '45 – 180 $' : '800 – 4500 ' + cur}** حسب نوع الشاشة (أصلية أم بديلة).`
          ].join('\n');
    }

    if (/شحن|بطارية|بطاريه|سخن|حرارة|سخونة|ما بيشحنش|لا يشحن|battery|charg|overheat/.test(q)) {
      return isEn
        ? [
            '🔋 **Step-by-Step Charging & Battery Diagnostics:**',
            '1. Inspect & gently clean the charging port (lint/oxidation causes 50%+ of charging issues).',
            '2. Measure charging draw with a USB ammeter (healthy fast charge: 1.5A–3A; <0.4A indicates port/IC/cable issue).',
            '3. Test with a known-good battery & inspect Tristar / U2 / PMIC for abnormal heat.',
            '4. Typical repair time: **20–45 mins** for battery/port, **1–3 hours** for charging IC.'
          ].join('\n')
        : [
            '🔋 **خطوات تشخيص أعطال الشحن والبطارية:**',
            '1. افحص ونظّف سوكت الشحن أولاً (الأتربة والأكسدة تسبب أكثر من نصف مشاكل الشحن).',
            '2. قِس سحب الأمبير على جهاز التيستر (الشحن السليم يسحب 1.5 إلى 3 أمبير؛ السحب الضعيف أقل من 0.4 أمبير يشير لمشكلة في السوكت أو الكابل أو آي سي الشحن).',
            '3. جرّب بطارية سليمة وتأكد من عدم وجود سخونة غير طبيعية في آي سي الشحن (U2 / Tristar / PMIC).',
            '4. الوقت المتوقع: **20 إلى 45 دقيقة** للبطارية أو السوكت، و**1 إلى 3 ساعات** لأعطال آي سي الشحن.'
          ].join('\n');
    }

    if (/ماء|مية|سائل|وقع|غرق|water|liquid|spill/.test(q)) {
      return isEn
        ? [
            '💧 **Step-by-Step Liquid Damage Emergency Procedure:**',
            '1. **Power off immediately** — NEVER plug into a charger (prevents short circuits).',
            '2. Disconnect the battery immediately and inspect the motherboard under magnification for corrosion.',
            '3. Clean affected areas with 99% Isopropyl Alcohol (IPA) and dry thoroughly before testing.',
            '4. Document liquid exposure in the ticket pre-check checklist & explain board-level warranty terms.'
          ].join('\n')
        : [
            '💧 **خطوات التعامل الفوري مع الأجهزة المتعرضة للسوائل:**',
            '1. **افصل الجهاز فوراً ولا توصله بالشاحن نهائياً** لتجنب حدوث قفلة كهربائية في البوردة.',
            '2. افصل كابل البطارية مباشرة وافحص اللوحة الأم تحت الميكروسكوب لرصد أي تمليح أو أكسدة.',
            '3. نظّف البوردة بكحول أيزوبروبيل نقي (99%) وجففها تماماً قبل تجربة التشغيل.',
            '4. وثّق حالة التعرض للسوائل في قائمة الفحص عند الاستلام وأوضح شروط الضمان للعميل.'
          ].join('\n');
    }

    if (/واتساب|رسالة|رساله|whatsapp|message/.test(q)) {
      return isEn
        ? [
            '💬 **Step-by-Step: Send Ready WhatsApp Messages to Your Customer:**',
            '1. Open the customer’s repair ticket from the **Devices (الأجهزة)** tab.',
            '2. Scroll to **💬 Ready WhatsApp Messages** and tap the message you need (Intake Receipt / Price Quote / Device Ready / Pickup Reminder).',
            '3. Or copy this ready template: *"Hello [Name] 👋, your device ([Model]) is ready for pickup at [Shop]! Please bring your 4-digit Pickup PIN."*'
          ].join('\n')
        : [
            '💬 **خطوات إرسال رسالة واتساب جاهزة للعميل:**',
            '1. افتح بطاقة الجهاز من تبويب **«الأجهزة»**.',
            '2. انزل لقسم **«💬 رسائل واتساب جاهزة للعميل»** واضغط على الرسالة المطلوبة (إيصال استلام / طلب موافقة سعر / جهازك جاهز / تذكير استلام).',
            '3. كما يمكنك نسخ هذا النص الاحترافي: «أهلاً بحضرتك أ/ [اسم العميل] 👋، جهازك ([الموديل]) جاهز للاستلام الآن من [اسم المحل] بعد اجتياز فحص الجودة ✅ يرجى إحضار كود الاستلام السري (4 أرقام).»'
          ].join('\n');
    }

    // Default helpful step-by-step directory
    return isEn
      ? [
          '✨ **Gemini (Free Step-by-Step Guide — Open for Everyone):**',
          'Ask me anything and I will give you exact numbered steps so you can do it easily yourself:',
          '1. **Plans & Auto-Activation:** Ask *"How do I pay and auto-activate a monthly or yearly plan?"*',
          '2. **Requests & Complaints:** Ask *"How do I submit a complaint or support request?"*',
          '3. **Inventory & Storefront:** Ask *"How do I add products for sale or buy from a shop?"*',
          '4. **Technicians & Passwords:** Ask *"How do I create a technician account or reset my password?"*',
          '5. **Repairs & Diagnostics:** Ask about any phone/laptop issue (screen, battery, charging, liquid damage) or Sponsored Ads!'
        ].join('\n')
      : [
          '✨ **مساعد جيمناي العادي (مجاني للجميع — يرشدك بالخطوات لتنفذ طلبك بنفسك):**',
          'اسألني عن أي شيء تريد تنفيذه في البرنامج وسأعطيك الخطوات المرقّمة بوضوح:',
          '1. **الاشتراك والسداد التلقائي:** اسأل «كيف أسدّد وأفعّل باقة شهرية أو سنوية تلقائياً؟»',
          '2. **الطلبات والشكاوي:** اسأل «كيف أقدّم طلباً أو شكوى لإدارة البرنامج؟»',
          '3. **المخزن والبيع والشراء:** اسأل «كيف أضيف بضاعة للبيع أو أشتري من متجر؟»',
          '4. **الفنيين وكلمات المرور:** اسأل «كيف أنشئ حساب فني أو أغيّر/أستعيد كلمة المرور؟»',
          '5. **الصيانة والإعلانات:** اسأل عن خطوات استلام/تسليم جهاز، تشخيص عطل موبايل/لابتوب، أو إطلاق إعلان ممول!'
        ].join('\n');
  }

  async function ask(prompt, ctx) {
    const clean = String(prompt || '').trim();
    if (!clean) {
      return { ok: false, text: (ctx && ctx.lang === 'en') ? 'Please type your question first.' : 'يرجى كتابة سؤالك أولاً.' };
    }
    return {
      ok: true,
      text: stepByStepReply(clean, ctx),
      source: 'gemini-free-guide',
      model: FREE_MODEL
    };
  }

  global.SiyanatiGemini = Object.freeze({
    FREE_MODEL,
    getQuickPrompts,
    ask
  });
})(window);
