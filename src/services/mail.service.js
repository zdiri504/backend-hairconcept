const { sendEmail } = require('../utils/mailer');

const sendPasswordResetEmail = async ({ to, resetLink, accountType }) => {
  const subject = `Réinitialisation mot de passe ${accountType}`;
  const html = `
      <p>Bonjour,</p>
      <p>Utilisez ce lien pour réinitialiser votre mot de passe (<strong>${accountType}</strong>) :</p>
      <p><a href="${resetLink}">${resetLink}</a></p>
      <p>Ce lien expire dans <strong>15 minutes</strong>.</p>
      <p>Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>
    `;

  const info = await sendEmail(to, subject, html);

  return info;
};

module.exports = {
  sendPasswordResetEmail
};
