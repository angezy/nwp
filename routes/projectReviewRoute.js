const express = require('express');
const rateLimit = require('express-rate-limit');
const sql = require('mssql');
const validator = require('validator');
const dbConfig = require('../config/db');

const router = express.Router();

const SERVICES = new Set([
  'new_site', 'ecommerce', 'redesign', 'site_development', 'performance',
  'technical_seo', 'security', 'integrations', 'maintenance', 'other',
]);
const BUDGET_RANGES = new Set(['under_30', '30_80', '80_200', 'over_200', 'need_assessment']);
const TIMELINES = new Set(['urgent', 'one_to_two_months', 'two_to_four_months', 'flexible']);
const CONTACT_METHODS = new Set(['email', 'phone', 'whatsapp']);

const limitText = (value, maxLength) => (typeof value === 'string'
  ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength)
  : '');

const limitMultilineText = (value, maxLength) => (typeof value === 'string'
  ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\r\n/g, '\n').trim().slice(0, maxLength)
  : '');

const getSiteOrigin = (req) => {
  const configured = String(process.env.PUBLIC_SITE_URL || process.env.SITE_URL || 'https://nickwebproject.com')
    .trim()
    .replace(/\/$/, '');
  try {
    return new URL(configured).origin;
  } catch {
    return `${req.protocol}://${req.get('host')}`;
  }
};

const isSameOrigin = (req) => {
  const origin = req.get('origin');
  if (!origin) return true;
  return origin === `${req.protocol}://${req.get('host')}` || origin === getSiteOrigin(req);
};

const leadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'rate_limited' },
});

router.post('/api/project-reviews', leadRateLimiter, async (req, res) => {
  if (!req.is('application/json') || !isSameOrigin(req)) {
    return res.status(403).json({ error: 'invalid_request' });
  }

  const input = req.body && typeof req.body === 'object' ? req.body : {};
  if (typeof input.website === 'string' && input.website.trim()) {
    return res.status(200).json({ ok: true });
  }

  const fullName = limitText(input.fullName, 150);
  const rawEmail = limitText(input.email, 320);
  const email = rawEmail ? validator.normalizeEmail(rawEmail, { gmail_remove_dots: false }) : '';
  const companyName = limitText(input.companyName, 200);
  const service = limitText(input.service, 80);
  const rawWebsiteUrl = limitText(input.websiteUrl, 500);
  const websiteUrl = rawWebsiteUrl && validator.isURL(rawWebsiteUrl, { require_protocol: true }) ? rawWebsiteUrl : '';
  const mainProblem = limitMultilineText(input.mainProblem, 1200);
  const requiredFeatures = limitMultilineText(input.requiredFeatures, 1200);
  const targetMarket = limitText(input.targetMarket, 500);
  const budgetRange = limitText(input.budgetRange, 80);
  const timeline = limitText(input.timeline, 80);
  const preferredContact = limitText(input.preferredContact, 40);
  const formStartedAt = Number(input.formStartedAt);

  const fields = {};
  if (fullName.length < 2) fields.fullName = 'نام و نام خانوادگی را وارد کنید.';
  if (!email || !validator.isEmail(email)) fields.email = 'یک ایمیل کاری معتبر وارد کنید.';
  if (companyName.length < 2) fields.companyName = 'نام کسب‌وکار یا پروژه را وارد کنید.';
  if (!SERVICES.has(service)) fields.service = 'نوع خدمت را انتخاب کنید.';
  if (rawWebsiteUrl && !websiteUrl) fields.websiteUrl = 'نشانی سایت را با http:// یا https:// وارد کنید.';
  if (mainProblem.length < 10) fields.mainProblem = 'مسئله اصلی را در چند کلمه توضیح دهید.';
  if (!BUDGET_RANGES.has(budgetRange)) fields.budgetRange = 'بازه بودجه را انتخاب کنید.';
  if (!TIMELINES.has(timeline)) fields.timeline = 'زمان موردنظر را انتخاب کنید.';
  if (!CONTACT_METHODS.has(preferredContact)) fields.preferredContact = 'روش تماس ترجیحی را انتخاب کنید.';
  if (input.consent !== true) fields.consent = 'برای ثبت درخواست باید با بررسی اطلاعات موافقت کنید.';
  if (!Number.isFinite(formStartedAt) || Date.now() - formStartedAt < 1200 || Date.now() - formStartedAt > 2 * 60 * 60 * 1000) {
    fields.formStartedAt = 'invalid';
  }

  if (Object.keys(fields).length) {
    return res.status(400).json({ error: 'validation_failed', fields });
  }

  try {
    const pool = await sql.connect(dbConfig);
    const duplicate = await pool.request()
      .input('Email', sql.NVarChar(320), email)
      .query(`
        SELECT TOP 1 LeadId
        FROM dbo.ProjectReviewLead_tbl
        WHERE Email = @Email
          AND SubmittedAt >= DATEADD(MINUTE, -10, SYSUTCDATETIME())
      `);

    if (duplicate.recordset.length) {
      return res.status(200).json({ ok: true, duplicate: true });
    }

    await pool.request()
      .input('FullName', sql.NVarChar(150), fullName)
      .input('Email', sql.NVarChar(320), email)
      .input('CompanyName', sql.NVarChar(200), companyName)
      .input('Service', sql.NVarChar(80), service)
      .input('WebsiteUrl', sql.NVarChar(500), websiteUrl || null)
      .input('MainProblem', sql.NVarChar(1200), mainProblem)
      .input('RequiredFeatures', sql.NVarChar(1200), requiredFeatures || null)
      .input('TargetMarket', sql.NVarChar(500), targetMarket || null)
      .input('BudgetRange', sql.NVarChar(80), budgetRange)
      .input('Timeline', sql.NVarChar(80), timeline)
      .input('PreferredContact', sql.NVarChar(40), preferredContact)
      .input('Source', sql.NVarChar(50), 'NWP_FA')
      .input('LandingPage', sql.NVarChar(100), '/fa/project-review')
      .input('UtmSource', sql.NVarChar(200), limitText(input.utmSource, 200) || null)
      .input('UtmMedium', sql.NVarChar(200), limitText(input.utmMedium, 200) || null)
      .input('UtmCampaign', sql.NVarChar(200), limitText(input.utmCampaign, 200) || null)
      .input('UtmContent', sql.NVarChar(200), limitText(input.utmContent, 200) || null)
      .input('Referrer', sql.NVarChar(500), limitText(req.get('referer'), 500) || null)
      .input('SubmittedAt', sql.DateTime2(3), new Date())
      .query(`
        INSERT INTO dbo.ProjectReviewLead_tbl (
          FullName, Email, CompanyName, Service, WebsiteUrl, MainProblem,
          RequiredFeatures, TargetMarket, BudgetRange, Timeline, PreferredContact,
          Source, LandingPage, UtmSource, UtmMedium, UtmCampaign, UtmContent,
          Referrer, SubmittedAt
        ) VALUES (
          @FullName, @Email, @CompanyName, @Service, @WebsiteUrl, @MainProblem,
          @RequiredFeatures, @TargetMarket, @BudgetRange, @Timeline, @PreferredContact,
          @Source, @LandingPage, @UtmSource, @UtmMedium, @UtmCampaign, @UtmContent,
          @Referrer, @SubmittedAt
        )
      `);

    return res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Project-review lead persistence failed:', error.code || error.name || 'unknown_error');
    return res.status(500).json({ error: 'lead_unavailable' });
  }
});

module.exports = router;
