const express = require('express');
const sql = require('mssql');
const {
  services, getService, homeProblems, capabilityGroups, projectTypes, insightGuides, siteUrl,
} = require('./faContent');
const dbConfig = require('../config/db');

const router = express.Router();
const brand = 'نیک وب پروژه';
const homeFaq = [
  { q: 'هزینه طراحی سایت چقدر است؟', a: 'هزینه به دامنه، قابلیت‌ها، محتوای موجود و سطح یکپارچه‌سازی بستگی دارد. پس از بررسی اولیه، مسیر و برآورد متناسب با پروژه ارائه می‌شود.' },
  { q: 'توسعه یک سایت معمولاً چقدر زمان می‌برد؟', a: 'زمان اجرا پس از مشخص شدن دامنه کار تعیین می‌شود. پروژه‌های کوچک‌تر و پلتفرم‌های اختصاصی از نظر زمان و مراحل یکسان نیستند.' },
  { q: 'آیا می‌توانید سایت فعلی را بهتر کنید؟', a: 'بله. ابتدا وضعیت فعلی، نقاط اصطکاک، سرعت، ساختار و ریسک‌های فنی را بررسی می‌کنیم تا مشخص شود بهبود هدفمند مناسب‌تر است یا بازطراحی.' },
  { q: 'آیا با وردپرس و سایت‌های اختصاصی کار می‌کنید؟', a: 'درخواست را بر اساس وضعیت واقعی سایت و هدف کسب‌وکار بررسی می‌کنیم. راهکار انتخابی باید قابل نگهداری و متناسب با نیاز شما باشد.' },
  { q: 'آیا می‌توان سرعت سایت را بدون بازسازی کامل بهتر کرد؟', a: 'در بسیاری از سایت‌ها بله. ابتدا علت‌های اصلی کندی و ناپایداری را اندازه می‌گیریم و سپس درباره اولویت تغییرات تصمیم می‌گیریم.' },
  { q: 'بعد از انتشار سایت پشتیبانی هم ارائه می‌شود؟', a: 'امکان تعریف نگهداری و توسعه مستمر وجود دارد. دامنه خدمات، زمان پاسخ و مسئولیت‌ها پیش از شروع مشخص می‌شود.' },
  { q: 'مالکیت کد و سایت پس از تحویل با چه کسی است؟', a: 'مالکیت، دسترسی‌ها و شیوه تحویل باید در توافق پروژه شفاف باشد. این موارد را پیش از شروع در دامنه همکاری مشخص می‌کنیم.' },
  { q: 'آیا پرداخت، CRM، رزرو یا APIهای دیگر قابل اتصال هستند؟', a: 'پس از بررسی مستندات و محدودیت‌های سرویس موردنظر، امکان‌سنجی و دامنه اجرای اتصال اعلام می‌شود.' },
  { q: 'مشاوره رایگان چگونه انجام می‌شود؟', a: 'ابتدا اطلاعات اولیه و مسئله اصلی شما را می‌گیریم، سپس ریسک‌ها و مسیر مناسب را مرور می‌کنیم تا قدم بعدی روشن باشد.' },
  { q: 'نرم‌افزار اختصاصی چیست؟', a: 'سامانه‌ای است که بر اساس نقش‌ها، داده‌ها و جریان‌های کاری واقعی یک کسب‌وکار طراحی می‌شود، نه مجموعه‌ای از امکانات عمومی که باید با فرایند شما تطبیق داده شوند.' },
  { q: 'CRM آماده بهتر است یا CRM اختصاصی؟', a: 'برای فرایند استاندارد و ساده، CRM آماده می‌تواند کافی باشد. وقتی مراحل فروش، نقش‌ها، گزارش‌ها یا اتصال‌های شما خاص است، راهکار اختصاصی انعطاف بیشتری دارد.' },
  { q: 'اتوماسیون کسب‌وکار چیست؟', a: 'یعنی کارهای تکراری و قابل قاعده مانند ثبت، ارجاع، اعلان یا انتقال داده با گردش‌کار مشخص و کنترل‌پذیر انجام شوند.' },
  { q: 'تفاوت سایت اختصاصی و سایت آماده چیست؟', a: 'سایت اختصاصی بر اساس هدف، محتوا، جریان کار و امکان توسعه شما طراحی می‌شود؛ انتخاب درست به پیچیدگی نیاز و ظرفیت نگهداری بستگی دارد، نه صرفاً به نام فناوری.' },
  { q: 'چه زمانی سیستم قدیمی باید بازنویسی شود؟', a: 'وقتی خطا، کندی، ریسک یا هزینه تغییرات به الگوی تکرارشونده تبدیل شده باشد. ابتدا بخش‌های قابل حفظ و نقاط پرریسک را اندازه‌گیری می‌کنیم.' },
  { q: 'هوش مصنوعی چگونه وارد فرایندهای شرکت می‌شود؟', a: 'با یک کاربرد محدود و قابل سنجش مانند پاسخ‌گویی، جست‌وجوی اسناد یا طبقه‌بندی شروع می‌شود و سپس داده مجاز، کنترل انسانی و کیفیت پاسخ مشخص می‌شود.' },
];

const escapeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
const localUrl = (path = '') => `${siteUrl()}${path}`;

const setFaSecurity = (res, options = {}) => {
  res.set({
    'Content-Security-Policy': "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'",
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  });
  if (options.noStore) res.set('Cache-Control', 'no-store');
};

const compactDescription = (value) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, 160);

const basePageData = (path, title, description, extra = {}) => ({
  title,
  metaDescription: compactDescription(description),
  canonicalUrl: localUrl(path),
  alternateUrl: /^\/fa\/insights\/[^/]+$/.test(path) ? null : localUrl(path === '/fa' ? '/' : path.slice(3)),
  languageSwitchUrl: path === '/fa' ? '/en' : /^\/fa\/insights\/[^/]+$/.test(path) ? '/insights' : path.slice(3),
  ogImage: localUrl('/public/imgs/header.jpg'),
  siteUrl: siteUrl(),
  ...extra,
});

const organizationSchema = () => ({
  '@type': 'ProfessionalService',
  '@id': `${siteUrl()}/#organization`,
  name: 'Nick Web Project',
  alternateName: brand,
  url: siteUrl(),
  image: localUrl('/public/imgs/header.jpg'),
  areaServed: { '@type': 'Country', name: 'Iran' },
  availableLanguage: ['fa-IR', 'en-US'],
  knowsAbout: services.map((service) => service.name),
});

const faqSchema = (items, path) => ({
  '@type': 'FAQPage',
  '@id': `${localUrl(path)}#faq`,
  mainEntity: items.map((item) => ({
    '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
});

const relatedServicesFor = (service) => {
  const related = (service.relatedSlugs || []).map((slug) => getService(slug)).filter(Boolean);
  return related.length ? related : services.filter((item) => item.slug !== service.slug).slice(0, 3);
};

const pageSchema = (path, title, description, additions = []) => escapeJson({
  '@context': 'https://schema.org',
  '@graph': [
    organizationSchema(),
    {
      '@type': 'WebSite',
      '@id': `${siteUrl()}/#website`,
      url: siteUrl(),
      name: brand,
      inLanguage: 'fa-IR',
      publisher: { '@id': `${siteUrl()}/#organization` },
    },
    {
      '@type': 'WebPage',
      '@id': `${localUrl(path)}#webpage`,
      url: localUrl(path),
      name: title,
      description,
      inLanguage: 'fa-IR',
      isPartOf: { '@id': `${siteUrl()}/#website` },
      about: { '@id': `${siteUrl()}/#organization` },
    },
    ...additions,
  ],
});

const breadcrumbSchema = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: localUrl(item.path),
  })),
});

const loadPersianPosts = async () => {
  const pool = await sql.connect(dbConfig);
  const result = await pool.request().query('SELECT * FROM dbo.BlogPosts_tbl WHERE En = 0');
  return result.recordset || [];
};

const loadEnglishPosts = async () => {
  const pool = await sql.connect(dbConfig);
  const result = await pool.request().query('SELECT * FROM dbo.BlogPosts_tbl WHERE En = 1');
  return result.recordset || [];
};

