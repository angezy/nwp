const express = require('express');
const sql = require('mssql');
const geoip = require('geoip-lite');
const sanitizeHtml = require('sanitize-html');
const dbConfig = require('../config/db');
const { services, getService, homeProblems, capabilityGroups, projectTypes, insightGuides, homeFaq, siteUrl } = require('./enContent');

const router = express.Router();
const brand = 'Nick Web Project';
const localUrl = (path) => siteUrl() + path;
const compactDescription = (value) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, 160);

const faqSchema = (items) => ({
  '@type': 'FAQPage',
  mainEntity: items.map(({ q, a }) => ({
    '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a },
  })),
});

const breadcrumbSchema = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], index) => ({
    '@type': 'ListItem', position: index + 1, name, item: localUrl(path),
  })),
});

const pageSchema = (path, title, description, additions) => JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ProfessionalService', '@id': localUrl('/#organization'),
      name: brand, url: siteUrl(), image: localUrl('/public/imgs/header.jpg'),
      availableLanguage: ['en', 'fa-IR'], knowsAbout: services.map((service) => service.name),
    },
    {
      '@type': 'WebSite', '@id': localUrl('/#website'), name: brand,
      url: siteUrl(), inLanguage: 'en', publisher: { '@id': localUrl('/#organization') },
    },
    {
      '@type': 'WebPage', '@id': localUrl(path) + '#webpage', name: title,
      url: localUrl(path), description, inLanguage: 'en',
      isPartOf: { '@id': localUrl('/#website') }, about: { '@id': localUrl('/#organization') },
    },
    ...additions,
  ],
}).replace(/</g, '\\u003c');

const renderPage = (res, view, path, title, description, options = {}) => {
  const { schema = [], alternate = path === '/' ? '/fa' : '/fa' + path, noStore = false, status = 200, ...data } = options;
  if (res.req.cookies?.nwp_language !== 'en') {
    res.cookie('nwp_language', 'en', { httpOnly: true, sameSite: 'lax', maxAge: 365 * 24 * 60 * 60 * 1000 });
  }
  res.set('Content-Security-Policy', "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'");
  if (noStore) res.set('Cache-Control', 'no-store');
  const fullTitle = title + ' | ' + brand;
  res.status(status).render('en-' + view, {
    layout: '_en2026', title: fullTitle, metaDescription: compactDescription(description),
    canonicalUrl: localUrl(path), alternateUrl: alternate ? localUrl(alternate) : null,
    languageSwitchUrl: alternate || '/fa/insights', ogImage: localUrl('/public/imgs/header.jpg'),
    schemaJsonLd: pageSchema(path, fullTitle, compactDescription(description), schema),
    ...data,
  });
};

const loadPosts = async () => {
  const pool = await sql.connect(dbConfig);
  const result = await pool.request().query('SELECT * FROM dbo.BlogPosts_tbl WHERE En = 1');
  return result.recordset || [];
};

router.get(['/', '/en'], async (req, res) => {
  // Preserve automatic language selection while allowing an explicit English visit.
  if (req.path === '/' && req.cookies?.nwp_language !== 'en') {
    const address = String(req.headers['cf-connecting-ip'] || req.clientIp || req.socket.remoteAddress || '').split(',')[0].trim().replace(/^::ffff:/, '');
    if (geoip.lookup(address)?.country === 'IR') return res.redirect('/fa');
  }
  if (req.path === '/en') {
    res.cookie('nwp_language', 'en', { httpOnly: true, sameSite: 'lax', maxAge: 365 * 24 * 60 * 60 * 1000 });
    return res.redirect('/');
  }
  let blogs = [];
  try {
    blogs = (await loadPosts()).slice(0, 3);
  } catch (error) {
    console.error('English insight preview unavailable:', error.code || error.name || 'unknown_error');
  }
  return renderPage(res, 'home', '/', 'Custom Software, Web Development & Automation',
    'Nick Web Project builds websites, web applications, custom software, CRM, automation and AI solutions around real business needs.', {
      services: services.map((service, index) => ({ ...service, displayIndex: String(index + 1).padStart(2, '0') })),
      homeProblems, capabilityGroups: capabilityGroups.map((group) => ({ ...group, services: group.serviceSlugs.map(getService).filter(Boolean) })),
      projectTypes, insightGuides, blogs, homeFaq, schema: [faqSchema(homeFaq)],
    });
});

