// routes/contact.js – classy HTML emails for contact form
const express = require('express');
const router = express.Router();
const sendMail = require('../utils/sendMail');

// POST /api/contact/send
router.post('/send', async (req, res) => {
  const { name, email, message } = req.body;

  // 1. Validate input
  if (!name || !email || !message) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: 'Invalid email address' });
  }

  try {
    // ---------- 1. Email to your team (notification) ----------
    const teamHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Contact Form Submission</title>
</head>
<body style="margin:0;padding:0;background-color:#F4EFE8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F4EFE8;padding:40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <tr>
            <td align="center" style="padding-bottom:30px;">
              <h1 style="margin:0;font-size:28px;font-weight:300;color:#3C2A1F;letter-spacing:2px;">EYEPULSE</h1>
              <p style="margin:4px 0 0;font-size:11px;color:#C7A87B;letter-spacing:3px;text-transform:uppercase;">AI Surveillance Platform</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
              <tr>
                <td style="background:linear-gradient(90deg,#C7A87B,#E8DCC8,#C7A87B);height:4px;"></td>
              </tr>
              <tr>
                <td style="padding:48px 48px 40px;">
                  <div style="text-align:center;margin-bottom:32px;">
                    <div style="width:64px;height:64px;background:#FEF9F0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px;">
                      <span style="font-size:32px;">📬</span>
                    </div>
                    <h2 style="margin:0 0 8px;font-size:24px;font-weight:400;color:#2E241F;">New Contact Message</h2>
                    <p style="margin:0;font-size:13px;color:#C7A87B;letter-spacing:2px;text-transform:uppercase;">From ${name}</p>
                  </div>
                  
                  <div style="background:#F9F6F1;border-radius:12px;padding:20px;margin-bottom:24px;">
                    <p style="margin:0 0 12px;font-size:14px;color:#5E4B38;">
                      <strong style="color:#C7A87B;">Name:</strong> ${name}
                    </p>
                    <p style="margin:0 0 12px;font-size:14px;color:#5E4B38;">
                      <strong style="color:#C7A87B;">Email:</strong> 
                      <a href="mailto:${email}" style="color:#C7A87B;text-decoration:none;">${email}</a>
                    </p>
                    <p style="margin:0;font-size:14px;color:#5E4B38;">
                      <strong style="color:#C7A87B;">Message:</strong><br/>
                      <span style="display:inline-block;margin-top:8px;padding:12px;background:#FEFCF9;border-radius:8px;width:100%;word-break:break-word;">${message.replace(/\n/g, '<br/>')}</span>
                    </p>
                  </div>
                  
                  <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                    <tr>
                      <td style="background:#FEF9F0;border-left:3px solid #C7A87B;border-radius:0 8px 8px 0;padding:16px 20px;">
                        <p style="margin:0;font-size:13px;color:#8B6946;line-height:1.6;">
                          <strong>🔔 Action Required</strong><br>
                          Please reply to this customer within 24 hours.
                        </p>
                      </td>
                    </tr>
                  </table>
                  
                  <p style="margin:0;font-size:12px;color:#B5A898;text-align:center;">
                    This message was sent from the EyePulse contact form.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="background:#F9F6F1;padding:24px 48px;border-top:1px solid #EAE3D9;">
                  <p style="margin:0;font-size:12px;color:#B5A898;text-align:center;line-height:1.8;">
                    © 2024 EyePulse · AI Surveillance Platform
                  </p>
                </td>
              </tr>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    await sendMail({
      to: 'ilef19208@gmail.com',  // 👈 CHANGE to your team's email address
      subject: `📩 New Contact: ${name} via EyePulse`,
      text: `Name: ${name}\nEmail: ${email}\nMessage:\n${message}`,
      html: teamHtml
    });

    // ---------- 2. Auto‑reply to the user (thank you) ----------
    const userHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Thank you for contacting EyePulse</title>
</head>
<body style="margin:0;padding:0;background-color:#F4EFE8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F4EFE8;padding:40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <tr>
            <td align="center" style="padding-bottom:30px;">
              <h1 style="margin:0;font-size:28px;font-weight:300;color:#3C2A1F;letter-spacing:2px;">EYEPULSE</h1>
              <p style="margin:4px 0 0;font-size:11px;color:#C7A87B;letter-spacing:3px;text-transform:uppercase;">AI Surveillance Platform</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
              <tr>
                <td style="background:linear-gradient(90deg,#C7A87B,#E8DCC8,#C7A87B);height:4px;"></td>
              </tr>
              <tr>
                <td style="padding:48px 48px 40px;">
                  <div style="text-align:center;margin-bottom:32px;">
                    <div style="width:64px;height:64px;background:#E8F5E8;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px;">
                      <span style="font-size:32px;">✓</span>
                    </div>
                    <h2 style="margin:0 0 8px;font-size:24px;font-weight:400;color:#2E241F;">Message Received</h2>
                    <p style="margin:0;font-size:13px;color:#4CAF50;letter-spacing:2px;text-transform:uppercase;">We'll be in touch soon</p>
                  </div>
                  
                  <p style="margin:0 0 16px;font-size:15px;color:#5E4B38;line-height:1.7;">Dear <strong style="color:#C7A87B;">${name}</strong>,</p>
                  <p style="margin:0 0 32px;font-size:15px;color:#5E4B38;line-height:1.7;">Thank you for reaching out to EyePulse. We have received your message and one of our specialists will respond within <strong>24 hours</strong>.</p>
                  
                  <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                    <tr>
                      <td style="background:#FEF9F0;border-left:3px solid #C7A87B;border-radius:0 8px 8px 0;padding:16px 20px;">
                        <p style="margin:0;font-size:13px;color:#8B6946;line-height:1.6;">
                          <strong>📋 Your message reference</strong><br/>
                          <em>“${message.substring(0, 100)}${message.length > 100 ? '…' : ''}”</em>
                        </p>
                      </td>
                    </tr>
                  </table>
                  
                  <div style="background:#F9F6F1;border-radius:8px;padding:16px 20px;margin-bottom:32px;">
                    <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#3C2A1F;">✨ While you wait:</p>
                    <ul style="margin:0;padding-left:20px;font-size:12px;color:#8B6946;line-height:1.6;">
                      <li>Explore our <a href="http://localhost:3000" style="color:#C7A87B;">documentation</a></li>
                      <li>Follow us on <a href="#" style="color:#C7A87B;">LinkedIn</a> for security insights</li>
                      <li>Check out our <a href="#" style="color:#C7A87B;">case studies</a></li>
                    </ul>
                  </div>
                  
                  <p style="margin:0;font-size:12px;color:#B5A898;text-align:center;">
                    Need immediate assistance? Call us at <strong style="color:#C7A87B;">+1 (555) 123-4567</strong>
                  </p>
                </td>
              </tr>
              <tr>
                <td style="background:#F9F6F1;padding:24px 48px;border-top:1px solid #EAE3D9;">
                  <p style="margin:0;font-size:12px;color:#B5A898;text-align:center;line-height:1.8;">
                    © 2024 EyePulse · AI Surveillance Platform
                  </p>
                </td>
              </tr>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    await sendMail({
      to: email,
      subject: 'Thank you for contacting EyePulse',
      text: `Hello ${name},\n\nThank you for contacting EyePulse. We have received your message and will get back to you within 24 hours.\n\nBest regards,\nEyePulse Team`,
      html: userHtml
    });

    res.status(200).json({ message: 'Email sent successfully' });
  } catch (error) {
    console.error('Contact form email error:', error);
    res.status(500).json({ message: 'Failed to send message. Please try again later.' });
  }
});

module.exports = router;