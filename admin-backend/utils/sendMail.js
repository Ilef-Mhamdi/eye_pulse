/**
 * sendMail.js – Fonction utilitaire pour envoyer des emails via SMTP (Brevo)
 * 
 * Utilise nodemailer pour envoyer un email avec les options :
 *  - to : destinataire (email)
 *  - subject : sujet de l'email
 *  - text : contenu texte brut
 *  - html : contenu HTML (optionnel)
 * 
 * Configure un transporteur SMTP avec les identifiants Brevo (smtp-relay.brevo.com).
 * Supporte TLS sur le port 587.
 */

const nodemailer = require('nodemailer');

const sendMail = async ({ to, subject, text, html }) => {
  try {
    console.log(`📧 Attempting to send email to: ${to}`);
    console.log(`📋 Subject: ${subject}`);
    console.log(`📝 HTML content length: ${html ? html.length : 0} characters`);
    
    const transporter = nodemailer.createTransport({
      host: 'smtp-relay.brevo.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const mailOptions = {
      from: `"EyePulse" <${process.env.SMTP_FROM}>`,
      to,
      subject,
      text,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent successfully! Message ID: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error('❌ Error sending email:', error.message);
    console.error('Error details:', error);
    throw error;
  }
};

module.exports = sendMail;