router.get('/services', (req, res) => renderPage(res, 'services', '/services', 'Custom Software, Web & Automation Services',
  'Explore websites, web applications, custom software, CRM, automation, AI, APIs, backend, security and technical SEO.', {
    services: services.map((service, index) => ({ ...service, displayIndex: String(index + 1).padStart(2, '0') })),
    schema: [breadcrumbSchema([['Home', '/'], ['Services', '/services']])],
  }));

router.get('/services/:slug', (req, res) => {
  const service = getService(req.params.slug);
  if (!service) return renderPage(res, 'not-found', '/services', 'Page not found', 'This service could not be found.', { status: 404, robots: 'noindex,follow', alternate: '/fa/services' });
  const path = '/services/' + service.slug;
  return renderPage(res, 'service', path, service.name, service.summary + ' ' + service.value, {
    service, relatedServices: service.relatedSlugs.map(getService).filter(Boolean),
    schema: [
      breadcrumbSchema([['Home', '/'], ['Services', '/services'], [service.name, path]]),
      { '@type': 'Service', '@id': localUrl(path) + '#service', name: service.name, description: service.summary, serviceType: service.category, url: localUrl(path), provider: { '@id': localUrl('/#organization') }, availableChannel: { '@type': 'ServiceChannel', serviceUrl: localUrl(path), availableLanguage: 'en' } },
      faqSchema(service.faq),
    ],
  });
});

const pages = [
  ['work', 'Projects and Case Studies', 'Explore how we document business challenges, architecture, implementation and verified project outcomes.'],
  ['process', 'Our Web and Software Development Process', 'Our process covers discovery, assessment, scope, design, development, quality assurance and handover.'],
  ['about', 'About', 'Your technical partner for designing, developing, securing and improving websites, software and web applications.'],
  ['contact', 'Contact', 'Discuss your business challenge, new project or existing website and software with Nick Web Project.'],
  ['project-review', 'Request a Project Review', 'Tell us about your business and current challenges so we can explore the right technical solutions.'],
];
pages.forEach(([view, title, description]) => {
  const path = '/' + view;
  router.get(path, (req, res) => renderPage(res, view, path, title, description, {
    noStore: view === 'contact' || view === 'project-review',
    schema: [breadcrumbSchema([['Home', '/'], [title, path]])],
    ...(view === 'contact' ? { contactSuccess: req.query.success === 'true', contactError: Boolean(req.query.errors) } : {}),
  }));
});

router.get('/insights', async (req, res) => {
  let blogs = [];
  try {
    blogs = await loadPosts();
  } catch (error) {
    console.error('English insights unavailable:', error.code || error.name || 'unknown_error');
  }
  return renderPage(res, 'insights', '/insights', 'Software, Web and Business Insights', 'Decision guides for CRM, automation, custom software, websites, integrations, performance and security.', {
    blogs, insightGuides, schema: [breadcrumbSchema([['Home', '/'], ['Insights', '/insights']])],
  });
});

