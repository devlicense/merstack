const MockEmail = require('../models/MockEmail');

/**
 * Mock email sender — stores in DB instead of actually sending
 * Students can view sent emails at /mock/emails
 */
const sendEmail = async ({ to, subject, body, type, metadata = {} }) => {
  const email = await MockEmail.create({
    to,
    subject,
    body,
    type,
    metadata
  });
  console.log(`📧 Mock email sent to ${to}: ${subject}`);
  return email;
};

module.exports = { sendEmail };
