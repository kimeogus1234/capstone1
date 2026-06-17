const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Subscription = require('../models/Subscription');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { sendPaymentSuccessEmail, sendPaymentFailEmail } = require('../utils/notification');
const logger = require('../config/logger');

function verifyTossSignature(rawBody, signature) {
  const computed = crypto
    .createHmac('sha256', process.env.TOSS_SECRET_KEY)
    .update(rawBody)
    .digest('base64');
  return computed === signature;
}

router.post('/toss', express.json({ verify: (req, res, buf) => { req.rawBody = buf } }), async (req, res) => {
  try {
    const signature = req.headers['x-toss-signature'];
    if (!verifyTossSignature(req.rawBody, signature)) return res.status(401).send('Unauthorized');

    const { type, success, orderId, transactionKey, amount } = req.body;
    const userId = orderId.split('_')[1];
    const subscription = await Subscription.findOne({ where: { userId } });
    if (!subscription) return res.status(404).send('Subscription not found');

    const user = await User.findOne({ where: { userId } });

    if (success) {
      await Payment.create({
        userId,
        subscriptionId: subscription.id,
        amount,
        status: 'success',
        paidAt: new Date(),
        transactionId
      });
      subscription.expiredAt = new Date(subscription.expiredAt.getTime() + 30*24*60*60*1000);
      subscription.status = 'ACTIVE';
      await subscription.save();
      await sendPaymentSuccessEmail(user.email, amount);
    } else {
      await Payment.create({
        userId,
        subscriptionId: subscription.id,
        amount,
        status: 'fail',
        paidAt: new Date(),
        transactionId
      });
      subscription.status = 'EXPIRED';
      await subscription.save();
      await sendPaymentFailEmail(user.email, amount);
    }

    res.send('OK');
  } catch (err) {
    logger.error('Webhook 처리 실패', { error: err.message });
    res.status(500).send('Error');
  }
});

module.exports = router;
