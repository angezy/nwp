const express = require('express');
const router = express.Router();
const sql = require('mssql');
const dbConfig = require("../config/db");

const fetchBlogPost = async (postId) => {
    try {
        let pool = await sql.connect(dbConfig);
        let result = await pool.request()
            .input('PostId', sql.Int, postId)
            .query('SELECT Title, Imag, Contents FROM dbo.BlogPosts_tbl WHERE postId = @PostId');
        return result.recordset[0];
    } catch (err) {
        console.error('Database query error:', err);
        throw err;
    }
};

async function fetchBlogPosts() {
    try {
        let pool = await sql.connect(dbConfig);
        let result = await pool.request()
            .query('SELECT * FROM dbo.BlogPosts_tbl WHERE En = 1');
        return result.recordset;
    } catch (err) {
        console.error('Error fetching blog posts:', err);
        throw new Error('Error fetching blog posts');
    }
}

async function fetchBlogPostsfa() {
    try {
        // Connect to the database
        let pool = await sql.connect(dbConfig);
        // Query all blog posts
        let result = await pool.request()
            .query('SELECT * FROM dbo.BlogPosts_tbl WHERE En = 0');
        return result.recordset; // Return the list of blog posts
    } catch (err) {
        console.error('Error fetching blog posts:', err);
        throw new Error('Error fetching blog posts'); // Throw an error for the calling function to handle
    }
}



const geoip = require("geoip-lite");

const publicSitemapPages = [
    { path: '/', changefreq: 'weekly', priority: '1.0' },
    { path: '/fa', changefreq: 'weekly', priority: '0.8' },
    { path: '/Blogs', changefreq: 'daily', priority: '0.8' },
    { path: '/blogsfa', changefreq: 'daily', priority: '0.7' },
    { path: '/contactus', changefreq: 'monthly', priority: '0.6' },
    { path: '/zodiak', changefreq: 'monthly', priority: '0.5' },
    { path: '/Preview-form', changefreq: 'monthly', priority: '0.8' },
    { path: '/Preview-form-fa', changefreq: 'monthly', priority: '0.7' },
    { path: '/updated-form', changefreq: 'monthly', priority: '0.7' },
    { path: '/elecomp', changefreq: 'monthly', priority: '0.9' },
];

const englishHomeFaq = [
    {
        question: 'What services does Nick Web Project provide?',
        answer: 'We help businesses with web design, web development, performance improvements, technical SEO, security, and custom digital solutions.',
    },
    {
        question: 'How much does a professional website cost?',
        answer: 'The cost depends on the scope, content, integrations, and level of customization. We review the project first and then recommend a clear, realistic scope.',
    },
    {
        question: 'How long does it take to build a website?',
        answer: 'The timeline depends on the number of pages, content readiness, integrations, and review cycles. We confirm the delivery plan after the initial project review.',
    },
    {
        question: 'Can you improve my existing website instead of rebuilding it?',
        answer: 'Yes. We can review the current design, performance, mobile experience, content structure, and technical issues before recommending focused improvements or a rebuild.',
    },
    {
        question: 'Will my website work well on phones and tablets?',
        answer: 'Yes. Responsive layouts are planned for mobile, tablet, and desktop so visitors can use your website comfortably on the devices they already use.',
    },
    {
        question: 'Can you connect forms, payments, CRM systems, or APIs?',
        answer: 'We can assess the required integration, available documentation, security considerations, and project scope before implementation.',
    },
    {
        question: 'Is search engine optimization included?',
        answer: 'Technical SEO can be included in the project scope, including page structure, metadata, internal links, performance basics, and search-friendly content organization.',
    },
    {
        question: 'Can I edit my website after launch?',
        answer: 'Yes. The editing options depend on how the website is built. We can provide a manageable editing workflow and explain the key parts during handover.',
    },
    {
        question: 'Do you provide support after the website goes live?',
        answer: 'Ongoing maintenance and support can be arranged for updates, improvements, troubleshooting, and future development.',
    },
    {
        question: 'How do I start a website project?',
        answer: 'Send us your goals, current website if you have one, target audience, and the main problem you want to solve. We will use that information to recommend the next step.',
    },
];

