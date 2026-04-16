const crypto = require('crypto');

/**
 * Generate HMAC-SHA256 signature for payment verification
 */
const generateSignature = (orderId, paymentId) => {
  const body = `${orderId}|${paymentId}`;
  return crypto
    .createHmac('sha256', process.env.PAYMENT_SECRET)
    .update(body)
    .digest('hex');
};

/**
 * Verify HMAC-SHA256 signature
 */
const verifySignature = (orderId, paymentId, signature) => {
  const expectedSignature = generateSignature(orderId, paymentId);
  return crypto.timingSafeEqual(
    Buffer.from(expectedSignature),
    Buffer.from(signature)
  );
};

module.exports = { generateSignature, verifySignature };