router.get('/fa', async (req, res) => {
  setFaSecurity(res);
  let blogs = [];
  try {
    blogs = (await loadPersianPosts()).slice(0, 3);
  } catch (error) {
    // Insights are supplementary; a database outage must not take down the primary conversion page.
    console.error('Persian insight preview unavailable:', error.code || error.name || 'unknown_error');
  }

  const title = 'نرم‌افزار اختصاصی، طراحی سایت و اتوماسیون | نیک وب پروژه';
  const description = 'نیک وب پروژه مسئله کسب‌وکار را به سایت، وب‌اپلیکیشن، نرم‌افزار اختصاصی، CRM، اتوماسیون و راهکارهای AI قابل توسعه تبدیل می‌کند.';
  res.render('fa-home', {
    layout: '_fa2026',
    services: services.map((service, index) => ({ ...service, displayIndex: String(index + 1).padStart(2, '0') })),
    homeProblems,
    capabilityGroups: capabilityGroups.map((group) => ({
      ...group,
      services: group.serviceSlugs.map((slug) => getService(slug)).filter(Boolean),
    })),
    projectTypes,
    insightGuides,
    blogs,
    homeFaq,
    ...basePageData('/fa', title, description, {
      alternateUrl: localUrl('/'),
      schemaJsonLd: pageSchema('/fa', title, description, [faqSchema(homeFaq, '/fa')]),
    }),
  });
});

router.get('/fa/services', (req, res) => {
  setFaSecurity(res);
  const title = 'خدمات نرم‌افزار اختصاصی، سایت و اتوماسیون | نیک وب پروژه';
  const description = 'خدمات نیک وب پروژه از طراحی سایت و وب‌اپلیکیشن تا نرم‌افزار اختصاصی، CRM، اتوماسیون، AI، API، Backend، امنیت و SEO فنی.';
  res.render('fa-services', {
    layout: '_fa2026',
    services,
    ...basePageData('/fa/services', title, description, {
      schemaJsonLd: pageSchema('/fa/services', title, description, [breadcrumbSchema([{ name: 'خانه', path: '/fa' }, { name: 'خدمات', path: '/fa/services' }])]),
    }),
  });
});

router.get('/fa/services/:slug', (req, res, next) => {
  const service = getService(req.params.slug);
  if (!service) return next();
  setFaSecurity(res);
  const path = `/fa/services/${service.slug}`;
  const title = `${service.name} | نیک وب پروژه`;
  const description = `${service.summary} ${service.value}`;
  const serviceSchema = {
    '@type': 'Service',
    '@id': `${localUrl(path)}#service`,
    name: service.name,
    description: service.summary,
    serviceType: service.category || service.name,
    url: localUrl(path),
    inLanguage: 'fa-IR',
    provider: { '@id': `${siteUrl()}/#organization` },
    areaServed: { '@type': 'Country', name: 'Iran' },
    availableChannel: { '@type': 'ServiceChannel', serviceUrl: localUrl(path), availableLanguage: 'fa-IR' },
  };
  res.render('fa-service', {
    layout: '_fa2026',
    service,
    relatedServices: relatedServicesFor(service),
    ...basePageData(path, title, description, {
      schemaJsonLd: pageSchema(path, title, description, [
        breadcrumbSchema([{ name: 'خانه', path: '/fa' }, { name: 'خدمات', path: '/fa/services' }, { name: service.name, path }]),
        serviceSchema,
        faqSchema(service.faq || [], path),
      ]),
    }),
  });
});

const serviceAliases = {
  '/fa/crm': '/fa/services/crm-development',
  '/fa/software-development': '/fa/services/custom-software-development',
  '/fa/infrastructure': '/fa/services/database-backend',
  '/fa/web-development': '/fa/services/web-application-development',
  '/fa/custom-software-development': '/fa/services/custom-software-development',
  '/fa/ecommerce-development': '/fa/services/ecommerce-development',
  '/fa/crm-development': '/fa/services/crm-development',
  '/fa/business-automation': '/fa/services/business-automation',
  '/fa/api-integration': '/fa/services/integrations',
  '/fa/ai-solutions': '/fa/services/ai-solutions',
  '/fa/website-optimization': '/fa/services/performance-optimization',
  '/fa/technical-seo': '/fa/services/technical-seo',
  '/fa/database-development': '/fa/services/database-backend',
  '/fa/web-security': '/fa/services/security-hardening',
};