const buildEnglishHomeSchema = (siteUrl, canonicalUrl, title, description, imageUrl) => JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'ProfessionalService',
            '@id': siteUrl + '/#organization',
            name: 'Nick Web Project',
            url: siteUrl,
            image: imageUrl,
            areaServed: { '@type': 'Country', name: 'Iran' },
            availableLanguage: ['en-US', 'fa-IR'],
            knowsAbout: ['web design', 'web development', 'technical SEO', 'website performance', 'web security'],
        },
        {
            '@type': 'WebSite',
            '@id': siteUrl + '/#website',
            url: siteUrl,
            name: 'Nick Web Project',
            inLanguage: 'en',
            publisher: { '@id': siteUrl + '/#organization' },
        },
        {
            '@type': 'WebPage',
            '@id': canonicalUrl + '#webpage',
            url: canonicalUrl,
            name: title,
            description,
            inLanguage: 'en',
            isPartOf: { '@id': siteUrl + '/#website' },
            about: { '@id': siteUrl + '/#organization' },
        },
        {
            '@type': 'FAQPage',
            '@id': canonicalUrl + '#faq',
            mainEntity: englishHomeFaq.map(({ question, answer }) => ({
                '@type': 'Question',
                name: question,
                acceptedAnswer: { '@type': 'Answer', text: answer },
            })),
        },
    ],
}).replace(/</g, '\\u003c');

const xmlEscape = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const sitemapDate = (value) => {
    if (!value) return null;

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
};

const sitemapUrl = ({ loc, changefreq, priority, lastmod }) => `
    <url>
        <loc>${xmlEscape(loc)}</loc>
        ${lastmod ? `<lastmod>${xmlEscape(lastmod)}</lastmod>` : ''}
        <changefreq>${changefreq}</changefreq>
        <priority>${priority}</priority>
    </url>`;

router.get('/', async (req, res) => {
    try {
        // گرفتن IP
        const ip = req.headers['cf-connecting-ip'] || 
                   req.headers['x-forwarded-for'] || 
                   req.socket.remoteAddress;

        // تمیز کردن IPv6 mapped IPv4
        let cleanIp = ip;
        if (cleanIp && cleanIp.startsWith("::ffff:")) {
            cleanIp = cleanIp.substring(7);
        }

        // تشخیص کشور
        const geo = geoip.lookup(cleanIp);

        if (geo && geo.country === "IR") {
            return res.redirect('/fa');
        }

        // اگر ایران نبود
        const blogPosts = await fetchBlogPosts();
        const recentPosts = blogPosts.slice(0, 4);
        const siteUrl = (process.env.PUBLIC_SITE_URL || process.env.SITE_URL || 'https://nickswebprojects.site').replace(/\/+$/, '');
        const canonicalUrl = siteUrl + '/';
        const title = 'Professional Website Design & Development | Nick Web Project';
        const description = 'Nick Web Project creates professional websites, web applications, technical SEO foundations, performance improvements, and secure digital experiences for growing businesses.';
        const imageUrl = siteUrl + '/public/imgs/header.jpg';
        res.render('index', {
            title,
            blogs: recentPosts,
            faqItems: englishHomeFaq,
            metaDescription: description,
            canonicalUrl,
            alternateUrl: siteUrl + '/fa',
            ogImage: imageUrl,
            schemaJsonLd: buildEnglishHomeSchema(siteUrl, canonicalUrl, title, description, imageUrl),
        });

    } catch (err) {
        res.status(500).send(err.message);
    }
});