router.get('/insights/:id', async (req, res) => {
  const postId = Number(req.params.id);
  if (!/^\d+$/.test(req.params.id) || !Number.isSafeInteger(postId) || postId > 2147483647) {
    return renderPage(res, 'not-found', '/insights', 'Article not found', 'This article is unavailable.', { status: 404, robots: 'noindex,follow', alternate: null });
  }
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().input('PostId', sql.Int, postId)
      .query('SELECT * FROM dbo.BlogPosts_tbl WHERE postId = @PostId AND En = 1');
    const post = result.recordset[0];
    if (!post) return renderPage(res, 'not-found', '/insights', 'Article not found', 'This article is unavailable.', { status: 404, robots: 'noindex,follow', alternate: null });
    const path = '/insights/' + postId;
    const description = compactDescription(post.Description || post.Title);
    const articleHtml = sanitizeHtml(post.Contents || '', {
      allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img'],
      allowedAttributes: { a: ['href', 'title'], img: ['src', 'alt', 'title', 'width', 'height', 'loading'] },
      allowedSchemes: ['http', 'https', 'mailto'],
    });
    return renderPage(res, 'article', path, post.Title, description, {
      post, articleHtml, alternate: null, ogType: 'article',
      schema: [
        breadcrumbSchema([['Home', '/'], ['Insights', '/insights'], [post.Title, path]]),
        { '@type': 'Article', '@id': localUrl(path) + '#article', headline: String(post.Title || '').slice(0, 180), description, inLanguage: 'en', mainEntityOfPage: { '@id': localUrl(path) + '#webpage' }, author: { '@id': localUrl('/#organization') }, publisher: { '@id': localUrl('/#organization') } },
      ],
    });
  } catch (error) {
    console.error('English insight unavailable:', error.code || error.name || 'unknown_error');
    return renderPage(res, 'unavailable', '/insights', 'Insights unavailable', 'This article is temporarily unavailable.', { status: 503, robots: 'noindex,follow', alternate: null });
  }
});

const legalPages = {
  'privacy-policy': {
    heading: 'Privacy policy', intro: 'This page explains how we use information submitted through our consultation forms.',
    sections: [
      { title: 'Information we receive', text: 'We collect the name, contact details, business and project information, and campaign attribution needed to assess your request.' },
      { title: 'How we use it', text: 'Information is used to review, respond to and follow up on your request. We do not sell it for advertising profiles.' },
      { title: 'Retention and security', text: 'Access should be limited to those responsible for reviewing requests. Contact us through the project review form with questions about your data.' },
    ],
  },
  'terms-of-service': {
    heading: 'Terms of service', intro: 'A free consultation request initiates an assessment and does not establish a contract, fixed price or delivery commitment.',
    sections: [
      { title: 'Estimates and scope', text: 'Estimates, timelines and service scope are confirmed after assessment and a separate agreement.' },
      { title: 'Submitted information', text: 'Only submit information you are authorized to share. Keep passwords and highly sensitive information private.' },
      { title: 'Ownership and delivery', text: 'Code, content, access and support terms should be clearly defined in the project agreement.' },
    ],
  },
};
Object.entries(legalPages).forEach(([slug, page]) => router.get('/' + slug, (req, res) => renderPage(res, 'legal', '/' + slug, page.heading, page.intro, {
  page, schema: [breadcrumbSchema([['Home', '/'], [page.heading, '/' + slug]])],
})));

const serviceAliases = {
  '/crm': 'crm-development', '/software-development': 'custom-software-development', '/infrastructure': 'database-backend',
  '/web-development': 'web-application-development', '/api-integration': 'integrations', '/website-optimization': 'performance-optimization',
  '/database-development': 'database-backend', '/web-security': 'security-hardening',
};
services.forEach(({ slug }) => { serviceAliases['/' + slug] = slug; });
Object.entries(serviceAliases).forEach(([path, slug]) => router.get(path, (req, res) => res.redirect(301, '/services/' + slug)));

router.get('/Blogs', (req, res) => res.redirect(301, '/insights'));
router.get('/blog/:id', (req, res) => res.redirect(301, '/insights/' + encodeURIComponent(req.params.id)));
router.get('/Preview-form', (req, res) => res.redirect(301, '/project-review'));
router.get('/contactus', (req, res) => {
  const query = new URLSearchParams();
  if (req.query.success === 'true') query.set('success', 'true');
  if (req.query.errors) query.set('errors', 'true');
  res.redirect(301, '/contact' + (query.size ? '?' + query.toString() : ''));
});

module.exports = router;
