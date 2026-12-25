const express = require('express');
const path = require('path');
const { engine } = require('express-handlebars');
require('dotenv').config();
const authRoutes = require('./routes/auth');
const protectedRoute = require('./routes/protected');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const dataRoutes = require('./routes/data');
const dbConfig = require("./config/db");
const formRoutes = require('./routes/formRoutes');
const blogsRoutes = require('./routes/blogsRoutes');
const authMiddleware = require('./middleware/authMiddleware');
const contactRoute = require('./routes/contactusRoute');
const homeRoute = require('./routes/homeRoute');
const dashRoute = require('./routes/dashRoute');
const elecompRoute = require('./routes/elecompRoute');
const faSiteRoute = require('./routes/faSiteRoute');
const enSiteRoute = require('./routes/enSiteRoute');
const projectReviewRoute = require('./routes/projectReviewRoute');
const csrf = require('./middleware/csrf');


const { ipMiddleware } = require('./middleware/iranair');
const sql = require('mssql');

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
    res.set({
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    });
    if (req.secure || req.get('x-forwarded-proto') === 'https') {
        res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
});
const port = process.env.PORT || 3002;

// The public campaign endpoint is stateless and rate-limited, but trusting the
// first reverse proxy keeps request IPs useful for abuse controls in production.
app.set('trust proxy', 1);

app.use(ipMiddleware);
// Middleware to handle cookies
app.use(cookieParser());

// Middleware to parse JSON and URL-encoded requests
app.use(bodyParser.urlencoded({ extended: true, limit: '50kb' }));
app.use(bodyParser.json({ limit: '100kb' }));
app.use(csrf);

// Make the database configuration accessible to routes
app.set('dbConfig', dbConfig);

// Set up Handlebars
app.engine('handlebars', engine({
    defaultLayout: 'main',
    partialsDir: path.join(__dirname, 'views/partials'),
    layoutsDir: path.join(__dirname, 'views/layouts'),
}));
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

// Serve static files
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));


// Iran IP redirect middleware (before all routes)
// app.use(require('./middleware/iranRedirect'));


// Routes
app.use('/auth', authRoutes);
app.use('/api', protectedRoute);
app.use('/api', dataRoutes);
app.use('/api', formRoutes);
app.use('/api', blogsRoutes);
app.use('/api', contactRoute);
app.use('/dashboard', dashRoute);
// Keep this before homeRoute because homeRoute contains the legacy catch-all.
app.use('/', elecompRoute);
app.use('/', faSiteRoute);
app.use('/', enSiteRoute);
app.use('/', projectReviewRoute);
app.use('/', homeRoute);

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Unhandled application error:', err && (err.code || err.name || 'unknown_error'));
    if (res.headersSent) return next(err);
    res.status(500).send('درخواست شما در حال حاضر قابل انجام نیست. لطفاً کمی بعد دوباره تلاش کنید.');
});

// Start the Application
app.listen(port, async () => {
    console.log(`Server is running on http://localhost:${port}`);
});
