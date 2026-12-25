const express = require('express');
const router = express.Router();
const sql = require('mssql');
const dbConfig = require("../config/db");
const authMiddleware = require('../middleware/authMiddleware');
const { LABELS: discoveryLabels } = require('./projectReviewRoute');

// Function to fetch form data
async function fetchFormData(lang) {
    try {
        const pool = await sql.connect(dbConfig);
        const request = pool.request();
        let query = 'SELECT * FROM dbo.WebsiteProjectForm_tbl';

        if (lang) {
            query += ' WHERE lang = @lang';
            request.input('lang', sql.NVarChar(2), lang);
        }

        const result = await request.query(query);
        return result.recordset;
    } catch (err) {
        console.error('Error fetching form data:', err);
        throw new Error('Error fetching form data');
    }
}
async function fetchmessages(lang) {
    try {
        const pool = await sql.connect(dbConfig);
        const request = pool.request();
        let query = 'SELECT msgId, FullName, Email, content, lang FROM dbo.userMsg_tbl';
        if (lang) {
            query += ' WHERE lang = @lang';
            request.input('lang', sql.NVarChar(2), lang);
        }
        query += ' ORDER BY msgId DESC';
        const result = await request.query(query);
        return result.recordset;
    } catch (err) {
        console.error('Error fetching messages:', err);
        throw new Error('Error fetching messages');
    }
}

const isChecked = (value) => value === true || value === 1 || value === '1' || value === 'true';

const displayText = (value, fallback = '—') => {
    if (value === null || value === undefined) return fallback;
    const text = String(value).trim();
    return text ? text : fallback;
};

const formatLaunchDate = (value, locale) => {
    if (!value) return '—';

    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return displayText(value);

    return new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
    }).format(date);
};

const formatBudget = (value, locale) => {
    if (value === null || value === undefined || value === '') return '—';

    const numericValue = Number(String(value).replace(/,/g, ''));
    if (!Number.isFinite(numericValue)) return displayText(value);

    const formatted = new Intl.NumberFormat(locale).format(numericValue);
    return locale === 'fa-IR' ? formatted + ' تومان' : formatted;
};

const buildFormResults = (rows, locale) => rows.map((row) => ({
    ...row,
    hasWebsite: isChecked(row.HasWebsite),
    maintenanceRequired: isChecked(row.MaintenanceRequired),
    launchDateDisplay: formatLaunchDate(row.LaunchDate, locale),
    budgetDisplay: formatBudget(row.Budget, locale),
    clientNameDisplay: displayText(row.FullName),
    businessNameDisplay: displayText(row.BusinessName),
    industryDisplay: displayText(row.Industry),
    projectTypeDisplay: displayText(row.ProjectType),
    emailDisplay: displayText(row.Email),
    phoneNumberDisplay: displayText(row.PhoneNumber),
    websiteUrlDisplay: displayText(row.WebsiteURL)
}));

const buildFormSummary = (rows) => ({
    total: rows.length,
    withWebsite: rows.filter((row) => row.hasWebsite).length,
    needsMaintenance: rows.filter((row) => row.maintenanceRequired).length
});

const DISCOVERY_LABELS = {
    ...discoveryLabels,
    possibleNeeds: {
        crm: 'CRM', business_automation: 'اتوماسیون کسب‌وکار', custom_software: 'نرم‌افزار اختصاصی', ecommerce: 'فروشگاه آنلاین',
        website_redesign: 'بهینه‌سازی / بازطراحی سایت', technical_seo: 'سئوی فنی', performance: 'بهبود عملکرد', dashboard: 'داشبورد و گزارش‌گیری',
        api_integration: 'اتصال سیستم‌ها', ai_assistant: 'دستیار هوشمند', security: 'امنیت', legacy_modernization: 'نوسازی سیستم قدیمی', discovery_workshop: 'جلسه کشف مسئله'
    },
    painAreas: { sales: 'فروش', operations: 'عملیات', reporting: 'گزارش‌گیری', customer_management: 'مدیریت مشتری', technology: 'فناوری', growth: 'رشد', user_experience: 'تجربه کاربر', security: 'امنیت' },
    leadComplexity: { simple: 'ساده', medium: 'متوسط', complex: 'پیچیده', enterprise: 'سازمانی' },
};
const parseJson = (value, fallback) => {
    if (!value) return fallback;
    try { return JSON.parse(value); } catch { return fallback; }
};
const discoveryAnswer = (answers, name) => {
    const value = answers?.[name];
    if (Array.isArray(value)) return value.map((item) => DISCOVERY_LABELS[name]?.[item] || item).join('، ') || '—';
    return DISCOVERY_LABELS[name]?.[value] || displayText(value);
};
const buildDiscoveryResults = (rows) => rows.map((row) => {
    const answers = parseJson(row.AnswersJson, {});
    const diagnosis = parseJson(row.DiagnosticTags, {});
    return {
        ...row,
        submittedAtDisplay: formatLaunchDate(row.SubmittedAt, 'fa-IR'),
        diagnosisNeeds: (Array.isArray(diagnosis.possibleNeeds) ? diagnosis.possibleNeeds : []).map((item) => DISCOVERY_LABELS.possibleNeeds[item] || item),
        diagnosisPains: (Array.isArray(diagnosis.painAreas) ? diagnosis.painAreas : (Array.isArray(parseJson(row.PainAreas, [])) ? parseJson(row.PainAreas, []) : [])).map((item) => DISCOVERY_LABELS.painAreas[item] || item),
        complexityDisplay: DISCOVERY_LABELS.leadComplexity[row.LeadComplexity] || displayText(row.LeadComplexity),
        answers,
        businessSizeDisplay: discoveryAnswer(answers, 'companySize') || displayText(row.CompanySize),
        customerTypesDisplay: discoveryAnswer(answers, 'customerTypes'),
        problemsDisplay: discoveryAnswer(answers, 'primaryProblems') || displayText(row.PrimaryProblem),
        workflowDisplay: discoveryAnswer(answers, 'currentWorkflow'),
        goalsDisplay: discoveryAnswer(answers, 'businessGoals'),
        prioritiesDisplay: discoveryAnswer(answers, 'priorities') || displayText(row.Priority),
        timelineDisplay: discoveryAnswer(answers, 'timeline') || displayText(row.Timeline),
        budgetDisplay: discoveryAnswer(answers, 'budgetLevel') || displayText(row.BudgetRange),
        contactDisplay: displayText(row.PreferredContact),
    };
});

