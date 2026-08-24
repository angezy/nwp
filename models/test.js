require('dotenv').config();
const sendEmail = require('./mailer');

(async () => {
  try {
    await sendEmail(
      [{
        email: process.env.SUPPORT_ADMIN_EMAIL,
        name: process.env.SUPPORT_ADMIN_NAME,
      }],
      'This is a Subject',
      'This is the text content',
      '<strong>This is the HTML content</strong>',
      { isAdminNotification: true }
    );
  } catch (error) {
    console.error('Error sending email:', error.message);
  }
})();
