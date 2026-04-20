const nodemailer = require('nodemailer');

const createTransporter = () => {
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;

  if (!emailUser || !emailPass) {
    return nodemailer.createTransport({
      jsonTransport: true
    });
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: emailUser,
      pass: emailPass
    }
  });
};

const sendEmail = async (to, subject, html) => {
  const transporter = createTransporter();
  const from = process.env.MAIL_FROM || process.env.EMAIL_USER || 'no-reply@hairconcept.local';

  return transporter.sendMail({
    from,
    to,
    subject,
    html
  });
};

module.exports = {
  sendEmail
};
