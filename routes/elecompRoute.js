const express = require('express');
const rateLimit = require('express-rate-limit');
const sql = require('mssql');
const validator = require('validator');
const dbConfig = require('../config/db');

const router = express.Router();

const SOURCE = 'ELECOMP';
const LANDING_PAGE = '/elecomp';

const SERVICES = new Set([
    'website',
    'ecommerce',
    'crm',
    'erp',
    'dashboard',
    'automation',
    'mobile_app',
    'custom_software',
    'database_backend',
    'api_integration',
    'existing_system',
    'consultation',
]);

const PROJECT_STAGES = new Set([
    'idea',
    'planning',
    'needs_development',
    'in_progress',
    'ready_to_start',
]);

const limitText = (value, maxLength) => {
    if (typeof value !== 'string') return '';
    return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
};

const limitMultilineText = (value, maxLength) => {
    if (typeof value !== 'string') return '';
    return value
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .replace(/\r\n/g, '\n')
        .trim()
        .slice(0, maxLength);
};

const normalizeDigits = (value) => String(value || '')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

const normalizeMobile = (value) => normalizeDigits(value)
    .replace(/[\s()-]/g, '')
    .replace(/^\+98/, '0')
    .replace(/^0098/, '0');

const getAttributionValue = (value) => limitText(value, 200);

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

const getPageData = (req) => ({
    title: 'راهکارهای نرم‌افزاری اختصاصی | نیک وب پروژه در الکامپ',
    description: 'برای طراحی و توسعه نرم‌افزار، پلتفرم وب، CRM، ERP و اتوماسیون کسب‌وکار در الکامپ با نیک وب پروژه مشورت کنید.',
    canonicalUrl: `${getSiteOrigin(req)}${LANDING_PAGE}`,
    utmSource: getAttributionValue(req.query.utm_source),
    utmMedium: getAttributionValue(req.query.utm_medium),
    utmCampaign: getAttributionValue(req.query.utm_campaign),
    utmContent: getAttributionValue(req.query.utm_content),
});

const leadRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'rate_limited' },
});

const isSameOrigin = (req) => {
    const origin = req.get('origin');
    if (!origin) return true;

    const requestOrigin = `${req.protocol}://${req.get('host')}`;
    return origin === requestOrigin || origin === getSiteOrigin(req);
};

router.get('/elecomp', (req, res) => {
    // Attribution query parameters make this response campaign-specific.
    res.set({
        'Cache-Control': 'no-store',
        'Content-Security-Policy': "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'",
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
    });
    res.render('elecomp', { layout: false, ...getPageData(req) });
});