router.get('/fa', async (req, res) => {
    try {
        const blogPosts = await fetchBlogPostsfa();
        const recentPosts = blogPosts.slice(0, 4);
        const siteUrl = (process.env.SITE_URL || 'https://nickswebprojects.site').replace(/\/+$/, '');
        const canonicalUrl = siteUrl + '/fa';
        const title = 'طراحی سایت حرفه‌ای در ایران | نیک وب پروژه';
        const description = 'نیک وب پروژه خدمات طراحی سایت، توسعه وب، سئو فنی و سئو محلی را برای کسب‌وکارهای فارسی‌زبان در سراسر ایران ارائه می‌کند؛ از استراتژی و تجربه کاربری تا راه‌اندازی و پشتیبانی.';
        const imageUrl = siteUrl + '/public/imgs/header.jpg';

        res.render('fa', {
            title,
            layout: '_fa',
            blogs: recentPosts,
            metaDescription: description,
            canonicalUrl,
            alternateUrl: siteUrl,
            ogImage: imageUrl,
            schemaJsonLd: buildFaHomeSchema(siteUrl, canonicalUrl, title, description, imageUrl)
        });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

router.get('/Blogs', async (req, res) => {
    try {
        const blogPosts = await fetchBlogPosts();
        res.render('blogs', { layout: 'main', title: 'All Blog Posts', blogs: blogPosts });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

router.get('/blog/:id', async (req, res) => {
    const postId = req.params.id;
    try {
        const post = await fetchBlogPost(postId);
        if (!post) {
            return res.status(404).send('Blog post not found');
        }
        res.render('blog', { layout: 'main', title: post.Title, postt: post });
    } catch (err) {
        res.status(500).send('Error retrieving blog post');
    }
});

router.get('/blogsfa', async (req, res) => {
    try {
        const blogPosts = await fetchBlogPostsfa();
        res.render('blogsFa', { layout: '_fa', title: 'آخرین مقالات', blogs: blogPosts });
    } catch (err) {
        res.status(500).send('Error fetching blog posts');
    }
});

router.get('/blogfa/:id', async (req, res) => {
    const postId = req.params.id;
    try {
        const post = await fetchBlogPost(postId);
        if (!post) {
            return res.status(404).send('Blog post not found');
        }
        res.render('blogfa', { layout: '_fa', title: post.Title, postt: post });
    } catch (err) {
        res.status(500).send('Error retrieving blog post');
    }
});

const faFaqItems = [
    {
        question: 'آیا به دانش خاصی برای راه‌اندازی کسب‌وکار آنلاین با وب‌سایت نیاز است؟',
        answer: 'به طور کلی برای راه‌اندازی و مدیریت وب‌سایت نیاز به دانش جزئی از ساختار وب‌سایت و نحوه مدیریت دارید. از همین روی، شما در کنار وب‌سایت خود ویدیو آموزشی سایت را دریافت خواهید کرد تا مدیریت و کنترل سایت برای شما بسیار راحت و لذت‌بخش شود.'
    },
    {
        question: 'هزینه‌های طراحی و نگهداری یک وب‌سایت شامل چه مواردی است؟',
        answer: 'هزینه‌ها به دو دسته ثابت، شامل هاست، دامنه و طراحی سایت، و متغیر، شامل تبلیغات، سئو و دیگر خدمات دیجیتال مارکتینگ تقسیم می‌شوند. ما در نیک وب پروژه به پیش‌بینی و مدیریت این هزینه‌ها کمک می‌کنیم.'
    },
    {
        question: 'آیا می‌توانم وب‌سایتم را پس از طراحی تغییر دهم؟',
        answer: 'بله. شما می‌توانید پس از راه‌اندازی سایت تغییرات دلخواه را اعمال کنید و بسیاری از بخش‌ها را بدون نیاز به کدنویسی ویرایش کنید.'
    },
    {
        question: 'آیا وب‌سایتی که طراحی می‌کنید برای موبایل بهینه است؟',
        answer: 'بله. تمام وب‌سایت‌ها واکنش‌گرا طراحی می‌شوند تا در موبایل، تبلت و دسکتاپ تجربه کاربری مناسبی داشته باشند.'
    },
    {
        question: 'آیا پشتیبانی پس از راه‌اندازی وب‌سایت وجود دارد؟',
        answer: 'بله. پشتیبانی کامل پس از راه‌اندازی ارائه می‌شود و تیم پشتیبانی برای پاسخ به سوال‌ها و رفع مشکلات در دسترس است.'
    },
    {
        question: 'آیا می‌توانم از ابزارهای دیجیتال مارکتینگ برای افزایش ترافیک سایت استفاده کنم؟',
        answer: 'بله. تبلیغات آنلاین، سئو و بازاریابی شبکه‌های اجتماعی می‌توانند به رشد ترافیک سایت کمک کنند و ما برای تدوین استراتژی مناسب همراه شما هستیم.'
    }
];

const buildFaHomeSchema = (siteUrl, canonicalUrl, title, description, imageUrl) => JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'Organization',
            '@id': siteUrl + '/#organization',
            name: 'نیک وب پروژه',
            url: siteUrl,
            image: imageUrl,
            areaServed: {
                '@type': 'Country',
                name: 'Iran'
            },
            availableLanguage: ['fa-IR', 'en-US'],
            knowsAbout: ['طراحی سایت', 'توسعه وب', 'سئو فنی', 'سئو محلی', 'بهینه‌سازی برای موتورهای پاسخ‌گو']
        },
        {
            '@type': 'WebSite',
            '@id': siteUrl + '/#website',
            url: siteUrl,
            name: 'نیک وب پروژه',
            inLanguage: 'fa-IR',
            publisher: { '@id': siteUrl + '/#organization' }
        },
        {
            '@type': 'WebPage',
            '@id': canonicalUrl + '#webpage',
            url: canonicalUrl,
            name: title,
            description,
            inLanguage: 'fa-IR',
            isPartOf: { '@id': siteUrl + '/#website' },
            about: { '@id': siteUrl + '/#organization' }
        },
        {
            '@type': 'FAQPage',
            '@id': canonicalUrl + '#faq',
            mainEntity: faFaqItems.map(({ question, answer }) => ({
                '@type': 'Question',
                name: question,
                acceptedAnswer: {
                    '@type': 'Answer',
                    text: answer
                }
            }))
        }
    ]
}).replace(/</g, '\\u003c');
router.get('/sitemap.xml', async (req, res) => {
    const baseUrl = (process.env.SITE_URL || 'https://nickswebprojects.site').replace(/\/+$/, '');
    const urls = publicSitemapPages.map((page) => sitemapUrl({
        ...page,
        loc: `${baseUrl}${page.path}`,
    }));

    try {
        const [englishPosts, persianPosts] = await Promise.all([
            fetchBlogPosts(),
            fetchBlogPostsfa(),
        ]);

        for (const post of englishPosts) {
            if (post.postId !== undefined && post.postId !== null) {
                urls.push(sitemapUrl({
                    loc: `${baseUrl}/blog/${encodeURIComponent(post.postId)}`,
                    changefreq: 'weekly',
                    priority: '0.6',
                    lastmod: sitemapDate(post.UpdatedAt || post.CreatedAt),
                }));
            }
        }

        for (const post of persianPosts) {
            if (post.postId !== undefined && post.postId !== null) {
                urls.push(sitemapUrl({
                    loc: `${baseUrl}/blogfa/${encodeURIComponent(post.postId)}`,
                    changefreq: 'weekly',
                    priority: '0.5',
                    lastmod: sitemapDate(post.UpdatedAt || post.CreatedAt),
                }));
            }
        }
    } catch (err) {
        // Keep the sitemap available for static pages if the blog database is unavailable.
        console.error('Error loading blog posts for sitemap:', err);
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}
</urlset>`;

    res.type('application/xml').send(xml);
});



// login route
router.get('/signin', (req, res) => {
    if (req.user) {
        return res.render('/dashboard');
    }
    res.render('signin', { title: `Sign In`, layout: false })
});
router.get('/signup', (req, res) => res.render('signup', { title: `Sign Up`, layout: false }));

// Forms route
router.get('/Preview-form', (req, res) => res.render('Preview-form', { title: "Exclusive preview", layout: false }));
router.get('/updated-form', (req, res) => res.render('updated-form', { layout: false }));
router.get('/Preview-form-fa', (req, res) => res.render('Preview-form-fa', { title: `پیش نمایش اختصاصی`, layout: false }));




// Public utility pages must be registered before the catch-all 404 route.
router.get('/contactus', (req, res) => res.render('Contactus', { title: 'Contact Us' }));
router.get('/zodiak', (req, res) => res.render('zodiak', { title: 'Free Zodiac Chart' }));

router.get('*', (req, res) => {
    res.status(404).render('404', { title: "Page Not Found", layout: false });
});






module.exports = router;