Object.entries(serviceAliases).forEach(([from, to]) => {
  router.get(from, (req, res) => res.redirect(301, to));
});

router.get('/fa/work', (req, res) => {
  setFaSecurity(res);
  const title = 'روش مستندسازی پروژه‌ها | نیک وب پروژه';
  const description = 'نیک وب پروژه پروژه‌ها را با مسئله، دامنه کار، راهکار اجراشده، فناوری‌ها و نتایج قابل اثبات مستند می‌کند.';
  res.render('fa-work', { layout: '_fa2026', ...basePageData('/fa/work', title, description, { schemaJsonLd: pageSchema('/fa/work', title, description, [breadcrumbSchema([{ name: 'خانه', path: '/fa' }, { name: 'نمونه‌کارها', path: '/fa/work' }])]) }) });
});

router.get('/fa/process', (req, res) => {
  setFaSecurity(res);
  const title = 'فرآیند همکاری برای طراحی و توسعه سایت | نیک وب پروژه';
  const description = 'فرآیند شفاف نیک وب پروژه از بررسی نیاز و دامنه تا توسعه، کنترل کیفیت، انتشار و بهبود مستمر.';
  res.render('fa-process', { layout: '_fa2026', ...basePageData('/fa/process', title, description, { schemaJsonLd: pageSchema('/fa/process', title, description, [breadcrumbSchema([{ name: 'خانه', path: '/fa' }, { name: 'فرآیند همکاری', path: '/fa/process' }])]) }) });
});

router.get('/fa/about', (req, res) => {
  setFaSecurity(res);
  const title = 'درباره نیک وب پروژه';
  const description = 'نیک وب پروژه شریک فنی کسب‌وکارها برای طراحی، توسعه، امن‌سازی و بهبود وب‌سایت و وب‌اپلیکیشن است.';
  res.render('fa-about', { layout: '_fa2026', ...basePageData('/fa/about', title, description, { schemaJsonLd: pageSchema('/fa/about', title, description, [breadcrumbSchema([{ name: 'خانه', path: '/fa' }, { name: 'درباره ما', path: '/fa/about' }])]) }) });
});

router.get('/fa/insights', async (req, res) => {
  setFaSecurity(res);
  let blogs = [];
  try {
    blogs = await loadPersianPosts();
  } catch (error) {
    console.error('Persian insights unavailable:', error.code || error.name || 'unknown_error');
  }
  const title = 'راهنماهای تصمیم‌گیری درباره نرم‌افزار و وب | نیک وب پروژه';
  const description = 'راهنماهای نیک وب پروژه برای انتخاب CRM، اتوماسیون، نرم‌افزار اختصاصی، بازطراحی سایت، API، عملکرد و امنیت.';
  res.render('fa-insights', {
    layout: '_fa2026', blogs, insightGuides,
    ...basePageData('/fa/insights', title, description, { schemaJsonLd: pageSchema('/fa/insights', title, description, [breadcrumbSchema([{ name: 'خانه', path: '/fa' }, { name: 'بینش‌ها', path: '/fa/insights' }])]) }),
  });
});