const ELECOMP_SERVICE_LABELS = {
    consultation: 'مشاوره رایگان',
    website: 'طراحی سایت',
    ecommerce: 'فروشگاه اینترنتی',
    crm: 'CRM',
    erp: 'ERP و سیستم داخلی',
    dashboard: 'داشبورد مدیریتی',
    automation: 'اتوماسیون',
    mobile_app: 'اپلیکیشن موبایل',
    custom_software: 'نرم‌افزار اختصاصی',
    database_backend: 'پایگاه‌داده / Backend',
    api_integration: 'اتصال API',
    existing_system: 'بهبود سیستم فعلی',
};

const ELECOMP_STAGE_LABELS = {
    idea: 'ایده اولیه',
    planning: 'در حال برنامه‌ریزی',
    needs_development: 'نیازمند توسعه',
    in_progress: 'در حال اجرا',
    ready_to_start: 'آماده شروع',
};

const formatLeadList = (value, labels) => String(value || '')
    .split(',')
    .map((item) => labels[item.trim()] || item.trim())
    .filter(Boolean)
    .join('، ') || '—';

const buildElecompLeadResults = (rows) => rows.map((row) => ({
    ...row,
    submittedAtDisplay: formatLaunchDate(row.SubmittedAt, 'fa-IR'),
    servicesDisplay: formatLeadList(row.Services, ELECOMP_SERVICE_LABELS),
    projectStageDisplay: ELECOMP_STAGE_LABELS[row.ProjectStage] || displayText(row.ProjectStage),
    emailDisplay: displayText(row.Email),
    companyDisplay: displayText(row.CompanyName),
    descriptionDisplay: displayText(row.Description),
    sourceDisplay: displayText(row.Source),
    landingPageDisplay: displayText(row.LandingPage),
    referrerDisplay: displayText(row.Referrer),
}));

const fetchElecompLeads = async (search) => {
    const pool = await sql.connect(dbConfig);
    const request = pool.request().input('Search', sql.NVarChar(220), `%${search}%`);
    const result = await request.query(`
        SELECT TOP 200 LeadId, FullName, Mobile, CompanyName, Email, Services,
            ProjectStage, Description, Source, LandingPage, Referrer, SubmittedAt
        FROM dbo.ElecompLead_tbl
        WHERE @Search = '%%'
           OR FullName LIKE @Search OR Mobile LIKE @Search
           OR CompanyName LIKE @Search OR Email LIKE @Search
           OR Services LIKE @Search OR Description LIKE @Search
        ORDER BY SubmittedAt DESC
    `);
    return buildElecompLeadResults(result.recordset);
};

router.get('/', authMiddleware, (req, res) => res.render('dashboard', { title: `Dashboard`, layout: "__dashboard" }));

router.get('/profile', authMiddleware, (req, res) => res.render('profile', { title: `Profile`, layout: "__dashboard" }));

router.get('/messages', authMiddleware, async (req, res) => {
    try {
        const messages = await fetchmessages('en');
        res.render("msgs", { title: `Messages`, layout: "__dashboard", messages: messages });
    } catch (err) {
        res.status(500).send('Error fetching form data');
    }
});

