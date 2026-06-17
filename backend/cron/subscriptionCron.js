// backend/cron/subscriptionCron.js
const cron = require('node-cron');
const Subscription = require('../models/Subscription');
const Payment = require('../models/Payment');
const User = require('../models/User'); // User 모델 추가
const sequelize = require('../config/db');
const logger = require('../config/logger');
const email = require('../utils/emailUtil'); // 통합 이메일 모듈
const { Op } = require('sequelize');

cron.schedule('0 0 * * *', async () => {
  const now = new Date();

  // TossPayments 동적 import
  const { default: TossPayments } = await import('toss-payments-server-api');
  const toss = new TossPayments(process.env.TOSS_SECRET_KEY);

  try {
    const subs = await Subscription.findAll({
      where: {
        status: 'ACTIVE',
        expiredAt: { [Op.lte]: now }
      }
    });

    for (let sub of subs) {
      const t = await sequelize.transaction();
      try {
        // 1️⃣ 자동 결제 요청
        const billing = await toss.payments.request({
          customerKey: sub.customerKey,
          billingKey: sub.billingKey,
          amount: sub.amount,
          orderId: `SUB_${sub.userId}_${Date.now()}`,
          orderName: '웹소설 구독',
        });

        // 2️⃣ Payment 기록
        await Payment.create({
          userId: sub.userId,
          subscriptionId: sub.id,
          amount: sub.amount,
          status: 'success',
          paidAt: new Date(),
          transactionId: billing.transactionKey,
          billingKey: sub.billingKey,
          retryCount: 0
        }, { transaction: t });

        // 3️⃣ Subscription 만료일 갱신
        sub.expiredAt = new Date(sub.expiredAt.getTime() + 30 * 24 * 60 * 60 * 1000);
        await sub.save({ transaction: t });

        await t.commit();

        // 4️⃣ 이메일 발송
        const user = await User.findOne({ where: { userId: sub.userId } });
        if (user) await email.sendPaymentSuccessEmail(user.email, sub.amount);

      } catch (err) {
        await t.rollback();

        // 실패 기록
        await Payment.create({
          userId: sub.userId,
          subscriptionId: sub.id,
          amount: sub.amount,
          status: 'fail',
          retryCount: 0
        });

        logger.error('자동결제 실패', { userId: sub.userId, error: err.message });

        // 실패 이메일
        const user = await User.findOne({ where: { userId: sub.userId } });
        if (user) await email.sendPaymentFailEmail(user.email, sub.amount);
      }
    }
  } catch (err) {
    logger.error('자동결제 전체 실행 실패', { error: err.message });
  }
});