router.get('/fa/insights/:id', async (req, res, next) => {
  if (!/^\d+$/.test(req.params.id)) return next();
  setFaSecurity(res);
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('PostId', sql.Int, Number(req.params.id))
      .query('SELECT * FROM dbo.BlogPosts_tbl WHERE postId = @PostId AND En = 0');
    const post = result.recordset[0];
    if (!post) return res.status(404).render('fa-not-found', {
      layout: '_fa2026',
      ...basePageData('/fa/insights', 'مطلب پیدا نشد | نیک وب پروژه', 'این مطلب در دسترس نیست.', { robots: 'noindex,follow' }),
    });
    const path = `/fa/insights/${req.params.id}`;
    const title = `${post.Title} | بینش‌های نیک وب پروژه`;
    const description = compactDescription(post.Description || post.Title);
    const articleSchema = {
      '@type': 'Article',
      '@id': `${localUrl(path)}#article`,
      headline: String(post.Title || '').slice(0, 180),
      description,
      mainEntityOfPage: { '@id': `${localUrl(path)}#webpage` },
      author: { '@id': `${siteUrl()}/#organization` },
      publisher: { '@id': `${siteUrl()}/#organization` },
      inLanguage: 'fa-IR',
    };
    return res.render('fa-article', { layout: '_fa2026', post, ...basePageData(path, title, description, { ogType: 'article', schemaJsonLd: pageSchema(path, title, description, [breadcrumbSchema([{ name: 'خانه', path: '/fa' }, { name: 'بینش‌ها', path: '/fa/insights' }, { name: post.Title, path }]), articleSchema]) }) });
  } catch (error) {
    console.error('Persian insight unavailable:', error.code || error.name || 'unknown_error');
    return res.status(503).render('fa-unavailable', { layout: '_fa2026', ...basePageData('/fa/insights', 'بینش‌ها | نیک وب پروژه', 'دریافت این صفحه در حال حاضر ممکن نیست.', { robots: 'noindex,follow' }) });
  }
});

router.get('/fa/project-review', (req, res) => {
  setFaSecurity(res, { noStore: true });
  const title = 'درخواست بررسی پروژه | نیک وب پروژه';
  const description = 'برای دریافت بررسی اولیه پروژه سایت، اطلاعات کسب‌وکار و مسئله اصلی خود را در چند مرحله کوتاه ثبت کنید.';
  res.render('fa-project-review', { layout: '_fa2026', ...basePageData('/fa/project-review', title, description, { schemaJsonLd: pageSchema('/fa/project-review', title, description, [breadcrumbSchema([{ name: 'خانه', path: '/fa' }, { name: 'درخواست بررسی پروژه', path: '/fa/project-review' }])]) }) });
});

router.get('/fa/contact', (req, res) => {
  setFaSecurity(res, { noStore: true });
  const title = 'تماس با نیک وب پروژه';
  const description = 'برای مطرح‌کردن پرسش، شروع گفت‌وگو درباره پروژه یا دریافت پاسخ اولیه، پیام خود را برای نیک وب پروژه ارسال کنید.';
  res.render('fa-contact', {
    layout: '_fa2026',
    ...basePageData('/fa/contact', title, description, {
      schemaJsonLd: pageSchema('/fa/contact', title, description, [
        breadcrumbSchema([{ name: 'خانه', path: '/fa' }, { name: 'تماس با ما', path: '/fa/contact' }]),
      ]),
    }),
  });
});

const legalPages = {
  'privacy-policy': {
    title: 'حریم خصوصی | نیک وب پروژه',
    heading: 'حریم خصوصی',
    intro: 'این صفحه توضیح می‌دهد اطلاعاتی که در فرم مشاوره رایگان ثبت می‌کنید چگونه برای پاسخ‌گویی به درخواست شما استفاده می‌شود.',
    sections: [
      { title: 'اطلاعاتی که دریافت می‌کنیم', text: 'نام، ایمیل کاری، نام کسب‌وکار، اطلاعات پروژه و داده‌های ارجاع کمپین را تنها در حدی که برای بررسی درخواست لازم است دریافت می‌کنیم.' },
      { title: 'نحوه استفاده', text: 'اطلاعات برای ارزیابی اولیه، پاسخ‌گویی و پیگیری درخواست شما استفاده می‌شود و برای ساخت پروفایل تبلیغاتی فروخته نمی‌شود.' },
      { title: 'نگهداری و امنیت', text: 'دسترسی به اطلاعات باید محدود به افراد مسئول بررسی درخواست باشد. برای پرسش درباره داده‌های خود، از مسیر درخواست پروژه با ما تماس بگیرید.' },
    ],
  },
  'terms-of-service': {
    title: 'شرایط استفاده | نیک وب پروژه',
    heading: 'شرایط استفاده',
    intro: 'ثبت فرم مشاوره رایگان به‌معنای درخواست ارزیابی اولیه است و به‌تنهایی قرارداد، قیمت قطعی یا تعهد زمانی ایجاد نمی‌کند.',
    sections: [
      { title: 'برآورد و دامنه کار', text: 'هر برآورد، زمان‌بندی و دامنه خدمات پس از بررسی نیاز و توافق جداگانه مشخص می‌شود.' },
      { title: 'اطلاعات ارسالی', text: 'لطفاً فقط اطلاعاتی را ارسال کنید که اختیار به‌اشتراک‌گذاری آن‌ها را دارید و از ارسال رمز عبور یا اطلاعات بسیار حساس خودداری کنید.' },
      { title: 'مالکیت و تحویل', text: 'مالکیت کد، محتوا، دسترسی‌ها و شرایط پشتیبانی باید در توافق پروژه به‌صورت روشن تعیین شود.' },
    ],
  },
};