router.get('/messagesfa', authMiddleware, async (req, res) => {
    try {
        const messages = await fetchmessages('fa');
        res.render("msgsfa", { title: `پیام‌های تماس`, layout: "__rtl", messages: messages });
    } catch (err) {
        res.status(500).send('Error fetching form data');
    }
});

router.get('/tables', authMiddleware, async (req, res) => {
    try {
        const formData = buildFormResults(await fetchFormData('en'), 'en-US');
        res.render('dashTable', {
            title: 'Form leads',
            layout: '__dashboard',
            formData,
            formSummary: buildFormSummary(formData)
        });
    } catch (err) {
        res.status(500).send('Error fetching form data');
    }
});

router.get('/tablesfa', authMiddleware, async (req, res) => {
    try {
        const formData = buildFormResults(await fetchFormData('fa'), 'fa-IR');
        res.render('dashTablefa', {
            title: 'درخواست‌های فرم',
            layout: '__rtl',
            formData,
            formSummary: buildFormSummary(formData)
        });
    } catch (err) {
        res.status(500).send('Error fetching form data');
    }
});

router.get('/project-reviewsfa', authMiddleware, async (req, res) => {
    const search = String(req.query.search || '').trim().slice(0, 120);
    try {
        const pool = await sql.connect(dbConfig);
        const request = pool.request().input('Search', sql.NVarChar(120), `%${search}%`);
        const result = await request.query(`
            SELECT TOP 100 LeadId, FullName, Email, PhoneNumber, CompanyName, BusinessType, CompanySize,
                PrimaryProblem, Priority, BudgetRange, Timeline, PreferredContact, MainProblem,
                AnswersJson, DiagnosticTags, PainAreas, PriorityScore, LeadComplexity, Status, SubmittedAt
            FROM dbo.ProjectReviewLead_tbl
            WHERE @Search = '%%'
               OR FullName LIKE @Search OR Email LIKE @Search OR CompanyName LIKE @Search
               OR BusinessType LIKE @Search OR PrimaryProblem LIKE @Search
            ORDER BY SubmittedAt DESC
        `);
        res.render('projectReviewsFa', {
            title: 'تشخیص‌های کسب‌وکار',
            layout: '__rtl',
            search,
            submissions: buildDiscoveryResults(result.recordset),
        });
    } catch (err) {
        console.error('Error fetching project discovery submissions:', err.code || err.name || 'unknown_error');
        res.status(500).send('دریافت درخواست‌های مشاوره رایگان ممکن نیست.');
    }
});

router.get('/leadsfa', authMiddleware, async (req, res) => {
    const search = String(req.query.search || '').trim().slice(0, 120);
    try {
        const leads = await fetchElecompLeads(search);
        res.render('consultationLeadsFa', {
            title: 'لیدهای مشاوره رایگان',
            layout: '__rtl',
            search,
            leads,
            leadSummary: { total: leads.length },
        });
    } catch (err) {
        console.error('Error fetching consultation leads:', err.code || err.name || 'unknown_error');
        res.status(500).send('دریافت لیدهای مشاوره رایگان ممکن نیست.');
    }
});

router.get('/virtual-reality', authMiddleware, (req, res) => res.render('vreality', { title: `Virtual Reality`, layout: false }));

router.get('/billing', authMiddleware, (req, res) => res.render('billing', { title: `Billing`, layout: "__dashboard" }));

router.get('/rtl', authMiddleware, (req, res) => res.render('rtl', { title: `داشبرد ستاره`, layout: "__rtl" }));

router.get('/billingfa', authMiddleware, (req, res) => res.render('billingfa', { title: `صورتحساب`, layout: "__rtl" }));

router.get('/profilefa', authMiddleware, (req, res) => res.render('profilefa', { title: `اطلاعات شخصی`, layout: "__rtl" }));


// dashEditor route
router.get('/blogsEditorfa', authMiddleware, async (req, res) => {
    try {
        let pool = await sql.connect(dbConfig);
        let result = await pool.request()
            .query('SELECT postId, Title, Description, Imag, Contents, En, CreatedAt FROM dbo.BlogPosts_tbl WHERE En = 0');
        const blogPosts = result.recordset;
        res.render('blogsEditorfa', { layout: '__rtl', title: 'ویرایش مقالات', blogs: blogPosts });
    } catch (err) {
        console.error('Error fetching blog posts:', err);
        res.status(500).send('Error fetching blog posts');
    }
});

router.get('/blogsEditor', authMiddleware, async (req, res) => {
    try {
        let pool = await sql.connect(dbConfig);
        let result = await pool.request()
            .query('SELECT postId, Title, Description, Imag, Contents, En, CreatedAt FROM dbo.BlogPosts_tbl WHERE En = 1');
        const blogPosts = result.recordset;
        res.render('blogsEditor', { layout: '__dashboard', title: ' Blog Editor', blogs: blogPosts });
    } catch (err) {
        console.error('Error fetching blog posts:', err);
        res.status(500).send('Error fetching blog posts');
    }
});

    module.exports = router;
