const { body, validationResult } = require('express-validator');

const validatecontact = [
    body('FullName').trim().notEmpty().withMessage('Full name is required'),
    body('Email').isEmail().withMessage('Valid email is required'),
    body('content').trim().notEmpty().withMessage('Content is required').isLength({ max: 5000 }).withMessage('Content cannot exceed 5000 characters'),
    (req, res, next) => {
        const errors = validationResult(req);
        const lang = req.body.lang === 'fa' ? 'fa' : 'en';
        const returnPath = lang === 'fa' ? '/fa/contact' : '/contactus';
        const errorMessages = {
            en: { FullName: 'Full name is required.', Email: 'Invalid email address.', content: 'Please enter a message of up to 5000 characters.' },
            fa: { FullName: 'وارد کردن نام الزامی است.', Email: 'آدرس ایمیل نامعتبر است.', content: 'پیام خود را وارد کنید؛ طول پیام حداکثر ۵۰۰۰ کاراکتر است.' },
        };
        if (!errors.isEmpty()) {
            const messages = errors.array().map((error) => (errorMessages[lang] && errorMessages[lang][error.path]) || error.msg);
            const query = new URLSearchParams({ errors: encodeURIComponent(JSON.stringify(messages)) }).toString();
            return res.redirect(returnPath + '?' + query);
        }
        next();
    },
];

module.exports = validatecontact;