router.post('/api/elecomp/leads', leadRateLimiter, async (req, res) => {
    // Requiring JSON prevents a browser from issuing a simple cross-site form
    // POST. This route has no session cookie, but keeping it same-origin makes
    // the public endpoint safer if authentication is added elsewhere later.
    if (!req.is('application/json') || !isSameOrigin(req)) {
        return res.status(403).json({ error: 'invalid_request' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const english = body.locale === 'en';

    // Honeypot: silently accept automated submissions without persisting them.
    if (typeof body.website === 'string' && body.website.trim()) {
        return res.status(200).json({ ok: true });
    }

    const fullName = limitText(body.fullName, 150);
    const mobile = normalizeMobile(body.mobile);
    const companyName = limitText(body.companyName, 200);
    const rawEmail = limitText(body.email, 320);
    const email = rawEmail ? validator.normalizeEmail(rawEmail) : '';
    const projectStage = limitText(body.projectStage, 40);
    const description = limitMultilineText(body.description, 1200);
    const services = Array.isArray(body.services)
        ? [...new Set(body.services.filter((value) => typeof value === 'string' && SERVICES.has(value)))]
        : [];
    const formStartedAt = Number(body.formStartedAt);

    const errors = {};
    if (fullName.length < 2) errors.fullName = 'لطفاً نام و نام خانوادگی را وارد کنید.';
    if (!(english ? /^(?:09\d{9}|\+[1-9]\d{6,14})$/.test(mobile) : /^09\d{9}$/.test(mobile))) errors.mobile = english ? 'Enter a valid mobile number including the country code.' : 'لطفاً یک شماره موبایل معتبر وارد کنید.';
    if (rawEmail && (!email || !validator.isEmail(email))) errors.email = 'لطفاً ایمیل معتبر وارد کنید.';
    if (!services.length) errors.services = 'حداقل یک مورد را انتخاب کنید.';
    if (!PROJECT_STAGES.has(projectStage)) errors.projectStage = 'وضعیت پروژه را انتخاب کنید.';
    if (!Number.isFinite(formStartedAt) || Date.now() - formStartedAt < 1200 || Date.now() - formStartedAt > 2 * 60 * 60 * 1000) {
        errors.formStartedAt = 'invalid';
    }

    if (Object.keys(errors).length) {
        return res.status(400).json({ error: 'validation_failed', fields: errors });
    }

    const attribution = {
        source: english ? 'NWP_EN' : SOURCE,
        landingPage: english ? '/' : LANDING_PAGE,
        utmSource: getAttributionValue(body.utmSource),
        utmMedium: getAttributionValue(body.utmMedium),
        utmCampaign: getAttributionValue(body.utmCampaign),
        utmContent: getAttributionValue(body.utmContent),
        referrer: limitText(req.get('referer'), 500),
    };

    try {
        const pool = await sql.connect(dbConfig);
        const duplicate = await pool.request()
            .input('Mobile', sql.NVarChar(20), mobile)
            .input('Source', sql.NVarChar(50), attribution.source)
            .query(`
                SELECT TOP 1 LeadId
                FROM dbo.ElecompLead_tbl
                WHERE Mobile = @Mobile
                  AND Source = @Source
                  AND SubmittedAt >= DATEADD(MINUTE, -10, SYSUTCDATETIME())
            `);

        // Idempotent response for a double tap/retry in the exhibition.
        if (duplicate.recordset.length) {
            return res.status(200).json({ ok: true, duplicate: true });
        }

        await pool.request()
            .input('FullName', sql.NVarChar(150), fullName)
            .input('Mobile', sql.NVarChar(20), mobile)
            .input('CompanyName', sql.NVarChar(200), companyName || null)
            .input('Email', sql.NVarChar(320), email || null)
            .input('Services', sql.NVarChar(1000), services.join(','))
            .input('ProjectStage', sql.NVarChar(40), projectStage)
            .input('Description', sql.NVarChar(1200), description || null)
            .input('Source', sql.NVarChar(50), attribution.source)
            .input('LandingPage', sql.NVarChar(100), attribution.landingPage)
            .input('UtmSource', sql.NVarChar(200), attribution.utmSource || null)
            .input('UtmMedium', sql.NVarChar(200), attribution.utmMedium || null)
            .input('UtmCampaign', sql.NVarChar(200), attribution.utmCampaign || null)
            .input('UtmContent', sql.NVarChar(200), attribution.utmContent || null)
            .input('Referrer', sql.NVarChar(500), attribution.referrer || null)
            .input('SubmittedAt', sql.DateTime2(3), new Date())
            .query(`
                INSERT INTO dbo.ElecompLead_tbl (
                    FullName, Mobile, CompanyName, Email, Services, ProjectStage,
                    Description, Source, LandingPage, UtmSource, UtmMedium,
                    UtmCampaign, UtmContent, Referrer, SubmittedAt
                ) VALUES (
                    @FullName, @Mobile, @CompanyName, @Email, @Services, @ProjectStage,
                    @Description, @Source, @LandingPage, @UtmSource, @UtmMedium,
                    @UtmCampaign, @UtmContent, @Referrer, @SubmittedAt
                )
            `);

        return res.status(201).json({ ok: true });
    } catch (error) {
        // Keep database details out of the public response while retaining a
        // useful server-side signal for operations.
        console.error('ELECOMP lead persistence failed:', error.code || error.name || 'unknown_error');
        return res.status(500).json({ error: 'lead_unavailable' });
    }
});

module.exports = router;
