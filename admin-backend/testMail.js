require('dotenv').config();
const sendMail = require('./utils/sendMail');

sendMail({
  to: 'ilef19208@gmail.com',
  subject: 'Test',
  text: 'This is a test email',
  html: '<p>This is a test email</p>'
})
.then(() => console.log('Email sent successfully!'))
.catch(err => console.error('Email failed:', err.message));