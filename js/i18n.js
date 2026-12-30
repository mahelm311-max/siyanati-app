(function (global) {
  'use strict';

  const LANG_KEY = 'siyanati_lang';
  let currentLang = 'ar';
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'ar') currentLang = saved;
  } catch (e) {}

  // Exact string dictionary (Arabic -> English) for seamless full-app bilingual UI
  const AR_TO_EN = {
    // Brand & Header & Nav
    'صيانتي': 'Siyanati',
    'صيانتي برو': 'Siyanati Pro',
    'الأجهزة': 'Devices',
    'الضمان': 'Warranty',
    'استلام': 'Intake',
    'الأرباح': 'Finance',
    'الإعدادات': 'Settings',
    'شاشة العميل': 'Customer View',
    'رجوع للمحل': 'Back to Shop',
    'رجوع للتطبيق': 'Back to App',
    'العودة للرئيسية': 'Back to Home',
    'الرئيسية': 'Home',
    'المدير': 'Owner',
    'الفني': 'Technician',
    'جاري التحميل...': 'Loading...',
    '→ رجوع': '← Back',
    '→ العودة للرئيسية': '← Back to Home',

    // 4-Card Welcome Screen
    'نظام إدارة مراكز الصيانة ومتابعة الأجهزة لحظياً': 'Repair Shop Management & Real-Time Device Tracking',
    'اختر صفتك للبدء في استخدام منصة صيانتي': 'Choose your role to start using Siyanati',
    'أنا صاحب محل / مركز صيانة': 'I am a Shop / Repair Center Owner',
    'تسجيل محلك، إدارة المخزن والبيع، إصدار الإيصالات، حساب صافي الربح، وإدارة الفنيين': 'Register your shop, manage inventory & sales, issue receipts, track profits & technicians',
    'أنا فني صيانة': 'I am a Repair Technician',
    'الدخول بكود المحل لاستلام الأجهزة وفحصها وتحديث حالتها والوقت المتبقي': 'Sign in with shop code to receive devices, inspect, and update repair status & timer',
    'أنا عميل — أتابع جهازي وأتصفح المحلات': 'I am a Customer — Track Device & Browse Shops',
    'اختيار المحل المناسب للشراء من متجره أو متابعة الصيانة بالعدّاد المباشر': 'Choose a shop to buy from its store or track your repair with a live countdown',
    'أعلن معنا — إنشاء إعلان ممول': 'Advertise With Us — Create Sponsored Ad',
    'روّج لنشاطك أو منتجاتك داخل التطبيق بباقات تلقائية واعتماد رسمي خلال ساعة بحد أقصى': 'Promote your business with image or video ads, flexible packages & approval within 1 hour max',
    '✓ يعمل بدون إنترنت': '✓ Works Offline',
    '✓ متجر ومخزن متكامل': '✓ Store & Inventory',
    '✓ استلام وتسليم موثّق': '✓ Verified Handover',
    '✓ عدّاد مباشر للعميل': '✓ Live Customer Timer',
    'منصة صيانتي © 2026': 'Siyanati Platform © 2026',

    // Onboarding Steps
    '1. الحساب': '1. Account',
    '2. بيانات المحل': '2. Shop Info',
    '3. الباقة': '3. Plan',
    '✓ الحساب': '✓ Account',
    '✓ بيانات المحل': '✓ Shop Info',
    'إنشاء حساب مركز الصيانة': 'Create Repair Shop Account',
    'اختر دولتك وأدخل رقم موبايل المحل (واتساب) للتواصل مع عملائك وطباعته على الإيصالات.': 'Select your country and enter your shop WhatsApp number for customer contact & receipts.',
    'الدولة والعملة': 'Country & Currency',
    'رقم الموبايل / واتساب المحل *': 'Shop Phone / WhatsApp *',
    'التالي: بيانات المحل ←': 'Next: Shop Details →',
    'جهّز بطاقة محلك': 'Set Up Your Shop Profile',
    'ستظهر هذه البيانات تلقائياً على إيصالات الصيانة، وفي دليل المحلات، ورسائل واتساب.': 'These details appear automatically on repair receipts, shop directory, and WhatsApp messages.',
    'اسم المحل أو المركز *': 'Shop / Center Name *',
    'المنطقة والعنوان *': 'Area & Address *',
    'الرقم السري لصاحب المحل (لحماية الأرباح عن الفنيين) *': 'Owner PIN (protects Finance from Technicians) *',
    'التالي: اختيار الباقة ←': 'Next: Choose Plan →',
    'اختر باقتك للبدء': 'Choose Your Plan',
    '🚀 بدء التشغيل على الباقة المجانية': '🚀 Start on Free Plan',
    '✨ تفعيل 3 أيام تجربة مجانية والبدء الآن': '✨ Activate 3-Day Free Trial & Start',
    'دخول فني الصيانة 🔧': 'Technician Sign In 🔧',
    'كود المحل *': 'Shop Code *',
    'اسم الفني *': 'Technician Name *',
    'دخول لورشة الصيانة ←': 'Enter Workshop →',

    // Plans
    'الباقة المجانية': 'Free Plan',
    'الباقة البرو (PRO)': 'PRO Plan',
    'الباقة الألترا (ULTRA)': 'ULTRA Plan',
    'الأكثر طلباً': 'Most Popular',
    'الأكثر اختياراً': 'Most Popular',

    // Statuses
    'تم الاستلام': 'Received',
    'جاري الفحص': 'Diagnosing',
    'بانتظار موافقة العميل': 'Awaiting Approval',
    'بانتظار قطعة غيار': 'Awaiting Part',
    'جاري الصيانة': 'Repairing',
    'جاهز للاستلام': 'Ready for Pickup',
    'بانتظار تأكيد التسليم (24 س)': 'Delivery Pending (24h)',
    'اعتراض على التسليم ⚠️': 'Delivery Disputed ⚠️',
    'تم التسليم (مؤكّد ✅)': 'Delivered (Confirmed ✅)',
    'مرفوض / مرتجع': 'Rejected / Returned',

    // Sponsored Ads Widget & Portal
    '📢 أعلن معنا هنا': '📢 Advertise Here',
    '📢 أعلن معنا': '📢 Advertise',
    '📢 منصة صيانتي للإعلانات الممولة': '📢 Siyanati Sponsored Ads Platform',
    'أطلق إعلانك الممول داخل تطبيق صيانتي في دقائق': 'Launch Your Sponsored Ad Inside Siyanati in Minutes',
    'اعرض متجرك، منتجاتك، قطع الغيار، أو خدماتك (بصورة أو فيديو) أمام آلاف العملاء وأصحاب مراكز الصيانة في نافذة الإعلانات الدائمة أسفل يسار الشاشة.': 'Showcase your shop, products, spare parts, or services (Image or Video) to thousands of customers & repair shops in the permanent bottom-left ad display.',
    'تنويه رسمي بشأن سياسة المراجعة والاعتماد:': 'Official Review & Approval Policy Notice:',
    '✨ إنشاء إعلان ممول جديد': '✨ Create Sponsored Ad',
    '🔍 تتبع حالة إعلاني': '🔍 Track My Ad',
    'متابعة حالة طلب الإعلان والإحصائيات': 'Track Ad Request Status & Analytics',
    'بحث': 'Search',
    'أدخل كود الإعلان لمتابعة حالته فوراً': 'Enter your Ad Code to track status instantly',
    'لم يتم العثور على طلب إعلان بهذا الرقم': 'No ad request found with this code/phone',
    'تم استلام طلب إعلانكم الممول بنجاح': 'Your Sponsored Ad Request Has Been Received',
    '💬 إرسال إشعار للإدارة (واتساب)': '💬 Notify Admin via WhatsApp',
    '🔍 متابعة حالة الطلب': '🔍 Track Request Status',
    '+ تقديم إعلان ممول آخر': '+ Submit Another Sponsored Ad',
    '1. اختر باقة الإعلان المناسبة (تسعير تلقائي بعملة بلدك)': '1. Choose Ad Package (Auto-Priced in Your Currency)',
    '2. تصميم ومحتوى الإعلان (صورة أو فيديو) والاستهداف الذكي': '2. Ad Creative (Image or Video) & Smart Targeting',
    '3. سداد قيمة الباقة وإرسال الطلب للاعتماد': '3. Package Payment & Official Submission',
    'اسم المعلن / المحل / الشركة *': 'Advertiser / Shop / Company Name *',
    'رقم هاتف / واتساب المعلن للتواصل *': 'Advertiser Phone / WhatsApp *',
    'البريد الإلكتروني (اختياري لاستلام إشعارات الإعلان)': 'Email (Optional for ad notifications)',
    'عنوان الإعلان الرئيسي * (حتى 55 حرفاً)': 'Ad Headline * (max 55 chars)',
    'نص الإعلان الترويجي * (حتى 130 حرفاً)': 'Ad Promotional Text * (max 130 chars)',
    'نوع الوسائط في الإعلان *': 'Ad Media Type *',
    '🖼️ صورة إعلانية': '🖼️ Ad Image',
    '🎬 فيديو إعلاني': '🎬 Ad Video',
    'طريقة تواصل العميل عند الضغط على الإعلان *': 'Call-to-Action (CTA) Type *',
    'نص زر الإعلان (اختياري)': 'Custom CTA Button Label (Optional)',
    'الدولة المستهدفة لعرض الإعلان': 'Target Country',
    '🌍 جميع الدول': '🌍 All Countries',
    'الجمهور المستهدف': 'Target Audience',
    'كود خصم VIP (اختياري — حصري لباقة VIP)': 'VIP Promo Code (Optional — VIP Exclusive)',
    'وسيلة التحويل المستخدمة *': 'Payment Method Used *',
    'رقم العملية / المحول منه (مرجع السداد) *': 'Transfer Reference / Sender Number *',
    'صورة إيصال التحويل (اختياري — يُسرّع الاعتماد)': 'Payment Receipt Screenshot (Optional — Faster Approval)',
    '📩 إرسال طلب الإعلان للمراجعة الرسمية': '📩 Submit Ad Request for Official Review',
    '👁️ معاينة حية لظهور إعلانك أسفل يسار الشاشة:': '👁️ Live Preview (Bottom-Left Ad Display):',
    'نسخ 📋': 'Copy 📋',
    'حذف': 'Remove',
    'إلغاء ✕': 'Cancel ✕',
    'إغلاق ✕': 'Close ✕',
    'باقة البداية السريعة': 'Starter Quick Package',
    'الباقة الأسبوعية الذهبية': 'Gold Weekly Package',
    'الباقة الشهرية VIP': 'VIP Monthly Package',
    'إعلان ممول': 'Sponsored',
    'إعلان مميز ⭐': 'Featured ⭐',
    'راعي رسمي 👑': 'Official VIP 👑',
    'تواصل واتساب 💬': 'WhatsApp 💬',
    'اتصل الآن 📞': 'Call Now 📞',
    'زيارة الرابط 🌐': 'Visit Link 🌐',
    'تصفح المتجر 🏪': 'Open Store 🏪',
    'محادثة واتساب مباشرة': 'Direct WhatsApp Chat',
    'اتصال هاتفي مباشر': 'Direct Phone Call',
    'زيارة موقع أو متجر إلكتروني': 'Visit Website / Online Store',
    'فتح متجرك داخل صيانتي (كود المحل)': 'Open Your Siyanati Store (Shop Code)',
    'الجميع (عملاء + أصحاب محلات + فنيين)': 'Everyone (Customers + Shops + Technicians)',
    'العملاء العاديون فقط (باحثون عن الصيانة والشراء)': 'Regular Customers Only',
    'أصحاب المحلات والفنيون فقط (موردين وجملة)': 'Repair Shops & Technicians Only (Wholesale/B2B)',

    // Developer Console
    '🛡️ بوابة المطورين المشفّرة': '🛡️ Encrypted Developer Portal',
    'تسجيل دخول فريق المطورين': 'Developer Team Sign In',
    'البريد الإلكتروني المعتمد للمطور *': 'Authorized Developer Email *',
    'كلمة المرور *': 'Password *',
    'التحقق والمتابعة ←': 'Verify & Continue →',
    '🔒 خروج آمن': '🔒 Safe Logout',
    'لوحة المراقبة والتحكم المركزية — صيانتي': 'Siyanati Central Monitoring & Control Console',
    '1. المحلات': '1. Shops',
    '2. العملاء العاديين': '2. Customers',
    '3. الصلاحيات والتحكم': '3. Permissions & Control',
    '4. الإعلانات الممولة': '4. Sponsored Ads',
    'إجمالي المحلات المسجلة': 'Total Registered Shops',
    'اشتراكات مدفوعة نشطة': 'Active Paid Plans',
    'في تجربة 3 أيام': 'In 3-Day Trial',
    'دخل شهري متوقع': 'Est. Monthly Revenue',
    'إجمالي العملاء العاديين': 'Total Regular Customers',
    'أجهزة صيانة مسجلة': 'Registered Repair Devices',
    'طلبات شراء من المتاجر': 'Store Purchase Orders',
    'اعتراضات تسليم مفتوحة': 'Open Delivery Disputes',
    'طلبات بانتظار المراجعة (مهلة ساعة)': 'Pending Review (1h SLA)',
    'إعلانات نشطة حالياً': 'Currently Active Ads',
    'إجمالي المشاهدات': 'Total Impressions',
    'إجمالي النقرات': 'Total Clicks',
    '+ إضافة مطور جديد': '+ Add Developer',
    '+ تعيين مطور': '+ Assign Developer',
    '💾 حفظ حساب المطور': '💾 Save Developer Account',
    '✅ قبول ونشر الإعلان': '✅ Approve & Publish Ad',
    '⏸️ إيقاف مؤقت': '⏸️ Pause Ad',
    '❌ رفض الإعلان': '❌ Reject Ad',
    '💬 واتساب المعلن': '💬 WhatsApp Advertiser',
    '🗑️ حذف': '🗑️ Delete',
    '🔥 ربط قاعدة بيانات Firebase السحابية': '🔥 Firebase Cloud Database Sync',
    '🔓 فتح لوحة تحكم المطورين': '🔓 Open Developer Console',
    'المطور الرئيسي — محمي 🔒': 'Primary Owner — Protected 🔒',
    'المطور الرئيسي': 'Primary Developer',
    'مطور مشارك': 'Co-Developer',
    'جلستك الحالية': 'Current Session',
    'فارغة': 'Empty',
    'تفعيل PRO شهري': 'Activate PRO Monthly',
    'تفعيل ULTRA سنوي': 'Activate ULTRA Yearly',
    'تحويل لمجاني': 'Downgrade to Free',
    'إيقاف المحل': 'Suspend Shop',
    'فك الإيقاف': 'Reactivate Shop',
    'واتساب': 'WhatsApp',
    '📞 اتصال': '📞 Call',
    '💬 واتساب العميل': '💬 WhatsApp Customer',

    // Main App Home, Finance, Inventory, Customers, Settings, Portal
    'قيد الصيانة': 'In Repair',
    'جاهز': 'Ready',
    'مكتمل': 'Delivered',
    'إجمالي الأجهزة': 'Total Devices',
    'الكل': 'All',
    'استلام جهاز جديد': 'New Device Intake',
    'تعديل تذكرة صيانة': 'Edit Repair Ticket',
    'حفظ التذكرة': 'Save Ticket',
    'حفظ وإصدار الإيصال': 'Save & Issue Receipt',
    'الأرباح والمصاريف': 'Profits & Expenses',
    'نظرة عامة': 'Overview',
    'الموردين': 'Suppliers',
    'المخزن': 'Inventory',
    'المخزن والبيع': 'Inventory & Sales',
    'العمولات': 'Commissions',
    'اليوم': 'Today',
    'الشهر': 'Month',
    'السنة': 'Year',
    'صافي الربح': 'Net Profit',
    'الإيرادات': 'Revenue',
    'المصاريف': 'Expenses',
    'إضافة مصروف': 'Add Expense',
    'إعدادات المحل والنظام': 'Shop & System Settings',
    '💾 حفظ إعدادات المحل': '💾 Save Shop Settings',
    'الباقات والاشتراك': 'Plans & Subscription',
    '📢 الإعلانات الممولة والترويج': '📢 Sponsored Ads & Promotion',
    '📢 إنشاء / متابعة إعلان ممول': '📢 Create / Track Sponsored Ad',
    '🔄 شاشة اختيار الحساب': '🔄 Switch Account Screen',
    'النسخ الاحتياطي وإدارة البيانات': 'Backup & Data Management',
    '⬇️ تصدير نسخة احتياطية (JSON)': '⬇️ Export Backup (JSON)',
    '⬆️ استعادة نسخة احتياطية': '⬆️ Restore Backup',
    '🗑️ مسح كل البيانات والبدء من الصفر': '🗑️ Wipe All Data & Start Fresh',
    '🏪 دليل المحلات والتقييمات': '🏪 Shops Directory & Reviews',
    '⏱️ متابعة جهازي والوقت': '⏱️ Track My Device & Timer',
    '📷 مسح الـ QR Code بالكاميرا': '📷 Scan QR Code with Camera',
    '📱 برقم الموبايل': '📱 By Phone Number',
    '🧾 بكود الإيصال': '🧾 By Receipt Code',
    'تغيير المحل': 'Change Shop',
    'متابعة ←': 'Continue →',
    'الفرع الرئيسي': 'Main Branch',
    'كل الفروع': 'All Branches',
    '+ إضافة فرع': '+ Add Branch',
    'إضافة صنف جديد': 'Add New Item',
    'البضاعة المعروضة للبيع': 'Items For Sale (Public)',
    'البضاعة غير المعروضة (قطع غيار)': 'Internal Parts (Private)',
    'تبديل المظهر': 'Toggle Theme',
    'بوابة محمية بتشفير SHA-256 وحماية ضد التخمين (قفل تلقائي بعد 5 محاولات) + تحقق ثنائي TOTP وإغلاق تلقائي للجلسة.': 'Protected by SHA-256 hashing, brute-force lockout (5 attempts), TOTP 2FA & automatic session lock.',
    'البريد الإلكتروني المعتمد للمطور *': 'Authorized Developer Email *',
    'كلمة المرور *': 'Password *',
    'أدخل كلمة المرور': 'Enter password',
    'التحقق والمتابعة ←': 'Verify & Continue →',
    '🛡️ بوابة المطورين المشفّرة': '🛡️ Encrypted Developer Portal',
    '→ العودة للرئيسية': '← Back to Home',
    'اسحب للتحريك': 'Drag to move',
    'إرجاع للمكان الافتراضي': 'Reset position',
    'تم إرجاع شاشة الإعلانات لمكانها الافتراضي ↺': 'Ad display reset to default position ↺',
    'واجهة صاحب المحل / المركز': 'Shop / Repair Center Portal',
    '🏪 واجهة صاحب المحل / المركز': '🏪 Shop / Repair Center Portal',
    'واجهة فني الصيانة': 'Repair Technician Workspace',
    '🔧 واجهة فني الصيانة': '🔧 Repair Technician Workspace',
    'واجهة العميل والمتابعة والتسوق': 'Customer Tracking & Storefront',
    '⏱️ واجهة العميل والمتابعة والتسوق': '⏱️ Customer Tracking & Storefront',
    'واجهة الإعلانات الممولة': 'Sponsored Ads Portal',
    '📢 واجهة الإعلانات الممولة': '📢 Sponsored Ads Portal',
    'سجّل دخولك أو أنشئ حساباً جديداً لإدارة محلك ومخزنك وإيصالاتك.': 'Sign in or create a new account to manage your shop, inventory, and receipts.',
    'سجّل دخولك أو أنشئ حساباً جديداً مع كود المحل للدخول لورشة الصيانة.': 'Sign in or create a new account with your shop code to enter the repair workshop.',
    'سجّل دخولك أو أنشئ حساباً جديداً لمتابعة أجهزتك والشراء من متاجر المحلات.': 'Sign in or create a new account to track repairs and shop from repair centers.',
    'سجّل دخولك أو أنشئ حساباً جديداً لإنشاء إعلانك الممول ومتابعة اعتماده.': 'Sign in or create a new account to publish and track your sponsored ads.',
    'تسجيل الدخول إلى حسابك': 'Sign In to Your Account',
    'إنشاء حساب جديد': 'Create a New Account',
    '🔑 لديّ حساب — تسجيل الدخول': '🔑 Sign In (Existing)',
    '✨ إنشاء حساب جديد': '✨ Create Account',
    'الاسم الكامل *': 'Full Name *',
    'اكتب اسمك الكامل': 'Enter your full name',
    'البريد الإلكتروني *': 'Email Address *',
    'البريد الإلكتروني أو رقم الموبايل *': 'Email or Phone Number *',
    'كلمة المرور (6 أحرف أو أرقام على الأقل) *': 'Password (min 6 characters) *',
    'تأكيد كلمة المرور *': 'Confirm Password *',
    'أعد كتابة كلمة المرور': 'Re-enter password',
    'إنشاء الحساب والدخول ←': 'Create Account & Enter →',
    'تسجيل الدخول والمتابعة ←': 'Sign In & Continue →',
    'لديك حساب بالفعل؟': 'Already have an account?',
    'تسجيل الدخول الآن': 'Sign In Now',
    'مستخدم جديد؟': 'New user?',
    'إنشاء حساب جديد مجاناً': 'Create a free account',
    'كلمتا المرور غير متطابقتين — يرجى التأكد وإعادة المحاولة': 'Passwords do not match — please try again',
    'يرجى إدخال الاسم الكامل بشكل صحيح': 'Please enter your full name',
    'يرجى إدخال بريد إلكتروني صحيح أو رقم موبايل صالح': 'Please enter a valid email address or phone number',
    'كلمة المرور يجب ألا تقل عن 6 أحرف أو أرقام': 'Password must be at least 6 characters',
    'يرجى إدخال كود المحل المعتمد للفني': 'Please enter your authorized shop code',
    'هذا البريد الإلكتروني أو رقم الموبايل مسجّل بالفعل — يرجى اختيار «تسجيل الدخول»': 'This email or phone is already registered — please choose "Sign In"',
    'يرجى إدخال البريد الإلكتروني أو رقم الموبايل وكلمة المرور': 'Please enter your email or phone and password',
    'يرجى إدخال كود المحل للدخول كورشة فني': 'Please enter your shop code to enter the technician workshop',
    'لا يوجد حساب مسجّل بهذه البيانات — يمكنك إنشاء حساب جديد الآن': 'No account found with these details — you can create a new account now',
    'كلمة المرور غير صحيحة — يرجى المحاولة مرة أخرى': 'Incorrect password — please try again',
    'تسجيل دخول الفني المعتمد': 'Authorized Technician Sign In',
    'إنشاء حساب صاحب محل وتسجيل المركز': 'Create Shop Owner Account & Register Center',
    '1. البيانات الشخصية لصاحب المحل (مطلوبة)': '1. Shop Owner Personal Details (Required)',
    'اسم صاحب المحل بالكامل *': 'Shop Owner Full Name *',
    '2. بيانات المحل الأساسية (مطلوبة لإدراج المحل)': '2. Core Shop Details (Required)',
    'الدولة والعملة *': 'Country & Currency *',
    'المدينة والمنطقة والعنوان التفصيلي *': 'City, Area & Detailed Address *',
    'مواعيد العمل *': 'Working Hours *',
    'الرقم السري لصاحب المحل (PIN لحماية الأرباح عن الفنيين — 4 إلى 8 أرقام) *': 'Owner Security PIN (4–8 digits to protect profits) *',
    '3. بيانات المحل الرسمية (اختيارية)': '3. Official Shop Documents (Optional)',
    'اختياري — يمكنك تركها فارغة الآن': 'Optional — you can leave blank now',
    'رقم السجل التجاري (اختياري)': 'Commercial Registration No. (Optional)',
    'رقم البطاقة الضريبية (اختياري)': 'Tax Card No. (Optional)',
    'رقم الترخيص البلدي / النشاط (اختياري)': 'Business / Municipal License No. (Optional)',
    'اختياري': 'Optional',
    'كود المحل المعتمد *': 'Authorized Shop Code *',
    'البريد الإلكتروني أو رقم موبايل الفني *': 'Technician Email or Phone *',
    'تسجيل دخول الفني للورشة ←': 'Technician Sign In to Workshop →',
    'إنشاء الحساب وتسجيل المحل ←': 'Create Account & Register Shop →',
    '👨‍🔧 إدارة حسابات الفنيين (دخول الفنيين للورشة)': '👨‍🔧 Manage Technician Accounts (Workshop Login)',
    '+ إنشاء حساب فني معتمد': '+ Create Authorized Technician Account',
    '🏪 دليل المحلات': '🏪 Shops Directory',
    '⏱️ متابعة جهازي': '⏱️ Track Device',
    '💎 باقاتي والتوصيات': '💎 Plans & Tips',
    '💎 باقاتي والتوصيات ✨': '💎 Plans & Tips ✨',
    '✓ مساعد Gemini AI للجميع': '✓ Gemini AI for Everyone',
    '✓ باقات عملاء اقتصادية': '✓ Budget Customer Plans',
    'تسجيل الدخول بحساب معتمد من صاحب المحل وكود المحل لإدارة الورشة': 'Sign in with an owner-created account & shop code to manage workshop repairs',
    'اختيار المحل المناسب للشراء أو المتابعة مع باقات اقتصادية وتوصيات ذكية': 'Pick a shop to buy or track repairs with affordable customer plans & smart tips',
    'روّج لنشاطك أو منتجاتك بصور أو فيديو بباقات تلقائية واعتماد رسمي خلال ساعة بحد أقصى': 'Promote with image or video ads, automated packages & official approval within 1 hour max',
    '🚪 خروج': '🚪 Sign Out',
    '🚪 تسجيل الخروج': '🚪 Sign Out',
    '🔑 تغيير كلمة مروري': '🔑 Change My Password',
    '🔑 تغيير كلمة المرور الخاصة بك': '🔑 Change Your Password',
    '🔑 نسيت كلمة المرور؟ استعادة الحساب': '🔑 Forgot Password? Recover Account',
    '🔑 استعادة وتغيير كلمة المرور': '🔑 Password Recovery & Reset',
    '← العودة لشاشة تسجيل الدخول': '← Back to Sign In',
    'كلمة المرور الحالية *': 'Current Password *',
    'كلمة المرور الجديدة (6 أحرف أو أرقام على الأقل) *': 'New Password (min 6 characters) *',
    'تأكيد كلمة المرور الجديدة *': 'Confirm New Password *',
    '✅ حفظ كلمة المرور الجديدة': '✅ Save New Password',
    '✅ تعيين كلمة المرور الجديدة': '✅ Set New Password',
    'البريد الإلكتروني المسجّل *': 'Registered Email *',
    'رقم الموبايل المسجّل *': 'Registered Phone *',
    'البريد الإلكتروني أو رقم موبايل الفني المسجّل *': 'Registered Technician Email or Phone *',
    'اسم الفني المسجّل *': 'Registered Technician Name *',
    '🔐 الجلسة الحالية والأمان': '🔐 Current Session & Security',
    '✓ حساب مسجّل': '✓ Registered',
    'اشتراك شهري': 'Monthly',
    'اشتراك سنوي': 'Yearly',
    'شهري': 'Monthly',
    'سنوي': 'Yearly',
    'شهر مجاناً 🎁': '1 Month Free 🎁',
    '🛍️ متاح في متجر العملاء': '🛍️ Visible in Customer Store',
    'مجاني • مساعدة نصية فقط': 'Free • Text Help Only',
    '📩 الشكاوى': '📩 Support',
    'الطلبات والشكاوي': 'Requests & Complaints',
    '5. الطلبات والشكاوي': '5. Requests & Complaints',
    'مركز الطلبات والشكاوي — صيانتي': 'Requests & Complaints Center',
    'تقديم طلب أو شكوى': 'New Request / Complaint',
    'متابعة طلباتي والردود': 'Track Replies',
    'إرسال الطلب / الشكوى لإدارة صيانتي': 'Submit Request / Complaint',
    '💳 سداد وتفعيل تلقائي الآن': '💳 Pay & Auto-Activate Now',
    'مشترك ومفعّل تلقائياً ✅': 'Subscribed & Active ✅',
    '💳 الانتقال للسداد والتفعيل التلقائي ←': '💳 Proceed to Pay & Auto-Activate →',
    '💳 بطاقة بنكية (تفعيل فوري)': '💳 Card Payment (Instant)',
    '📲 تحويل فوري موثّق (إيصال)': '📲 Verified Transfer (Receipt)',
    'إلغاء والبقاء على الباقة المجانية': 'Cancel & Stay on Free Plan',
    '🔄 تحديث سحابي فوري': '🔄 Instant Cloud Sync',
    '✅ تم السداد وتفعيل الباقة تلقائياً': '✅ Payment Verified & Plan Auto-Activated',
    '🚀 البدء باستخدام الباقة الآن': '🚀 Start Using Plan Now',
    'مجاني • إرشاد بالخطوات': 'Free • Step-by-Step Guide'
  };

  // Partial pattern replacements for dynamic strings in English mode
  const DYNAMIC_PATTERNS = [
    [/^الخانة #(\d+) — فارغة$/, 'Slot #$1 — Empty'],
    [/^الخانة #(\d+):/, 'Slot #$1:'],
    [/^بواسطة:\s*/, 'By: '],
    [/^الكل\s*\((\d+)\)$/, 'All ($1)'],
    [/^مدفوع\s*\((\d+)\)$/, 'Paid ($1)'],
    [/^تجربة\s*\((\d+)\)$/, 'Trial ($1)'],
    [/^مجاني\s*\((\d+)\)$/, 'Free ($1)'],
    [/^⏳ بانتظار الموافقة\s*\((\d+)\)$/, '⏳ Pending ($1)'],
    [/^✅ منشور\s*\((\d+)\)$/, '✅ Active ($1)'],
    [/^❌ مرفوض\s*\((\d+)\)$/, '❌ Rejected ($1)'],
    [/^⏸️ متوقف$/, '⏸️ Paused'],
    [/^(\d+) جديد$/, '$1 New'],
    [/^(\d+) أيام$/, '$1 Days'],
    [/^(\d+) يوم$/, '$1 Days'],
    [/^(\d+) ثانية$/, '$1 sec'],
    [/^مضى (\d+) د — متبقي (\d+) د من مهلة الساعة$/, '$1m elapsed — $2m left in 1h SLA'],
    [/^تجاوز مهلة الساعة \((\d+) د منذ التقديم\)$/, 'Over 1h SLA ($1m since submission)'],
    [/^حسابات المطورين المعتمدة \((\d+) من (\d+)\)$/, 'Authorized Developers ($1 of $2)'],
    [/^سجل الأمان والمراقبة \(آخر (\d+) حدث\)$/, 'Security Audit Log (Latest $1 events)'],
    [/^مرحباً،\s*/, 'Welcome, '],
    [/^الباقة:/, 'Package:'],
    [/^متاحة لإضافة بريد إلكتروني لمطور مشارك$/, 'Available to assign a co-developer email'],
    [/^🔒 لا يمكنه تعديل حساب د\. محمود$/, '🔒 Cannot modify Dr. Mahmoud'],
    [/^✓ صلاحية كاملة \+ إدارة المطورين الخمسة$/, '✓ Full Access + Manage 5 Developers'],
    [/^2FA غير مفعّل$/, '2FA Off'],
    [/^🔐 2FA مفعّل$/, '🔐 2FA Active'],
    [/^موقوف$/, 'Suspended'],
    [/^✏️ تعديل الصلاحيات$/, '✏️ Edit Permissions'],
    [/^🔑 تحديث كلمة مروري$/, '🔑 Update My Password'],
    [/^📱 تفعيل Google Authenticator$/, '📱 Enable Google Authenticator'],
    [/^إيقاف 2FA$/, 'Disable 2FA'],
    [/^بانتظار الموافقة$/, 'Pending Approval'],
    [/^⏳ قيد المراجعة الرسمية$/, '⏳ Under Official Review'],
    [/^✅ مقبول ومنشور الآن$/, '✅ Approved & Live'],
    [/^❌ مرفوض$/, '❌ Rejected'],
    [/^⏸️ متوقف مؤقتاً$/, '⏸️ Paused'],
    [/^⌛ منتهي الصلاحية$/, '⌛ Expired'],
    [/^مشترك مدفوع$/, 'Active Paid'],
    [/^تجربة 3 أيام$/, '3-Day Trial'],
    [/^مجاني$/, 'Free'],
    [/^منتهي$/, 'Expired'],
    [/^هذا الجهاز$/, 'This Device'],
    [/^تأكيد أمني — ما ناتج العملية التالية؟$/, 'Security Check — Solve to continue:'],
    [/^أدخل الناتج الصحيح \*$/, 'Enter the correct answer *'],
    [/^لا توجد محلات مسجلة مطابقة حالياً$/, 'No matching registered shops yet'],
    [/^لا توجد بيانات عملاء مسجلة حالياً$/, 'No customer records yet'],
    [/^لا توجد طلبات إعلانات في هذا القسم حالياً$/, 'No ad requests in this filter yet'],
    [/^أدخل كود الإعلان لمتابعة حالته فوراً$/, 'Enter your Ad Code to check status immediately']
  ];

  function getLang() {
    return currentLang;
  }

  function isEn() {
    return currentLang === 'en';
  }

  function setLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'ar';
    try { localStorage.setItem(LANG_KEY, currentLang); } catch (e) {}
    applyDirAndLang();
    return currentLang;
  }

  function toggleLang() {
    return setLang(currentLang === 'ar' ? 'en' : 'ar');
  }

  function applyDirAndLang() {
    const html = document.documentElement;
    if (!html) return;
    html.setAttribute('lang', currentLang);
    html.setAttribute('dir', currentLang === 'en' ? 'ltr' : 'rtl');
    document.title = currentLang === 'en'
      ? 'Siyanati Pro — Repair Shop Management & Live Device Tracking'
      : 'صيانتي برو — إدارة مراكز صيانة الموبايل واللابتوب';
  }

  function t(arText, enFallback) {
    if (currentLang !== 'en') return arText;
    if (enFallback !== undefined) return enFallback;
    return translateString(arText);
  }

  function translateString(str) {
    if (!str || currentLang !== 'en') return str;
    const trimmed = String(str).trim();
    if (!trimmed) return str;
    if (AR_TO_EN[trimmed]) {
      return str.replace(trimmed, AR_TO_EN[trimmed]);
    }
    for (let i = 0; i < DYNAMIC_PATTERNS.length; i++) {
      const [re, rep] = DYNAMIC_PATTERNS[i];
      if (re.test(trimmed)) {
        return str.replace(trimmed, trimmed.replace(re, rep));
      }
    }
    return str;
  }

  // Automatic lightweight DOM translator when English is active
  function applyToDom(root) {
    if (currentLang !== 'en') return;
    const target = root || document.body;
    if (!target) return;

    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA') continue;
      const val = node.nodeValue;
      if (!val || !/[\u0600-\u06FF]/.test(val)) continue;
      const translated = translateString(val);
      if (translated !== val) node.nodeValue = translated;
    }

    target.querySelectorAll('[placeholder], [title], [aria-label]').forEach((el) => {
      ['placeholder', 'title', 'aria-label'].forEach((attr) => {
        const v = el.getAttribute(attr);
        if (v && /[\u0600-\u06FF]/.test(v)) {
          const tv = translateString(v);
          if (tv !== v) el.setAttribute(attr, tv);
        }
      });
    });
  }

  applyDirAndLang();

  global.SiyanatiI18n = {
    getLang,
    isEn,
    setLang,
    toggleLang,
    applyDirAndLang,
    t,
    translateString,
    applyToDom
  };
})(window);
