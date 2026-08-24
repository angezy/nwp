const express = require('express');
const router = express.Router();
const sql = require('mssql');
const dbConfig = require("../config/db");
const authMiddleware = require('../middleware/authMiddleware');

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
        let pool = await sql.connect(dbConfig);
        let query = lang
            ? `SELECT * FROM dbo.userMsg_tbl WHERE lang = '${lang}'`
            : `SELECT * FROM dbo.userMsg_tbl`;

        let result = await pool.request().query(query);
        return result.recordset;
    } catch (err) {
        console.error('Error fetching form data:', err);
        throw new Error('Error fetching form data');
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
        res.render("msgsfa", { title: `Messages`, layout: "__rtl", messages: messages });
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