router.get('/fa/:legalPage(privacy-policy|terms-of-service)', (req, res) => {
  setFaSecurity(res);
  const page = legalPages[req.params.legalPage];
  const path = `/fa/${req.params.legalPage}`;
  res.render('fa-legal', { layout: '_fa2026', page, ...basePageData(path, page.title, page.intro, { schemaJsonLd: pageSchema(path, page.title, page.intro, [breadcrumbSchema([{ name: 'خانه', path: '/fa' }, { name: page.heading, path }])]) }) });
});

router.get('/Preview-form-fa', (req, res) => res.redirect(301, '/fa/project-review'));
router.get('/blogsfa', (req, res) => res.redirect(301, '/fa/insights'));
router.get('/blogfa/:id', (req, res) => res.redirect(301, `/fa/insights/${encodeURIComponent(req.params.id)}`));

router.get('/robots.txt', (req, res) => {
  const origin = siteUrl();
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /auth/\nDisallow: /dashboard/\nSitemap: ${origin}/sitemap.xml\n`);
});

router.get('/sitemap.xml', async (req, res) => {
  const staticPaths = [
    '/', '/fa', '/services', '/work', '/process', '/about', '/insights', '/project-review', '/contact', '/privacy-policy', '/terms-of-service', '/zodiak', '/updated-form', '/elecomp',
    ...services.map((service) => `/services/${service.slug}`),
    '/fa/services', '/fa/work', '/fa/process', '/fa/about', '/fa/insights', '/fa/project-review', '/fa/contact', '/fa/privacy-policy', '/fa/terms-of-service',
    ...services.map((service) => `/fa/services/${service.slug}`),
  ];
  const xmlEscape = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  const urls = staticPaths.map((path) => `<url><loc>${xmlEscape(localUrl(path))}</loc><changefreq>${path === '/' || path === '/fa' ? 'weekly' : 'monthly'}</changefreq><priority>${path === '/' || path === '/fa' ? '1.0' : '0.7'}</priority></url>`);
  try {
    const [englishPosts, persianPosts] = await Promise.all([loadEnglishPosts(), loadPersianPosts()]);
    englishPosts.forEach((post) => {
      if (post.postId !== undefined && post.postId !== null) {
        urls.push(`<url><loc>${xmlEscape(localUrl(`/insights/${encodeURIComponent(post.postId)}`))}</loc><changefreq>weekly</changefreq><priority>0.6</priority></url>`);
      }
    });
    persianPosts.forEach((post) => {
      if (post.postId !== undefined && post.postId !== null) {
        urls.push(`<url><loc>${xmlEscape(localUrl(`/fa/insights/${encodeURIComponent(post.postId)}`))}</loc><changefreq>weekly</changefreq><priority>0.6</priority></url>`);
      }
    });
  } catch (error) {
    console.error('Sitemap blog load failed:', error.code || error.name || 'unknown_error');
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
  res.type('application/xml').send(xml);
});

router.use('/fa', (req, res) => {
  setFaSecurity(res);
  res.status(404).render('fa-not-found', {
    layout: '_fa2026',
    ...basePageData('/fa', 'صفحه پیدا نشد | نیک وب پروژه', 'این صفحه در دسترس نیست.', { robots: 'noindex,follow' }),
  });
});


module.exports = router;
