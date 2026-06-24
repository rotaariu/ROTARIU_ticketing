const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'localhost',
  port: parseInt(process.env.SMTP_PORT, 10) || 1025,
  secure: false,
  ignoreTLS: true
});

/**
 * Invia una email.
 * @param {Object} options - { to, subject, html }
 */
async function sendMail({ to, subject, html }) {
  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || 'noreply@ticketing.local',
    to,
    subject,
    html
  });
  console.log(`[mailer] Email inviata a ${to} | messageId: ${info.messageId}`);
  return info;
}

module.exports = { sendMail };
